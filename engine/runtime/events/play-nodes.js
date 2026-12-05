import { getDef } from '../nodes/registry.js'
import { nodeAnimationProperty, validatePropertyValue } from '../anim/model.js'
import { isEnvironmentMaterial, environmentMaterialProjection } from '../render/material-resource.js'
import { setPbrEnv } from '../render/pbr.js'
import { modelSlotState, modelSlotPatch, chooseModelSlotMaterial } from '../render/model-material.js'
import { normalizeRoad, ROAD_SLOTS } from '../geometry/road.js'
import { authoredMobility, mobilityOptions, mobilityResolver } from '../nodes/mobility.js'
import { assertHostLightRuntimeEdit } from '../../integrations/radiance/light-snapshot.js'
import { requireSceneGameManager } from '../scene/world-settings.js'
// Nodos y eventos por nombre, teletransporte y cambio de escena984 1136 host Host del intérprete: API que ven los scripts y el jugador
import * as THREE from 'three'
import { NEVER } from './play-shared.js'
import { loadNavCache } from '../nav-cache.js'
import { graphicRecord } from '../database/models.js'
import { levelName } from '../scene/level-settings.js'
import { DEG } from '../util.js'
import { normalizeSceneTransitions, sceneFadeSeconds, sceneFadeState } from './scene-transitions.js'
import { resolveNodePath } from '../scene/node-scripts.js'
import { nodeActive } from '../nodes/hierarchy.js'
import { nodeScaleTarget } from '../nodes/three-helpers.js'
import { materializePrefab } from '../../project/schema/prefab.js'
import { fileKind } from '../../project/assets/file-kind.js'
import { uid } from '../util.js'
import { expandSceneInstances, makeSceneInstance, readSceneSources } from '../scene/instances.js'

// Envolver delegados existentes sin duplicar la implementación de Groups o animaciones.
function guardedDescriptors(api, requireActive) {
  const out = {}
  for (const [key, d] of Object.entries(Object.getOwnPropertyDescriptors(api))) {
    if (typeof d.value === 'function') out[key] = { ...d, value: (...args) => { requireActive(); return d.value(...args) } }
    else if (d.get || d.set) out[key] = {
      ...d,
      get: d.get ? () => { requireActive(); return d.get.call(api) } : undefined,
      set: d.set ? (v) => { requireActive(); d.set.call(api, v) } : undefined,
    }
    else out[key] = d
  }
  return out
}

export const nodesMethods = {
  /** Instancias de Prefab que existen solo durante esta sesión de juego.
   * La escena sigue siendo el árbol propietario; este mapa guarda únicamente la pertenencia de cada instancia.
   */
  _prefabInstantiate(ref, options = {}, afterPhysics = null, restoreIds = null) {
    if (!this.on) throw new Error('Instanciar Prefab requiere Play activo')
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Opciones del Prefab inválidas')
    const id = typeof ref === 'string' ? ref : ref?.id
    const matches = (this.project.prefabs || []).filter(p => p.id === id || p.name === id)
    if (matches.length !== 1) throw new Error(`Prefab inexistente o ambiguo: ${String(id)}`)
    const pf = matches[0]
    // Estos recursos requieren propietarios adicionales que no se registran en este Gate.
    const unsupported = pf.objects?.find(o => ['event', 'terrain', 'navigation', 'liquid', 'sceneInstance'].includes(o.type))
    if (unsupported) throw new Error(`Prefab no compatible con instanciación dinámica: ${unsupported.type}`)
    const parentRef = options.parent ?? null
    const parentId = parentRef && (typeof parentRef === 'string' ? parentRef : parentRef.id)
    if (parentId && !this._nodeHandle(parentId)?.is_valid()) throw new Error('Padre de Prefab inexistente o inactivo')
    if (parentId && [...(this._runtimePrefabInstances?.values() || [])].some(instance => instance.ids.has(parentId)))
      throw new Error('No se permite anidar un Prefab dinámico en otra instancia transitoria')
    const position = options.position
    if (position != null && (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)))
      throw new TypeError('Prefab: posición mundial debe ser [x,y,z] finita')
    if (restoreIds !== null && (!Array.isArray(restoreIds) || restoreIds.length !== pf.objects.length ||
      restoreIds.some(id => typeof id !== 'string' || !id) || new Set(restoreIds).size !== restoreIds.length))
      throw new Error('Prefab: identidades de restauración inválidas')
    let restoreIndex = 0
    const { objects, connections } = materializePrefab(pf, parentId,
      restoreIds === null ? undefined : () => restoreIds[restoreIndex++])
    const ids = new Set(objects.map(o => o.id))
    if (objects.some(o => this.project.objects.some(current => current.id === o.id))) throw new Error('Prefab: ID de nodo duplicado')
    if (objects.some(o => ['characterbody3d','staticbody3d','rigidbody3d','area3d'].includes(o.type)) && !this.phys?.nodeBodyRuntime)
      throw new Error('Prefab físico requiere Jolt activo')
    const root = objects[0]
    root.prefabId = pf.id
    root.prefabRev = pf.rev
    if (position) {
      const pos = new THREE.Vector3(...position)
      if (parentId) {
        const parentNode = this.ed.nodes.get(parentId)
        parentNode.updateWorldMatrix(true, false)
        pos.applyMatrix4(parentNode.matrixWorld.clone().invert())
      }
      root.position = pos.toArray()
    }
    const scene = this.project.activeSceneId
    const owner = { scene, rootId: root.id, ids, objects, connections: new Set(connections.map(c => c.id)) }
    this._runtimePrefabInstances ??= new Map()
    // Registrar primero la pertenencia para que el rollback retire cualquier alta parcial.
    this._runtimePrefabInstances.set(root.id, owner)
    const project = this.project
    project.objects.push(...objects)
    project.signalConnections ||= []
    project.signalConnections.push(...connections)
    const scripts = this.ed.nodeLifecycle?.scripts
    const parentInit = scripts?._prefabInit
    const init = { ids, failure: null }
    if (scripts) scripts._prefabInit = init
    try {
      const before = this.ed._syncingAll
      this.ed._syncingAll = true
      try { for (const obj of objects) this.ed.syncObject(obj.id) }
      finally { this.ed._syncingAll = before }
      this.phys?.nodeBodyRuntime?.attach(ids)
      // El estado restaurado se aplica antes de _enter_tree y _ready.
      // No se expone este callback en game.prefabs.instantiate().
      if (afterPhysics) afterPhysics(objects, root)
      this.ed.nodeLifecycle?.sync()
      if (init.failure) throw init.failure
      return this._nodeHandle(root.id)
    } catch (error) {
      this._prefabDestroy(root.id, true)
      throw error
    } finally {
      if (scripts) scripts._prefabInit = parentInit
    }
  },

  /** Único desmontaje de subárboles transitorios: reutilizado por Prefabs y escenas. */
  _destroyTransientInstance(ref, registry, force = false) {
    const rootId = typeof ref === 'string' ? ref : ref?.id
    const owner = registry?.get(rootId)
    if (!owner) return false
    if (!force && (!this.on || owner.scene !== this.project.activeSceneId)) return false
    const objects = this.project.objects || []
    const existing = objects.filter(o => owner.ids.has(o.id))
    this.ed.nodeLifecycle?.beginRemoval(rootId)
    this.ed.nodeLifecycle?.endRemoval(rootId)
    this._closeInteractions?.(owner.ids, this.on && !force)
    this.phys?.nodeBodyRuntime?.detach(owner.ids)
    const previous = this.ed._syncingAll
    this.ed._syncingAll = true
    try { for (const obj of [...existing].reverse()) this.ed.removeObject(obj.id) }
    finally { this.ed._syncingAll = previous }
    this.project.objects = objects.filter(o => !owner.ids.has(o.id))
    this.project.signalConnections = (this.project.signalConnections || []).filter(c =>
      !owner.connections.has(c.id) && !owner.ids.has(c.emitterId) && !owner.ids.has(c.receiverId))
    registry.delete(rootId)
    owner.releaseModels?.()
    this.ed.nodeLifecycle?.sync()
    return true
  },

  /** Destruye una instancia creada por game.prefabs, nunca un nodo autoral. */
  _prefabDestroy(ref, force = false) {
    return this._destroyTransientInstance(ref, this._runtimePrefabInstances, force)
  },

  /** Instancia dinámicamente una escena vinculada al recurso fuente sin alterar su autoría. */
  async _sceneInstantiate(ref, options = {}, restore = null) {
    if (!this.on || !this.rt.readStreamScene) throw new Error('Instanciar escena requiere Play activo')
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Opciones de escena inválidas')
    const id = typeof ref === 'string' ? ref : ref?.id
    const matches = (this.project.scenes || []).filter(s => s.id === id || s.name === id)
    if (matches.length !== 1) throw new Error(`Escena inexistente o ambigua: ${String(id)}`)
    const source = matches[0]
    const origin = this.project.activeSceneId
    if (source.id === origin) throw new Error('La escena actual no puede instanciarse a sí misma')
    const parentRef = options.parent ?? null
    const parentId = parentRef && (typeof parentRef === 'string' ? parentRef : parentRef.id)
    if (parentId && !this._nodeHandle(parentId)?.is_valid()) throw new Error('Padre de escena inexistente o inactivo')
    if (parentId && [...(this._runtimePrefabInstances?.values() || []), ...(this._runtimeSceneInstances?.values() || [])]
      .some(instance => instance.ids.has(parentId))) throw new Error('No se permite anidar una instancia transitoria bajo otra')
    const position = options.position
    if (position != null && (!Array.isArray(position) || position.length !== 3 || !position.every(Number.isFinite)))
      throw new TypeError('Posición de escena inválida; utiliza [x,y,z]')
    if (restore && (typeof restore.rootId !== 'string' || !restore.rootId)) throw new Error('Instancia: identidad de restauración inválida')
    const root = makeSceneInstance(source, { id: restore?.rootId ?? uid(), parentId })
    const sources = await readSceneSources([root], sceneId => this.rt.readStreamScene(sceneId),
      this._runtimeSceneSourceCache || (this._runtimeSceneSourceCache = new Map()))
    if (!this.on || this.project.activeSceneId !== origin ||
      !this.project.scenes.some(s => s.id === source.id)) throw new Error('La escena activa cambió durante la carga')
    if (parentId && !this._nodeHandle(parentId)?.is_valid()) throw new Error('El padre dejó de estar activo')
    const expanded = expandSceneInstances({ objects: [root], signalConnections: [] },
      this.project.activeSceneId, sources)
    // Esta raíz existe únicamente durante Play: nunca se guarda en la escena autoral.
    root.sceneRuntimeOnly = true
    const objects = expanded.objects
    const connections = expanded.signalConnections
    const unsupported = objects.find(o => ['event', 'navigation', 'liquid', 'terrain'].includes(o.type))
    if (unsupported) throw new Error(`Instancia dinámica de escena no admite ${unsupported.type}; utiliza una instancia en el Editor`)
    if (restore && (objects.length !== restore.ids.length || objects.some((obj, i) => obj.id !== restore.ids[i])))
      throw new Error('Instancia: el árbol de la escena fuente ha cambiado')
    if (objects.some(o => this.project.objects.some(current => current.id === o.id))) throw new Error('Instancia: ID duplicado')
    if (objects.some(o => ['characterbody3d', 'staticbody3d', 'rigidbody3d', 'area3d'].includes(o.type)) && !this.phys?.nodeBodyRuntime)
      throw new Error('La escena contiene cuerpos físicos y requiere Jolt activo')
    if (position) {
      const pos = new THREE.Vector3(...position)
      if (parentId) {
        const parent = this.ed.nodes.get(parentId)
        parent.updateWorldMatrix(true, false)
        if (Math.abs(parent.matrixWorld.determinant()) < 1e-10) throw new Error('Transform del padre no invertible')
        pos.applyMatrix4(parent.matrixWorld.clone().invert())
      }
      root.position = pos.toArray()
    }
    const ids = new Set(objects.map(o => o.id))
    const models = [...new Set(objects.filter(o => o.type === 'model').map(o => o.modelId).filter(Boolean))]
    const releaseModels = models.length ? await this.rt.retainStreamModels?.(models) : null
    if (!this.on || this.project.activeSceneId !== origin) {
      releaseModels?.()
      throw new Error('La escena activa cambió durante la carga de modelos')
    }
    const owner = { scene: this.project.activeSceneId, rootId: root.id, ids, objects,
      releaseModels, connections: new Set(connections.map(c => c.id)) }
    this._runtimeSceneInstances ??= new Map()
    this._runtimeSceneInstances.set(root.id, owner)
    this.project.objects.push(...objects)
    this.project.signalConnections ||= []
    this.project.signalConnections.push(...connections)
    try {
      const before = this.ed._syncingAll
      this.ed._syncingAll = true
      try { for (const obj of objects) this.ed.syncObject(obj.id) }
      finally { this.ed._syncingAll = before }
      this.phys?.nodeBodyRuntime?.attach(ids)
      restore?.afterPhysics?.()
      this.ed.nodeLifecycle?.sync()
      return this._nodeHandle(root.id)
    } catch (error) {
      this._sceneDestroy(root.id, true)
      throw error
    }
  },

  _sceneDestroy(ref, force = false) {
    return this._destroyTransientInstance(ref, this._runtimeSceneInstances, force)
  },

  _sceneClearRuntime() {
    for (const rootId of [...(this._runtimeSceneInstances?.keys() || [])]) this._sceneDestroy(rootId, true)
    this._runtimeSceneInstances?.clear()
    this._runtimeSceneSourceCache?.clear()
  },

  /** Limpieza antes de guardar una escena, cambiarla o devolver el Editor tras STOP. */
  _prefabClearRuntime() {
    for (const rootId of [...(this._runtimePrefabInstances?.keys() || [])]) this._prefabDestroy(rootId, true)
    this._runtimePrefabInstances?.clear()
  },

  _find(name, type = null) {
    const objects = this.project.objects || []
    const ref = name && typeof name === 'object' ? (typeof name.is_valid === 'function' && !name.is_valid() ? null : (name.id ?? name.name)) : name
    if (typeof ref === 'string' && ref.startsWith('/')) {
      const match = resolveNodePath(objects, null, ref)
      return match && (!type || match.type === type) ? match : null
    }
    const q = String(ref ?? '').trim().toLowerCase()
    const list = objects.filter((o) => !type || o.type === type)
    return list.find((o) => o.id === ref) || list.find((o) => o.name.toLowerCase() === q) || null
  },

  _nodeHandle(name) {
    const o = this._find(name)
    if (!o || !this.ed.nodes.has(o.id)) return undefined
    const self = this
    const session = this._referenceSession
    const live = () => {
      if (self.on === false || self._referenceSession !== session) return false
      const mounted = self.ed.nodes.get(o.id)
      if (!mounted) return false
      // En SceneGraph real el registro propietario está marcado: acceso O(1), sin escaneo por _process.
      return Object.hasOwn(mounted, '_lfNodeOwner') ? mounted._lfNodeOwner === o : self.project.objects.includes(o)
    }
    const active = () => {
      if (!live()) throw new Error(`Referencia de nodo inválida: ${o.id}`)
      return self.ed.nodes.get(o.id)
    }
    const handle = {
      get id() { return o.id },
      get name() { return o.name },
      is_valid: live,
      call(name, ...args) {
        active()
        const runtime = self.ed.nodeLifecycle?.scripts
        if (!runtime) throw new Error(`Script de nodo no disponible: ${o.id}`)
        return runtime.callPublic(o, name, args)
      },
      connect(name, receiver, method) {
        active()
        const runtime = self.ed.nodeLifecycle?.scripts
        if (!runtime) throw new Error(`Script de nodo no disponible: ${o.id}`)
        return runtime.connectSignal(o, name, receiver, method)
      },
      disconnect(name, receiver, method) {
        active()
        const runtime = self.ed.nodeLifecycle?.scripts
        if (!runtime) throw new Error(`Script de nodo no disponible: ${o.id}`)
        return runtime.disconnectSignal(o, name, receiver, method)
      },
      get object3D() { const root = active(); return self.ed.resources?.exposeScriptTree(root) ?? root },
      get type() { active(); return o.type },
      get mobility() { active(); return authoredMobility(o) },
      get effectiveMobility() { active(); return mobilityResolver(self.project.objects)(o) },
      set mobility(value) {
        const node = active()
        if (!mobilityOptions(o).includes(value)) throw Error('Movilidad no disponible para el nodo')
        if (o.mobility !== value) {
          if (o.type === 'light') assertHostLightRuntimeEdit(o, node, self.project.objects, 'mobility')
          if (o.props?.batchStatic === true) self.ed.vp.geometryDetail?.batcher?.detach()
          o.mobility = value
          self.ed.radiance?.markSpatialDirty(o, node)
          self.ed.vp.requestRender()
        }
      },
      get rotation() { const n = active(); return [n.rotation.x / DEG, n.rotation.y / DEG, n.rotation.z / DEG] },
      set rotation(v) { const n = active(); if (o.type === 'light') assertHostLightRuntimeEdit(o, n, self.project.objects, 'direction'); n.rotation.set(v[0] * DEG, v[1] * DEG, v[2] * DEG); n.updateMatrixWorld(true); self.phys?.syncNode(n) },
      get scale() { return nodeScaleTarget(active(), o.type).scale.toArray() },
      get worldPosition() { return active().getWorldPosition(new THREE.Vector3()).toArray() },
      // Frente mundial (-Z local), incluida la rotación heredada de los padres.
      get worldForward() { const n = active(); n.updateWorldMatrix(true, false); return new THREE.Vector3(0, 0, -1).transformDirection(n.matrixWorld).toArray() },
      distanceTo(other) { return active().getWorldPosition(new THREE.Vector3()).distanceTo(self._routeActor(other).pos()) },
      get active() { active(); return self._nodeEnabled(o, false) },
      set active(v) { active(); self._nodeActive(o.id, !!v) },
      get visible() { const n = active(); return n.userData._lfRuntimeVisible ?? (o.visible !== false) },
      set visible(v) { active(); self._nodeVisible(o.id, !!v) },
      get position() { return active().position.toArray() },
      set position(v) { const n = active(); if (o.type === 'light') assertHostLightRuntimeEdit(o, n, self.project.objects, 'position'); n.position.set(v[0], v[1], v[2]); n.updateMatrixWorld(true); self.phys?.syncNode(n) },
      move(pos, seconds = 1, rel = false) { active(); return self._nodeMove(o.id, { rel, pos, seconds }, o) },
      get parent() { active(); return o.parentId ? self._nodeHandle(o.parentId) || null : null },
      get children() { active(); return self.project.objects.filter((c) => c.parentId === o.id).map((c) => self._nodeHandle(c.id)).filter(Boolean) },
      get_node(path) { active(); const found = resolveNodePath(self.project.objects, o, path); return found ? self._nodeHandle(found.id) || null : null },
      get dontDestroyOnLoad() { active(); return self._persistMarked(o) },
      set dontDestroyOnLoad(v) { active(); self._persistSet(o.id, v) },
      keepOnLoad(v = true) { active(); return self._persistSet(o.id, v) },
      get held() { active(); return !!self._rigForObject?.(o.id)?.vm.held.has(o.id) },
      get heldSlot() { active(); return self._rigForObject?.(o.id)?.vm.held.get(o.id)?.slot ?? null },
      get light() { active(); return self._lightHandle(o) },
    }
    if (o.type === 'characterbody3d') {
      // El handle consulta el cuerpo de la escena activa: no conserva otro estado ni la física anterior.
      const characterPhysics = () => {
        const node = active()
        const spatial = self.phys?.nodeSpatial
        const character = spatial?.characters.get(o.id)
        if (!spatial || spatial.disposed || character?.obj !== o || character.node !== node || !self._nodeEnabled(o))
          throw new Error(`CharacterBody3D sin cuerpo físico activo: ${o.id}`)
        return spatial
      }
      const state = () => characterPhysics().characterState(o.id)
      Object.defineProperties(handle, {
        configureMotion: { enumerable: true, value: patch => characterPhysics().configureCharacterMotion(o.id, patch) },
        resizeCapsule: { enumerable: true, value: (radius, height) => characterPhysics().resizeCharacterCapsule(o.id, { radius, height }, { allowBlocked: true }) },
        velocity: { enumerable: true, get: () => state().velocity, set: value => characterPhysics().setVelocity(o.id, value) },
        ground: { enumerable: true, get: () => state().ground },
        onFloor: { enumerable: true, get: () => state().onFloor },
        onWall: { enumerable: true, get: () => state().onWall },
        onCeiling: { enumerable: true, get: () => state().onCeiling },
      })
    }
    if (o.type === 'rigidbody3d') {
      const body = () => {
        const node = active(), world = self.phys, item = world?.rigidNodes.get(node), bodies = world?.bodies
        if (!item?.active || bodies?.items.get(item.key) !== item || !self._nodeEnabled(o))
          throw new Error(`RigidBody3D sin cuerpo físico activo: ${o.id}`)
        return { bodies, item }
      }
      const vector = value => {
        if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite))
          throw new TypeError('RigidBody3D requiere un vector finito [x, y, z]')
        return value
      }
      Object.defineProperties(handle, {
        mass: { enumerable: true, get: () => body().item.mass },
        velocity: { enumerable: true, get: () => { const { bodies, item } = body(); return bodies.velocityOf(item) }, set: value => {
          const { bodies, item } = body(); bodies.setVelocity(item, vector(value)); bodies.wake(item)
        } },
        push: { enumerable: true, value: (impulse, at) => { const { bodies, item } = body(); bodies.impulse(item, vector(impulse), at === undefined ? undefined : vector(at)) } },
        applyForce: { enumerable: true, value: (force, at) => { const { bodies, item } = body(); bodies.applyForce(item, force, at) } },
      })
    }
    if (o.type === 'area3d') {
      Object.defineProperty(handle, 'overlaps', { enumerable: true, value: () => {
        const node = active(), spatial = self.phys?.nodeSpatial, area = spatial?.areas.get(o.id)
        if (!spatial || spatial.disposed || area?.obj !== o || area.node !== node || !self._nodeEnabled(o))
          throw new Error(`Area3D sin cuerpo físico activo: ${o.id}`)
        return spatial.overlaps(o.id)
      } })
    }
    if (o.type === 'camera') {
      Object.defineProperty(handle, 'acquire', { enumerable: true, value: options => { active(); return self._cameraAcquire(o.id, options) } })
    }
    if (o.type === 'cameraShake') {
      Object.defineProperties(handle, {
        playShake: { enumerable: true, value: options => { active(); return self._shakePlay(o.id, options) } },
        stopShake: { enumerable: true, value: () => { active(); return self._shakeStop(o.id) } },
        setShakeIntensity: { enumerable: true, value: value => { active(); return self._shakeSetIntensity(o.id, value) } },
        isShakePlaying: { enumerable: true, value: () => { active(); return self._shakeIsPlaying(o.id) } },
      })
    }
    const definition = getDef(o.type)
    for (const [channel, spec] of definition?.scriptProperties || []) {
      const name = spec.scriptName
      if (name in handle) throw Error(`Capacidad pública duplicada: ${o.type}.${name}`)
      Object.defineProperty(handle, name, { enumerable: true,
        get: () => {
          const root = active()
          if (!nodeAnimationProperty(o, channel)) throw Error(`Capacidad no disponible: ${channel}`)
          const value = spec.runtimeRead(root, o)
          return Array.isArray(value) ? [...value] : value
        },
        set: value => {
          const root = active()
          if (!nodeAnimationProperty(o, channel)) throw Error(`Capacidad no disponible: ${channel}`)
          self._tlAssertWritable?.(o.id, channel)
          let next = validatePropertyValue(channel, value)
          const resourceList = (name === 'image' || (o.type === 'water' && name === 'texture')) ? (self.project.assets || []).filter(a => fileKind(a.name) === 'texture') :
            o.type === 'canvas' && name === 'ui' ? (self.project.uis || []) : o.type === 'postvolume' && name === 'profile' ? (self.project.profiles || []) : null
          if (resourceList && next !== '') {
            const id = resourceList.find(r => r.id === next)
            const matches = id ? [id] : resourceList.filter(r => r.name === next || (o.type === 'canvas' && r.name?.replace(/\.ui$/,'') === next))
            if (matches.length !== 1) throw Error(`Recurso incompatible o ambiguo: ${next}`)
            next = matches[0].id
          }
          const previous = spec.runtimeRead(root, o)
          if (Object.is(next,previous) || (Array.isArray(next)&&Array.isArray(previous)&&next.length===previous.length&&next.every((v,i)=>Object.is(v,previous[i])))) return
          if (self.ed.pbrEnvironment && definition.scriptVisualFields) setPbrEnv(self.ed.pbrEnvironment)
          spec.apply(root, next, o)
          if (definition.scriptVisualFields) self.ed.resources?.captureNode(root)
          if (o.type === 'canvas' || o.type === 'sprite2d') self.state.spriteRev++
          if (definition.scriptVisualFields || o.type === 'light' || o.type === 'road') self.ed.radiance?.markSpatialDirty(o, root)
          self.vp?.requestRender()
        },
      })
    }
    const resolveMaterial = (reference, environment = false) => {
      if (reference === '') return ''
      const materials = self.project.materials || []
      const direct = materials.find(m => m.id === reference)
      const matches = direct ? [direct] : materials.filter(m => m.name === reference)
      if (matches.length !== 1 || isEnvironmentMaterial(matches[0]) !== environment) throw Error(`Material incompatible o ambiguo: ${reference}`)
      return matches[0].id
    }
    const refreshMaterial = () => {
      const root = active()
      if (self.ed.pbrEnvironment) setPbrEnv(self.ed.pbrEnvironment)
      const pos = root.position.clone(), rot = root.quaternion.clone(), scale = root.userData.visual?.scale.clone(), shown = root.visible
      definition.update(root, o)
      root.position.copy(pos); root.quaternion.copy(rot)
      if (scale) root.userData.visual.scale.copy(scale)
      root.visible = shown; root.updateMatrixWorld(true)
      self.ed.resources?.captureNode(root)
      self.ed.radiance?.markSpatialDirty(o, root)
      self.vp?.invalidateShadows?.(); self.vp?.requestRender()
    }
    if (['primitive', 'mesh', 'animationtree', 'skyMap'].includes(o.type)) {
      const setMaterial = reference => {
        active()
        const id = resolveMaterial(reference, o.type === 'skyMap')
        if ((o.materialId || '') === id) return
        const before = o.materialId
        o.materialId = id
        try { refreshMaterial() }
        catch (error) { o.materialId = before; refreshMaterial(); throw error }
      }
      Object.defineProperties(handle, {
        material: { enumerable: true, get: () => { active(); return o.materialId || '' }, set: setMaterial },
        setMaterial: { enumerable: true, value: setMaterial },
      })
      if (o.type === 'skyMap') Object.defineProperty(handle, 'projection', { enumerable: true, get: () => { active(); return environmentMaterialProjection(self.project, o) } })
    }
    if (o.type === 'model' || o.type === 'road') {
      const slots = () => { const root = active(); return o.type === 'model' ? (root.userData.modelMaterialBindings?.slots || []).map(s => s.id) : ROAD_SLOTS.map(([id]) => id) }
      const checkSlot = id => { if (!slots().includes(id)) throw Error(`Slot de material inexistente: ${id}`) }
      Object.defineProperties(handle, {
        materialSlots: { enumerable: true, get: slots },
        getMaterial: { enumerable: true, value: slot => { checkSlot(slot); return (o.type === 'model' ? modelSlotState(o, slot)?.materialId : normalizeRoad(o.props).slots[slot].materialId) || '' } },
        setMaterial: { enumerable: true, value: (slot, reference) => {
          checkSlot(slot)
          const id = resolveMaterial(reference)
          const before = o.props
          if (o.type === 'model') {
            const binding = active().userData.modelMaterialBindings.slots.find(s => s.id === slot)
            const next = id ? chooseModelSlotMaterial(binding, modelSlotState(o, slot), id, self.project.materials || []) : null
            o.props = { ...before, ...modelSlotPatch(o, slot, next).props }
          } else {
            const all = normalizeRoad(before).slots
            all[slot] = { ...all[slot], materialId:id }
            o.props = { ...before, slots:all }
          }
          try { refreshMaterial() }
          catch (error) { o.props = before; refreshMaterial(); throw error }
        } },
      })
    }
    if (o.type === 'skyLight') {
      Object.defineProperty(handle, 'intensity', { enumerable: true,
        get: () => { active(); return o.props?.intensity ?? 1 },
        set: value => {
          const root = active()
          if (!Number.isFinite(value) || value < 0) throw Error('Intensidad ambiental inválida')
          o.props = { ...o.props, intensity:value }
          self.ed.radiance?.markSpatialDirty(o, root); self.vp?.requestRender()
        },
      })
    }
    if (o.type === 'audio') {
      const source = () => { active(); const s = self.audio?.script.source(o.id); if (!s) throw Error('Fuente de audio no disponible'); return s }
      Object.defineProperties(handle, {
        playing: { enumerable:true, get: () => source().playing },
        volume: { enumerable:true, get: () => source().volume, set: value => { if (!Number.isFinite(value) || value < 0) throw Error('Volumen inválido'); source().volume = value } },
        pitch: { enumerable:true, get: () => source().pitch, set: value => { if (!Number.isFinite(value) || value <= 0) throw Error('Pitch inválido'); source().pitch = value } },
        play: { enumerable:true, value: () => source().play() },
        stop: { enumerable:true, value: fade => source().stop(fade) },
        pause: { enumerable:true, value: () => source().pause() },
        resume: { enumerable:true, value: () => source().resume() },
      })
    }
    if (o.type === 'animationtree') {
      const tree = self._animationTreeHandle(self._animationTreeEntry(o.id))
      if (tree) { const { is_valid: _valid, ...api } = Object.getOwnPropertyDescriptors(tree); Object.defineProperties(handle, api) }
    }
    if (o.type === 'event') Object.defineProperty(handle, 'getAnimationTree', { enumerable: true, value: selector => { active(); return self._animationTreeHandle(self._animationTreeEntry(o.id, selector)) } })
    Object.defineProperties(handle, guardedDescriptors(self._tagLayerApi(o), active))
    return Object.defineProperties(handle, guardedDescriptors(self._animMethodsFor(o.id), active))
  },

  _eventHandle(id) {
    const e = this.events.find((x) => x.id === id)
    const self = this, game = this.game, session = this._referenceSession
    return {
      id, name: e?.obj.name ?? id,
      get node() {
        if (!e) return undefined
        if (!self.on || self._referenceSession !== session || !self.events.includes(e)) throw new Error('Referencia de evento inválida')
        return self.ed.resources?.exposeScriptTree(e.node) ?? e.node
      },
      erase: () => self._erase(id),
      /** Ejecuta la página activa (o la elegida con { page: n }, desde 1) en segundo plano. Promesa: true si terminó, false si se detuvo. */
      run: (opts = {}) => self._eventRun(id, opts),
      /** Detiene lo que esté ejecutando este evento; devuelve cuántas ejecuciones paró. */
      stop: () => self._eventStop(id),
      get isRunning() { return self._eventRunning(id) },
      /** Número (desde 1) de la página activa; 0 si ninguna cumple las condiciones. */
      get page() { return e ? e.pageIdx + 1 : 0 },
      get pages() { return e ? e.props.pages.length : 0 },
      selfSwitch: (ch) => game.getSelf(id, ch), setSelfSwitch: (ch, v = true) => game.setSelf(id, ch, v),
      get position() { return e ? e.node.position.toArray() : [0, 0, 0] },
      /** ¿Está este evento en la mano (view model)? */
      get held() { return !!e && !!self._rigForObject?.(e.obj.id)?.vm.held.has(e.obj.id) },
    }
  },

  _erase(id) {
    const e = this.events.find((x) => x.id === id)
    if (!e) return
    e.erased = true
    this._lastRev = -1
  },

  _syncParty() { if (this.game) this.state.party = this.game.party.snapshot() },

  _eventInst(id) { return id ? this.events.find((e) => e.id === id) : null },
  _eventName(id) { return this._eventInst(id)?.obj.name },
  /** Nombre del personaje (Base de datos) que dibuja el evento en su página activa; undefined si no tiene. */
  _eventActorName(id) {
    const inst = this._eventInst(id)
    const gr = inst?.props.pages[inst.pageIdx]?.graphic
    if (gr?.kind !== 'actor') return undefined
    const P = this.game?.party, db = P?.db || this.project.database
    const r = graphicRecord(gr, db)
    return r ? P?.actors[r.id]?.name || r.name : undefined
  },

  /** Contexto de los códigos de escape (\N \P \G \I \T) con el estado real del grupo. */
  _textCtx(eventId, sourceId) {
    const P = this.game?.party, db = P?.db || this.project.database
    const KINDS = { item: 'items', weapon: 'weapons', armor: 'armors', skill: 'skills', state: 'states', class: 'classes', enemy: 'enemies', actor: 'actors', quest: 'quests', lore: 'lore', common: 'commonEvents' }
    const find = (arg) => { const m = /^(\w+):(.+)$/.exec(String(arg).trim()); return m && KINDS[m[1]] ? [m[1], P?.rec(KINDS[m[1]], m[2].trim())] : [null, null] }
    return {
      // \N[3] = actor 3 · \N[Nombre] = ese actor · \N[0] / \N = el personaje (Base de datos) del evento que está hablando
      actor: (n) => {
        const actorId = this._interactions?.get(sourceId)?.options.actorId
        if (typeof n === 'string' && /^(actor|participante)$/i.test(n) && actorId)
          return P?.actors[actorId]?.name || db.actors?.find(a => a.id === actorId)?.name || n
        if (typeof n === 'string') { const r = (db.actors || []).find((a) => (a.name || '').toLowerCase() === n.toLowerCase()); return r ? P?.actors[r.id]?.name || r.name : n }
        if (n === 0) { const id = eventId ?? this.main?.ctx?.eventId; return this._eventActorName(id) ?? this._eventName(id) ?? 'Actor 0' }
        return P?.actors[n]?.name || db.actors?.[n - 1]?.name || `Actor ${n}`
      },
      party: (n) => { const id = P?.members[n - 1]; return id ? P.actors[id].name : `Miembro ${n}` },
      level: () => levelName(this.project.environment, this.project.scenes.find((x) => x.id === this.project.activeSceneId)?.name),
      currency: () => db.system?.currency || '',
      icon: (arg) => { const [, r] = find(arg); return r?.icon || '◆' },
      name: (arg) => { const a = String(arg).trim(); if (a.startsWith('term:')) return P?.term(a.slice(5)) ?? a; const [k, r] = find(a); return k === 'actor' && P?.actors[r?.id] ? P.actors[r.id].name : r?.name || a },
    }
  },

  /** Propiedad propia o estado efectivo (antecesores); sólo el render consulta visible. */
  _nodeEnabled(obj, effective = true) {
    if (!obj) return false
    for (let o = obj; o; o = effective && o.parentId ? this._find(o.parentId) : null) {
      if (effective && o.parentId && !this._find(o.parentId)) return false
      const node = this.ed.nodes.get(o.id)
      if (!node || !(node.userData._lfRuntimeActive ?? nodeActive(o))) return false
    }
    return true
  },
  _nodeVisualState(obj, node) {
    const shown = (node.userData._lfRuntimeVisible ?? (obj.visible !== false)) && this._nodeEnabled(obj)
    // La representación editorial de estos nodos no debe aparecer en Play, aunque estén activos.
    const editorialOnly = (this.hidden || []).includes(node)
    node.visible = !!shown && !editorialOnly
    if (obj.type === 'sprite2d') {
      this.sprite2dVis.set(obj.id, !!shown)
      this.state.spriteRev = (this.state.spriteRev || 0) + 1
    }
  },
  _syncNodeActivationPhysics() {
    if (!this.phys) return
    const objs = this.project.objects || []
    const depth = (o) => { let n = o, d = 0; while (n?.parentId && d < objs.length) { n = this._find(n.parentId); d++ } return d }
    for (const obj of [...objs].sort((a, b) => depth(a) - depth(b))) {
      const node = this.ed.nodes.get(obj.id)
      if (node) this.phys.setNodeEnabled(node, this._nodeEnabled(obj))
      if (obj.type === 'terrain') this.phys.setTerrainActive?.(obj.id, this._nodeEnabled(obj))
    }
  },

  _nodeVisible(id, v) {
    const obj = this._find(id), node = obj && this.ed.nodes.get(obj.id)
    if (!node) throw new Error(`No existe el nodo «${id}»`)
    if (obj.type === 'light') assertHostLightRuntimeEdit(obj, node, this.project.objects, 'enabled')
    node.userData._lfRuntimeVisible = !!v // sólo dura esta sesión Play; no escribe el proyecto
    this._nodeVisualState(obj, node)
    if (obj.type === 'terrain') this.ed.applyView()
    this.vp.requestRender()
  },
  _nodeActive(id, on) {
    const obj = this._find(id), node = obj && this.ed.nodes.get(obj.id)
    if (!node) throw new Error(`No existe el nodo «${id}»`)
    // Sólo recorrer el subárbol afectado cuando cambia active; nunca durante cada frame.
    const descendants = this.project.objects.filter(o => {
      for (let p = o; p; p = p.parentId ? this._find(p.parentId) : null) if (p.id === obj.id) return true
      return false
    })
    if ((node.userData._lfRuntimeActive ?? (obj.active !== false)) !== !!on) {
      const resolve = mobilityResolver(this.project.objects)
      for (const descendant of descendants) if (descendant.type === 'light') assertHostLightRuntimeEdit(descendant, this.ed.nodes.get(descendant.id), this.project.objects, 'enabled', resolve)
    }
    node.userData._lfRuntimeActive = !!on
    // Los cambios del padre deben preceder a sus hijos; el hijo decide su estado propio final.
    const depth = (o) => { let n = o, level = 0; while (n?.parentId && level < this.project.objects.length) { n = this._find(n.parentId); level++ } return level }
    descendants.sort((a, b) => depth(a) - depth(b))
    for (const descendant of descendants) {
      if (!this._nodeEnabled(descendant)) {
        this._eventStop?.(descendant.id)
        this.events?.find(e => e.id === descendant.id)?.par?.cancel?.()
      }
      const target = this.ed.nodes.get(descendant.id)
      if (!target) continue
      this._nodeVisualState(descendant, target)
      this.phys?.setNodeEnabled(target, this._nodeEnabled(descendant))
      if (descendant.type === 'terrain') this.phys?.setTerrainActive?.(descendant.id, this._nodeEnabled(descendant))
      this.audio?.setNodeEnabled?.(descendant.id, this._nodeEnabled(descendant))
    }
    this._tlChannelSweep?.()
    this.ed.nodeLifecycle?.sync()
    this._lastRev = -1
    // La física conserva sus cuerpos y recursos para permitir reactivación.
    if (descendants.some(d => d.type === 'terrain')) this.ed.applyView()
    this.vp.requestRender()
  },

  _nodeMove(id, { rel, pos, seconds }, expectedObj = null) {
    const o = this._find(id)
    const node = o && this.ed.nodes.get(o.id)
    if (!node || (expectedObj && expectedObj !== o)) throw new Error(`Referencia de nodo inválida: ${id}`)
    if (o.type === 'light') assertHostLightRuntimeEdit(o, node, this.project.objects, 'position')
    const from = node.position.clone()
    const to = rel ? from.clone().add(new THREE.Vector3(...pos)) : new THREE.Vector3(...pos)
    for (const o of this.tweens.filter((m) => m.node === node)) o.r()
    this.tweens = this.tweens.filter((m) => m.node !== node)
    if (!(seconds > 0)) { node.position.copy(to); node.updateMatrixWorld(true); this.phys?.syncNode(node); return Promise.resolve() }
    this.phys?.makeKinematic(node)
    return new Promise((r) => this.tweens.push({ node, from, to, t: 0, dur: seconds, r, motion: 'move', valid: () => this.on && this.ed.nodes.get(o.id) === node && (Object.hasOwn(node, '_lfNodeOwner') ? node._lfNodeOwner === o : this.project.objects.includes(o)) }))
  },

  _teleport({ target, mode, node, pos, yaw }) {
    const actor = this._routeActor(target)
    let point
    if (mode === 'pos') {
      if (!Array.isArray(pos) || pos.length !== 3 || !pos.every(Number.isFinite))
        throw new Error('Teletransporte: posición mundial inválida')
      point = new THREE.Vector3(...pos)
    } else {
      const marker = this._find(node)
      if (!marker) throw new Error('Teletransporte: destino no disponible')
      const matrix = this.ed.worldMatrix(marker.id)
      point = new THREE.Vector3().setFromMatrixPosition(matrix)
      if (yaw === undefined) {
        const direction = new THREE.Vector3(0, 0, -1).transformDirection(matrix)
        actor.setYaw(Math.atan2(-direction.x, -direction.z))
      }
    }
    if (yaw !== undefined) {
      if (!Number.isFinite(yaw)) throw new Error('Teletransporte: orientación inválida')
      actor.setYaw(yaw * DEG)
    }
    // Una reubicación invalida la trayectoria pendiente del mismo actor.
    if (this.actors?.has(actor.key)) this.actors.get(actor.key).token++
    for (const tween of (this.tweens || []).filter(m => m.node === actor.node)) tween.r()
    this.tweens = (this.tweens || []).filter(m => m.node !== actor.node)
    actor.setPosition(point)
    const sample = this._eventMotionSamples?.get(actor.node)
    if (sample) { sample.begin(0); sample.finish() }
    const spatial = this.phys?.nodeSpatial
    if (spatial?.characters.has(actor.id)) spatial.setVelocity(actor.id, [0, 0, 0])
    return true
  },

  async _gotoScene({ scene, node: destinationNode, target: arrivingNode, tag, pos, yaw, fadeOut, fadeIn, color }) {
    const p = this.project
    const session = this._referenceSession
    const current = () => this.on && !this._stopping && this._referenceSession === session
    const q = String(scene ?? '').toLowerCase()
    const target = p.scenes.find((s) => s.id === scene || s.name.toLowerCase() === q)
    if (!target) throw new Error(`Escena «${scene}» no encontrada`)
    requireSceneGameManager(p, target.id)
    if (this._sceneTransitioning) throw new Error('Cambio de escena en curso')
    const source = p.scenes.find((s) => s.id === p.activeSceneId)
    const outgoing = normalizeSceneTransitions(source?.transitions)
    const incoming = normalizeSceneTransitions(target.transitions)
    const outSeconds = sceneFadeSeconds(outgoing, 'out', fadeOut)
    const inSeconds = sceneFadeSeconds(incoming, 'in', fadeIn)
    // Un solo color durante la transferencia: no cambiarlo mientras la imagen esté cubierta.
    const tone = color || (outSeconds ? outgoing.color : incoming.color)
    const curve = outSeconds ? outgoing.curve : incoming.curve
    const wait = (s) => new Promise((r) => setTimeout(r, Math.max(0, s) * 1000))
    const cover = () => { this.state.fade = sceneFadeState('out', 0, tone, curve) }
    const reveal = (s) => { this.state.fade = sceneFadeState('in', s, tone, incoming.curve) }
    if (outSeconds > 0) {
      this.state.fade = sceneFadeState('out', outSeconds, tone, outgoing.curve)
      await wait(outSeconds)
      if (!current()) return NEVER
    } else if (inSeconds > 0) cover() // no mostrar un fotograma de la escena nueva antes del Fade In
    const recover = () => { this.state.fade = sceneFadeState('in', 0, tone) }
    const place = () => {
      if (!arrivingNode) return
      const marker = destinationNode || (tag ? this._spawnFor(tag)?.id : null)
      if (pos) this._teleport({ target: arrivingNode, mode: 'pos', pos, yaw })
      else if (marker) this._teleport({ target: arrivingNode, mode: 'node', node: marker, yaw })
      else if (yaw !== undefined) this._routeActor(arrivingNode).setYaw(yaw * DEG)
    }
    if (target.id === p.activeSceneId) place()
    else {
      this._sceneTransitioning = true
      this._clearInput()
      try {
        if (!this._restoringPhysical) { this._rememberEventPhysics(); this._gpCapture() }
        this._sceneSignalReady = false
        this._sceneClearRuntime()
        this._prefabClearRuntime()
        // Los callbacks de salida aún disponen de su GameMode y de los cuerpos físicos.
        this.ed.nodeLifecycle.stop()
        this._persistBeforeScene()
        this._teardownScene()
        const resume = () => {
          this._persistAfterScene()
          this._setupScene()
          if (!this._restoringPhysical) {
            this._sceneSignalReady = true
            this.ed.nodeLifecycle.start()
          }
        }
        let ok = false
        try {
          const mounting = Promise.resolve(this.rt.switchScene(target.id))
          this._sceneMountTask = mounting
          try { ok = await mounting } finally { if (this._sceneMountTask === mounting) this._sceneMountTask = null }
        }
        catch (e) {
          if (current()) {
            try { resume() } catch (restoreError) { this.game?.report?.(restoreError, 'Recuperación de escena') }
          }
          this.ed._persistRetainIds = null
          recover()
          throw e
        }
        if (!current()) return NEVER
        if (!ok) { this.ed._persistRetainIds = null; resume(); recover(); throw new Error('No se pudo cargar la escena') }
        this._persistAfterScene()
        this._cameraReset()
        this.vp.playing = true
        this.vp.camera = this.cam
        this.showPlayView()
        await loadNavCache(this.ed)
        if (!current()) return NEVER
        this._setupScene()
        place()
        if (!this._restoringPhysical) {
          this._sceneSignalReady = true
          this.ed.nodeLifecycle.start()
          if (!this.film) await this._startWorldStreaming()
        }
        if (!current()) return NEVER
      } finally { if (this._referenceSession === session) this._sceneTransitioning = false }
    }
    if (inSeconds > 0) {
      if (incoming.delay > 0 && fadeIn === undefined) { await wait(incoming.delay); if (!current()) return NEVER }
      reveal(inSeconds)
    } else if (outSeconds > 0) recover()
    this.audio?.resetSources({ keep: new Set(this._persistObjects?.keys() || []) })
    if (!this._restoringPhysical) await this.game.emit('scene', { scene: target.name })
    if (!current()) return NEVER
    if (this.game.db.system?.autosaveScene && !this.game.saves.busy) this.game.saves.autosave()
  },
}
