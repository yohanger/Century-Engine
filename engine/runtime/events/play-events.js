// Eventos: páginas, gráficos, zonas y ejecución
import * as THREE from 'three'
import { LAYER } from './play-shared.js'
import { buildPrefabGraphic } from '../nodes/prefab-graphic.js'
import { resolveGraphic, graphicPhysics } from '../database/models.js'
import { buildEventGraphic, disposeEventGraphic } from '../nodes/event.js'

export const eventsMethods = {
  // =================== eventos ===================
  _applyPage(inst, idx) {
    this._eventPhysicsStop(inst)
    if (inst.gfx) {
      this._releaseGraphicAnimationTrees?.(inst.gfx)
      inst.node.remove(inst.gfx)
      for (const m of inst.gfxColl) { m.layers.disable(LAYER); this.phys?.removeMesh(m); const i = this.colliders.indexOf(m); if (i >= 0) this.colliders.splice(i, 1) }
      this._disposeGfx(inst.gfx); inst.gfx = null; inst.gfxColl = []
    }
    const previousParallel = inst.par
    inst.par = null
    previousParallel?.cancel()
    inst.pageIdx = idx
    inst.quick = 0; inst.off = false
    const page = inst.props.pages[idx]
    if (page && page.graphic.kind !== 'none') {
      const g = this._buildGfx(inst, page.graphic)
      if (g) {
        inst.node.add(g); inst.gfx = g
        this._registerGraphicAnimationTrees?.(inst, g)
        this.ed.resources.captureNode(inst.node)
        const profile = graphicPhysics(page.graphic, this.game?.party?.db || this.project.database)
        inst.physicsProfile = profile
        // Solo un dueño de colisiones: con Physics explícito, page.solid no crea un cuerpo adicional.
        if (profile ? ['static', 'kinematic'].includes(profile.type) : page.solid) {
          inst.node.updateMatrixWorld(true)
          this._addColliders(g, inst.gfxColl)
          for (const m of inst.gfxColl) this.colliders.push(m)
          if (profile?.type === 'kinematic') this.phys?.makeKinematic(g)
        }
        if (inst.held) this._rigForObject(inst.id)?._vmAdopt(inst, g)
        else if (inst.stashed) this._rigForObject(inst.id)?._vmStashAdopt(inst, g)
        else this._eventPhysicsResume(inst)
      }
    }
    if (!inst.gfx) inst.physicsProfile = null
    this._resetEventContact?.(inst.id)
    inst.fired = false
    if (this.actors) this._startAuto(inst, page)
  },

  _buildGfx(inst, gr) {
    const prefab = (id) => buildPrefabGraphic(this.project.prefabs?.find((p) => p.id === id), this.ed._ctx(), { play: true })
    return buildEventGraphic(resolveGraphic(gr, this.game?.party?.db || this.project.database), inst.obj.scale, (id) => this.ed.models.get(id), { prefab, sprite: (id) => this.ed.spriteTexture(id), resources: this.ed.resources })
  },

  _disposeGfx(g) {
    this._releaseGraphicAnimationTrees?.(g)
    this.ed.resources.captureNode(g)
    disposeEventGraphic(g)
    this.ed.resources.releaseNode(g)
  },

  /** Contacto por Jolt cuando el origen tiene cápsula y prueba espacial para los demás nodos. */
  _zone(inst, source, margin) {
    if (!source) return false
    if (this.phys?.nodeSpatial?.characters.has(source.actor.id)) {
      const sensor = margin > 0 ? inst.reachId : inst.coreId
      if (sensor != null) return source.overlaps.has(sensor)
    }
    inst.node.updateWorldMatrix(true, false)
    const point = inst.node.worldToLocal(source.position.clone())
    const [x, y, z] = inst.obj.scale || [1, 1, 1]
    const radius = source.options.radius
    return Math.abs(point.x) <= x / 2 + margin + radius && Math.abs(point.z) <= z / 2 + margin + radius &&
      point.y <= y / 2 + margin && point.y + source.options.height >= -y / 2 - margin
  },

  /** Aplica los cambios de página antes de despachar una interacción o una señal.
   *  No inicia comandos nuevos: eso le corresponde a cada disparador. */
  _reconcilePages() {
    const g = this.game
    if (!g || this._reconcilingPages || g.rev === this._lastRev) return
    this._reconcilingPages = true
    try {
      // Una página puede cambiar estado durante su aplicación. Repetimos solo si cambió la revisión.
      for (let pass = 0; pass < 12 && g.rev !== this._lastRev; pass++) {
        this._lastRev = g.rev
        for (const e of this.events) {
          const idx = e.erased ? -1 : g.activePage(e.props, e.id)
          if (idx !== e.pageIdx) this._applyPage(e, idx)
          // Al cargar o regresar a esta escena, no reaparece un objeto ya guardado o usado.
          // Al cargar la escena, el arma equipada vuelve al View Model desde su evento original.
          const equipped = g.state.dbWeapons3D?.[e.id]
          const weaponRig = equipped && (this._rigForObject(e.id) ?? this._interactions?.get(equipped.rigId)?.rig)
          if (equipped && weaponRig) {
            const actor = g.party.actor(equipped.actorId)
            if (e.held && actor?.equips[0] !== equipped.weaponId) {
              // También cubre un cambio de equipo hecho desde el comando antiguo o el inventario.
              weaponRig.viewModelStash({ target: e.id })
              equipped.status = 'stored'
            } else if (!e.held && !e.stashed) {
              if (equipped.status === 'hand' && actor?.equips[0] === equipped.weaponId) {
                void weaponRig.viewModelAttach({ target: e.id, slot: equipped.slot || 'right', seconds: 0 })
              } else weaponRig.viewModelStash({ target: e.id })
            }
          }
          const saved = g.state.dbItems3D?.[e.id]
          const itemRig = this._interactions?.get(saved?.rigId)?.rig
          if (!saved || !itemRig || e.held || e.stashed) continue
          if (saved.status === 'stored' || saved.status === 'consumed') itemRig.viewModelStash({ target: e.id })
          else if (saved.status === 'hand') void itemRig.viewModelAttach({ target: e.id, seconds: 0 })
        }
      }
      if (g.rev !== this._lastRev) {
        g.report(new Error('Las páginas siguen cambiando de estado durante la reconciliación.'), 'Páginas de evento')
        return false
      }
    } finally {
      this._reconcilingPages = false
      // Una señal originada mientras cambiaba un gráfico se entrega después de confirmar las páginas.
      const pending = this._pageSignals
      this._pageSignals = null
      // Si no se pudo estabilizar una página, no iniciamos receptores con una página dudosa.
      if (pending?.length && g.rev === this._lastRev) {
        for (const [name, data] of pending) this._signalEvents(name, data)
      }
    }
  },

  _events(dt = 0.016) {
    this._dtEv = dt
    const g = this.game
    if (this._reconcilePages() === false) return
    // automáticos y paralelos
    if (!this.main) {
      for (const e of this.events) {
        if (!this._nodeEnabled(e.obj)) continue
        const pg = e.props.pages[e.pageIdx]
        if (pg && pg.trigger === 'auto' && !e.off && !e.stashed) { this._startMain(e); break }
      }
    }
    if (this._reconcilePages() === false) return
    for (const e of this.events) {
      if (this._reconcilePages() === false) return
      if (!this._nodeEnabled(e.obj)) continue
      const pg = e.props.pages[e.pageIdx]
      if (pg && pg.trigger === 'parallel' && !e.par && !e.off && !e.stashed) {
        const r = g.run(pg.list, { eventId: e.id, name: e.obj.name, onEnd: () => { if (e.par === r) e.par = null } })
        e.par = r
      }
    }
    // Un paralelo puede cambiar un interruptor al iniciar; el siguiente despachador usa páginas actuales.
    if (this._reconcilePages() === false) return
    // eventos comunes con interruptor (automáticos / paralelos)
    for (const ce of g.db.commonEvents) {
      if (!ce.list?.length || ce.trigger === 'none' || !ce.switch || !g.getSw(ce.switch)) continue
      this.commons ||= new Map()
      if (this.commons.get(ce.id)) continue
      if (ce.trigger === 'auto' && this.main) continue
      const r = g.run(ce.list, { name: ce.name, onEnd: () => { this.commons.delete(ce.id); if (this.main === r) this.main = null } })
      this.commons.set(ce.id, r)
      if (ce.trigger === 'auto') this.main = r
    }
    if (this._reconcilePages() === false) return
    this._interactionTick?.(dt)
  },

  _canAction(inst, source) {
    if (!source || !inst || inst.erased || inst.off || inst.held || inst.stashed || !this._nodeEnabled(inst.obj)) return false
    const page = inst.props.pages[inst.pageIdx]
    if (!page || page.trigger !== 'action') return false
    const inReach = page.showIndicator === true && this._inIndicatorZone
      ? this._inIndicatorZone(inst, 'key', 0, source)
      : this._zone(inst, source, inst.props.reach ?? 1.2)
    if (!inReach) return false
    return !page.gaze?.on || (this._gazeHit(inst, page, source) &&
      (source.touches.get(inst.id)?.gazeT || 0) >= (page.gaze.hold || 0))
  },

  _startMain(inst, source = null) {
    const pg = inst.props.pages[inst.pageIdx]
    if (!pg || this.main || !this._nodeEnabled(inst.obj)) return
    const t0 = this.game.time
    if (pg.options?.face && source) {
      const target = inst.node.parent?.worldToLocal(source.position.clone()) ?? source.position
      const direction = target.clone().sub(inst.node.position).setY(0)
      if (direction.lengthSq() > 1e-6) {
        inst.node.rotation.y = Math.atan2(-direction.x, -direction.z)
        inst.node.updateMatrixWorld(true)
        this.phys?.syncNode(inst.node)
      }
    }
    const run = this.game.run(pg.list, {
      eventId: inst.id, name: inst.obj.name, sourceId: source?.actor.id,
      onEnd: () => {
        if (this.main === run) this.main = null
        if (pg.trigger === 'auto') {
          inst.quick = this.game.time - t0 < 0.05 ? inst.quick + 1 : 0
          if (inst.quick > 120) { inst.off = true; this.game?.report(new Error('Evento automático que se repite sin parar: añade un interruptor o auto-interruptor que cambie de página.'), inst.obj.name) }
        }
      },
    })
    run.mode = pg.options?.during || 'locked'
    if (run.mode === 'face' && source) { run.faceInst = inst; run.faceSource = source }
    this.main = run
    this.state.prompt = ''
    this.state.interactionIndicator = null
  },
}
