// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Monta slots de representación y gestiona objetos sostenidos por un rig de escena.

import * as THREE from 'three'
import { DEG } from '../util.js'

const VM_LAYER = 4
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3()
const arr3 = (v, d) => (Array.isArray(v) && v.length >= 3 && v.every((n) => Number.isFinite(+n)) ? [+v[0], +v[1], +v[2]] : d)
const eul = (rot) => _e.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG, 'YXZ')

/** Pone un objeto (y todo lo que cuelga de él) en la capa del view model; devuelve cómo estaba para deshacerlo. */
function toVmLayer(root) {
  const saved = []
  root.traverse((o) => { saved.push([o, o.layers.mask]); o.layers.set(VM_LAYER) })
  return saved
}
const fromVmLayer = (saved) => { for (const [o, m] of saved) o.layers.mask = m }

export class ViewModel {
  constructor(play, binding) {
    this.play = play
    this.binding = binding
    this._vmSetup()
    this.api = this._vmApi()
  }

  _forward() {
    const view = this.binding.viewNode
    view.updateWorldMatrix(true, false)
    return new THREE.Vector3(0, 0, -1).transformDirection(view.matrixWorld)
  }

  _vmSetup() {
    const pm = this.play
    const scene = pm.vp.scene
    const root = new THREE.Group()
    root.name = 'ViewModel'
    const cam = new THREE.PerspectiveCamera(pm.cam.fov, 1, 0.01, 60)
    cam.layers.set(VM_LAYER)
    const view = { scene, camera: cam, active: false }
    this.vm = { root, cam, view, slots: new Map(), held: new Map(), stash: new Map(), visible: true, tweens: [] }
    this._thrown = []
    scene.add(root)
    root.visible = false
    this._vmBuildSlots()
    this._vmLights()
  }

  _vmTeardown({ restoreWorld = false, preserveState = false } = {}) {
    const pm = this.play
    const vm = this.vm
    if (!vm) return
    for (const f of this._thrown || []) f.resolve?.()
    this._thrown = []
    for (const h of [...vm.held.values()]) {
      this._vmDrop(h.id, restoreWorld ? { keepWorld: true, discard: preserveState } : { discard: true })
      h.tween?.r()
      pm.tweens = pm.tweens.filter(tween => tween !== h.tween)
      h.tween = null
      if (restoreWorld) { h.pendingSettle = true; this._vmSettle(h) }
    }
    if (restoreWorld) for (const s of vm.stash.values()) {
      // El inventario Database conserva su estado «stored»; los objetos
      // guardados manualmente vuelven al mundo al desmontar el rig.
      if (['stored', 'consumed'].includes(pm._gpRecord?.(s.id)?.state.status) ||
          pm.game?.state?.dbItems3D?.[s.id]?.status === 'consumed') continue
      s.node.visible = s.visible
      const under = (m) => { for (let n = m; n; n = n.parent) if (n === s.node) return true; return false }
      for (const m of s.coll.filter(under)) { m.layers.enable(3); if (!pm.colliders.includes(m)) pm.colliders.push(m) }
      pm.phys?.setNodeEnabled(s.node, true)
      if (s.inst) { s.inst.stashed = false; pm._eventPhysicsResume(s.inst) }
    }
    vm.root.removeFromParent()
    vm.root.traverse((o) => o.userData?.ownMaterial && o.material?.dispose?.())
    this.vm = null
    if (pm.vp.vmView === vm.view) pm.vp.vmView = null
  }

  /** Los slots se construyen a partir de la configuración del rig. */
  _vmBuildSlots() {
    const pm = this.play
    const vm = this.vm, cfg = this.binding.options
    for (const s of vm.slots.values()) { s.anchor.removeFromParent() }
    vm.slots.clear()
    vm.visible = cfg ? cfg.vmVisible !== false : true
    for (const def of cfg?.slots || []) {
      const anchor = new THREE.Group()
      anchor.name = 'Slot:' + def.id
      vm.root.add(anchor)
      const slot = { id: def.id, label: def.label, anchor, def: null, items: [] }
      vm.slots.set(def.id, slot)
      this._vmPlace(slot, def)
      if (def.model) {
        const tpl = pm.ed.models.get(def.model)
        if (tpl) { const m = tpl.clone(true); slot.def = m; anchor.add(m); toVmLayer(m); m.traverse((o) => { o.castShadow = o.receiveShadow = false }) }
      }
    }
  }

  _vmPlace(slot, d) {
    slot.anchor.position.set(d.pos[0], d.pos[1], d.pos[2])
    slot.anchor.quaternion.setFromEuler(eul(d.rot))
    slot.anchor.scale.setScalar(d.scale)
  }

  /** Las luces de la escena también alumbran la capa del view model (el resto de la geometría no se dibuja dos veces). */
  _vmLights() {
    if (!this.vm) return
    const pm = this.play
    pm.vp.scene.traverse((o) => { if (o.isLight) o.layers.enable(VM_LAYER) })
  }

  /** Cada fotograma, DESPUÉS de colocar la cámara: el view model la sigue. */
  _vmFrame(dt, presented) {
    const pm = this.play
    const vm = this.vm
    if (!vm) return
    const cam = pm.cam
    const { viewNode } = this.binding
    if (presented) { vm.root.position.copy(cam.position); vm.root.quaternion.copy(cam.quaternion) }
    else { viewNode.getWorldPosition(vm.root.position); viewNode.getWorldQuaternion(vm.root.quaternion) }
    vm.root.visible = vm.visible && presented
    vm.root.updateMatrixWorld(true)
    // Si se consume el último objeto desde el menú, su modelo tampoco debe quedarse flotando en la mano.
    for (const id of [...vm.held.keys()]) {
      const gp = pm._gpRecord?.(id)
      if (gp?.state.status === 'hand' && gp.state.inventory && gp.info?.kind === 'items'
        && !pm.game.party.has('items', gp.info.record.id)) {
        this.viewModelStash({ target: id })
        gp.state.status = 'consumed'
        gp.node.visible = false
        pm.game.rev++
        continue
      }
      const entry = pm.game?.state?.dbItems3D?.[id]
      if (entry?.status === 'hand' && !pm.game.party.has('items', entry.itemId)) {
        this.viewModelStash({ target: id })
        entry.status = 'consumed'
        pm.game.rev++
      }
    }
    const c = vm.cam
    if (c.fov !== cam.fov || c.aspect !== cam.aspect) { c.fov = cam.fov; c.aspect = cam.aspect; c.updateProjectionMatrix() }
    c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); c.updateMatrixWorld(true)
    for (const [id, h] of vm.held) if (h.sensors) pm.phys?.syncSensors(h.node)
    let any = false
    for (const s of vm.slots.values()) if (s.def || s.items.length) { any = true; break }
    vm.view.active = any && vm.root.visible
  }

  // =================== utilidades ===================
  _vmSlot(key) {
    const vm = this.vm
    if (!vm) throw new Error('El view model solo existe mientras se juega')
    const slots = this.binding.options.slots
    const k = key === undefined || key === null || key === '' ? (slots.some((x) => x.id === 'right') ? 'right' : slots[0]?.id) : key
    const slot = vm.slots.get(k)
    if (!slot) {
      const names = [...vm.slots.keys()].join(', ') || '(ninguno: configura slots en el rig)'
      throw new Error(`El slot «${key}» no existe. Slots: ${names}`)
    }
    return slot
  }

  /** Nodo (objeto del proyecto) al que se refiere un comando o script: nombre, id, handle de game.node()/game.event(). */
  _vmTarget(target, eventId) {
    const pm = this.play
    const ref = target && typeof target === 'object' ? target.id ?? target.name : target
    const key = ref === undefined || ref === null || ref === '' ? eventId : ref
    if (key === undefined || key === null || key === '') throw new Error('Indica qué mover al view model (un nodo o un evento), o ejecútalo desde un evento')
    const o = pm._find(key)
    const node = o && pm.ed.nodes.get(o.id)
    if (!o || !node) throw new Error(`No existe el nodo «${key}»`)
    return { obj: o, node }
  }

  /** Cancela lo que mueva ese nodo (tweens de Mover nodo, rutas de movimiento) para que no pelee con el slot. */
  _vmFreeze(o, node) {
    const pm = this.play
    for (const t of pm.tweens.filter((m) => m.node === node)) t.r()
    pm.tweens = pm.tweens.filter((m) => m.node !== node)
    if (o.type === 'event') pm.routeStop?.('node', o.id, o.id)
  }

  // =================== mover al view model / soltar ===================
  _vmNative(name, h) {
    const g = this.play.game
    if (!g || !h) return
    const data = { objectId: h.id, objectName: h.obj.name, slot: h.slot }
    if (h.inst) data.eventId = h.inst.id
    if (this.binding.options.actorId) data.actorId = this.binding.options.actorId
    data.sourceId = this.binding.actor.id
    g._nativeSignal(name, data)
  }
  /**
   * Cuelga un nodo de un slot. `pos`/`rot`/`scale` = ajuste respecto al slot (por defecto, justo en el anclaje).
   * Devuelve una promesa que termina cuando acaba la transición (`seconds`).
   */
  viewModelAttach({ target, eventId, slot, pos, rot, scale, seconds, emit = true } = {}) {
    const pm = this.play
    const sl = this._vmSlot(slot)
    const { obj, node } = this._vmTarget(target, eventId)
    const vm = this.vm
    if (node.getObjectById(this.binding.actorNode.id) || node.getObjectById(this.binding.viewNode.id))
      throw new Error('Un rig no puede sostener su propio origen')
    const owner = pm._rigForObject(obj.id)
    if (owner && (owner !== this || owner.vm.stash.has(obj.id)))
      throw new Error('El nodo ya está asignado a un rig o guardado')
    this._vmFreeze(obj, node)
    let h = vm.held.get(obj.id)
    const wasHeld = !!h
    if (h) { // ya estaba en otro slot: pasa al nuevo sin perder cómo estaba en el mundo
      const prev = vm.slots.get(h.slot)
      if (prev) prev.items = prev.items.filter((i) => i !== h)
    } else {
      const inst = pm.events.find((e) => e.id === obj.id) || null
      if (inst) pm._eventPhysicsStop(inst)
      h = {
        id: obj.id, obj, node, inst, slot: sl.id,
        parent: node.parent, scale: node.scale.clone(), // en el mundo la raíz del nodo vale 1: el tamaño real está en su `visual`
        coll: pm.colliders.filter((m) => { for (let v = m; v; v = v.parent) if (v === node) return true; return false }),
        sensors: !!pm.phys?.hasSensors(node),
        layers: toVmLayer(node), tween: null, shadow: [],
      }
      node.traverse((m) => { if (m.isMesh) { h.shadow.push([m, m.castShadow]); m.castShadow = false } }) // el view model no proyecta sombras
      // sin choque con el jugador mientras está en la mano; las zonas de evento/trigger siguen al nodo (syncSensors en _vmFrame)
      for (const m of h.coll) { m.layers.disable(3); const i = pm.colliders.indexOf(m); if (i >= 0) pm.colliders.splice(i, 1) }
      pm.phys?.setNodeEnabled(node, false)
      if (inst) { inst.held = true; inst.inside = false; inst.gazeT = 0 }
      vm.held.set(obj.id, h)
    }
    h.slot = sl.id
    sl.items.push(h)
    sl.anchor.attach(node) // conserva dónde está en el mundo: la transición parte de ahí
    const toPos = arr3(pos, [0, 0, 0]), toQuat = new THREE.Quaternion().setFromEuler(eul(arr3(rot, [0, 0, 0])))
    const toScale = h.scale.clone().multiplyScalar(Number.isFinite(+scale) && +scale > 0 ? +scale : 1)
    return this._vmGlide(h, new THREE.Vector3(...toPos), toQuat, toScale, seconds ?? 0.25).then(() => {
      if (emit && !wasHeld && vm.held.get(obj.id) === h) this._vmNative('object.grabbed', h)
    })
  }

  _vmGlide(h, pos, quat, scale, seconds) {
    const pm = this.play
    const node = h.node
    h.tween?.r()
    pm.tweens = pm.tweens.filter((m) => m !== h.tween)
    if (!(seconds > 0)) {
      node.position.copy(pos); node.quaternion.copy(quat); node.scale.copy(scale)
      node.updateMatrixWorld(true)
      h.tween = null
      return Promise.resolve()
    }
    const p0 = node.position.clone(), q0 = node.quaternion.clone(), s0 = node.scale.clone()
    return new Promise((resolve) => {
      const tw = { node, t: 0, dur: seconds, r: resolve, fn: (k) => {
        const e = k * k * (3 - 2 * k)
        node.position.lerpVectors(p0, pos, e); node.quaternion.slerpQuaternions(q0, quat, e); node.scale.lerpVectors(s0, scale, e)
      } }
      h.tween = tw
      pm.tweens.push(tw)
    })
  }

  /** Posición segura delante de la cámara. Si hay una pared encima, no sacamos el objeto de la mano. */
  _vmFlightOrigin(obj, node, direction) {
    const pm = this.play
    const size = new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3())
    const radius = Math.min(0.65, Math.max(0.15, size.length() * 0.25))
    const distance = Math.max(0.85, this.binding.options.radius + radius + 0.25)
    const origin = this.binding.viewNode.getWorldPosition(new THREE.Vector3())
    const hit = pm._raycast?.(origin.toArray(), direction.toArray(), distance + radius, { ignore: [obj.id, this.binding.actor.id] })
    if (hit && hit.distance < distance + radius) return null
    return origin.addScaledVector(direction, distance)
  }

  /**
   * Saca un nodo del view model y lo devuelve al mundo. `at` = [x, y, z] del mundo; sin `at`, cae delante del jugador, en el suelo.
   * Con `upright` (por defecto) queda derecho, mirando hacia donde miraba el jugador.
   */
  viewModelRelease({ target, eventId, at, seconds, upright } = {}) {
    const pm = this.play
    const vm = this.vm
    if (!vm) throw new Error('El view model solo existe mientras se juega')
    const { obj, node } = this._vmTarget(target, eventId)
    const h = vm.held.get(obj.id)
    if (!h) return Promise.resolve() // no estaba en el view model: nada que soltar
    h.tween?.r()
    pm.tweens = pm.tweens.filter((m) => m !== h.tween)
    const dest = at ? arr3(at, null) : null
    if (at && !dest) throw new Error('«at» debe ser [x, y, z]')
    if (pm._gpRecord?.(obj.id)) {
      // El Gameplay Object cae con Jolt. No hay tween ni traslado artificial hasta el suelo.
      if (!pm.phys) return Promise.resolve(false)
      const start = dest ? new THREE.Vector3(...dest) : this._vmFlightOrigin(obj, node, this._forward())
      if (!start) return Promise.resolve(false)
      this._vmDrop(h.id, { keepWorld: true })
      node.position.copy(node.parent.worldToLocal(start))
      node.updateMatrixWorld(true)
      this._vmSettle(h)
      if (!pm._gpBody?.(obj.id)) return Promise.resolve(false)
      this._vmNative('object.dropped', h)
      pm.game?.emit('drop', { node: obj.name, slot: h.slot, thrown: false })
      return Promise.resolve(true)
    }
    let to = dest
    if (!to) {
      const origin = this.binding.viewNode.getWorldPosition(new THREE.Vector3())
      const forward = this._forward().setY(0).normalize()
      const x = origin.x + forward.x * 0.9, z = origin.z + forward.z * 0.9
      const hit = pm._raycast([x, origin.y, z], [0, -1, 0], 10, { ignore: [this.binding.actor.id, obj.id] })
      const g = hit ? hit.point[1] : pm.ed.groundAt(x, z)
      to = [x, Number.isFinite(g) ? g : origin.y, z]
    }
    // de vuelta al mundo conservando la pose actual; lo que sigue es una transición hasta el destino
    this._vmDrop(h.id, { keepWorld: true })
    this._vmNative('object.dropped', h)
    pm.game?.emit('drop', { node: obj.name, slot: h.slot, thrown: false })
    const keepUpright = upright !== false
    const forward = this._forward()
    const yaw = Math.atan2(-forward.x, -forward.z)
    const w = new THREE.Quaternion()
    node.getWorldQuaternion(w)
    const toQuatW = keepUpright ? new THREE.Quaternion().setFromEuler(_e.set(0, yaw, 0, 'YXZ')) : w
    const parent = node.parent
    parent.updateMatrixWorld(true)
    const pq = new THREE.Quaternion(); parent.getWorldQuaternion(pq)
    const lq = pq.invert().multiply(toQuatW)
    let lp = parent.worldToLocal(_v.set(to[0], to[1], to[2]).clone())
    if (!dest) { // soltado en el suelo: se apoya por su base (un cubo con el origen en el centro no queda medio hundido)
      const p0 = node.position.clone(), q0 = node.quaternion.clone()
      node.position.copy(lp); node.quaternion.copy(lq); node.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(node)
      node.position.copy(p0); node.quaternion.copy(q0); node.updateMatrixWorld(true)
      const lift = to[1] - box.min.y
      if (Number.isFinite(lift) && lift > 0 && lift < 5) lp = parent.worldToLocal(_v.set(to[0], to[1] + lift, to[2]).clone())
    }
    const finish = () => {
      node.position.copy(lp); node.quaternion.copy(lq); node.updateMatrixWorld(true)
      this._vmSettle(h)
    }
    const dur = seconds ?? 0.35
    if (!(dur > 0)) { finish(); return Promise.resolve() }
    return new Promise((resolve) => {
      const p0 = node.position.clone(), q0 = node.quaternion.clone()
      const tw = { node, t: 0, dur, r: () => { if (h.tween === tw) { h.tween = null; finish() } resolve() }, fn: (k) => {
        const e = k * k * (3 - 2 * k)
        node.position.lerpVectors(p0, lp, e); node.quaternion.slerpQuaternions(q0, lq, e)
      } }
      h.tween = tw
      pm.tweens.push(tw)
    })
  }

  /** Saca el nodo del slot, lo devuelve a su padre del mundo y le restituye capas y tamaño. */
  _vmDrop(id, { keepWorld = false, discard = false } = {}) {
    const pm = this.play
    const vm = this.vm, h = vm.held.get(id)
    if (!h) return
    vm.held.delete(id)
    const sl = vm.slots.get(h.slot)
    if (sl) sl.items = sl.items.filter((i) => i !== h)
    fromVmLayer(h.layers)
    const parent = h.parent || pm.vp.scene
    if (keepWorld) parent.attach(h.node); else parent.add(h.node)
    h.node.scale.copy(h.scale)
    for (const [m, c] of h.shadow) m.castShadow = c
    if (discard) { if (h.inst) h.inst.held = false; return }
    // El Gameplay Object maneja su inventario al soltar; no lo hace la página de un evento.
    pm._gpDrop?.(id)
    // Si el objeto venía de Database, soltarlo también lo saca del inventario.
    const entry = pm.game?.state?.dbItems3D?.[id]
    if (entry?.status === 'hand') {
      pm.game.party.gain('items', entry.itemId, -1)
      entry.status = 'world'
      pm.game.rev++
    }
    h.node.updateMatrixWorld(true)
    if (h.inst) h.inst.held = false
    h.released = true
    h.pendingSettle = true
  }

  /** Al llegar al suelo: otra vez colisiones, zonas y sensores en su sitio nuevo. */
  _vmSettle(h) {
    const pm = this.play
    if (!h.pendingSettle) return
    h.pendingSettle = false
    const node = h.node
    node.updateMatrixWorld(true)
    const under = (m) => { for (let v = m; v; v = v.parent) if (v === node) return true; return false }
    h.coll = h.coll.filter(under) // páginas anteriores del evento ya no existen
    for (const m of h.coll) { m.layers.enable(3); if (!pm.colliders.includes(m)) pm.colliders.push(m) }
    pm.phys?.syncNode(node)
    pm.phys?.setNodeEnabled(node, true)
    pm._gpSettle?.(h.id)
    if (h.inst) {
      pm._eventPhysicsResume(h.inst)
      pm._resetEventContact(h.inst.id)
    }
    pm.vp.requestRender()
  }

  /** Un evento en la mano cambia de página: el gráfico nuevo también se dibuja en la capa del view model y no choca. */
  _vmAdopt(inst, gfx) {
    const pm = this.play
    const h = this.vm?.held.get(inst.id)
    if (!h) return
    h.layers.push(...toVmLayer(gfx))
    gfx.traverse((m) => { if (m.isMesh) { h.shadow.push([m, m.castShadow]); m.castShadow = false } })
    for (const m of [...pm.colliders]) {
      let under = false
      for (let v = m; v; v = v.parent) if (v === gfx) { under = true; break }
      if (under) { h.coll.push(m); pm.colliders.splice(pm.colliders.indexOf(m), 1) }
    }
    pm.phys?.setNodeEnabled(inst.node, false)
  }

  /** Suelta todo lo que haya en un slot (o en todos). */
  viewModelClear(slot) {
    const vm = this.vm
    if (!vm) return Promise.resolve()
    const list = slot === undefined || slot === null || slot === '' ? [...vm.held.values()] : [...this._vmSlot(slot).items]
    return Promise.all(list.map((h) => this.viewModelRelease({ target: h.id })))
  }

  /** interaction.viewModel */
  /** ¿Qué hay en las manos? Condición «En la mano» y interaction.viewModel.isHeld/isEmpty. */
  viewModelHeld({ what = 'node', node, slot } = {}, eventId) {
    const vm = this.vm
    if (!vm) return what === 'slotEmpty' || what === 'none'
    const items = (key) => { const s = vm.slots.get(key); return s ? s.items.length : 0 }
    switch (what) {
      case 'slotFull': return items(slot || 'right') > 0
      case 'slotEmpty': return items(slot || 'right') === 0
      case 'any': return vm.held.size > 0
      case 'none': return vm.held.size === 0
      default: { try { const { obj } = this._vmTarget(node || undefined, eventId); const h = vm.held.get(obj.id); return !!h && (!slot || h.slot === slot) } catch { return false } }
    }
  }

  _vmApi() {
    const self = this, pm = this.play, session = this.play._referenceSession
    const slotHandle = (s) => Object.defineProperties({
      get id() { return s.id }, get label() { return s.label },
      get object3D() {
        if (!pm.on || pm._referenceSession !== session || self.vm?.slots.get(s.id) !== s) throw new Error('Referencia de slot inválida')
        return pm.ed.resources?.exposeScriptTree(s.anchor) ?? s.anchor
      },
      get position() { return s.anchor.position.toArray() }, set position(v) { const a = arr3(v, null); if (a) s.anchor.position.set(...a) },
      get rotation() { const e = new THREE.Euler().setFromQuaternion(s.anchor.quaternion, 'YXZ'); return [e.x / DEG, e.y / DEG, e.z / DEG] },
      set rotation(v) { const a = arr3(v, null); if (a) s.anchor.quaternion.setFromEuler(eul(a)) },
      get scale() { return s.anchor.scale.x }, set scale(v) { if (+v > 0) s.anchor.scale.setScalar(+v) },
      get items() { return s.items.map((h) => h.id) },
      /** slot.attach(objetivo?, { pos, rot, scale, seconds }) → Promise */
      attach: (target, opts = {}) => self.viewModelAttach({ ...opts, target, slot: s.id, eventId: pm.main?.ctx?.sourceId === self.binding.actor.id ? pm.main.ctx.eventId : undefined }),
      clear: () => self.viewModelClear(s.id),
    }, Object.getOwnPropertyDescriptors(pm._animMethodsFor({ slotId: s.id, rig: self.binding.actor.id })))
    return {
      get visible() { return self.vm ? self.vm.visible : false }, set visible(v) { if (self.vm) { self.vm.visible = !!v; pm.vp.requestRender() } },
      get slots() { return self.vm ? [...self.vm.slots.keys()] : [] },
      slot: (key) => slotHandle(self._vmSlot(key)),
      /** attach(objetivo?, { slot, pos, rot, scale, seconds }) — sin objetivo, el evento en curso */
      attach: (target, opts = {}) => self.viewModelAttach({ ...opts, target, eventId: pm.main?.ctx?.sourceId === self.binding.actor.id ? pm.main.ctx.eventId : undefined }),
      release: (target, opts = {}) => self.viewModelRelease({ ...opts, target, eventId: pm.main?.ctx?.sourceId === self.binding.actor.id ? pm.main.ctx.eventId : undefined }),
      /** throw(objetivo?, { speed (m/s), up }) — lo lanza hacia donde miras; la promesa se resuelve al detenerse. */
      throw: (target, opts = {}) => self.viewModelThrow({ ...opts, target, eventId: pm.main?.ctx?.sourceId === self.binding.actor.id ? pm.main.ctx.eventId : undefined }),
      /** Los scripts anteriores pueden leer esto, pero ya no hay carga por pulsación mantenida. */
      /** ¿Está activo soltar/tirar con la acción «drop»? */
      get dropEnabled() { return self.binding.options.dropEnabled },
      set dropEnabled(v) { self.binding.options.dropEnabled = !!v },
      clear: (slot) => self.viewModelClear(slot),
      /** stash(objetivo?, { slot }) — lo quita de la mano (o del mundo) y lo esconde; devuelve { id, name } para guardarlo en una variable. Sin objetivo: lo que haya en el slot (derecha por defecto). */
      stash: (target, opts = {}) => self.viewModelStash({ ...opts, target }),
      /** unstash(valor, { to: 'hand' | 'world', slot, at, pos, rot, scale, seconds }) → Promise<boolean> */
      unstash: (target, opts = {}) => self.viewModelUnstash({ ...opts, target }),
      isStashed: (target) => { try { return !!self.vm?.stash.has(self._vmTarget(target, undefined).obj.id) } catch { return false } },
      get stashed() { return self.viewModelStashed() },
      isHeld: (target, slot) => self.viewModelHeld({ what: 'node', node: target, slot }, pm.main?.ctx?.eventId),
      /** ¿Está vacío el slot (o, sin slot, todo el view model)? */
      isEmpty: (slot) => self.viewModelHeld({ what: slot ? 'slotEmpty' : 'none', slot }, pm.main?.ctx?.eventId),
      /** Qué hay en un slot: [{ id, name }] */
      heldIn: (slot) => (self.vm ? [...self.vm.held.values()].filter((h) => h.slot === slot).map((h) => ({ id: h.id, name: h.obj.name })) : []),
      get held() { return self.vm ? [...self.vm.held.values()].map((h) => ({ id: h.id, name: h.obj.name, slot: h.slot })) : [] },
    }
  }

  // =================== guardar objetos (stash) ===================
  /**
   * Quita un nodo del mundo y de las manos sin destruirlo: queda oculto, sin colisiones ni disparadores, esperando a que
   * `viewModelUnstash` lo devuelva. Sin objetivo, guarda lo último que haya en el slot (por defecto la mano derecha).
   * Devuelve `{ id, name }` (un valor que cabe en una variable y vale como NodeLike) o `null` si no había nada.
   */
  viewModelStash({ target, slot } = {}) {
    const pm = this.play
    const vm = this.vm
    if (!vm) throw new Error('Guardar objetos solo funciona mientras se juega')
    const has = target !== undefined && target !== null && target !== ''
    let obj, node, h
    if (has) { ({ obj, node } = this._vmTarget(target)); h = vm.held.get(obj.id) }
    else {
      h = this._vmSlot(slot || 'right').items.at(-1)
      if (!h) return null
      ;({ obj, node } = h)
    }
    const ref = { id: obj.id, name: obj.name }
    if (vm.stash.has(obj.id)) return ref
    const owner = pm._rigForObject(obj.id)
    if (owner && owner !== this) throw new Error('El nodo pertenece a otro rig')
    this._vmFreeze(obj, node)
    const inst = pm.events.find((e) => e.id === obj.id) || null
    if (inst) pm._eventPhysicsStop(inst)
    let coll
    if (h) { coll = h.coll; this._vmDrop(obj.id, { discard: true }) } // en la mano ya no choca ni proyecta sombras; se conserva lo que había que restituir
    else {
      coll = pm.colliders.filter((m) => { for (let v = m; v; v = v.parent) if (v === node) return true; return false })
      for (const m of coll) { m.layers.disable(3); const i = pm.colliders.indexOf(m); if (i >= 0) pm.colliders.splice(i, 1) }
      pm.phys?.setNodeEnabled(node, false)
    }
    vm.stash.set(obj.id, { id: obj.id, obj, node, inst, coll, visible: node.visible })
    node.visible = false
    if (inst) { inst.stashed = true; inst.inside = false; inst.gazeT = 0; inst.par?.cancel() }
    pm.vp.requestRender()
    return ref
  }

  /** Nodos guardados ahora: [{ id, name }]. */
  viewModelStashed() { return this.vm ? [...this.vm.stash.values()].map((s) => ({ id: s.id, name: s.obj.name })) : [] }

  /**
   * Devuelve un nodo guardado: `to` = 'hand' (a un slot; instantáneo salvo `seconds`) o 'world' (en `at` o delante del jugador).
   * La promesa vale `false` si ese nodo no estaba guardado (por ejemplo, una variable vacía).
   */
  async viewModelUnstash({ target, to = 'hand', slot, at, pos, rot, scale, seconds, upright } = {}) {
    const pm = this.play
    const vm = this.vm
    if (!vm) throw new Error('Guardar objetos solo funciona mientras se juega')
    if (target === undefined || target === null || target === '' || target === 0) return false
    let obj
    try { ({ obj } = this._vmTarget(target)) } catch { return false }
    const s = vm.stash.get(obj.id)
    if (!s) return false
    vm.stash.delete(obj.id)
    s.node.visible = s.visible
    // Tras un cambio de página no devolvemos colliders del gráfico que ya se retiró.
    const under = (m) => { for (let n = m; n; n = n.parent) if (n === s.node) return true; return false }
    s.coll = s.coll.filter(under)
    if (s.inst?.gfx && ['static', 'kinematic'].includes(s.inst.physicsProfile?.type) && !s.inst.gfxColl.length) {
      pm._addColliders(s.inst.gfx, s.inst.gfxColl)
      for (const m of s.inst.gfxColl) { if (!pm.colliders.includes(m)) pm.colliders.push(m); s.coll.push(m) }
      if (s.inst.physicsProfile.type === 'kinematic') pm.phys?.makeKinematic(s.inst.gfx)
    }
    for (const m of s.coll) { m.layers.enable(3); if (!pm.colliders.includes(m)) pm.colliders.push(m) }
    pm.phys?.setNodeEnabled(s.node, true)
    if (s.inst) s.inst.stashed = false
    const inHand = to !== 'world'
    await this.viewModelAttach({ target: obj.id, slot: slot || 'right', pos, rot, scale, seconds: inHand ? seconds ?? 0 : 0 })
    if (!inHand) await this.viewModelRelease({ target: obj.id, at, upright })
    return true
  }

  /** Un evento guardado cambia de página: el gráfico nuevo tampoco choca hasta que vuelva. */
  _vmStashAdopt(inst, gfx) {
    const pm = this.play
    const st = this.vm?.stash.get(inst.id)
    if (!st) return
    for (const m of [...pm.colliders]) {
      let under = false
      for (let v = m; v; v = v.parent) if (v === gfx) { under = true; break }
      if (under) { m.layers.disable(3); st.coll.push(m); pm.colliders.splice(pm.colliders.indexOf(m), 1) }
    }
    pm.phys?.setNodeEnabled(inst.node, false)
  }

  /** El objeto que realmente se va a soltar o lanzar. Se prioriza la mano derecha. */
  _dropHeld() {
    const cfg = this.binding.options
    if (!this.vm || cfg?.dropEnabled === false || !this.vm.held.size) return null
    const right = this.vm.slots.get('right')
    return (right?.items.at(-1)) || [...this.vm.held.values()].at(-1) || null
  }

  /**
   * Tira un nodo de la mano: sale de la cámara hacia donde miras con `speed` (m/s), gira, rebota en lo que choque y se queda en el suelo.
   * La promesa se resuelve cuando se detiene.
   */
  viewModelThrow({ target, eventId, speed = 8, up = 0.12 } = {}) {
    const pm = this.play
    const vm = this.vm
    if (!vm) throw new Error('El view model solo existe mientras se juega')
    const { obj, node } = this._vmTarget(target, eventId)
    const h = vm.held.get(obj.id)
    if (!h) return Promise.resolve()
    const profile = h.inst?.physicsProfile || pm._gpProfile?.(obj)
    if (h.inst && !h.inst.gfx) return Promise.resolve(false)
    // Gameplay Object utiliza Dynamic temporal, sin importar el perfil original de Database.
    if (profile && profile.type !== 'dynamic' && !pm._gpRecord?.(obj.id)) return Promise.resolve(false)
    if (profile?.type === 'dynamic' || pm._gpRecord?.(obj.id)) {
      if (!pm.phys) return Promise.resolve(false)
      const dir = this._forward(); dir.y += up; dir.normalize()
      const gp = pm._gpRecord?.(obj.id)
      const start = gp ? this._vmFlightOrigin(obj, node, dir) : node.getWorldPosition(new THREE.Vector3()).addScaledVector(dir, 0.5)
      if (gp && !start) return Promise.resolve(false)
      h.tween?.r(); pm.tweens = pm.tweens.filter((m) => m !== h.tween)
      this._vmDrop(h.id, { keepWorld: true })
      // El impulso empieza delante de la cápsula, no en el centro del cuerpo del jugador.
      const wp = start
      node.parent.updateMatrixWorld(true)
      node.position.copy(node.parent.worldToLocal(wp)); node.updateMatrixWorld(true)
      this._vmSettle(h)
      const body = h.inst?.physicsBody || pm._gpBody?.(obj.id)
      if (!body) return Promise.resolve(false)
      const v = Math.max(0.1, +speed || 8)
      body.push(dir.multiplyScalar(v * body.mass).toArray())
      this._vmNative('object.thrown', h)
      pm.game?.emit('drop', { node: obj.name, slot: h.slot, thrown: true, force: +v.toFixed(2) })
      return Promise.resolve(true)
    }
    h.tween?.r(); pm.tweens = pm.tweens.filter((m) => m !== h.tween)
    this._vmDrop(h.id, { keepWorld: true })
    const dir = this._forward(); dir.y += up; dir.normalize()
    const box = new THREE.Box3().setFromObject(node), size = box.getSize(new THREE.Vector3())
    const radius = Math.max(0.05, Math.min(0.6, Math.max(size.x, size.y, size.z) * 0.35))
    const wp = new THREE.Vector3(); node.getWorldPosition(wp)
    const v = Math.max(0.1, +speed || 8)
    const axis = new THREE.Vector3(dir.z, 0, -dir.x).normalize() // gira «hacia delante»
    if (!Number.isFinite(axis.x)) axis.set(1, 0, 0)
    const f = { h, node, vel: dir.multiplyScalar(v), speed: v, pos: wp, radius, axis, spin: 2 + v * 0.5, age: 0, bounces: 0, resolve: null, ground: null }
    const p = new Promise((r) => { f.resolve = r })
    this._thrown.push(f)
    this._vmNative('object.thrown', h)
    pm.game?.emit('drop', { node: obj.name, slot: h.slot, thrown: true, force: +v.toFixed(2) })
    return p
  }

  /** Vuelo de los objetos tirados (balística simple con rebote; sin cuerpos dinámicos de Jolt). */
  _thrownTick(dt) {
    const pm = this.play
    const list = this._thrown
    if (!list?.length) return
    const g = Math.max(4, this.binding.options.gravity * 0.8)
    for (const f of [...list]) {
      let left = Math.min(dt, 0.1)
      while (left > 0 && !f.done) {
        const s = Math.min(left, 1 / 90); left -= s
        f.age += s
        f.vel.y -= g * s
        const len = f.vel.length() * s
        let hit = null
        if (len > 1e-6) { const d = f.vel.clone().normalize(); try { hit = pm._raycast(f.pos.toArray(), d.toArray(), len + f.radius, { ignore: [f.h.id] }) } catch { hit = null } }
        if (hit && hit.distance <= len + f.radius) {
          const n = hit.normal ? new THREE.Vector3(...hit.normal).normalize() : new THREE.Vector3(0, 1, 0)
          if (n.dot(f.vel) > 0) n.negate()
          f.pos.set(...hit.point).addScaledVector(n, f.radius)
          const vn = f.vel.dot(n)
          f.vel.addScaledVector(n, -(1.4) * vn) // rebote con pérdida (e = 0,4)
          const tang = f.vel.clone().addScaledVector(n, -f.vel.dot(n)); f.vel.addScaledVector(tang, -0.25)
          f.spin *= 0.55; f.bounces++
          f.ground = n.y > 0.5 ? hit.point[1] : f.ground
          if (n.y > 0.5 && f.vel.length() < 1.2) { f.done = true; break }
        } else f.pos.addScaledVector(f.vel, s)
        if (f.age > 10) f.done = true
      }
      // pose en el nodo (el padre puede no ser la escena)
      const parent = f.node.parent
      if (parent) { parent.updateMatrixWorld(true); f.node.position.copy(parent.worldToLocal(f.pos.clone())) }
      if (!f.done && f.spin > 0.2) f.node.rotateOnWorldAxis(f.axis, f.spin * dt)
      f.node.updateMatrixWorld(true)
      pm.phys?.syncNode(f.node)
      if (f.done) this._thrownLand(f)
    }
    pm.vp.requestRender()
  }

  _thrownLand(f) {
    const pm = this.play
    this._thrown = this._thrown.filter((x) => x !== f)
    const node = f.node
    // se apoya por su base sobre el suelo bajo él
    node.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(node)
    const base = f.ground ?? (() => { const r = pm._raycast([f.pos.x, f.pos.y + 0.2, f.pos.z], [0, -1, 0], 50); return r ? r.point[1] : pm.ed.groundAt(f.pos.x, f.pos.z) })()
    if (Number.isFinite(base)) {
      const dy = base - box.min.y
      if (Math.abs(dy) < 3) { const parent = node.parent; const wp = new THREE.Vector3(); node.getWorldPosition(wp); wp.y += dy; node.position.copy(parent ? parent.worldToLocal(wp) : wp) }
    }
    node.updateMatrixWorld(true)
    this._vmSettle(f.h)
    pm.game?.emit('drop', { node: f.h.obj.name, slot: f.h.slot, thrown: true, landed: true, bounces: f.bounces })
    f.resolve?.()
  }
}
