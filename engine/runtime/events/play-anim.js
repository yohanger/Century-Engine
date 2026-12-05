// Animaciones en el modo Jugar y el juego exportado (core/anim/): clips de claves sobre un nodo, sus hijos o un slot del view model.
//  · game.node("Vaso").playAnimation("Beber", { loop, speed, fade, from, additive }) → manejador { done, stop(), pause(), seek()… }
//  · interaction.viewModel.slot("right").playAnimation("Beber")  ·  game.animation.play(nodo, clip) / stop(nodo?, clip?) / list()
//  · comandos «Reproducir animación» / «Detener animación»; los eventos del clip lanzan comandos y game.on("animationEvent").
import * as THREE from 'three'
import { AnimRunner } from '../anim/eval.js'
import { assertHostLightAnimationEdit } from '../../integrations/radiance/light-snapshot.js'
import { findClip, PROPS, nodeAnimationProperty } from '../anim/model.js'
import { DEG } from '../util.js'
import { ModelRunner, findModelClip, describeClips, resetPose } from '../anim/modelclips.js'
import { resolveGraphic } from '../database/models.js'
import { resolveNodePath } from '../scene/node-scripts.js'
import { prefabGraphicInstance } from '../nodes/prefab-graphic.js'
import { nodeEffectiveActive } from '../nodes/hierarchy.js'
import { resolveBlendTree, blendTreeIds, mainBlendTreeId, ANIMATION_TREE_NODE, graphParameterValue, isBlendParameterValue, blendParameters, normalizeBlendTree } from '../anim/blend-tree.js'
import { BlendTreePlayer } from '../anim/blend-tree-player.js'
import { EventMotionSample, motionGraphTargets, normalizeMotionBinding, motionBindingValue, treeMotionBinding, MOTION_SOURCES } from './graphic-motion.js'

const _e = new THREE.Euler()

export const animMethods = {
  _animInit() { this._anims = []; this._animKin = new Set(); this._mixers = new Map(); this._blendTrees = new Map(); this._treeCandidates = new Map(); this._graphicTrees = new Map(); this._eventMotionSamples = new Map(); this._blendTreeResources = new Map((this.project?.blendTrees || []).map(tree => [tree.id, tree.graph])); for (const obj of this.project?.objects || []) if (obj.type === ANIMATION_TREE_NODE) this._registerSceneAnimationTree(obj) },

  /** Solo una finalización natural del nodo y de esta estancia puede emitir la señal nativa. */
  _animFinished(root, runner, stopped, session) {
    if (stopped || root.slot || !this.on || session !== this._referenceSession) return
    const obj = root.obj, node = obj && this.ed.nodes.get(obj.id)
    if (!obj || !this.project.objects.includes(obj) || node?._lfNodeOwner !== obj ||
        this.ed.nodeLifecycle?.entered.get(obj.id)?.obj !== obj) return
    this.ed.nodeLifecycle.scripts?.emitNativeAnimationFinished(obj, runner.clip.name)
  },
  _animReset() {
    for (const tree of this._treeCandidates?.values() || []) this._releaseTreePlayer(tree)
    this._blendTrees = new Map(); this._treeCandidates = new Map(); this._graphicTrees = new Map(); this._eventMotionSamples = new Map(); this._blendTreeResources = new Map()
    for (const a of [...(this._anims || [])]) { if (a.runner.dispose) a.runner.dispose(); else { a.runner.finished = true; a.runner._res({ stopped: true, clip: a.runner.clip.name }) } }
    this._anims = []; this._animKin = new Set()
    for (const m of (this._mixers || new Map()).values()) m.mixer.stopAllAction()
    this._mixers = new Map()
  },

  /** Modelo visible del nodo. Los eventos también pueden mostrar modelos desde Database. */
  _modelSource(root) {
    const obj = root?.obj
    if (!obj) return null
    if (obj.modelId) return { id: obj.modelId, scene: this.ed.nodes.get(obj.id)?.userData?.modelRoot }
    if (obj.type !== 'event') return null
    const event = this.events?.find((e) => e.id === obj.id)
    const page = event?.props?.pages?.[event.pageIdx]
    const graphic = resolveGraphic(page?.graphic, this.game?.party?.db || this.project.database)
    if (graphic?.kind !== 'model') return null
    // En un evento, el modelo se crea dentro de gfx, no en userData.modelRoot.
    return { id: graphic.modelId, scene: event?.gfx?.children?.[0] }
  },
  /** Clip embebido en un modelo (huesos / skinning / morph), incluido el gráfico de un evento. */
  _modelClip(root, name) {
    const obj = root?.obj, source = this._modelSource(root)
    if (!source?.scene) return null
    const found = findModelClip(this.ed.modelClips?.get(source.id), name)
    return found ? { ...found, modelId: source.id, obj, node: this.ed.nodes.get(obj.id), mr: source.scene } : null
  },
  _mixerFor(mc) {
    let m = this._mixers.get(mc.obj.id)
    // Si el evento cambia de página, su modelo anterior ya no es el que se ve.
    if (m && m.root !== mc.mr) { m.mixer.stopAllAction(); this._mixers.delete(mc.obj.id); m = null }
    if (!m) { m = { mixer: new THREE.AnimationMixer(mc.mr), root: mc.mr }; this._mixers.set(mc.obj.id, m) }
    return m.mixer
  },
  /** Clips embebidos del modelo visible, también si proviene de Database. */
  modelAnimationNames(target, eventId) {
    const source = this._modelSource(this._animRoot(target, eventId))
    return describeClips(this.ed.modelClips?.get(source?.id)).map((c) => c.name)
  },

  /** Raíz de una animación: { obj } (nodo del proyecto) o { slot } (anclaje del view model). */
  _animRoot(target, eventId) {
    if (target && typeof target === 'object' && target.slotId) {
      const rig = this._requireRig(target.rig)
      return { slot: rig._vmSlot(target.slotId), rig }
    }
    const obj = this._find(target == null || target === 'this' ? eventId : target)
    if (!obj) throw new Error('Animación: nodo no disponible')
    return { obj }
  },
  _animRootKey: (r) => (r.slot ? 'slot:' + JSON.stringify([r.rig.binding.actor.id, r.slot.id]) : r.obj.id),
  _animRootName: (r) => (r.slot ? 'slot ' + r.slot.id : r.obj.name),

  /** Nodo THREE al que apunta una pista (o undefined). */
  _animTarget(root, path) {
    if (!path) return root.slot ? { node: root.slot.anchor, slot: true } : { node: this.ed.nodes.get(root.obj.id), obj: root.obj }
    if (path.startsWith('@slot:')) { const s = root.rig?.vm?.slots.get(path.slice(6)); return s ? { node: s.anchor, slot: true } : undefined }
    if (root.slot) return undefined
    let cur = root.obj
    for (const name of path.split('/')) {
      cur = this.project.objects.find((o) => o.parentId === cur.id && o.name.toLowerCase() === name.trim().toLowerCase())
      if (!cur) return undefined
    }
    return { node: this.ed.nodes.get(cur.id), obj: cur }
  },

  _animHost(root, clipName) {
    const self = this, session = this._referenceSession
    const warned = new Set()
    const warn = (k, msg) => { if (warned.has(k)) return; warned.add(k); self.game?.log?.(msg) ?? console.warn(msg) }
    return {
      read(tr) {
        const t = self._animTarget(root, tr.path); if (!t?.node) return undefined
        const n = t.node
        if (tr.prop === 'position') return n.position.toArray()
        if (tr.prop === 'rotation') { _e.setFromQuaternion(n.quaternion, 'YXZ'); return [_e.x / DEG, _e.y / DEG, _e.z / DEG] }
        if (tr.prop === 'scale') { const s = (t.slot ? n : n.userData.visual || n).scale; return s.toArray() }
        if (tr.prop === 'visible') return n.visible
        if (tr.prop === 'active' && t.obj) return n.userData._lfRuntimeActive ?? (t.obj.active !== false)
        const custom = nodeAnimationProperty(t.obj, tr.prop)
        if (custom?.ownerType) return custom.runtimeRead ? custom.runtimeRead(n, t.obj) : custom.read(t.obj)
        const L = t.obj && self._lightHandle(t.obj)
        if (tr.prop === 'light.energy') return L?.energy
        if (tr.prop === 'light.color') return L?.color
        return undefined
      },
      apply(tr, v) {
        const t = self._animTarget(root, tr.path)
        if (!t?.node) { warn(tr.path + tr.prop, `Animación «${clipName}»: no se encuentra «${tr.path || 'el nodo'}»`); return }
        const n = t.node
        if (t.obj && self._tlChannelOwner?.(t.obj.id, tr.prop)) return // Clip independiente sigue en sus demás canales.
        assertHostLightAnimationEdit(t.obj, n, self.project.objects, tr.prop)
        const moved = () => { n.updateMatrixWorld(true); if (!t.slot) self.phys?.syncNode(n) }
        if (tr.prop === 'visible') { if (t.slot) n.visible = !!v; else if ((n.userData._lfRuntimeVisible ?? (t.obj.visible !== false)) !== !!v) self._nodeVisible(t.obj.id, !!v); return }
        if (tr.prop === 'active' && t.obj) { if ((n.userData._lfRuntimeActive ?? (t.obj.active !== false)) !== !!v) self._nodeActive(t.obj.id, !!v); return }
        if (tr.prop === 'position') { if (!t.slot && !self._animKin.has(n)) { self._animKin.add(n); self.phys?.makeKinematic(n) } n.position.set(v[0], v[1], v[2]); moved() }
        else if (tr.prop === 'rotation') { if (!t.slot && !self._animKin.has(n)) { self._animKin.add(n); self.phys?.makeKinematic(n) } n.rotation.order = 'YXZ'; n.rotation.set(v[0] * DEG, v[1] * DEG, v[2] * DEG); moved() }
        else if (tr.prop === 'scale') { (t.slot ? n : n.userData.visual || n).scale.set(v[0], v[1], v[2]); n.updateMatrixWorld(true) }
        else if (tr.prop === 'light.energy') { const L = t.obj && self._lightHandle(t.obj); if (L) L.energy = v }
        else if (tr.prop === 'light.color') { const L = t.obj && self._lightHandle(t.obj); if (L) L.color = v }
        else if (t.obj) {
          const custom = nodeAnimationProperty(t.obj, tr.prop)
          if (custom?.ownerType) custom.apply(n, v, t.obj)
        }
        self.vp.requestRender()
      },
      event(ev) {
        if (!self.game) return
        self.game.emit('animationEvent', { node: self._animRootName(root), clip: clipName, name: ev.name })
        if (ev.list?.length) self.game.run(ev.list, { name: `Animación ${clipName}: ${ev.name || 'evento'}`, eventId: root.obj?.type === 'event' ? root.obj.id : undefined })
      },
      end(runner, stopped) {
        self._anims = self._anims.filter((a) => a.runner !== runner)
        self._animFinished(root, runner, stopped, session)
      },
    }
  },

  /** Reproduce un clip. Si ese clip ya suena en esa raíz, lo reinicia. Devuelve el manejador. */
  animationPlay(target, clipName, opts = {}, eventId) {
    const root = this._animRoot(target, eventId)
    const key = this._animRootKey(root)
    const clip = findClip(this.project.animations, clipName)
    const mc = !clip && this._modelClip(root, clipName)
    if (mc) {
      if ([...(this._blendTrees?.values() || [])].some(entry => entry.root === mc.mr && entry.player)) throw new Error('AnimationTree posee la pose de este modelo; desactívalo antes de reproducir un clip directo')
      // animación del propio modelo: sustituye a las demás de su misma capa en ese nodo (con fundido si fade > 0). Capas distintas suenan a la vez.
      const layer = String(opts.layer ?? '')
      for (const a of this._anims.filter((x) => x.key === key && x.runner.clip.model && (x.layer || '') === layer)) a.runner.stop(+opts.fade || 0)
      const runner = new ModelRunner(this._mixerFor(mc), mc.mr, mc, mc.modelId, { loop: opts.loop ?? false, speed: opts.speed, fade: opts.fade, from: opts.from, weight: opts.weight, mask: opts.mask })
      const session = this._referenceSession
      runner.host.end = (r, stopped) => {
        this._anims = this._anims.filter((a) => a.runner !== r)
        this._animFinished(root, r, stopped, session)
      }
      const rec = { key, root, runner, layer }
      this._anims.push(rec)
      return this._animHandle(rec)
    }
    if (!clip) throw new Error(`No existe la animación «${clipName}»` + (root.obj?.modelId ? ` (ni en el modelo: ${this.modelAnimationNames(target, eventId).join(', ') || 'sin animaciones'})` : ''))
    for (const a of this._anims.filter((x) => x.key === key && x.runner.clip.id === clip.id)) a.runner.stop()
    const runner = new AnimRunner(clip, this._animHost(root, clip.name), { loop: opts.loop, speed: opts.speed, fade: opts.fade, from: opts.from, additive: opts.additive })
    const rec = { key, root, runner }
    this._anims.push(rec)
    return this._animHandle(rec)
  },
  _animHandle(rec) {
    const r = rec.runner, self = this
    return {
      get clip() { return r.clip.name }, get time() { return r.time }, get duration() { return r.clip.duration },
      get speed() { return r.speed }, set speed(v) { r.speed = Math.max(0.01, +v || 1) },
      get loop() { return r.loop }, set loop(v) { r.loop = !!v },
      get playing() { return r.playing }, get paused() { return r.paused }, get finished() { return r.finished },
      get layer() { return rec.layer || '' },
      /** Peso de mezcla 0–1 (solo animaciones de modelo): sirve para fundir una capa con otra. */
      get weight() { return r.weight ?? 1 }, set weight(v) { if ('weight' in r) r.weight = v },
      pause: () => r.pause(), resume: () => r.resume(), seek: (t) => r.seek(t),
      /** stop(true) deja el nodo como estaba al empezar. */
      stop: (reset = false) => { if (reset) self._animRestore(rec); r.stop(); if (reset && r.clip.model) resetPose(r.root) },
      done: r.done,
    }
  },
  _animRestore(rec) { for (const tr of rec.runner.clip.tracks) { const b = rec.runner.base.get(tr.id); if (b !== undefined) rec.runner.host.apply(tr, b) } },

  animationStop(target, clipName, { reset = false, layer } = {}, eventId) {
    let root = null
    if (target !== undefined && target !== null && target !== '' || eventId) root = this._animRoot(target, eventId)
    const key = root && this._animRootKey(root)
    let clip = clipName ? findClip(this.project.animations, clipName) : null
    if (clipName && !clip && root) { const mc = this._modelClip(root, clipName); if (mc) clip = { id: `model:${mc.modelId}:${mc.desc.name}` } }
    if (clipName && !clip) throw new Error(`No existe la animación «${clipName}»`)
    let n = 0
    for (const a of [...this._anims]) {
      if ((key && a.key !== key) || (clip && a.runner.clip.id !== clip.id) || (layer !== undefined && (a.layer || '') !== String(layer))) continue
      if (reset) { this._animRestore(a); if (a.runner.clip.model) resetPose(a.runner.root) }
      a.runner.stop(); n++
    }
    return n
  },
  animationList(target, eventId) {
    const key = target === undefined && !eventId ? null : this._animRootKey(this._animRoot(target, eventId))
    return this._anims.filter((a) => !key || a.key === key).map((a) => this._animHandle(a))
  },
  animationPlaying(target, clipName, eventId) {
    const root = this._animRoot(target, eventId), key = this._animRootKey(root)
    let clip = clipName ? findClip(this.project.animations, clipName) : null
    if (clipName && !clip) { const mc = this._modelClip(root, clipName); if (mc) clip = { id: `model:${mc.modelId}:${mc.desc.name}` } }
    return this._anims.some((a) => a.key === key && (!clip || a.runner.clip.id === clip.id) && !a.runner.finished)
  },
  _registerSceneAnimationTree(obj) {
    if (!this._treeCandidates) return
    const existing = this._treeCandidates.get(obj.id)
    if (existing?.obj === obj) return existing
    this._removeAnimationTree(obj.id)
    return this._registerAnimationTree(obj.id, obj, this.project.objects, this.ed.nodes)
  },
  _registerAnimationTree(id, obj, objects, nodes, graphic = null, event = null) {
    const entry = { id, obj, objects, nodes, graphic, event, activeBlendTreeId: mainBlendTreeId(obj), resource: null, graph: null, values: {}, active: obj.props?.playing !== false, bindings: new Map(), motionBindings: new Map(), motion: null, player: null, root: null, clips: null, target: null, error: null }
    this._treeCandidates.set(id, entry)
    this._syncTreeDefinition(entry)
    if (event) this._motionSample(entry)
    return entry
  },
  _syncTreeDefinition(entry) {
    const resource = entry.activeBlendTreeId ? this._blendTreeResources.get(entry.activeBlendTreeId) ?? null : resolveBlendTree(this.project, entry.obj, null)
    const ownModel = entry.obj.props?.meshFilter === 'resource'
    const path = ownModel ? entry.obj.modelId ?? '' : entry.obj.props?.modelPath
    if (resource === entry.resource && path === entry.path && entry.activeBlendTreeId === entry.resolvedBlendTreeId) return
    this._releaseTreePlayer(entry)
    entry.resource = resource; entry.resolvedBlendTreeId = entry.activeBlendTreeId; entry.path = path; entry.graph = null; entry.error = null
    entry.target = ownModel ? entry.obj : resolveNodePath(entry.objects, entry.obj, path)
    entry.values = entry.initialized ? {} : { ...(entry.obj.props?.parameters || {}) }
    entry.initialized = true
    entry.bindings.clear()
    entry.motionBindings.clear()
    if (!resource) return
    try {
      const normalized = normalizeBlendTree(resource)
      entry.graph = new Map(normalized.nodes.map(n => [n.id, n]))
      entry.parameters = blendParameters(entry.graph, normalized.parameters)
      entry.parameterIndex = new Map(entry.parameters.flatMap(p => [[p.id,p],[p.path,p],[`${p.id}/${p.name}`,p],[`parameters/${p.path}`,p]]))
      if (entry.event) {
        for (const parameter of normalized.parameters || []) {
          const binding = treeMotionBinding(parameter)
          if (binding) entry.motionBindings.set(parameter.id, { ...binding, active: true, epoch: 0, boolean: parameter.type === 'bool' })
        }
        for (const node of normalized.nodes) {
          if (!node.motionBinding || node.parameterId) continue
          const target = node.kind === 'oneShot' ? { id: node.id, kind: 'oneShot' } : entry.parameters.find(p => p.id === node.id)
          const binding = target && normalizeMotionBinding({ ...node.motionBinding, kind: node.kind === 'oneShot' ? 'oneShot' : 'parameter' }, { ...target, kind: node.kind === 'oneShot' ? 'oneShot' : 'parameter' })
          if (binding) entry.motionBindings.set(node.id, { ...binding, active: true, epoch: 0 })
        }
      }
    }
    catch (error) { this._treeError(entry, error.message) }
  },
  _treeError(entry, message) {
    if (entry.error === message) return
    entry.error = message
    this.rt?.log?.(message, 'warn', entry.obj.name)
  },
  _releaseTreePlayer(entry) {
    if (entry.player) {
      entry.values = { ...entry.player.values }
      entry.player.dispose()
    }
    entry.player = null; entry.root = null; entry.clips = null
    this._blendTrees?.delete(entry.id)
  },
  _removeAnimationTree(id) {
    const entry = this._treeCandidates?.get(id)
    if (!entry) return
    this._releaseTreePlayer(entry); entry.bindings.clear(); entry.motionBindings.clear(); this._treeCandidates.delete(id)
  },
  _registerGraphicAnimationTrees(inst, graphic) {
    if (!this._treeCandidates || !graphic) return
    this._releaseGraphicAnimationTrees(graphic)
    const ids = []
    graphic.traverse(group => {
      const parts = prefabGraphicInstance(group)
      if (!parts) return
      for (const obj of parts.objects) if (obj.type === ANIMATION_TREE_NODE) {
        const id = JSON.stringify([inst.id, graphic.uuid, group.uuid, obj.id])
        this._registerAnimationTree(id, obj, parts.objects, parts.nodes, graphic, inst)
        ids.push(id)
      }
    })
    this._graphicTrees.set(graphic, ids)
  },
  _releaseGraphicAnimationTrees(graphic) {
    const ids = this._graphicTrees?.get(graphic) || []
    const event = this._treeCandidates?.get(ids[0])?.event
    for (const id of ids) this._removeAnimationTree(id)
    if (event) this._eventMotionSamples?.delete(event.node)
    this._graphicTrees?.delete(graphic)
  },
  _motionSample(entry) {
    if (!entry.event) return null
    const node = entry.event.node
    let sample = this._eventMotionSamples.get(node)
    if (!sample) { sample = new EventMotionSample(node); this._eventMotionSamples.set(node, sample) }
    entry.motion = sample
    return sample
  },
  _tickTreeMotion(entry, player) {
    if (!entry.motion) return
    for (const binding of entry.motionBindings.values()) {
      if (!binding.active) continue
      const pulse = MOTION_SOURCES[binding.source].pulse
      const fresh = binding.epoch !== entry.motion.epoch
      binding.epoch = entry.motion.epoch
      if (binding.kind === 'oneShot') {
        if (fresh && entry.motion.values[binding.source] && !player.shots.has(binding.target)) player.fire(binding.target)
      } else {
        const value = pulse && !fresh ? 0 : motionBindingValue(binding, entry.motion.values)
        if (!player.setValue(binding.target, binding.boolean ? Boolean(value) : value)) this._treeError(entry, 'AnimationTree: fuente de locomoción incompatible')
      }
    }
  },
  _ensureTreePlayer(entry) {
    this._syncTreeDefinition(entry)
    const enabled = obj => entry.graphic ? nodeEffectiveActive(entry.objects, obj) && this._nodeEnabled(entry.event.obj) : this._nodeEnabled(obj)
    if (!entry.active || entry.obj.props?.playing === false && entry.runtimeActive !== true || !entry.graph || !enabled(entry.obj)) { this._releaseTreePlayer(entry); return null }
    const target = entry.target
    const root = (target?.type === 'model' || target?.type === ANIMATION_TREE_NODE) && enabled(target) && entry.nodes.get(target.id)?.userData.modelRoot
    const clips = target?.modelId && this.ed.modelClips?.get(target.modelId)
    if (!root || !clips?.length) { this._releaseTreePlayer(entry); this._treeError(entry, 'AnimationTree: fuente de clips no disponible'); return null }
    if (entry.player && root === entry.root && clips === entry.clips) return entry.player
    this._releaseTreePlayer(entry)
    if ([...this._blendTrees.values()].some(other => other.root === root)) { this._treeError(entry, 'AnimationTree: la pose del modelo ya tiene propietario'); return null }
    // Retirar las acciones directas antes de adquirir la misma pose; no quedan dos mezcladores activos.
    for (const rec of [...this._anims]) if (rec.runner.root === root && rec.runner.clip.model) { rec.runner.dispose(); this._anims = this._anims.filter(r => r !== rec) }
    for (const [key, rec] of this._mixers) if (rec.root === root) { rec.mixer.stopAllAction(); rec.mixer.uncacheRoot(root); this._mixers.delete(key) }
    try {
      entry.player = new BlendTreePlayer(root, clips, entry.resource, entry.values)
      entry.root = root; entry.clips = clips; entry.error = null
      this._blendTrees.set(entry.id, entry)
      return entry.player
    } catch (error) { this._treeError(entry, error.message); return null }
  },
  _animationTreeEntry(ref, selector = '', eventId) {
    const obj = this._find(ref == null || ref === 'this' || ref === '' ? eventId : ref)
    if (!obj) return null
    if (obj.type === ANIMATION_TREE_NODE) return this._treeCandidates?.get(obj.id) || this._registerSceneAnimationTree(obj)
    if (obj.type !== 'event') return null
    const inst = this.events?.find(e => e.id === obj.id), ids = this._graphicTrees?.get(inst?.gfx) || []
    const entries = ids.map(id => this._treeCandidates.get(id)).filter(Boolean)
    if (!selector) return entries.length === 1 ? entries[0] : null
    const matches = entries.filter(entry => entry.obj.id === selector || entry.obj.name === selector)
    return matches.length === 1 ? matches[0] : null
  },
  _animationTreeHandle(entry) {
    if (!entry) return undefined
    const self = this, session = this._referenceSession
    const live = () => self.on !== false && self._referenceSession === session && self._treeCandidates?.get(entry.id) === entry
    const requireLive = () => { if (!live()) throw new Error('Referencia AnimationTree inválida'); self._syncTreeDefinition(entry) }
    const param = ref => entry.graph && entry.parameterIndex.get(ref)
    const typed = (ref, type) => { requireLive(); const p = param(ref); return p?.type === type ? p : null }
    const switchTree = id => {
      requireLive()
      if (!blendTreeIds(entry.obj).includes(id) || !self._blendTreeResources.has(id)) return false
      if (entry.activeBlendTreeId === id) return !!entry.graph
      try { normalizeBlendTree(self._blendTreeResources.get(id)) }
      catch (error) { self._treeError(entry, error.message); return false }
      entry.activeBlendTreeId = id
      self._syncTreeDefinition(entry)
      return !!entry.graph
    }
    return {
      is_valid: live,
      get treeActive() { requireLive(); return entry.active },
      listBlendTrees() { requireLive(); return blendTreeIds(entry.obj).map(id => ({ id, name: self.project.blendTrees?.find(tree => tree.id === id)?.name ?? id })) },
      getMainBlendTree() { requireLive(); return mainBlendTreeId(entry.obj) },
      getActiveBlendTree() { requireLive(); return entry.graph ? entry.activeBlendTreeId : null },
      setActiveBlendTree: switchTree,
      resetToMainBlendTree() { return switchTree(mainBlendTreeId(entry.obj)) },
      setFloat(ref, value, override = false) { return !!typed(ref, 'number') && this.setParameter(ref, value, override) },
      getFloat(ref) { return typed(ref, 'number') ? this.getParameter(ref) : undefined },
      setInteger(ref, value, override = false) { return !!typed(ref, 'integer') && Number.isInteger(value) && this.setParameter(ref, value, override) },
      getInteger(ref) { return typed(ref, 'integer') ? this.getParameter(ref) : undefined },
      setBool(ref, value, override = false) { return !!typed(ref, 'bool') && this.setParameter(ref, value, override) },
      getBool(ref) { return typed(ref, 'bool') ? this.getParameter(ref) : undefined },
      setTrigger(ref) { return !!typed(ref, 'trigger') && this.setParameter(ref, true) },
      resetTrigger(ref) { return !!typed(ref, 'trigger') && this.setParameter(ref, false) },
      listParameters() { requireLive(); return entry.graph ? entry.parameters.map(p => ({ ...p, value: entry.player?.getValue(p.id) ?? graphParameterValue(p, entry.values) })) : [] },
      getParameter(ref) { requireLive(); const p = param(ref); return p ? entry.player?.getValue(p.id) ?? graphParameterValue(p, entry.values) : undefined },
      setParameter(ref, value, overrideBinding = false) {
        requireLive(); const p = param(ref)
        if (!p || !isBlendParameterValue(p.type, value)) return false
        if (entry.motionBindings.get(p.id)?.active || entry.bindings.has(p.id)) {
          if (overrideBinding !== true) return false
          const binding = entry.motionBindings.get(p.id)
          if (binding) binding.active = false
          entry.bindings.delete(p.id)
        }
        const normalized = graphParameterValue(p, { [p.id]: value })
        entry.values[p.id] = normalized; entry.player?.setValue(p.id, normalized); return true
      },
      setTreeActive(active) { requireLive(); entry.active = active === true; entry.runtimeActive = entry.active; if (!entry.active) self._releaseTreePlayer(entry); return true },
      fire(ref) { requireLive(); return self._ensureTreePlayer(entry)?.fire(ref) ?? false },
      abort(ref) { requireLive(); return entry.player?.abort(ref) ?? false },
      playState(state, machine) { requireLive(); return self._ensureTreePlayer(entry)?.playState(state, machine) ?? false },
      crossFadeState(state, seconds, machine) { requireLive(); return self._ensureTreePlayer(entry)?.playState(state, machine, seconds) ?? false },
      travel(ref, state) { requireLive(); return self._ensureTreePlayer(entry)?.travel(ref,state) ?? false },
      getState(ref) { requireLive(); return entry.player?.state(ref) },
      bindParameter(ref, variable, overrideBinding = false) {
        requireLive(); const p = param(ref)
        if (!p || p.type === 'trigger' || !Number.isInteger(variable) || variable <= 0 || !self.game?.getVar) return false
        if (!this.setParameter(p.id, self.game.getVar(variable), overrideBinding || (entry.bindings.has(p.id) && !entry.motionBindings.get(p.id)?.active))) return false
        entry.bindings.set(p.id, variable); return true
      },
      unbindParameter(ref) { requireLive(); const p = param(ref); return !!p && entry.bindings.delete(p.id) },
      listMotionBindings() { requireLive(); return [...entry.motionBindings.values()].map(({ epoch, boolean, ...binding }) => ({ ...binding })) },
      getMotion() { requireLive(); return entry.motion ? Object.fromEntries(Object.entries(entry.motion.values).map(([k,v]) => [k, Array.isArray(v) ? [...v] : v])) : undefined },
      setMotionBinding(binding, overrideBinding = false) {
        requireLive(); if (!entry.event || !entry.graph) return false
        const target = motionGraphTargets(entry.obj, self.project, entry.activeBlendTreeId).find(p => p.id === binding?.target && p.kind === binding.kind)
        const normalized = normalizeMotionBinding(binding, target)
        if (!normalized || (normalized.tree && normalized.tree !== entry.obj.id) || entry.bindings.has(normalized.target) && overrideBinding !== true) return false
        entry.bindings.delete(normalized.target)
        const sample = self._motionSample(entry)
        entry.motionBindings.set(normalized.target, { ...normalized, tree: entry.obj.id, active: true, epoch: sample.epoch, boolean: target.type === 'bool' }); return true
      },
      setMotionBindingActive(ref, active, overrideBinding = false) {
        requireLive(); const id = param(ref)?.id || ref, binding = entry.motionBindings.get(id)
        if (!binding || (active === true && entry.bindings.has(id) && overrideBinding !== true)) return false
        if (active === true) entry.bindings.delete(id)
        binding.active = active === true; binding.epoch = entry.motion?.epoch ?? 0; return true
      },
    }
  },
  _tickBlendTrees(dt) {
    for (const entry of this._treeCandidates?.values() || []) {
      const player = this._ensureTreePlayer(entry)
      if (!player) continue
      for (const [id, variable] of entry.bindings) if (!player.setValue(id, this.game.getVar(variable))) this._treeError(entry, `AnimationTree: variable ${variable} incompatible con el parámetro ${id}`)
      try { this._tickTreeMotion(entry, player); player.tick(dt) }
      catch (error) { this._releaseTreePlayer(entry); entry.active = false; this._treeError(entry, error.message) }
    }
  },
  _animTick(dt) {
    this._tickBlendTrees(dt)
    for (const m of this._mixers.values()) m.mixer.update(dt)
    for (const a of [...this._anims]) a.runner.update(dt)
  },

  /** Métodos que cuelgan de un nodo (game.node("x")) o de un slot (viewModel.slot("x")). */
  _animMethodsFor(target) {
    const self = this
    return {
      playAnimation: (clip, opts = {}) => self.animationPlay(target, clip, opts),
      stopAnimation: (clip, opts = {}) => { self.animationStop(target, clip, opts) },
      pauseAnimation: (clip) => { for (const h of self.animationList(target)) if (!clip || h.clip.toLowerCase() === String(clip).toLowerCase()) h.pause() },
      resumeAnimation: (clip) => { for (const h of self.animationList(target)) if (!clip || h.clip.toLowerCase() === String(clip).toLowerCase()) h.resume() },
      isAnimating: (clip) => self.animationPlaying(target, clip),
      get animations() { return self.animationList(target) },
    }
  },

  /** game.animation */
  _animApi() {
    const self = this
    return {
      /** game.animation.play(nodo, "Beber", { loop, speed, fade, from, additive }) → manejador */
      play: (node, clip, opts = {}) => self.animationPlay(node, clip, opts, self.main?.ctx?.eventId),
      stop: (node, clip, opts = {}) => self.animationStop(node, clip, opts, self.main?.ctx?.eventId),
      isPlaying: (node, clip) => self.animationPlaying(node, clip, self.main?.ctx?.eventId),
      active: (node) => self.animationList(node, self.main?.ctx?.eventId),
      /** Nombres de todos los clips del proyecto. */
      list: () => (this.project.animations || []).map((c) => c.name),
      /** Animaciones embebidas en el modelo de un nodo (huesos de un .glb): ["Walk", "Idle"…]. */
      modelClips: (node) => self.modelAnimationNames(node, self.main?.ctx?.eventId),
      stopAll: () => { for (const a of [...self._anims]) a.runner.stop() },
      has: (clip) => !!findClip(this.project.animations, clip),
      duration: (clip) => findClip(this.project.animations, clip)?.duration ?? 0,
    }
  },
}
void PROPS
