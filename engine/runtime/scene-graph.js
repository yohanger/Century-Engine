// SceneGraph: la escena viva (visor, nodos, modelos, terrenos y render) sin edición.
// No importa el store ni el editor: lee el proyecto y la vista a través de `host` (lo inyecta quien lo use: el editor o el juego exportado):
//   host.project            proyecto en curso (objetos, entorno, render, base de datos, prefabs…)
//   host.view               opciones de vista (luces, wireframe, terreno, follaje, renderMethod…)
//   host.getObject(id)      objeto del proyecto por id
//   host.assetData(id)      → { name, bytes } | null        host.assetImage(id) → HTMLImageElement | null
//   host.toast?(msg, kind, ms)     host.foliageCounts?(counts)
// El editor sobrescribe los ganchos `_node*`, `_sceneLoading`, `_renderApplied` y `isPlaying` para sus gizmos, selección y modo Jugar.
import * as THREE from 'three'
import { SpectralWater } from './fluids/spectral-water.js'
import { Viewport } from './viewport/viewport.js'
import { Terrain } from './geometry/terrain.js'
import { deserializeAll } from './geometry/terrains.js'
import { Foliage, setFoliageImageLoader } from './geometry/foliage.js'
import { lightMult } from './render/lightfx.js'
import { setPbrEnv } from './render/pbr.js'
import { LeafFX } from './geometry/leaves.js'
import { CritterSystem } from './critters/system.js'
import { RadianceSceneSession } from '../integrations/radiance/session.js'
import { effectiveLightMobility } from '../integrations/radiance/light-snapshot.js'
import { mobilityResolver } from './nodes/mobility.js'
import { objectsMethods } from './scene/objects.js'
import { NodeLifecycle } from './scene/node-lifecycle.js'
import { validateNodeTree } from './nodes/hierarchy.js'
import { modelsMethods } from './scene/models.js'
import { SceneResources } from './scene/resources.js'
import { makeWaterFxUniforms } from './geometry/waterfx.js'
import { makeRippleState } from './geometry/waterripple.js'
import { makeWetUniforms } from './render/wetlib.js'
import { makeWindUniforms } from './render/windlib.js'
import { texturesMethods } from './scene/textures.js'
import { waterMethods } from './scene/water.js'
import { brushesMethods } from './scene/brushes.js'
import { terrainMethods } from './scene/terrain.js'
import { environmentMethods } from './scene/environment.js'

export class SceneGraph {
  constructor(container, host) {
    this.host = host
    Terrain.loader = host.assetImage
    setFoliageImageLoader(host.assetImage)
    Foliage.modelLookup = (id) => this.models.get(id)
    this.vp = new Viewport(container)
    this._createSceneEffects()
    const sg = this
    this.pbrEnvironment = {
      get look() { return sg.vp.pipeline.config?.look || 'clasico' },
      get time() { return sg.vp.shaderTime },
      get defaultShader() { return sg.vp.pipeline.config?.shader || '' },
      get psxUniforms() { return sg.vp.pipeline.config?.psx && sg.vp.pipeline.config.psxSnap > 0 ? sg.vp.psxUniforms : null },
      get shaders() { return sg.host.project?.shaders || [] },
      get materials() { return sg.host.project?.materials || [] },
      get meshes() { return sg.host.project?.meshes || [] },
      getMap: (id, srgb, flipY) => sg._mapTexture(id, srgb, flipY),
      getTexture: (key, create) => sg.resources.texture(key, create),
    }
    setPbrEnv(this.pbrEnvironment)
    this.dom = this.vp.dom
    this.streamedTerrains = new Set()
    this.terrains = []
    this._activeId = null
    this.nodes = new Map()
    this.vp.pipeline.occlusion.graph = this
    this.nodeLifecycle = new NodeLifecycle(this)
    this.resources = new SceneResources('SceneGraph')
    this.objectsGroup = new THREE.Group()
    this.vp.world.add(this.objectsGroup)
    this.radiance = this.vp.radiance = new RadianceSceneSession(this)
  }

  // =================== ganchos (el editor los sobrescribe) ===================
  /** ¿Se está jugando? */
  get isPlaying() { return false }
  get models() { return this.resources.models }
  get waterUniforms() { return this.resources.state('water:map', makeWaterFxUniforms, u => u.rtWM.value?.dispose()) }
  get wetUniforms() { return this.resources.state('water:wet', makeWetUniforms) }
  get rippleState() { return this.resources.state('water:ripples', makeRippleState) }
  terrainContext(projectId = this.host.project?.id) {
    const scope = this.resources
    return { wetUniforms: this.wetUniforms, windUniforms: this.vp.windUniforms,
      image: id => scope.closed ? null : this.host.assetImage(id, projectId),
      model: id => scope.closed ? null : scope.models.get(id) }
  }
  get modelClips() { return this.resources.modelClips }
  get modelBaseClips() { return this.resources.modelBaseClips }
  get _captures() { return this.resources.captures }
  set _captures(value) { this.resources.captures = value }
  get _maps() { return this.resources.maps }
  get _roadTex() { return this.resources.roadTextures }
  get _roadTexLoading() { return this.resources.roadLoading }
  get _roadTexFailed() { return this.resources.roadFailed }
  get _spriteTex() { return this.resources.sprites }
  get _spriteLoading() { return this.resources.spriteLoading }
  get _spriteFailed() { return this.resources.spriteFailed }

  _createSceneEffects() {
    this.vp.critters = new CritterSystem(this.vp.scene, {
      scene: this.vp.scene, camera: () => this.vp.camera,
      terrains: () => this.terrains, objects: () => this.host.project?.objects,
      nodes: () => this.nodes, ground: (x, z) => this.groundAt(x, z),
      waterAt: (x, z) => (this._activeWaterWorld || this._physicalWaterView?.water)?.at?.(x, z) ?? null,
      soilAt: (x, z) => {
        const water = this._activeWaterWorld || this._physicalWaterView?.water
        for (const r of water?.regions?.values() || []) {
          if (!r.hydrology || !r.contains(x, z)) continue
          return r.moistureAt(Math.floor((x - r.x) / r.dx), Math.floor((z - r.z) / r.dz))
        }
        return null
      }
    })
    this.vp.leaves = new LeafFX(this.vp.scene)
    this.vp.leafTerrains = () => this.terrains
  }

  /** Cambia la escena gráfica sin crear otro contexto WebGL ni exponer el árbol editorial al gameplay. */
  enterPlayScene(scope, onSaved) {
    const vp = this.vp
    const saved = { scene: vp.scene, world: vp.world, objectsGroup: this.objectsGroup,
      critters: vp.critters, leaves: vp.leaves, resources: this.resources, psxUniforms: vp.psxUniforms,
      shaderTime: vp.shaderTime, windUniforms: vp.windUniforms, radiance: this.radiance,
      nodes: this.nodes, terrains: this.terrains, activeId: this._activeId, streamedTerrains: this.streamedTerrains,
      retainedNodes: this._retainedNodes, persistRetainIds: this._persistRetainIds }
    const scene = new THREE.Scene(), world = new THREE.Group(), objects = new THREE.Group()
    scene.add(world); world.add(objects)
    const uniforms = { size: { value: new THREE.Vector2(1, 1) }, step: { value: 0 }, phase: { value: new THREE.Vector2(0, 0) } }
    const radiance = new RadianceSceneSession(this)
    onSaved(saved)
    vp.critters = null; vp.leaves = null
    vp.scene = scene; vp.world = world; this.objectsGroup = objects
    this.nodes = new Map(); this.terrains = []; this._activeId = null; this.streamedTerrains = new Set()
    this._retainedNodes = null; this._persistRetainIds = null
    this.radiance = vp.radiance = radiance
    vp.psxUniforms = uniforms; vp.shaderTime = { value: 0 }; vp.windUniforms = makeWindUniforms(); this.resources = scope
    this._createSceneEffects()
    vp.pipeline.sceneChanged()
    return saved
  }

  exitPlayScene(saved) {
    if (!saved) return
    const vp = this.vp, scope = this.resources
    if (scope === saved.resources && vp.scene === saved.scene) return
    const errors = []
    try { this.radiance.dispose() } catch (error) { errors.push(error) }
    for (const effect of [vp.critters, vp.leaves]) {
      try { effect?.dispose() } catch (error) { errors.push(error) }
    }
    try {
      vp.scene = saved.scene; vp.world = saved.world
      this.radiance = vp.radiance = saved.radiance
      // El mundo estacionado vuelve al mismo renderer después de que Play usó sus pases de sombra.
      this.radiance.invalidateRasterShadows()
      this.objectsGroup = saved.objectsGroup
      this.nodes = saved.nodes; this.terrains = saved.terrains; this._activeId = saved.activeId
      this.streamedTerrains = saved.streamedTerrains; this._retainedNodes = saved.retainedNodes; this._persistRetainIds = saved.persistRetainIds
      this._lutScope = null; this._wmSig = null
      vp.critters = saved.critters; vp.leaves = saved.leaves; vp.psxUniforms = saved.psxUniforms
      vp.shaderTime = saved.shaderTime; vp.windUniforms = saved.windUniforms
      this.resources = saved.resources
      try { if (scope !== saved.resources) scope.close() } catch (error) { errors.push(error) }
    } finally { vp.pipeline.sceneChanged() }
    if (errors.length) throw new AggregateError(errors, 'Error al liberar el mundo de ejecución')
  }

  /** Los recursos accesibles por los scripts se decodifican desde los archivos de autoría, no desde las instancias del editor. */
  async preparePlayResources(project) {
    const scope = new SceneResources('PlayWorld')
    scope.captures = project.captures || []
    try {
      for (const model of project.models || []) {
        if (!this.models.has(model.id)) continue
        const data = await this.host.assetData(model.id, project.id)
        if (!data) throw new Error(`Modelo no disponible para Play: ${model.id}`)
        await this.registerModel(model.id, data.bytes, model.name || data.name, { project, scope })
      }
      return scope
    } catch (error) {
      scope.close()
      throw error
    }
  }
  _sceneLoading() {}
  _nodeReplacing(_old) {}
  _nodeBuilt(_obj, _node) {}
  _nodeSynced(_obj, _id) {}
  _nodeRemoving(_node) {}
  _nodeRemoved(_id) {}
  _renderApplied() {}

  // =================== proyecto ===================
  /** Monta un proyecto: la escena activa + los modelos binarios del proyecto. `models` = metadatos (nombre por id). */
  async loadProject(rec, assets, models = [], onModels, project = this.host.project) {
    const previousResources = this.resources
    const names = new Map(models.map((m) => [m.id, m.name]))
    await this.loadScene(rec, () => { this.resources = new SceneResources('Editor/Runtime'); previousResources.close() }, project?.id)
    await onModels?.(0, assets?.length ?? 0)
    const required = new Set((project?.objects || []).map(o => o.modelId).filter(Boolean))
    let loaded = 0
    for (const a of assets || []) {
      try { await this.registerModel(a.assetId, a.bytes, names.get(a.assetId) || a.name, { project }) } catch (e) { if (required.has(a.assetId)) throw new Error(`Modelo necesario no legible: ${a.name}`, { cause: e }); console.warn('Modelo no legible', a.name, e) }
      await onModels?.(++loaded, assets.length)
    }
    for (const id of required) if (!this.resources.models.has(id)) throw Error(`Modelo necesario no disponible: ${id}`)
  }

  async prepareSceneFrame(report = () => {}, signal = null) {
    const project = this.host.project, sceneId = project?.activeSceneId
    const scope = this.resources, vp = this.vp, scene = vp.scene, radiance = this.radiance
    const generation = vp.pipeline.contextGeneration
    const cancellation = signal ? AbortSignal.any([scope.signal, signal]) : scope.signal
    const wait = async task => {
      cancellation.throwIfAborted()
      let onAbort
      try {
        const cancelled = new Promise((_, reject) => {
          onAbort = () => reject(cancellation.reason)
          cancellation.addEventListener('abort', onAbort, { once: true })
        })
        return await Promise.race([Promise.resolve().then(() => {
          cancellation.throwIfAborted()
          return task()
        }), cancelled])
      } finally { cancellation.removeEventListener('abort', onAbort) }
    }
    const check = () => {
      cancellation.throwIfAborted()
      if (scope.closed || this.resources !== scope || this.host.project !== project || project?.activeSceneId !== sceneId || vp.scene !== scene || this.radiance !== radiance) throw Error('Preparación de escena obsoleta')
      if (!vp.pipeline.available || vp.pipeline.contextGeneration !== generation) throw Error('Generación WebGL2 no disponible')
    }
    check()
    await wait(() => report('textures'))
    check()
    const terrains = this.terrains.filter(t => t.enabled !== false)
    await wait(() => Promise.all(terrains.map(t => t.textureTask)))
    check()
    for (const t of terrains) if (t.textureError) throw t.textureError
    while (scope.mapLoading.size || scope.roadLoading.size || scope.spriteLoading.size) {
      const maps = [...scope.mapLoading.entries()]
      await wait(() => Promise.all([...maps.map(([, task]) => task), ...scope.roadLoading.values(), ...scope.spriteLoading.values()]))
      check()
      for (const [key] of maps) if (!scope.maps.has(key)) throw Error(`Textura no disponible: ${key}`)
    }
    if (scope.mapFailed.size) throw new AggregateError([...scope.mapFailed.values()], 'No se pudieron cargar los mapas de materiales')
    if (scope.roadFailed.size || scope.spriteFailed.size) throw Error('No se pudieron cargar las texturas de la escena')
    await wait(() => report('radiance'))
    check()
    await wait(() => radiance.prepareScene(vp.directLightingEnabled))
    check()
    await wait(() => report('frame'))
    check()
    const gl = vp.pipeline.renderer.getContext()
    vp.pipeline.drawScene(0)
    check()
    const error = gl.getError()
    if (error !== gl.NO_ERROR) throw Error(`Primer fotograma: error WebGL ${error}`)
  }

  /** Cambia solo la escena (terreno + nodos); los modelos del proyecto siguen cargados. */
  async loadScene(rec, afterUnload = null, projectId = undefined, transition = null) {
    const entering = transition === 'enter-play', restoring = transition === 'exit-play'
    if (entering) await this.radiance.settleForWorldSwitch()
    const errors = []
    const release = fn => { try { fn() } catch (error) { errors.push(error) } }
    if (!entering) {
      release(() => this.radiance.clearLights())
      release(() => this.radiance.reset())
    }
    release(() => this._spectralWater?.dispose()); this._spectralWater = null; this._previewWaterWorld = null
    const resumeLifecycle = this.nodeLifecycle.active
    release(() => this.nodeLifecycle.stop())
    release(() => this._releaseViewDiagnosticLod())
    clearTimeout(this._wmTimer); this._wmTimer = 0
    clearTimeout(this._brTimer); this._brTimer = 0
    release(() => this._sceneLoading())
    release(() => this.hidePhysicalWater())
    this._physicalPreviewSig = null
    this._rainMeshes = null
    if (entering && errors.length) throw new AggregateError(errors, 'No se pudo suspender el mundo editorial')
    if (!entering) {
      // Los nodos persistentes solo sobreviven a cambios de nivel dentro del mismo PlayWorld.
      const retained = restoring ? new Set() : this._persistRetainIds || new Set()
      this._retainedNodes = new Map([...this.nodes].filter(([id]) => retained.has(id)))
      for (const n of [...this.objectsGroup.children]) release(() => this.objectsGroup.remove(n))
      for (const [id, n] of this.nodes) {
        if (retained.has(id)) continue
        release(() => this._disposeNode(n))
      }
      this.nodes.clear()
      for (const t of this.terrains) release(() => this._unmountPiece(t))
      this.terrains = []
    }
    try {
      afterUnload?.()
      if (!restoring) {
        this.terrains = deserializeAll(rec.terrain, this.terrainContext(projectId))
        this._activeId = this.terrains[0].id
        for (const t of this.terrains) this._mountPiece(t)
      }
      this._terrainVer = (this._terrainVer || 0) + 1
      this._wmVer = (this._wmVer || 0) + 1; this._wmSig = null
      this._foliageCounts()
      this.applyView()
      this.vp.setGrid(rec.settings.gridSize, Math.max(rec.terrain.size, 32))
      this.syncSettings(rec.settings)
      this.applyRender()
      if (resumeLifecycle && !entering && !restoring) this.nodeLifecycle.start()
      this.vp.requestRender()
    } catch (error) { errors.push(error) }
    if (errors.length) throw new AggregateError(errors, 'No se pudo completar la carga de escena')
  }

  /** Devuelve al mundo las mismas instancias, sin construirlas de nuevo. */
  restoreRetainedNodes(objects) {
    const held = this._retainedNodes || new Map()
    const ids = new Set(objects.map((o) => o.id))
    for (const [id, node] of held) {
      const collision = this.nodes.get(id)
      if (collision && collision !== node) this.removeObject(id)
      this.nodes.set(id, node)
      this.radiance.setLight(node._lfNodeOwner, node)
    }
    for (const o of objects) {
      const node = held.get(o.id)
      if (!node) continue
      // Si su padre no sigue vivo, queda como raíz sin cambiar su posición mundial.
      if (o.parentId && !ids.has(o.parentId)) {
        node.updateWorldMatrix(true, false)
        const matrix = node.matrixWorld.clone()
        this.objectsGroup.add(node)
        matrix.decompose(node.position, node.quaternion, node.scale)
        o.parentId = null
      } else this._attach(o, node)
      node.updateMatrixWorld(true)
    }
    this._retainedNodes = null
    this.nodeLifecycle.sync()
    this.vp.requestRender()
  }

  discardRetainedNodes() { this._retainedNodes = null }

  // =================== sincronización con el estado ===================
  syncAll() {
    validateNodeTree(this.host.project.objects)
    this._syncingAll = true
    try {
      const ids = new Set(this.host.project.objects.map((o) => o.id))
      for (const id of [...this.nodes.keys()]) if (!ids.has(id)) this.removeObject(id)
      for (const o of this.host.project.objects) this.syncObject(o.id)
      this._refreshDecals()
      this._refreshTriMeshShapes()
      this._refreshAutoFitBoxes()
    } finally { this._syncingAll = false }
    this.nodeLifecycle.sync()
  }

  _ctx() {
    const sg = this, scope = this.resources
    return scope.state('node-context', () => {
      const current = () => {
        if (scope.closed || sg.resources !== scope) throw new Error('Contexto de escena inactivo')
        return sg
      }
      return Object.freeze({
        get resources() { current(); return scope },
        get waterUniforms() { return current().waterUniforms },
        get rippleState() { return current().rippleState },
        get windUniforms() { return current().vp.windUniforms },
        getModelScene: id => current().models.get(id),
        getModelMap: (id, srgb, flipY) => current()._mapTexture(id, srgb, flipY),
        getDatabase: () => current().host.project?.database,
        getPrefab: id => current().host.project?.prefabs?.find(p => p.id === id) || null,
        heightAt: (x, z) => current().groundAt(x, z),
        get terrainVersion() { return current()._terrainVer || 0 },
        getTexture: (id, mode) => current()._roadTexture(id, mode),
        getSpriteTexture: id => current().spriteTexture(id),
        getDecalTarget: id => current().nodes.get(id) || null,
      })
    })
  }

  // =================== animación de la escena por fotograma ===================
  /** Parpadeo de luces y agua. Devuelve true si algo se animó (ya pidió el redibujado). */
  _sceneFrame(dt) {
    let animated = false
    if (!this.isPlaying) this.refreshPhysicalWaterPreview()
    const water=this._activeWaterWorld || this._physicalWaterView?.water || this._previewWaterWorld
    if(water?.bodies.length){
      this._spectralWater ||= new SpectralWater(this)
      this._spectralWater.reconcile(water)
      if(this._spectralWater.update(dt))animated=true
    }else if(this._spectralWater){this._spectralWater.dispose();this._spectralWater=null}
    const tsec = performance.now() / 1000
    let resolveMobility
    for (const [id, n] of this.nodes) {
      n.userData?.updateFlareCamera?.(this.vp.camera)
      const fx = n.userData?.fx
      if (fx && fx.style && n.userData.light?.visible !== false) {
        const obj = n._lfNodeOwner ?? this.host.getObject?.(id) ?? this.host.project?.objects?.find(obj => obj.id === id)
        const mode = obj && effectiveLightMobility(obj, n, resolveMobility ??= mobilityResolver(this.host.project?.objects || []))
        const intensity = mode === 'Static' ? fx.base : fx.base * lightMult(fx.style, tsec, fx.speed, fx.amount, fx.phase)
        if (n.userData.light.intensity !== intensity) {
          n.userData.light.intensity = intensity
          n.userData.refreshLightEffects?.()
          if (!this.isPlaying) this.radiance.markLightPreview(obj)
          animated = true
        }
      }
    }
    for (const item of this._physicalWaterView?.items.values() || []) {
      item.u.rtTime.value = tsec
      item.u.rtFaceted.value = this.vp.pipeline.config?.psx ? 1 : 0
    }
    for (const n of this.nodes.values()) {
      const u = n.userData
      if (u.waterU && n.visible) { u.waterU.rtTime.value = tsec; if (u.waterMove) animated = true }
    }
    if (animated) this.vp.requestRender()
    return animated
  }

  dispose() {
    this.radiance.dispose()
    this._spectralWater?.dispose();this._spectralWater=null
    this._viewDiagnosticDestroyed = true
    this._releaseViewDiagnosticLod()
    this.nodeLifecycle.stop()
    clearTimeout(this._wmTimer)
    clearTimeout(this._brTimer)
    this.hidePhysicalWater()
    this._rainMeshes = null
    const errors = []
    const release = fn => { try { fn() } catch (error) { errors.push(error) } }
    for (const n of this.nodes.values()) release(() => this._disposeNode(n))
    this.nodes.clear()
    for (const t of this.terrains) release(() => this._unmountPiece(t))
    this.terrains = []
    release(() => this._disposeModelDecoders())
    release(() => this.resources.close())
    release(() => this.vp.dispose())
    if (errors.length) throw new AggregateError(errors, 'Error al liberar SceneGraph')
  }
}

// Los métodos viven en engine/runtime/scene/*.js. Se copian los descriptores (no Object.assign) para que los getters no se ejecuten al mezclar.
function mixin(cls, methods) { Object.defineProperties(cls.prototype, Object.getOwnPropertyDescriptors(methods)) }
mixin(SceneGraph, objectsMethods)
mixin(SceneGraph, modelsMethods)
mixin(SceneGraph, texturesMethods)
mixin(SceneGraph, waterMethods)
mixin(SceneGraph, brushesMethods)
mixin(SceneGraph, terrainMethods)
mixin(SceneGraph, environmentMethods)
