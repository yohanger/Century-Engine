// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Vincula participantes explícitos a los eventos espaciales, la interacción y los rigs de objetos.
import * as THREE from 'three'
import { ViewModel } from '../gameplay/view-model.js'

const finite = (value, fallback) => Number.isFinite(value) && value >= 0 ? value : fallback
const triple = (value, fallback) => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite)
  ? [...value] : fallback

function slotsOf(slots) {
  if (slots == null) return []
  if (!Array.isArray(slots)) throw new TypeError('interaction.open: slots debe ser un array')
  const used = new Set()
  return slots.map(slot => {
    if (!slot || typeof slot.id !== 'string' || !slot.id.trim() || used.has(slot.id))
      throw new Error('interaction.open: los slots deben tener IDs únicos')
    used.add(slot.id)
    return { id: slot.id, label: String(slot.label ?? slot.id), pos: triple(slot.pos, [0, 0, -.5]),
      rot: triple(slot.rot, [0, 0, 0]), scale: finite(slot.scale, 1) || 1, model: slot.model ?? null }
  })
}

export const interactionMethods = {
  _interactionOpen(options = {}) {
    if (!this.on) throw new Error('interaction.open requiere Play activo')
    const actor = this._find(options.actor)
    const view = this._find(options.view ?? options.actor)
    const actorNode = actor && this.ed.nodes.get(actor.id)
    const viewNode = view && this.ed.nodes.get(view.id)
    if (!actorNode || !viewNode) throw new Error('interaction.open requiere un actor y un origen montados')
    const slots = slotsOf(options.slots)
    if (slots.length && view.type !== 'camera') throw new Error('Un rig de representación requiere una Camera3D explícita')
    if (options.actorId != null && options.actorId !== 0 && !this.game.party.actor(options.actorId))
      throw new Error('interaction.open: Actor de Database inexistente')

    const list = this._interactions ??= new Map()
    const existing = list.get(actor.id)
    if (existing) {
      if (existing.actor !== actor || existing.view !== view) throw new Error('El nodo ya tiene otro contexto de interacción')
      return existing.api
    }
    if (options.presentation && [...list.values()].some(source => source.options.presentation && source.view === view))
      throw new Error('La vista ya presenta otra interacción')
    const source = {
      actor, actorNode, view, viewNode, touches: new Map(), look: null, overlaps: new Set(),
      triggerTouches: new Set(), position: new THREE.Vector3(), rig: null,
      options: {
        actor: actor.id, view: view.id, slots, actorId: options.actorId || 0,
        radius: finite(options.radius, 0), height: finite(options.height, 0),
        gravity: finite(options.gravity, 24), presentation: options.presentation === true,
        dropEnabled: options.dropEnabled !== false, vmVisible: options.vmVisible !== false,
      },
    }
    list.set(actor.id, source)
    try {
      if (slots.length) source.rig = new ViewModel(this, source)
      source.api = Object.freeze({
        id: actor.id,
        get viewModel() { return source.rig?.api ?? null },
        is_valid: () => list.get(actor.id) === source && this._interactionAttached(source),
        interact: () => this._interactionPress(source),
        use: target => source.api.is_valid() && source.rig ? this._gpUse(this._find(target)?.id, source) : false,
        store: target => source.api.is_valid() && source.rig ? this._gpStore(this._find(target)?.id, source) : false,
        draw: target => source.api.is_valid() && source.rig ? this._gpDraw(this._find(target)?.id, source) : false,
        heldObject: () => [...(source.rig?.vm?.held.values() || [])].find(h => this._gpRecord(h.id))?.id,
        storedObject: () => [...(this._gpObjects?.values() || [])].find(g =>
          g.state.status === 'stored' && g.state.rigId === actor.id)?.obj.id,
        close: () => this._interactionClose(source, true),
      })
    } catch (error) {
      this._interactionClose(source)
      throw error
    }
    if (!this._restoringPhysical) {
      this._lastRev = -1
      this._gpReady(source)
    }
    return source.api
  },

  _interactionAttached(source) {
    return this.ed.nodes.get(source.actor.id) === source.actorNode &&
      this.ed.nodes.get(source.view.id) === source.viewNode
  },

  _interactionEnabled(source) {
    return !!source && this._interactionAttached(source) && this._nodeEnabled(source.actor) && this._nodeEnabled(source.view)
  },

  _interactionClose(source, restoreWorld = false, preserveState = false) {
    if (this._interactions?.get(source.actor.id) !== source) return false
    this._interactions.delete(source.actor.id)
    source.rig?._vmTeardown({ restoreWorld, preserveState })
    source.touches.clear()
    source.triggerTouches.clear()
    return true
  },

  _closeInteractions(ids = null, restoreWorld = false) {
    for (const source of this._interactions?.values() || [])
      if (!ids || ids.has(source.actor.id) || ids.has(source.view.id)) this._interactionClose(source, restoreWorld)
    if (ids) for (const source of this._interactions?.values() || []) {
      for (const id of ids) {
        if (source.rig?.vm?.held.has(id)) source.rig._vmDrop(id, { discard: true })
        source.rig?.vm?.stash.delete(id)
      }
    }
  },

  _interactionRay(source) {
    source.viewNode.updateWorldMatrix(true, false)
    return {
      origin: new THREE.Vector3().setFromMatrixPosition(source.viewNode.matrixWorld).toArray(),
      dir: new THREE.Vector3(0, 0, -1).transformDirection(source.viewNode.matrixWorld).toArray(),
    }
  },

  _resetEventContact(id) {
    for (const source of this._interactions?.values() || []) source.touches.delete(id)
  },

  _rigForObject(id) {
    for (const { rig } of this._interactions?.values() || [])
      if (rig?.vm?.held.has(id) || rig?.vm?.stash.has(id)) return rig
    return null
  },

  _requireRig(ref) {
    const actor = this._find(ref)
    const source = actor && this._interactions?.get(actor.id)
    if (!source?.rig || !this._interactionEnabled(source)) throw new Error('La operación requiere un rig explícito y activo')
    return source.rig
  },

  _presentedInteraction() {
    if (this._cameraActive?.kind !== 'camera3d') return null
    for (const source of this._interactions?.values() || [])
      if (source.options.presentation && source.view.id === this._cameraActive.id && this._interactionEnabled(source)) return source
    return null
  },

  _interactionFrame(dt) {
    const presented = this._presentedInteraction()
    for (const source of this._interactions?.values() || []) {
      if (!this._interactionAttached(source)) { this._interactionClose(source, true); continue }
      if (!source.rig) continue
      source.rig._vmFrame(dt, source === presented)
      if (!this.paused && !this.ui.modalOpen) source.rig._thrownTick(dt)
    }
    this.vp.vmView = presented?.rig?.vm?.view ?? null
  },

  _interactionPress(source) {
    if (this._interactions?.get(source.actor.id) !== source || !this._interactionEnabled(source) ||
        this.paused || this.main || !this.control || this.ui.modalOpen || this.state.dialog || this.state.choices) return false
    if (this._reconcilePages() === false) return false
    source.actorNode.getWorldPosition(source.position)
    source.overlaps = new Set(this.phys?.overlaps(source.actor.id))
    const candidate = this._interactionCandidate(source)
    if (!candidate) return false
    if (candidate.obj.type === 'gameplayObject') return this._gpPickup(candidate.obj.id, source)
    this._startMain(candidate, source)
    return true
  },

  _interactionCandidate(source) {
    let nearest = null, distance = Infinity
    for (const event of this.events) {
      if (!this._canAction(event, source)) continue
      const point = event.node.getWorldPosition(new THREE.Vector3())
      const d = point.distanceTo(source.position)
      if (d < distance) { nearest = event; distance = d }
    }
    const gp = this._gpCandidate(source)
    return gp && gp.distance < distance ? gp.item : nearest
  },

  _interactionTick(dt) {
    for (const source of this._interactions?.values() || []) {
      if (!this._interactionEnabled(source)) continue
      source.actorNode.getWorldPosition(source.position)
      source.overlaps = new Set(this.phys?.overlaps(source.actor.id))
      this._triggers(source)
      this._lookTick(source)
      for (const event of this.events) {
        const page = event.props.pages[event.pageIdx]
        if (!page || event.held || event.stashed || !this._nodeEnabled(event.obj)) {
          source.touches.delete(event.id)
          continue
        }
        const previous = source.touches.get(event.id)
        const gaze = page.trigger === 'look' || page.gaze?.on
        const seeing = !gaze || (this.control && !this.main && this._gazeHit(event, page, source))
        const gazeT = gaze && seeing ? (previous?.gazeT ?? 0) + dt : 0
        const reached = seeing && (!gaze || gazeT >= (page.gaze?.hold || 0))
        const inside = reached && (page.trigger === 'look' || (page.trigger === 'touch' && this._zone(event, source, 0)))
        source.touches.set(event.id, { inside, gazeT })
        if (inside && !previous?.inside && !this.main) this._startMain(event, source)
      }
    }
  },
}
