import { requireSceneGameManager } from '../scene/world-settings.js'
// Guardado en el modo Jugar: el almacenamiento (el del host, por proyecto) y lo que toca el mundo al guardar/cargar
// El host captura instancias, nodos, agua y rigs. SaveManager conserva el estado lógico.
import { KeyedStorageBackend } from './saves.js'

const finiteVector = (value, length) => Array.isArray(value) && value.length === length && value.every(Number.isFinite)

function validateNodeStates(nodes, ids = new Set()) {
  for (const node of nodes) {
    if (!node || typeof node.id !== 'string' || !node.id || ids.has(node.id) || typeof node.type !== 'string' ||
      ((node.position !== undefined || node.quaternion !== undefined) &&
        (!finiteVector(node.position, 3) || !finiteVector(node.quaternion, 4) || Math.abs(Math.hypot(...node.quaternion) - 1) > 1e-3)) ||
      (node.scale !== undefined && !finiteVector(node.scale, 3)) ||
      (node.visualScale !== undefined && !finiteVector(node.visualScale, 3)) ||
      (node.velocity !== undefined && !finiteVector(node.velocity, 3)) ||
      (node.angularVelocity !== undefined && !finiteVector(node.angularVelocity, 3)) ||
      (node.active !== undefined && typeof node.active !== 'boolean') ||
      (node.visible !== undefined && typeof node.visible !== 'boolean'))
      throw new Error('Cargar: estado o identidad de nodo inválidos')
    ids.add(node.id)
  }
}

export const saveMethods = {
  _captureWorldNodeState(obj, node) {
    const held = this._rigForObject?.(obj.id)?.vm.held.has(obj.id)
    const state = { id: obj.id, type: obj.type }
    if (!held) {
      state.position = node.position.toArray()
      state.quaternion = node.quaternion.toArray()
      state.scale = node.scale.toArray()
      const visual = node.userData?.visual
      if (visual && visual !== node) state.visualScale = visual.scale.toArray()
    }
    const active = node.userData?._lfRuntimeActive
    const visible = node.userData?._lfRuntimeVisible
    if (active !== undefined) state.active = active
    if (visible !== undefined) state.visible = visible
    const character = this.phys?.nodeSpatial?.characterState(obj.id)
    const rigid = this.phys?.rigidNodes?.get(node)
    if (character) state.velocity = [...character.velocity]
    if (rigid) {
      state.velocity = this.phys.bodies.velocityOf(rigid)
      state.angularVelocity = this.phys.bodies.angularVelocityOf(rigid)
    }
    return state
  },

  /** Las instancias genéricas conservan sus IDs para que el estado lógico pueda referenciarlas. */
  _captureInstanceSnapshots() {
    const result = []
    for (const [kind, registry] of [['scene', this._runtimeSceneInstances], ['prefab', this._runtimePrefabInstances]]) {
      for (const owner of registry?.values() || []) {
        if (owner.scene !== this.project.activeSceneId) continue
        const root = owner.objects[0]
        const source = kind === 'prefab' ? root.prefabId : root.props?.sceneId
        if (!source) throw new Error(`Guardar: instancia sin recurso fuente (${root.id})`)
        const nodes = owner.objects.map(obj => {
          const node = this.ed.nodes.get(obj.id)
          if (!node) throw new Error(`Guardar: nodo de instancia ausente (${obj.id})`)
          return this._captureWorldNodeState(obj, node)
        })
        result.push({ kind, source, rootId: root.id, parentId: root.parentId ?? null,
          ...(kind === 'prefab' ? { revision: root.prefabRev ?? null } : {}), nodes })
      }
    }
    return result
  },

  _validateInstanceSnapshots(instances, sceneId) {
    if (instances === undefined) return null
    if (!Array.isArray(instances)) throw new Error('Cargar: lista de instancias inválida')
    const ids = new Set()
    const roots = new Map()
    for (const instance of instances) {
      if (!instance || !['scene', 'prefab'].includes(instance.kind) || typeof instance.source !== 'string' ||
        typeof instance.rootId !== 'string' || !instance.rootId || !Array.isArray(instance.nodes) ||
        instance.nodes[0]?.id !== instance.rootId || (instance.parentId !== null &&
          (typeof instance.parentId !== 'string' || !instance.parentId)))
        throw new Error('Cargar: instancia inválida')
      const source = (instance.kind === 'prefab' ? this.project.prefabs : this.project.scenes)?.find(s => s.id === instance.source)
      if (!source || (instance.kind === 'prefab' && (source.rev ?? null) !== instance.revision) ||
        (instance.kind === 'scene' && source.id === sceneId))
        throw new Error(`Cargar: recurso de instancia ausente o modificado (${instance.source})`)
      if (instance.kind === 'prefab' && (instance.nodes.length !== source.objects?.length ||
        instance.nodes.some((n, i) => n?.type !== source.objects[i].type)))
        throw new Error('Cargar: el árbol del Prefab ha cambiado')
      validateNodeStates(instance.nodes, ids)
      for (const node of instance.nodes) roots.set(node.id, instance)
    }
    for (const instance of instances) {
      const parent = roots.get(instance.parentId)
      if (parent && (instance.kind !== 'prefab' || parent.kind !== 'scene'))
        throw new Error('Cargar: jerarquía de instancias incompatible')
    }
    if (sceneId === this.project.activeSceneId) {
      const transient = new Set()
      for (const registry of [this._runtimePrefabInstances, this._runtimeSceneInstances])
        for (const owner of registry?.values() || []) for (const id of owner.ids) transient.add(id)
      const authored = new Set(this.project.objects.filter(o => !transient.has(o.id)).map(o => o.id))
      for (const id of ids) if (authored.has(id)) throw new Error(`Cargar: ID de instancia coincide con nodo autoral (${id})`)
      for (const instance of instances) if (instance.parentId && !authored.has(instance.parentId) && !ids.has(instance.parentId))
        throw new Error(`Cargar: padre de instancia inexistente (${instance.parentId})`)
    }
    return instances
  },

  _applyInstanceNodeStates(states) {
    const objects = new Map(this.project.objects.map(obj => [obj.id, obj]))
    const entries = states.map(state => {
      const obj = objects.get(state.id)
      const node = this.ed.nodes.get(state.id)
      if (!obj || obj.type !== state.type || !node) throw new Error(`Cargar: nodo de instancia incompatible (${state.id})`)
      const visual = node.userData?.visual
      if (state.visualScale !== undefined && (!visual || visual === node))
        throw new Error(`Cargar: escala visual incompatible (${state.id})`)
      const character = this.phys?.nodeSpatial?.characterState(state.id)
      const rigid = this.phys?.rigidNodes?.get(node)
      if (state.velocity && !character && !rigid) throw new Error(`Cargar: cuerpo físico de instancia ausente (${state.id})`)
      if (state.angularVelocity && !rigid) throw new Error(`Cargar: RigidBody3D de instancia ausente (${state.id})`)
      return { state, obj, node, visual, character, rigid }
    })
    // Teletransportar después de configurar todas las transformaciones locales; las
    // velocidades se restauran al final porque Jolt puede reiniciarlas al teletransportar.
    const changed = new Set(entries.filter(e => e.state.position || e.state.scale || e.state.visualScale).map(e => e.node))
    for (const { state, node, visual } of entries) {
      if (state.position) {
        node.position.fromArray(state.position)
        node.quaternion.fromArray(state.quaternion)
      }
      if (state.scale) node.scale.fromArray(state.scale)
      if (state.visualScale) visual.scale.fromArray(state.visualScale)
    }
    for (const node of changed) {
      let parent = node.parent
      while (parent && !changed.has(parent)) parent = parent.parent
      if (parent) continue
      node.updateWorldMatrix(true, true)
      this.phys?.syncNode(node)
    }
    for (const { state, character, rigid } of entries) {
      if (state.velocity) {
        if (character) this.phys.nodeSpatial.setVelocity(state.id, state.velocity)
        else this.phys.bodies.setVelocity(rigid, state.velocity)
      }
      if (state.angularVelocity) this.phys.bodies.setAngularVelocity(rigid, state.angularVelocity)
    }
    if (entries.some(({ state, node }) => state.active !== undefined && state.active !== node.userData._lfRuntimeActive ||
      state.visible !== undefined && state.visible !== node.userData._lfRuntimeVisible)) {
      for (const { state, node } of entries) {
        if (state.active !== undefined) node.userData._lfRuntimeActive = state.active
        if (state.visible !== undefined) node.userData._lfRuntimeVisible = state.visible
      }
      for (const obj of this.project.objects) {
        const node = this.ed.nodes.get(obj.id)
        if (!node) continue
        this._nodeVisualState(obj, node)
        this.audio?.setNodeEnabled?.(obj.id, this._nodeEnabled(obj))
      }
      this._syncNodeActivationPhysics()
      this.ed.nodeLifecycle?.sync()
    }
  },

  async _restoreInstanceSnapshots(instances) {
    if (instances === null) return []
    // Los Prefabs pueden depender de una escena instanciada, nunca al revés.
    const created = []
    try {
      for (const registry of [this._runtimePrefabInstances, this._runtimeSceneInstances]) {
        for (const owner of [...(registry?.values() || [])]) {
          if (registry === this._runtimePrefabInstances) this._prefabDestroy(owner.rootId, true)
          else this._sceneDestroy(owner.rootId, true)
        }
      }
      for (const kind of ['scene', 'prefab']) for (const instance of instances.filter(i => i.kind === kind)) {
        const options = instance.parentId ? { parent: instance.parentId } : {}
        const ids = instance.nodes.map(n => n.id)
        const apply = () => this._applyInstanceNodeStates(instance.nodes)
        if (kind === 'scene') await this._sceneInstantiate(instance.source, options, { rootId: instance.rootId, ids, afterPhysics: apply })
        else this._prefabInstantiate(instance.source, options, apply, ids)
        created.push(instance)
      }
      return created
    } catch (error) {
      this._discardRestoredInstances(created)
      throw error
    }
  },

  _discardRestoredInstances(instances) {
    for (const instance of [...instances].reverse()) {
      if (instance.kind === 'prefab') this._prefabDestroy(instance.rootId, true)
      else this._sceneDestroy(instance.rootId, true)
    }
  },


  _captureInteractions() {
    return [...(this._interactions?.values() || [])].filter(source => this._interactionAttached(source)).map(source => {
      const vm = source.rig?.vm
      const slots = source.options.slots.map(slot => {
        const handle = source.rig.api.slot(slot.id)
        return { ...slot, pos: handle.position, rot: handle.rotation, scale: handle.scale }
      })
      return {
        options: { ...source.options, slots, vmVisible: vm?.visible ?? source.options.vmVisible },
        held: [...(vm?.held.values() || [])].map(entry => ({ id: entry.id, slot: entry.slot,
          position: entry.node.position.toArray(), quaternion: entry.node.quaternion.toArray(), scale: entry.node.scale.toArray() })),
        stashed: [...(vm?.stash.keys() || [])],
      }
    })
  },

  _validateWorldRestore(world) {
    if (!world || typeof world !== 'object' || Array.isArray(world)) throw new Error('Cargar: estado de mundo inválido')
    const sceneId = world.scene || this.project.activeSceneId
    requireSceneGameManager(this.project, sceneId)
    this._validateInstanceSnapshots(world.instances, sceneId)
    if (world.player?.mode && world.player.mode !== 'none' || world.held?.length || world.stashed?.length)
      throw new Error('La partida usa el formato especializado anterior. Su archivo se conserva y requiere conversión explícita.')
    const instances = world.instances?.flatMap(instance => instance.nodes.map(node => node.id)) || []
    if (world.nodes !== undefined) {
      if (!Array.isArray(world.nodes)) throw new Error('Cargar: lista de nodos inválida')
      validateNodeStates(world.nodes, new Set(instances))
    }
    if (world.interactions === undefined) return
    if (!Array.isArray(world.interactions)) throw new Error('Cargar: lista de interacciones inválida')
    const owners = new Set(), attachments = new Set()
    const ref = value => typeof value === 'string' && value.length > 0
    for (const binding of world.interactions) {
      const options = binding?.options
      if (!ref(options?.actor) || !ref(options?.view) || owners.has(options.actor) ||
        !Array.isArray(options.slots) || !Array.isArray(binding.held) || !Array.isArray(binding.stashed))
        throw new Error('Cargar: rig de interacción inválido')
      owners.add(options.actor)
      const slots = new Set(options.slots.map(slot => slot?.id))
      if ([...slots].some(id => !ref(id)) || slots.size !== options.slots.length)
        throw new Error('Cargar: slots inválidos')
      for (const held of binding.held) {
        if (!ref(held?.id) || !slots.has(held.slot) || !finiteVector(held.position, 3) ||
          !finiteVector(held.quaternion, 4) || Math.abs(Math.hypot(...held.quaternion) - 1) > 1e-3 || !finiteVector(held.scale, 3))
          throw new Error('Cargar: objeto sostenido inválido')
      }
      for (const id of [...binding.held.map(held => held.id), ...binding.stashed]) {
        if (!ref(id) || attachments.has(id)) throw new Error('Cargar: objeto repetido o referencia de rig inválida')
        attachments.add(id)
      }
      if (sceneId === this.project.activeSceneId) {
        const known = new Set(instances)
        const transient = new Set()
        for (const registry of [this._runtimePrefabInstances, this._runtimeSceneInstances])
          for (const instance of registry?.values() || []) for (const id of instance.ids) transient.add(id)
        for (const obj of this.project.objects) if (!transient.has(obj.id)) known.add(obj.id)
        if (![options.actor, options.view, ...binding.stashed, ...binding.held.map(held => held.id)].every(id => known.has(id)))
          throw new Error('Cargar: referencia de interacción no disponible')
      }
    }
  },

  _saveStorage() { return (this._saveBackend ??= new KeyedStorageBackend(this.rt.storage)) },

  captureWorld() {
    this._rememberEventPhysics()
    this._gpCapture()
    const project = this.project
    const scene = project.scenes.find(value => value.id === project.activeSceneId)
    const instances = this._captureInstanceSnapshots()
    const dynamicIds = new Set(instances.flatMap(instance => instance.nodes.map(node => node.id)))
    const nodes = project.objects.flatMap(obj => {
      const node = this.ed.nodes.get(obj.id)
      if (!node || dynamicIds.has(obj.id) || obj.type === 'event' || obj.type === 'gameplayObject') return []
      const state = this._captureWorldNodeState(obj, node)
      state.active = this._nodeEnabled(obj, false)
      state.visible = node.userData._lfRuntimeVisible ?? (obj.visible !== false)
      return [state]
    })
    return {
      scene: scene?.id || '', sceneName: scene?.name || '',
      water: this._waterConnection || this._liquidViews?.length ? this.water.snapshot() : null,
      interactions: this._captureInteractions(),
      instances, nodes,
    }
  },

  async _restoreInteractions(snapshots) {
    if (snapshots === undefined) return
    const saved = new Map(snapshots.map(snapshot => [snapshot.options.actor, snapshot]))
    for (const source of this._interactions?.values() || []) {
      if (!saved.has(source.actor.id)) this._interactionClose(source, true, true)
    }
    for (const snapshot of snapshots) {
      const options = snapshot.options
      const binding = this._interactions?.get(options.actor)
      if (!binding) this._interactionOpen(options)
      else if (binding.view.id !== options.view) throw new Error('Cargar: el rig usa otra vista')
      const source = this._interactions.get(options.actor)
      if (!source.rig && (snapshot.held.length || snapshot.stashed.length))
        throw new Error('Cargar: rig sin slots disponibles')
      if (!source.rig) continue
      source.rig.api.visible = options.vmVisible !== false
      for (const slot of options.slots) {
        const handle = source.rig.api.slot(slot.id)
        handle.position = slot.pos
        handle.rotation = slot.rot
        handle.scale = slot.scale
      }
      for (const id of snapshot.stashed) source.rig.viewModelStash({ target: id })
      for (const held of snapshot.held) {
        await source.rig.viewModelAttach({ target: held.id, slot: held.slot, seconds: 0, emit: false })
        const node = this.ed.nodes.get(held.id)
        node.position.fromArray(held.position)
        node.quaternion.fromArray(held.quaternion)
        node.scale.fromArray(held.scale)
        node.updateMatrixWorld(true)
      }
    }
  },

  async restoreWorld(world) {
    this._validateWorldRestore(world)
    const game = this.game
    const wasMuted = game?._nativeSignalsMuted
    if (game) game._nativeSignalsMuted = true
    this._restoringPhysical = true
    this._clearInput?.()
    let created = []
    try {
      if (!world.scene || world.scene === this.project.activeSceneId) {
        for (const source of this._interactions?.values() || []) {
          const rig = source.rig
          if (!rig) continue
          rig._vmTeardown({ restoreWorld: true, preserveState: true })
          rig._vmSetup()
        }
      } else {
        await this._gotoScene({ scene: world.scene, fadeOut: 0, fadeIn: 0 })
      }
      created = await this._restoreInstanceSnapshots(this._validateInstanceSnapshots(world.instances, this.project.activeSceneId))
      for (const event of this.events || []) {
        const page = event.erased ? -1 : game.activePage(event.props, event.id)
        if (page !== event.pageIdx) this._applyPage(event, page)
      }
      this._restoreEventPhysics()
      this._gpRestore()
      if (world.nodes?.length) this._applyInstanceNodeStates(world.nodes)
      if (world.water != null) {
        if (!this._waterConnection && !this._liquidViews?.length) throw new Error('Agua: esta partida exige una escena con agua física')
        this.water.restore(world.water)
        if (this._waterConnection) this.ed.updatePhysicalWater(this.water)
        this._liquidRender?.()
      }
      await this._restoreInteractions(world.interactions)
      if (!this._sceneSignalReady && this.ed.nodeLifecycle?.scripts) {
        if (!this.film) await this._startWorldStreaming()
        this._sceneSignalReady = true
        this.ed.nodeLifecycle.start()
      }
      return world.scene ? { scene: this.project.scenes.find(scene => scene.id === this.project.activeSceneId)?.name } : null
    } catch (error) {
      this._discardRestoredInstances(created)
      throw error
    } finally {
      this._restoringPhysical = false
      if (game) game._nativeSignalsMuted = wasMuted
    }
  },
}
