import * as THREE from 'three'
import { layersOf, tagOf, layerIndex } from '../layers.js'

const arr = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v])
const DEG = Math.PI / 180
const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _f = new THREE.Vector3(), _e = new THREE.Vector3()
const INTERVAL_MIN = 0.02

export const senseMethods = {
  _senseReset() {
    for (const sensor of this._sensors || []) {
      sensor.dead = true
      sensor.recs.clear()
      for (const handlers of Object.values(sensor.handlers)) handlers.length = 0
    }
    this._sensors = []
  },

  /** game.sensor(opciones) → Sensor. */
  _senseCreate(opts = {}) {
    if (!opts || typeof opts !== 'object') throw new Error('game.sensor({ from, range, fov, … }): faltan las opciones')
    const self = this
    const from = opts.from ?? opts.node
    if (from == null) throw new Error('game.sensor: indica un nodo de origen en from')
    const resolve = ref => typeof ref?.is_valid === 'function' && !ref.is_valid() ? null : self._find(ref?.id ?? ref?.name ?? ref)
    const owner = resolve(from)
    if (!owner || !this.ed.nodes.has(owner.id)) throw new Error(`game.sensor: no existe el nodo «${from?.name ?? from}»`)
    const tg = opts.targets || {}
    if (Object.hasOwn(tg, 'player')) throw new Error('game.sensor: utiliza targets.nodes, targets.tags o targets.layers')
    const tl = this.project.tagLayers
    const layerIdx = arr(tg.layers).map((n) => (typeof n === 'number' ? n : layerIndex(tl, n)))
    if (layerIdx.some((i) => !(i >= 0 && i < 32))) throw new Error('game.sensor: una de las layers de targets no existe (Tags y Layers)')
    const tags = arr(tg.tags).map((t) => String(t).trim().toLowerCase())
    const named = new Set(arr(tg.nodes).map(ref => {
      const target = resolve(ref)
      if (!target) throw new Error(`game.sensor: objetivo no encontrado «${ref?.name ?? ref}»`)
      return target
    }))
    if (opts.eye != null && (!Array.isArray(opts.eye) || opts.eye.length !== 3 || !opts.eye.every(Number.isFinite)))
      throw new Error('game.sensor: eye debe ser [x, y, z]')
    const cfg = {
      range: Math.max(0.1, +opts.range || 15), fov: Math.min(360, Math.max(1, +opts.fov || 360)), hearRange: Math.max(0, +opts.hearRange || 0),
      los: opts.lineOfSight !== false, eye: opts.eye ? [...opts.eye] : [0, 1.5, 0], aim: Number.isFinite(+opts.targetHeight) ? +opts.targetHeight : 0.9,
      interval: Math.max(INTERVAL_MIN, Number.isFinite(+opts.interval) ? +opts.interval : 0.15), memory: Math.max(0, +opts.memory || 0),
    }
    const s = {
      enabled: opts.enabled !== false, cfg, t: Math.random() * cfg.interval, time: 0, recs: new Map(), handlers: { detected: [], lost: [], update: [] },
      want: { layerIdx, tags, named, any: !layerIdx.length && !tags.length && !named.size }, owner, dead: false,
    }
    const emit = (name, d) => { for (const fn of s.handlers[name]) { try { const r = fn(d); if (r && r.catch) r.catch((e) => self.game?.report?.(e, 'game.sensor · ' + name)) } catch (e) { self.game?.report?.(e, 'game.sensor · ' + name) } } }
    s.emit = emit
    const rec = (r) => ({ id: r.id, name: r.name, node: r.node, distance: r.dist, angle: r.angle, visible: r.visible, heard: r.heard, lastSeen: r.last, position: r.pos.slice() })
    const api = {
      get enabled() { return s.enabled }, set enabled(v) { s.enabled = !!v; if (!s.enabled) self._senseClear(s) },
      get range() { return cfg.range }, set range(v) { cfg.range = Math.max(0.1, +v || cfg.range) },
      get fov() { return cfg.fov }, set fov(v) { cfg.fov = Math.min(360, Math.max(1, +v || cfg.fov)) },
      get hearRange() { return cfg.hearRange }, set hearRange(v) { cfg.hearRange = Math.max(0, +v || 0) },
      get memory() { return cfg.memory }, set memory(v) { cfg.memory = Math.max(0, +v || 0) },
      /** Todo lo detectado ahora (visto, oído o recordado), de más cerca a más lejos. */
      get detections() { return [...s.recs.values()].map(rec).sort((a, b) => a.distance - b.distance) },
      get nearest() { return this.detections[0] ?? null },
      get count() { return s.recs.size },
      sees(who) {
        if (who == null) return [...s.recs.values()].some(r => r.visible)
        return s.recs.get(resolve(who)?.id)?.visible ?? false
      },
      /** ¿Lo detecta (visto, oído o recordado)? */
      detects(who) { return who == null ? s.recs.size > 0 : s.recs.has(resolve(who)?.id) },
      on(name, fn) {
        if (!s.handlers[name]) throw new Error('sensor.on: eventos válidos: detected, lost, update')
        s.handlers[name].push(fn)
        return () => { const i = s.handlers[name].indexOf(fn); if (i >= 0) s.handlers[name].splice(i, 1) }
      },
      /** Mira ya, sin esperar al siguiente pulso. */
      pulse() { if (!s.dead && s.enabled) self._sensePulse(s) },
      remove() {
        if (s.dead) return
        s.dead = true
        self._senseClear(s)
        for (const handlers of Object.values(s.handlers)) handlers.length = 0
        self._sensors = self._sensors.filter(sensor => sensor !== s)
      },
    }
    s.api = api
    this._sensors ??= []
    this._sensors.push(s)
    return api
  },

  /** Un fotograma: cada sensor mira cuando le toca su pulso. */
  _senseTick(dt) {
    const list = this._sensors
    if (!list?.length) return
    for (const s of list.slice()) {
      if (s.dead) continue
      if (this._find(s.owner.id) !== s.owner) { s.api.remove(); continue }
      if (!s.enabled) continue
      s.time += dt; s.t -= dt
      if (s.t <= 0) { s.t = s.cfg.interval; this._sensePulse(s) }
    }
  },

  _senseClear(s) {
    for (const r of [...s.recs.values()]) { s.recs.delete(r.id); s.emit('lost', this._senseRec(r)) }
  },
  _senseRec(r) { return { id: r.id, name: r.name, node: r.node, distance: r.dist, angle: r.angle, visible: r.visible, heard: r.heard, lastSeen: r.last, position: r.pos.slice() } },

  /** Dónde está el sensor y hacia dónde mira. */
  _senseOrigin(s) {
    if (this._find(s.owner.id) !== s.owner || !this._nodeEnabled(s.owner)) return null
    const node = this.ed.nodes.get(s.owner.id)
    if (!node) return null
    node.updateWorldMatrix(true, false)
    node.getWorldPosition(_p); node.getWorldQuaternion(_q)
    _e.set(s.cfg.eye[0], s.cfg.eye[1], s.cfg.eye[2]).applyQuaternion(_q).add(_p)
    _f.set(0, 0, -1).applyQuaternion(_q)
    return { o: _e.toArray(), f: _f.toArray() }
  },

  /** Candidatos: nodos que cumplen el filtro del sensor. */
  _senseCandidates(s) {
    const out = []
    const w = s.want
    for (const o of this.project.objects) {
      if (o === s.owner || !this._nodeEnabled(o)) continue
      const explicit = w.named.has(o)
      if (!explicit && ['event', 'spawn', 'camera', 'light'].includes(o.type)) continue
      if (!(explicit || w.any || w.tags.includes(tagOf(o).toLowerCase()) || w.layerIdx.some(i => layersOf(o).includes(i)))) continue
      const node = this.ed.nodes.get(o.id)
      if (!node || (!explicit && !node.visible)) continue
      node.getWorldPosition(_p)
      out.push({ id: o.id, name: o.name, pos: [_p.x, _p.y + s.cfg.aim, _p.z], node: null, obj: o })
    }
    return out
  },

  _sensePulse(s) {
    const org = this._senseOrigin(s)
    if (!org) { this._senseClear(s); return }
    const { o, f } = org, c = s.cfg, now = s.time
    const half = (c.fov / 2) * DEG
    const seen = new Set()
    for (const cand of this._senseCandidates(s)) {
      const dx = cand.pos[0] - o[0], dy = cand.pos[1] - o[1], dz = cand.pos[2] - o[2], dist = Math.hypot(dx, dy, dz)
      if (dist > Math.max(c.range, c.hearRange) || dist < 1e-4) continue
      const cos = (dx * f[0] + dy * f[1] + dz * f[2]) / (dist * Math.hypot(f[0], f[1], f[2]) || 1)
      const angle = Math.acos(Math.max(-1, Math.min(1, cos))) / DEG
      const heard = c.hearRange > 0 && dist <= c.hearRange
      let visible = dist <= c.range && (c.fov >= 360 || Math.acos(Math.max(-1, Math.min(1, cos))) <= half)
      if (visible && c.los) {
        const hit = this._raycast(o, [dx, dy, dz], dist, { ignore: [s.owner.id, cand.id] })
        if (hit && hit.distance < dist - 0.25) visible = false
      }
      if (!visible && !heard) continue
      seen.add(cand.id)
      let r = s.recs.get(cand.id)
      const isNew = !r
      if (isNew) { r = { id: cand.id, name: cand.name, node: this._nodeHandle(cand.id), last: now }; s.recs.set(cand.id, r) }
      Object.assign(r, { dist, angle, visible, heard: heard && !visible, pos: cand.pos })
      if (visible || heard) r.last = now
      if (isNew) s.emit('detected', this._senseRec(r))
    }
    // lo que ya no se ve ni se oye: se recuerda `memory` segundos y luego se pierde
    for (const r of [...s.recs.values()]) {
      if (seen.has(r.id)) continue
      r.visible = false; r.heard = false
      if (now - r.last > c.memory) { s.recs.delete(r.id); s.emit('lost', this._senseRec(r)) }
    }
    if (s.handlers.update.length) s.emit('update', s.api.detections)
  },
}
