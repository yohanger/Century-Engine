import { RadianceEnvironmentSession } from './environment-session.js'
import { withCelestialLights } from './celestial-lights.js'
import { activeSkyMap, isEnvironmentNode, captureHostEnvironment } from './environment-snapshot.js'
import { captureHostLights, effectiveLightMobility, isRadianceEmitter, liveLightInputs } from './light-snapshot.js'
import { mobilityResolver } from '../../runtime/nodes/mobility.js'
import { celestialRole } from '../../runtime/render/sky-cycle.js'
import { captureHostSpatial, createSpatialIdentity, isLightingGeometry } from './spatial-snapshot.js'
import { readReceiverPose } from './deformed-receiver.js'
import { opticalDependenciesChanged } from './optical-material-snapshot.js'
import { removedNodeMobility } from './removal-mobility.js'

const sameBuffer = (a, b) => a.length === b.length && a.every((value, i) => value === b[i])
const sameOptionalBuffer=(a,b)=>!a&&!b||!!a&&!!b&&sameBuffer(a,b)
const sameOpticalAttributes=(a,b)=>sameOptionalBuffer(a.colors,b.colors)&&sameOptionalBuffer(a.normals,b.normals)&&sameOptionalBuffer(a.tangents,b.tangents)&&[0,1,2,3].every(i=>sameOptionalBuffer(a.uvs?.[i],b.uvs?.[i]))

/** Sesión óptica del mundo. Renderer conserva la ejecución y el contexto WebGL. */
export class RadianceSceneSession {
  #graph
  #visual = null
  #visualRenderer = null
  #environment = null
  #environmentEpoch = -1
  #environmentBakeRevision = -1
  #environmentPayload = null
  #environmentError = null
  #environmentFailure = null
  #environmentMembers = new Set()
  #environmentInputsDirty = false
  #skyMotion = null
  #skyMotionFailure = null
  #buildingAll = null
  #load
  #revision = 0
  #instance = null
  #api = null
  #pending = null
  #disposed = false
  #report = null
  #error = null
  #renderer = null
  #gl = null
  #scene = null
  #members = new Map()
  #directIds = new Set()
  #lightsInitialized = false
  #lightChanges = new Map()
  #lightInputs = new Map()
  #resolveMobility = null
  #runtimeLighting = false
  #celestialState = ''
  #previewRoots = new Set()
  #receiversDirty = false
  #receiverChanges = new Set()
  #rasterCastersDirty = true
  #shadowProfile = null
  #shadowLimit = null
  #lighting = null
  #atlas = null
  #atlasPayload = null
  #indirect = null
  #volumePayload = null
  #atlasEpoch = -1
  #atlasJob = null
  #restoreTask = null
  #atlasError = null
  #atlasFailure = null
  #archivesChecked = false
  #invalidatedArchives = null
  #bakePending = false
  #contextCanvas = null
  #contextLost = false
  #contextLosses = 0
  #contextRestores = 0
  #spatialEpoch = 0
  #receivers = new Map()
  #spatial = null
  #spatialJob = null
  #spatialIdentity = createSpatialIdentity()
  #spatialIds = { geometries: new Set(), materials: new Set() }

  constructor(graph, load = () => import('./public-api.ts')) {
    this.#graph = graph
    this.#load = load
  }

  #listenContext(renderer) {
    const canvas = renderer.domElement
    if (canvas === this.#contextCanvas) return
    this.#unlistenContext()
    if (!canvas?.addEventListener) return
    this.#contextCanvas = canvas
    canvas.addEventListener('webglcontextlost', this.#onContextLost)
    canvas.addEventListener('webglcontextrestored', this.#onContextRestored)
  }

  #unlistenContext() {
    this.#contextCanvas?.removeEventListener('webglcontextlost', this.#onContextLost)
    this.#contextCanvas?.removeEventListener('webglcontextrestored', this.#onContextRestored)
    this.#contextCanvas = null
  }

  #onContextLost = event => {
    event.preventDefault()
    if (this.#disposed || this.#contextLost) return
    this.#contextLost = true
    this.#contextLosses++
    this.#revision++
    this.#pending = null
    this.#buildingAll?.abort()
    this.#atlasJob?.abort()
    this.#spatialJob?.abort()
    // Retirar las capas en orden inverso de composición antes de restaurar la generación GPU.
    const releases = [
      () => this.releaseVisual(),
      () => this.#environment?.dispose(),
      () => this.#indirect?.dispose(),
      () => this.#atlas?.contextLost(),
      () => this.#lighting?.dispose(),
    ]
    for (const release of releases) {
      try { release() }
      catch (error) { this.#graph.host.log?.(String(error?.message || error), 'error', 'Century Radiance') }
    }
    this.#skyMotion?.abort()
    this.#skyMotion = null
    this.#skyMotionFailure = null
    this.#environment = null
    this.#indirect = null
    this.#atlas = null
    this.#lighting = null
    this.#environmentEpoch = -1
    this.#environmentBakeRevision = -1
    this.#atlasEpoch = -1
    this.#environmentFailure = null
    this.#atlasFailure = null
    this.#rasterCastersDirty = true
  }

  #onContextRestored = () => {
    if (this.#disposed || !this.#contextLost) return
    this.#contextLost = false
    this.#contextRestores++
    this.#error = null
    this.#environmentError = null
    this.#atlasError = null
    this.#graph.vp.requestRender?.()
  }

  visualAdapter(create) {
    if (this.#disposed) throw Error('Radiance scene session is disposed')
    const renderer = this.#graph.vp.pipeline.renderer
    if (!renderer?.isWebGLRenderer || renderer.getContext().isContextLost()) throw Error('Radiance visual composition requires an active WebGL2 renderer')
    this.#listenContext(renderer)
    if (this.#visualRenderer !== renderer) this.releaseVisual()
    if (!this.#visual) { this.#visual = create(renderer); this.#visualRenderer = renderer }
    return this.#visual
  }

  releaseVisual() {
    const adapter = this.#visual
    this.#visual = null
    this.#visualRenderer = null
    adapter?.dispose()
  }

  isBakedReceiver(mesh) { return !!this.#indirect?.isBound(mesh) }

  resetVisualExposure() { this.#visual?.resetExposure() }

  markRasterCastersDirty() { this.#rasterCastersDirty = true }

  invalidateRasterShadows() {
    this.markRasterCastersDirty()
    this.#instance?.shadows.invalidateRaster()
  }

  #isRuntime() { return !!(this.#graph.isPlaying || this.#graph.vp.playing) }

  #mobility(obj) {
    this.#resolveMobility ??= mobilityResolver(this.#graph.host.project?.objects || [])
    return this.#resolveMobility(obj)
  }

  #setBakePending(pending) {
    if (this.#bakePending === pending) return
    this.#bakePending = pending
    if (!this.#isRuntime()) this.#graph.host.onLightingBuildNeeded?.(pending)
  }

  #invalidateBake() {
    if (!this.#archivesChecked || this.#isRuntime()) return
    const environment = this.#graph.host.project?.environment
    const payload = environment?.radianceLightmaps ?? null
    const volume = environment?.radianceIndirect ?? null
    const optical = environment?.radianceEnvironment ?? null
    if (!payload && !volume && !optical) return
    this.#invalidatedArchives = { payload, volume, optical }
    this.#setBakePending(true)
  }

  #isInvalidated(payload, volume, optical) {
    const previous = this.#invalidatedArchives
    return !!previous && previous.payload === payload && previous.volume === volume && previous.optical === optical
  }

  setLight(obj, node) {
    if (isEnvironmentNode(obj)) this.#environmentMembers.add(obj.id)
    if (obj?.type !== 'light') return
    if (!this.#members.has(obj.id)) this.markRasterCastersDirty()
    if (isRadianceEmitter(node.userData.light)) this.#members.set(obj.id, obj)
    else this.#members.delete(obj.id)
    this.#resolveMobility = null
    this.#lightChanges.set(obj.id, false)
  }

  removeLight(obj) {
    if (obj) this.#environmentMembers.delete(obj.id)
    if (obj && this.#members.get(obj.id) === obj) {
      this.#members.delete(obj.id)
      this.#lightInputs.delete(obj.id)
      this.#lightChanges.set(obj.id, false)
      this.markRasterCastersDirty()
    }
  }

  clearLights() {
    for (const id of this.#members.keys()) this.#lightChanges.set(id, false)
    this.#members.clear()
    this.#environmentMembers.clear()
    this.#lightInputs.clear()
    this.#resolveMobility = null
    this.markRasterCastersDirty()
  }

  #queueNodeChanges(obj, node, preview, removing = false) {
    const removedMobility = removing ? removedNodeMobility(node, this.#receivers) : null
    const mobility = owner => removing ? removedMobility : this.#mobility(owner)
    let affectsBake = !obj
    let rasterChanged = !obj
    let rebindIndirect = false
    const checkBindings = !preview && this.#archivesChecked && !!this.#graph.host.project?.environment?.radianceIndirect
    const markOwner = (owner, root) => {
      if (this.#members.has(owner?.id)) this.#lightChanges.set(owner.id, preview)
      if (!preview && isEnvironmentNode(owner)) this.#environmentInputsDirty = true
      if (isEnvironmentNode(owner) ||
          (isLightingGeometry(owner) && (!this.#archivesChecked || mobility(owner) !== 'Movable')) ||
          this.#receivers.get(root)?.mobility === 'Static' ||
          (preview && this.#members.has(owner?.id) && effectiveLightMobility(owner, root, mobility) !== 'Movable')) affectsBake = true
    }
    if (obj) markOwner(obj, node)
    const pending = node ? [{ node, owner: obj }] : []
    while (pending.length) {
      const { node: child, owner: inherited } = pending.pop()
      const owner = child._lfNodeOwner ?? inherited
      if (child !== node && child._lfNodeOwner) markOwner(owner, child)
      const receiver = this.#receivers.get(child)
      if (receiver?.mobility === 'Static') affectsBake = true
      if (receiver?.mobility === 'Movable') this.#receiverChanges.add(child)
      if (child.isMesh && child.castShadow) rasterChanged = true
      if (checkBindings && !affectsBake && !rebindIndirect && child.isMesh &&
          !child.userData?.helper && child.userData?.isMeshBody !== false &&
          isLightingGeometry(owner) && mobility(owner) === 'Movable') {
        rebindIndirect = removing || !receiver || receiver.geometry !== child.geometry || receiver.material !== child.material ||
          receiver.positionVersion !== child.geometry.attributes.position?.version || receiver.indexVersion !== child.geometry.index?.version ||
          receiver.receiveIndirect !== (owner.receiveIndirect !== false) || opticalDependenciesChanged(child, receiver.optical)
      }
      for (const descendant of child.children ?? []) pending.push({ node: descendant, owner })
    }
    if (!obj) this.#receiversDirty = true
    if (rasterChanged) this.markRasterCastersDirty()
    return { affectsBake, rebindIndirect }
  }

  previewTransform(obj, node) {
    if (this.#queueNodeChanges(obj, node, true).affectsBake && node) this.#previewRoots.add(node)
  }

  finishPreview(node) { this.#previewRoots.delete(node) }

  restorePreview(obj, node) {
    this.#queueNodeChanges(obj, node, true)
    this.finishPreview(node)
  }

  markLightPreview(obj) {
    if (this.#members.has(obj?.id) && !this.#lightChanges.has(obj.id)) this.#lightChanges.set(obj.id, true)
  }

  markSpatialDirty(obj, node, { removing = false } = {}) {
    this.finishPreview(node)
    this.#resolveMobility = null
    if (!obj) this.#environmentInputsDirty = true
    const { affectsBake, rebindIndirect } = this.#queueNodeChanges(obj, node, false, removing)
    if (affectsBake || rebindIndirect) this.#spatialEpoch++
    if (affectsBake) this.#invalidateBake()
  }

  async settleForWorldSwitch() {
    if (this.#disposed) throw Error('Sesión óptica cerrada')
    const revision = this.#revision
    if (this.#buildingAll || this.#spatialJob || (this.#atlasJob && !this.#restoreTask)) throw Error('Finaliza o cancela la operación de iluminación antes de iniciar Play')
    if (this.#pending) await this.#pending
    if (this.#atlasJob && this.#restoreTask) await this.#restoreTask
    if (this.#disposed || this.#contextLost || revision !== this.#revision || this.#buildingAll || this.#spatialJob || this.#atlasJob) throw Error('Sesión óptica no disponible para el cambio de mundo')
  }

  async prepareScene(enabled) {
    const environment = this.#graph.host.project?.environment
    const payload = environment?.radianceLightmaps ?? null
    const volume = environment?.radianceIndirect ?? null
    const optical = environment?.radianceEnvironment ?? null
    const hasEnvironment = this.#environmentMembers.size > 0 || !!this.#environment
    if (!this.#members.size && !hasEnvironment && !payload && !volume && !optical) return
    const revision = this.#revision
    const instance = await this.prepare()
    if (revision !== this.#revision || !this.#current(instance)) throw Error('Preparación gráfica obsoleta')
    this.#synchronizeLights(enabled)
    if (this.#isInvalidated(payload, volume, optical)) return
    const epoch = this.#spatialEpoch
    if (this.#buildingAll) throw Error('Construcción de iluminación en curso')
    if (hasEnvironment) this.#restoreEnvironment(optical, payload, volume)
    else this.#restoreStoredLightmaps(payload, volume)
    if (this.#atlasJob) {
      if (!this.#restoreTask) throw Error('Preparación óptica no disponible')
      await this.#restoreTask
    }
    if (revision !== this.#revision || epoch !== this.#spatialEpoch || !this.#current(instance)) throw Error('Preparación óptica obsoleta')
    const rejected = hasEnvironment ? this.#environmentFailure : this.#atlasFailure
    const recovered = rejected?.recoverable === true && rejected.epoch === epoch && rejected.payload === payload && rejected.volume === volume && (!hasEnvironment || rejected.optical === optical)
    if ((this.#atlasError || this.#environmentError) && !recovered) throw Error([this.#atlasError, this.#environmentError].filter(Boolean).join('; '))
    if (hasEnvironment && this.#environmentEpoch !== epoch) throw Error('Entorno pendiente de publicación')
    if ((payload || volume) && (this.#atlasEpoch !== epoch || (!recovered && (this.#atlasPayload !== payload || this.#volumePayload !== volume)))) throw Error('Iluminación construida pendiente de publicación')
  }

  #refreshSkyMotion(skyMap) {
    const environment = this.#environment, epoch = this.#spatialEpoch
    environment?.previewSkyRotation(skyMap?.rotation || null)
    if (!environment || this.#atlasJob || this.#spatialJob || this.#buildingAll || this.#skyMotion || (!this.#invalidatedArchives && this.#environmentEpoch !== epoch)) return
    if (!environment.needsSkyMapUpdate(skyMap)) return
    const key = JSON.stringify([epoch, skyMap?.assetId, skyMap?.mapping])
    if (this.#skyMotionFailure === key) return
    const gate = new AbortController()
    this.#skyMotion = gate
    const check = () => {
      if (gate.signal.aborted || environment !== this.#environment || epoch !== this.#spatialEpoch) throw Error('Movimiento de SkyMap obsoleto')
      const latest = activeSkyMap(this.#graph, this.#environmentMembers)
      if (latest?.id !== skyMap?.id || latest?.assetId !== skyMap?.assetId || latest?.mapping !== skyMap?.mapping) {
        gate.abort()
        throw Error('Cambió la fase de SkyMap')
      }
    }
    void environment.refreshSkyMap(skyMap, gate.signal, check).then(() => {
      check()
      this.#skyMotionFailure = null
    }).catch(error => {
      if (gate.signal.aborted || environment !== this.#environment || epoch !== this.#spatialEpoch) return
      this.#skyMotionFailure = key
      this.#graph.host.log?.(error.message, 'warn', 'Century Radiance')
    }).finally(() => {
      if (this.#skyMotion !== gate) return
      this.#skyMotion = null
      this.#graph.vp.requestRender?.()
    })
  }

  drawDirect(enabled, draw, options) {
    const skyMap = activeSkyMap(this.#graph, this.#environmentMembers)
    this.#refreshSkyMotion(skyMap)
    return withCelestialLights(this.#graph, this.#members.values(), skyMap, () => this.#drawDirect(enabled, draw, options, skyMap))
  }

  #drawDirect(enabled, draw, { atlasMode = 'hybrid' } = {}, skyMap) {
    const environment = this.#graph.host.project?.environment
    const payload = environment?.radianceLightmaps ?? null
    const volume = environment?.radianceIndirect ?? null
    const optical = environment?.radianceEnvironment ?? null
    const hasEnvironment = this.#environmentMembers.size > 0 || !!this.#environment
    if (this.#contextLost || this.#graph.vp.pipeline.renderer.getContext().isContextLost()) return
    if (!this.#members.size && !this.#directIds.size && !payload && !volume && !this.#atlas && !hasEnvironment) return draw()
    if (!this.#instance || !this.#current(this.#instance)) {
      if (!this.#pending && !this.#error && !['context-lost', 'initializing'].includes(this.#instance?.getDiagnostics().state)) {
        void this.prepare().then(() => this.#graph.vp.requestRender()).catch(error => {
          if (this.#error) this.#graph.host.log?.(error.message, 'error', 'Century Radiance')
        })
      }
      return draw()
    }
    this.#lighting ??= new this.#api.ThreeLightingAdapter(
      this.#instance.lights, this.#instance.shadows, this.#scene, this.#renderer,
      id => this.#graph.nodes.get(id)?.userData.light,
    )
    const runtime = this.#isRuntime()
    this.#queueLiveLightChanges(runtime, skyMap)
    this.#synchronizeLights(enabled, skyMap, false)
    if (this.#receiversDirty || this.#receiverChanges.size || runtime) {
      this.#updateIndirectReceivers(this.#receiversDirty || runtime)
      this.#receiversDirty = false
      this.#receiverChanges.clear()
    }
    const invalidated = this.#isInvalidated(payload, volume, optical)
    if (!this.#buildingAll && !this.#previewRoots.size) {
      if (hasEnvironment && (!invalidated || this.#environmentInputsDirty)) this.#restoreEnvironment(optical, payload, volume, !invalidated)
      else if (!hasEnvironment && !invalidated) this.#restoreStoredLightmaps(payload, volume)
    }
    const usePrecomputed = !invalidated && !this.#previewRoots.size
    const liveAtlas = usePrecomputed && this.#atlas && this.#atlasPayload === payload && this.#atlasEpoch === this.#spatialEpoch
    const liveIndirect = usePrecomputed && this.#indirect && this.#volumePayload === volume && this.#atlasEpoch === this.#spatialEpoch
    const observeCasters = this.#rasterCastersDirty || runtime
    const result = this.#lighting.renderBorrowed(this.#directIds, () => {
      const { generation } = this.#instance.getDiagnostics()
      const drawEnvironment = () => this.#environment && usePrecomputed && this.#environmentEpoch === this.#spatialEpoch && (!this.#buildingAll || this.#environmentPayload === optical)
        ? this.#environment.render(generation, draw, mesh => !!((Array.isArray(mesh.material)?mesh.material.every(m=>m.lightMap):mesh.material.lightMap) && this.#instance.lightmaps.hasBakedSky()) || !!(this.#indirect?.isBound(mesh) && this.#instance.indirect.hasBakedSky())) : this.#environment ? this.#environment.renderBackground(draw) : draw()
      if (!liveAtlas && !liveIndirect) return drawEnvironment()
      const drawAtlas = () => liveAtlas ? this.#atlas.render(atlasMode, generation, drawEnvironment, () => this.#lighting.staticDiffusePlan(this.#graph.vp.camera)) : drawEnvironment()
      return liveIndirect ? this.#indirect.render(generation, drawAtlas) : drawAtlas()
    }, this.#instance.getDiagnostics().generation, {
      spatial: this.#instance.scene,
      coverage: () => liveAtlas ? this.#atlas.stationaryShadowCoverage() : null,
      identify: mesh => this.#receivers.get(mesh)?.id,
      observeCasters,
    })
    this.#rasterCastersDirty = false
    return result
  }

  #queueLiveLightChanges(runtime, skyMap) {
    const celestial = skyMap?.syncCelestial ? JSON.stringify([skyMap.rotation, skyMap.sun, skyMap.moon]) : ''
    if (celestial !== this.#celestialState) {
      this.#celestialState = celestial
      for (const [id, obj] of this.#members) {
        if (celestialRole(obj) && !this.#lightChanges.has(id)) this.#lightChanges.set(id, false)
      }
    }
    if (!runtime) {
      this.#lightInputs.clear()
      return
    }
    for (const [id] of this.#members) {
      const next = liveLightInputs(this.#graph.nodes.get(id))
      const previous = this.#lightInputs.get(id)
      if (!previous || !sameBuffer(next, previous)) this.#lightChanges.set(id, false)
      this.#lightInputs.set(id, next)
    }
  }

  #synchronizeLights(enabled = this.#instance.lights.isEnabled(), skyMap = activeSkyMap(this.#graph, this.#environmentMembers), full = true) {
    const registry = this.#instance.lights
    registry.setEnabled(enabled)
    const project = this.#graph.host.project, world = project?.scenes?.find(scene => scene.id === project.activeSceneId)?.worldSettings
    const profile = world?.shadowProfile ?? 'Compatibility'
    if (this.#shadowProfile !== profile) {
      const profiles = this.#api.shadowProfiles
      this.#instance.shadows.setBudget(profiles[profile] ?? profiles.Compatibility)
      this.#shadowProfile = profile
    }
    const textureLimit = this.#renderer.capabilities?.maxTextureSize
    if (this.#shadowLimit !== textureLimit && Number.isSafeInteger(textureLimit) && textureLimit > 0) {
      this.#instance.shadows.setMaxTextureSize(textureLimit)
      this.#shadowLimit = textureLimit
    }
    const runtime = this.#isRuntime()
    full ||= !this.#lightsInitialized || runtime !== this.#runtimeLighting
    if (!full && !this.#lightChanges.size) return
    const changes = this.#lightChanges
    const members = full ? this.#members : new Map()
    if (!full) for (const [id] of changes) {
      const obj = this.#members.get(id)
      if (obj) members.set(id, obj)
    }
    const report = withCelestialLights(this.#graph, this.#members.values(), skyMap,
      () => captureHostLights(this.#graph, members, obj => this.#mobility(obj)))
    const bakeRevision = registry.getBakeRevision(), ids = new Set()
    for (const descriptor of report.descriptors) {
      const previous = runtime ? registry.get(descriptor.id) : undefined
      if (previous) {
        // El valor de construcción no se reescribe con la intensidad de un efecto de gameplay.
        const { bakeIntensity, ...live } = descriptor
        registry.set(previous.bakeIntensity === undefined ? live : { ...live, bakeIntensity: previous.bakeIntensity }, 'runtime')
      } else {
        const mode = runtime && this.#lightsInitialized ? 'runtime' : changes.get(descriptor.id) ? 'preview' : 'authoring'
        registry.set(descriptor, mode)
      }
      ids.add(descriptor.id)
      this.#directIds.add(descriptor.id)
    }
    const removed = full ? new Set([...this.#directIds, ...registry.list().map(({ id }) => id), ...registry.listBakeLights().map(({ id }) => id)]) : changes.keys()
    for (const id of removed) if (!ids.has(id)) {
      registry.remove(id, runtime ? 'runtime' : changes.get(id) ? 'preview' : 'authoring')
      this.#directIds.delete(id)
    }
    if (registry.getBakeRevision() !== bakeRevision) {
      if (this.#lightsInitialized) this.#invalidateBake()
      this.#atlasEpoch = -1
      this.#atlasFailure = null
      this.#environmentFailure = null
    }
    this.#runtimeLighting = runtime
    this.#lightsInitialized = true
    changes.clear()
    return report
  }

  drawObserver(renderer, draw) {
    if (!this.#lighting || !this.#current(this.#instance)) return draw()
    const skyMap = activeSkyMap(this.#graph, this.#environmentMembers)
    const render = () => this.#lighting.renderObserver(renderer, draw)
    return withCelestialLights(this.#graph, this.#members.values(), skyMap,
      () => this.#environment ? this.#environment.renderBackground(render) : render())
  }
  releaseObserver(renderer) { this.#lighting?.releaseObserver(renderer) }

  get directActive() { return !!this.#lighting && this.#current(this.#instance) }

  async prepare() {
    if (this.#disposed) throw Error('Radiance scene session is disposed')
    const viewport = this.#graph.vp, renderer = viewport.pipeline.renderer, scene = viewport.scene
    if (!renderer?.isWebGLRenderer || !scene) throw Error('Radiance requires the active WebGL2 scene')
    const gl = renderer.getContext()
    if (typeof gl.texStorage2D !== 'function' || gl.isContextLost()) throw Error('Radiance requires a live WebGL2 context')
    if ((this.#instance || this.#pending) && (this.#renderer !== renderer || this.#gl !== gl || this.#scene !== scene)) this.reset()
    this.#listenContext(renderer)
    if (this.#pending) return this.#pending
    if (this.#instance) {
      const instance = this.#instance, state = instance.getDiagnostics().state
      if (state === 'ready') return instance
      if (state !== 'idle') throw Error('Radiance context is not ready')
      const revision = this.#revision
      const task = (async () => {
        try {
          await instance.initialize()
          if (revision !== this.#revision || !this.#current(instance)) throw Error('Radiance recovery cancelled')
          this.#error = null
          return instance
        } catch (error) {
          if (revision === this.#revision) this.#error = String(error?.message || error)
          throw error
        }
      })()
      this.#pending = task
      try { return await task }
      finally { if (this.#pending === task) this.#pending = null }
    }
    const revision = this.#revision
    this.#renderer = renderer
    this.#gl = gl
    this.#scene = scene
    const current = () => !this.#disposed && revision === this.#revision && viewport.pipeline.renderer === renderer && viewport.scene === scene && renderer.getContext() === gl && !gl.isContextLost()
    const task = (async () => {
      let candidate
      try {
        const api = await this.#load()
        if (!current()) throw Error('Radiance preparation cancelled')
        if (api.browserConsumerApiVersion !== 1) throw Error('Incompatible Radiance browser consumer API')
        candidate = api.createBrowserRadiance(gl)
        await candidate.initialize()
        if (!current()) throw Error('Radiance preparation cancelled')
        this.#api = api
        this.#instance = candidate
        this.#error = null
        return candidate
      } catch (error) {
        candidate?.dispose()
        if (revision === this.#revision) this.#error = String(error?.message || error)
        throw error
      }
    })()
    this.#pending = task
    try { return await task }
    finally { if (this.#pending === task) this.#pending = null }
  }

  #current(instance) {
    const viewport = this.#graph.vp
    return !!instance && !this.#disposed && !this.#contextLost && instance === this.#instance && this.#scene === viewport.scene &&
      this.#renderer === viewport.pipeline.renderer && this.#gl === this.#renderer.getContext() &&
      !this.#gl.isContextLost() && instance.getDiagnostics().state === 'ready'
  }

  async inspectLights() {
    const instance = await this.prepare()
    if (!this.#current(instance)) throw Error('Radiance preparation cancelled')
    const skyMap = activeSkyMap(this.#graph, this.#environmentMembers)
    const report = withCelestialLights(this.#graph, this.#members.values(), skyMap, () => captureHostLights(this.#graph))
    // Validate the complete batch with the existing public registry before modifying the staging registry.
    const validation = new this.#api.LightRegistry()
    try { for (const descriptor of report.descriptors) validation.set(descriptor) }
    finally { validation.dispose() }
    const ids = new Set(report.descriptors.map(d => d.id))
    for (const descriptor of instance.lights.list()) if (!ids.has(descriptor.id)) instance.lights.remove(descriptor.id)
    for (const descriptor of report.descriptors) instance.lights.set(descriptor)
    this.#report = report
    return this.diagnostics()
  }

  requiresSourceMesh(mesh) {
    const environment = this.#graph.host.project?.environment
    if (!this.#environmentMembers.size && !this.#members.size && !environment?.radianceEnvironment && !environment?.radianceLightmaps && !environment?.radianceIndirect) return false
    for (let node = mesh; node; node = node.parent) {
      if (node._lfNodeOwner) return isLightingGeometry(node._lfNodeOwner)
    }
    return false
  }

  async inspectSpatial(maxBytes, { stableIds = false, signal } = {}) {
    const instance = await this.prepare()
    if (signal?.aborted || !this.#current(instance)) throw Error('Radiance preparation cancelled')
    if (this.#spatialJob) throw Error('Spatial inspection already in progress')
    if (stableIds) this.#spatialIdentity = createSpatialIdentity()
    // La captura y el enlace óptico necesitan la misma geometría/material que se dibujan.
    this.#graph.vp.geometryDetail?.batcher?.reconcileSourceOwnership()
    this.#graph.vp.geometryDetail?.clusters?.reconcileSourceOwnership()
    const snapshot = captureHostSpatial(this.#graph, maxBytes, this.#spatialIdentity)
    const revision = this.#revision, controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    this.#spatialJob = controller
    this.#spatial = null
    try {
      const scene = instance.scene
      const nextGeometries = new Set(snapshot.geometries.map(g => g.id))
      const nextMaterials = new Set(snapshot.materials.map(m => m.id))
      const nextPrimitives = new Set(snapshot.primitives.map(p => p.id))
      const checkCurrent = () => {
        if (controller.signal.aborted || revision !== this.#revision || !this.#current(instance)) throw Error('Spatial inspection cancelled')
      }
      for (const geometry of snapshot.geometries) {
        const previous = scene.getGeometry(geometry.id)
        if (previous && sameBuffer(previous.positions, geometry.positions) && sameBuffer(previous.indices, geometry.indices)) {
          if(!sameOpticalAttributes(previous,geometry))scene.updateGeometryOpticalAttributes(geometry.id,geometry)
          continue
        }
        await scene.setGeometryAsync(geometry.id, { positions: geometry.positions, indices: geometry.indices, ...(geometry.uvs?{uvs:geometry.uvs}:{}),...(geometry.colors?{colors:geometry.colors}:{}),...(geometry.normals?{normals:geometry.normals}:{}),...(geometry.tangents?{tangents:geometry.tangents}:{}) }, { signal: controller.signal })
        checkCurrent()
      }
      checkCurrent()
      for (const material of snapshot.materials) scene.setMaterial(material.id, material.descriptor)
      for (const id of scene.listPrimitiveIds()) if (!nextPrimitives.has(id)) scene.removePrimitive(id)
      for (const primitive of snapshot.primitives) scene.setPrimitive(primitive)
      // Las referencias se eliminan primero; las geometrías y materiales pueden estar compartidos por varios nodos.
      for (const id of this.#spatialIds.geometries) if (!nextGeometries.has(id)) scene.removeGeometry(id)
      for (const id of this.#spatialIds.materials) if (!nextMaterials.has(id)) scene.removeMaterial(id)
      this.#spatialIds = { geometries: nextGeometries, materials: nextMaterials }
      this.#receivers = snapshot.receivers
      this.#spatial = { bytes: snapshot.bytes, omissions: snapshot.omissions, opticalLimitations: snapshot.opticalLimitations, registry: scene.diagnostics() }
      this.#error = null
      return this.diagnostics()
    } catch (error) {
      if (revision === this.#revision && !controller.signal.aborted && this.#current(instance)) {
        instance.scene.reset()
        this.#spatialIds = { geometries: new Set(), materials: new Set() }
        this.#error = String(error?.message || error)
      }
      throw error
    } finally {
      signal?.removeEventListener('abort', abort)
      if (this.#spatialJob === controller) this.#spatialJob = null
    }
  }

  #makeLightmapAdapter(instance) {
    const receivers = this.#receivers
    return new this.#api.ThreeLightmapAdapter(
      instance.lightmaps, [...receivers.keys()].filter(mesh => receivers.get(mesh).mobility === 'Static' && receivers.get(mesh).receiveIndirect),
      this.#renderer.capabilities.maxTextureSize, mesh => receivers.get(mesh).id,
    )
  }

  #makeIndirectAdapter(instance) {
    const receivers = this.#receivers
    return new this.#api.ThreeIndirectAdapter(
      instance.indirect, [...receivers.keys()].filter(mesh => receivers.get(mesh).mobility === 'Movable' && receivers.get(mesh).receiveIndirect), mesh => receivers.get(mesh).id,
    )
  }

  #changedReceivers() {
    for (const [mesh, snapshot] of this.#receivers) {
      const geometry = mesh.geometry
      if (geometry !== snapshot.geometry || mesh.material !== snapshot.material ||
          geometry.attributes.position?.version !== snapshot.positionVersion || geometry.index?.version !== snapshot.indexVersion || opticalDependenciesChanged(mesh,snapshot.optical)) return true
      if(snapshot.mobility!=='Static')continue
      if ((mesh.castShadow !== false) !== snapshot.castShadow || (mesh.receiveShadow !== false) !== snapshot.receiveShadow) return true
      mesh.updateWorldMatrix(true, false)
      if (!sameBuffer(mesh.matrixWorld.elements, snapshot.transform)) return true
    }
    return false
  }

  #updateIndirectReceivers(all) {
    for (const mesh of all ? this.#receivers.keys() : this.#receiverChanges) {
      const receiver = this.#receivers.get(mesh)
      if (receiver?.mobility !== 'Movable'||mesh.geometry!==receiver.geometry||mesh.material!==receiver.material) continue
      mesh.updateWorldMatrix(true, false)
      if(receiver.pose){const pose=readReceiverPose(mesh,receiver.pose);if(pose===receiver.pose&&sameBuffer(mesh.matrixWorld.elements,receiver.transform))continue;this.#instance.scene.updateReceiverPose(receiver.id,mesh.matrixWorld.elements,pose.bounds);receiver.pose=pose;}
      else {if(sameBuffer(mesh.matrixWorld.elements,receiver.transform))continue;this.#instance.scene.updateTransform(receiver.id,mesh.matrixWorld.elements);}
      receiver.transform = mesh.matrixWorld.elements.slice()
    }
  }

  #installLightmaps(adapter, payload, epoch, indirect = null, volume = null) {
    this.#atlas?.dispose()
    this.#indirect?.dispose()
    this.#atlas = adapter
    this.#indirect = indirect
    this.#atlasPayload = payload
    this.#volumePayload = volume
    this.#atlasEpoch = epoch
    this.#atlasError = null
    this.markRasterCastersDirty()
  }

  async #restoreLightingArchives(instance, payload, volume, epoch, signal, check) {
    let atlas = null, indirect = null
    const errors = []
    // Desvincular el resultado anterior antes de sustituir los registros que consumen sus adaptadores.
    this.#installLightmaps(null, null, -1)
    const restore = async (archive, registry, load, create, label) => {
      if (!archive) { registry.reset(); return null }
      try { await load(archive) }
      catch (error) {
        check()
        // Solo los datos derivados inválidos se degradan; contexto perdido, cancelación y fallos internos se propagan.
        if (error?.code !== 'INVALID_ARGUMENT' && !(error instanceof SyntaxError) && !(error instanceof TypeError)) throw error
        registry.reset()
        const message = `${label}: ${error.message}. Recurso guardado no aplicado; puede reconstruirse.`
        errors.push(message)
        this.#graph.host.log?.(message, 'warn', 'Century Radiance')
        return null
      }
      check()
      return create()
    }
    try {
      atlas = await restore(payload, instance.lightmaps, data => instance.lightmaps.importResult(data), () => this.#makeLightmapAdapter(instance), 'Lightmaps')
      indirect = await restore(volume, instance.indirect, data => instance.indirect.importResult(data, { signal, expectedBounds: captureHostEnvironment(this.#graph).importance?.bounds }), () => this.#makeIndirectAdapter(instance), 'Iluminación indirecta')
      check()
      this.#installLightmaps(atlas, atlas ? payload : null, epoch, indirect, indirect ? volume : null)
      atlas = null; indirect = null
      this.#atlasError = errors.join('; ') || null
      const invalidated = this.#invalidatedArchives
      if (invalidated?.payload !== payload || invalidated?.volume !== volume) {
        this.#setBakePending(errors.length > 0)
        if (!errors.length) this.#invalidatedArchives = null
      }
      return this.#atlasError
    } finally { atlas?.dispose(); indirect?.dispose() }
  }

  #environmentSession(instance) {
    if (!this.#environment) this.#environment = new RadianceEnvironmentSession(this.#graph, instance, this.#api, this.#renderer, this.#scene, this.#receivers)
    else this.#environment.setReceivers(this.#receivers)
    return this.#environment
  }

  async #settleOpticalTextures(check) {
    const scope=this.#graph.resources
    while(scope?.mapLoading?.size) {
      await Promise.all([...scope.mapLoading.values()]); check()
      if (scope !== this.#graph.resources || scope.closed) throw Error('Recursos ópticos obsoletos')
    }
    check()
  }

  #restoreEnvironment(optical, payload, volume, restoreArchives = true) {
    const epoch = this.#spatialEpoch, instance = this.#instance
    const bakeRevision = instance.lights.getBakeRevision(), failure = this.#environmentFailure
    const sameFailure = failure?.epoch === epoch && failure.bakeRevision === bakeRevision && failure.optical === optical && failure.payload === payload && failure.volume === volume
    const sameArchives = epoch === this.#environmentEpoch && bakeRevision === this.#environmentBakeRevision && optical === this.#environmentPayload && payload === this.#atlasPayload && volume === this.#volumePayload
    if (this.#atlasJob || (!this.#environmentInputsDirty && (sameFailure || sameArchives))) return
    this.#archivesChecked = true
    this.#environmentInputsDirty = false
    this.#skyMotion?.abort()
    this.#skyMotion = null
    const gate = new AbortController()
    this.#atlasJob = gate
    this.#restoreTask = (async () => {
      let atlasError = null, archiveError = null
      const check = () => { if (gate.signal.aborted || this.#previewRoots.size || epoch !== this.#spatialEpoch || !this.#current(instance)) throw Error('Contexto ambiental obsoleto') }
      const report = error => this.#graph.host.log?.(error.message, 'warn', 'Century Radiance')
      try {
        await this.#settleOpticalTextures(check)
        if (restoreArchives) await this.inspectSpatial(undefined, { stableIds: true, signal: gate.signal })
        check()
        let stored = null
        try { stored = restoreArchives && optical ? JSON.parse(optical) : null }
        catch (error) { archiveError = error.message; report(error) }
        if (stored && stored.schema !== 'century-native-environment/v1') {
          archiveError = 'Archivo ambiental incompatible'; report(Error(archiveError)); stored = null
        }
        if (stored?.captured) {
          try { this.#api.validateCube(stored.captured.cube) }
          catch (error) { archiveError = error.message; report(error); stored = null }
        }
        const session = this.#environmentSession(instance)
        await session.configure(stored, gate.signal, false, check); check()
        // El fondo y la fuente ambiental configurados son independientes de la validez del archivo construido.
        this.#environmentEpoch = epoch; this.#environmentPayload = optical
        this.#environmentBakeRevision = instance.lights.getBakeRevision()
        if (!restoreArchives) return
        atlasError = await this.#restoreLightingArchives(instance, payload, volume, epoch, gate.signal, check)
        const errors = await session.restore(archiveError ? null : stored, instance.getDiagnostics().generation, gate.signal, check)
        for (const error of errors) { archiveError = error.message; report(error) }
        check()
        this.#environmentError = archiveError
        if (optical && archiveError) this.#setBakePending(true)
        this.#environmentBakeRevision = instance.lights.getBakeRevision()
        this.#environmentFailure = atlasError || archiveError ? { epoch, bakeRevision: this.#environmentBakeRevision, optical, payload, volume, recoverable: true } : null
      } catch(error) {
        if (gate.signal.aborted || this.#previewRoots.size || !this.#current(instance) || epoch !== this.#spatialEpoch) return
        this.#environmentError = error.message
        report(error)
        this.#environmentFailure = { epoch, bakeRevision: instance.lights.getBakeRevision(), optical, payload, volume }
      } finally {
        if (this.#atlasJob === gate) {
          this.#atlasJob = null
          this.#restoreTask = null
          if (this.#current(instance)) this.#graph.vp.requestRender()
        }
      }
    })()
    return this.#restoreTask
  }

  async buildEnvironment({signal,onProgress,publish,source,recapture=true,skyOnly=false,maps} = {}) {
    if (this.#previewRoots.size || this.#atlasJob || this.#spatialJob || (this.#buildingAll && this.#buildingAll.signal !== signal)) throw Error('Finaliza la edición u operación de iluminación en curso')
    if (typeof publish !== 'function') throw TypeError('La construcción ambiental requiere publicación editorial')
    const gate = new AbortController(), abort = () => gate.abort()
    if (signal?.aborted) throw Error('Construcción cancelada')
    signal?.addEventListener('abort',abort,{once:true}); this.#atlasJob = gate
    const epoch = this.#spatialEpoch, revision = this.#revision
    try {
      const instance = await this.prepare()
      const check = () => { if(gate.signal.aborted || this.#previewRoots.size || revision!==this.#revision || epoch!==this.#spatialEpoch || !this.#current(instance) || this.#changedReceivers()) throw Error('La escena cambió durante la construcción ambiental') }
      this.#synchronizeLights()
      await this.#settleOpticalTextures(check)
      await this.inspectSpatial(undefined,{stableIds:true,signal:gate.signal}); check()
      const session = this.#environmentSession(instance)
      const current = this.#graph.host.project?.environment
      const archive = source === undefined ? current?.radianceEnvironment : source
      const stored = archive ? JSON.parse(archive) : null
      const snapshot = await session.configure(stored,gate.signal,recapture,check); check(); onProgress?.(.1)
      if (!snapshot.sky && !snapshot.skyMap && !snapshot.captures.length) throw Error('No hay nodos ambientales activos')
      if(skyOnly) { publish(session.archive()); return }
      const lightmaps = maps === undefined ? current?.radianceLightmaps : maps
      if(lightmaps && !instance.lightmaps.diagnostics().valid) {
        try { await instance.lightmaps.importResult(lightmaps) }
        catch(error) { this.#graph.host.log?.(error.message,'warn','Century Radiance') }
      }
      const settings = this.#api.prepareSceneVolume(instance.scene, snapshot.importance?.bounds)
      const staticRevision = instance.scene.getStaticRevision(), bakeRevision = instance.lights.getBakeRevision()
      const payload = await session.build(settings,instance.getDiagnostics().generation,gate.signal);check()
      this.#synchronizeLights()
      if (staticRevision !== instance.scene.getStaticRevision() || bakeRevision !== instance.lights.getBakeRevision()) throw Error('La escena cambió durante la construcción ambiental')
      publish(payload);onProgress?.(1)
      this.#environmentPayload=payload;this.#environmentEpoch=epoch;this.#environmentBakeRevision=instance.lights.getBakeRevision();this.#environmentError=null;this.#environmentFailure=null
    } catch(error) {
      if (revision === this.#revision) { this.#environmentEpoch=-1; this.#environmentFailure=null }
      throw error
    } finally {
      signal?.removeEventListener('abort',abort)
      if(this.#atlasJob===gate)this.#atlasJob=null
      this.#graph.vp.requestRender()
    }
  }

  async buildLighting({ quality = 'Preview', signal, onProgress, publish, environmentOverride, allowEmpty = true } = {}) {
    if (this.#previewRoots.size || this.#atlasJob || this.#spatialJob || (this.#buildingAll && this.#buildingAll.signal !== signal)) throw Error('Finaliza la edición u operación de iluminación en curso')
    if (typeof publish !== 'function') throw TypeError('La publicación de Lightmaps requiere la escena de autoría')
    if (signal?.aborted) throw new DOMException('Horneado cancelado', 'AbortError')
    const controller = new AbortController()
    const abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    this.#atlasJob = controller
    const epoch = this.#spatialEpoch, revision = this.#revision
    let adapter, indirect, instance, previousAtlas, previousIndirect
    try {
      instance = await this.prepare()
      previousAtlas = instance.lightmaps.diagnostics().published
      previousIndirect = instance.indirect.diagnostics().published
      const lights = this.#synchronizeLights()
      if (lights.blockers.some(item => item.code !== 'cookie')) throw Error('Hay emisores con parámetros incompatibles')
      await this.#settleOpticalTextures(() => {
        if (controller.signal.aborted || revision !== this.#revision || epoch !== this.#spatialEpoch || !this.#current(instance)) throw Error('Preparación de iluminación obsoleta')
      })
      await this.inspectSpatial(undefined, { stableIds: true, signal: controller.signal })
      const omitted = this.#spatial.omissions.find(item => item.code !== 'gi-off-policy')
      if (omitted) throw Error(`Lightmass no puede incluir la superficie ${omitted.id} (${omitted.code})`)
      adapter = this.#makeLightmapAdapter(instance)
      const snapshot = captureHostEnvironment(this.#graph)
      if (this.#environmentMembers.size) {
        const stored = environmentOverride === undefined ? this.#graph.host.project?.environment?.radianceEnvironment : environmentOverride
        await this.#environmentSession(instance).configure(stored ? JSON.parse(stored) : null, controller.signal)
        if(snapshot.sky?.source === 'CapturedScene' && !instance.lights.hasSky()) throw Error('Construye primero el entorno de Sky Light')
      }
      const settings = this.#api.bakeSettings(quality, snapshot.importance ? {importance:snapshot.importance.bounds, importanceWeight:snapshot.importance.weight} : {})
      const staticRevision = instance.scene.getStaticRevision(), bakeRevision = instance.lights.getBakeRevision()
      const check = () => {
        if (controller.signal.aborted || this.#previewRoots.size || revision !== this.#revision || this.#spatialEpoch !== epoch || !this.#current(instance) || this.#changedReceivers()) throw Error('La escena cambió durante el horneado')
        const report = this.#synchronizeLights()
        if (report.blockers.some(item => item.code !== 'cookie')) throw Error('Hay emisores con parámetros incompatibles')
        if (instance.scene.getStaticRevision() !== staticRevision || instance.lights.getBakeRevision() !== bakeRevision) throw Error('La escena cambió durante el horneado')
      }
      check()
      const receivers = [...this.#receivers.values()].filter(receiver => receiver.receiveIndirect)
      const wantsAtlas = receivers.some(receiver => receiver.mobility === 'Static')
      const wantsIndirect = receivers.some(receiver => receiver.mobility === 'Movable')
      const sourceUV = wantsAtlas ? adapter.sourceUV() : {}
      const plan = this.#api.prepareLightingBuild(instance.scene, instance.lights, {
        transport: settings,
        atlas: wantsAtlas ? { maxTextureSize: this.#renderer.capabilities.maxTextureSize, sourceUV } : undefined,
        indirect: wantsIndirect ? { importance: snapshot.importance?.bounds } : undefined,
      })
      if (!plan.lightmaps && !plan.indirect && !allowEmpty) throw Error('No hay superficies receptoras de iluminación precalculada')
      check()
      let payload = null, volume = null, publishIndirect = null
      if (plan.indirect) {
        indirect = this.#makeIndirectAdapter(instance)
        await instance.indirect.build(plan.indirect.transport, plan.indirect.settings, {
          signal: controller.signal,
          onProgress: fraction => onProgress?.(plan.lightmaps ? .5 * fraction : fraction),
          stage: (result, publishResult) => { volume = JSON.stringify(result); publishIndirect = publishResult },
        })
        check()
      }
      if (plan.lightmaps) {
        await instance.lightmaps.build(plan.lightmaps.transport, plan.lightmaps.settings, {
          signal: controller.signal,
          onProgress: fraction => onProgress?.(plan.indirect ? .5 + .5 * fraction : fraction),
          accept: result => {
            check()
            payload = JSON.stringify(result)
            publish(payload, volume)
            publishIndirect?.()
          },
        }, sourceUV)
        if (!plan.indirect) instance.indirect.reset()
      } else {
        check()
        publish(null, volume); publishIndirect?.(); instance.lightmaps.reset(); if (!plan.indirect) instance.indirect.reset(); adapter.dispose(); adapter = null
      }
      if (controller.signal.aborted || revision !== this.#revision || !this.#current(instance)) throw Error('Publicación de iluminación cancelada')
      this.#installLightmaps(adapter, payload, epoch, indirect, volume)
      this.#atlasFailure = null
      this.#environmentEpoch = -1
      if (!this.#buildingAll) {
        this.#archivesChecked = true
        this.#invalidatedArchives = null
        this.#setBakePending(false)
      }
      adapter = null
      indirect = null
      onProgress?.(1)
      this.#graph.vp.requestRender()
    } catch (error) {
      if (revision === this.#revision && this.#current(instance) && (previousAtlas !== instance.lightmaps.diagnostics().published || previousIndirect !== instance.indirect.diagnostics().published)) {
        this.#atlasEpoch = -1; this.#environmentEpoch = -1
        this.#atlasFailure = null; this.#environmentFailure = null
      }
      throw error
    } finally {
      adapter?.dispose()
      indirect?.dispose()
      signal?.removeEventListener('abort', abort)
      if (this.#atlasJob === controller) {
        this.#atlasJob = null
        this.#graph.vp.requestRender()
      }
    }
  }

  async buildAll({quality,signal,onProgress,publish} = {}) {
    if (this.#previewRoots.size || this.#buildingAll || this.#atlasJob || this.#spatialJob) throw Error('Finaliza la edición u operación de iluminación en curso')
    if(typeof publish!=='function')throw TypeError('Build All requiere publicación editorial')
    if (signal?.aborted) throw Error('Construcción cancelada')
    const controller = new AbortController(), abort = () => controller.abort()
    signal?.addEventListener('abort', abort, { once: true })
    this.#buildingAll=controller
    const epoch=this.#spatialEpoch,revision=this.#revision
    const check=()=>{if(controller.signal.aborted || this.#previewRoots.size || epoch!==this.#spatialEpoch || revision!==this.#revision)throw Error('La escena cambió durante Build All')}
    let optical=null,maps=null,volume=null,stagedOptical=false,stagedMaps=false,committed=false
    try {
      const snapshot=captureHostEnvironment(this.#graph)
      const hasEnvironment=!!(snapshot.sky || snapshot.skyMap || snapshot.captures.length)
      if(hasEnvironment)await this.buildEnvironment({signal:controller.signal,skyOnly:true,publish:value=>{optical=value;stagedOptical=true}})
      check()
      await this.buildLighting({quality,signal:controller.signal,environmentOverride:optical,allowEmpty:true,onProgress:f=>onProgress?.(.1+.65*f),publish:(a,b)=>{maps=a;volume=b;stagedMaps=true}})
      check()
      if(hasEnvironment)await this.buildEnvironment({signal:controller.signal,source:optical,maps,recapture:false,onProgress:f=>onProgress?.(.75+.25*f),publish:value=>{optical=value;stagedOptical=true}})
      check(); if(this.#changedReceivers())throw Error('La escena cambió durante Build All')
      publish(maps,volume,optical);committed=true
      this.#archivesChecked = true
      this.#invalidatedArchives = null
      this.#setBakePending(false)
      onProgress?.(1)
    } finally {
      signal?.removeEventListener('abort', abort)
      if (this.#buildingAll === controller) {
        this.#buildingAll=null
        // Los resultados ya instalados no se importan por segunda vez al publicar el mismo archivo.
        if (!committed && stagedMaps) { this.#atlasEpoch=-1;this.#atlasFailure=null }
        if (!committed && (stagedOptical || stagedMaps)) { this.#environmentEpoch=-1;this.#environmentFailure=null }
        this.#graph.vp.requestRender()
      }
    }
  }

  #restoreStoredLightmaps(payload, volume) {
    const epoch = this.#spatialEpoch
    const failure = this.#atlasFailure
    if (this.#atlasJob || (failure?.epoch === epoch && failure.payload === payload && failure.volume === volume) || (this.#atlasEpoch === epoch && this.#atlasPayload === payload && this.#volumePayload === volume)) return
    this.#archivesChecked = true
    if (payload == null && volume == null) {
      if(this.#atlasPayload || this.#volumePayload){this.#instance.lightmaps.reset();this.#instance.indirect.reset()}
      this.#installLightmaps(null, null, epoch)
      this.#atlasFailure = null
      this.#setBakePending(false)
      return
    }
    const gate = new AbortController(), instance = this.#instance
    this.#atlasJob = gate
    this.#restoreTask = (async () => {
      try {
        await this.inspectSpatial(undefined, { stableIds: true, signal: gate.signal })
        if (gate.signal.aborted || this.#previewRoots.size || epoch !== this.#spatialEpoch || !this.#current(instance)) return
        const check = () => { if (gate.signal.aborted || this.#previewRoots.size || epoch !== this.#spatialEpoch || !this.#current(instance)) throw Error('Restauración óptica obsoleta') }
        const error = await this.#restoreLightingArchives(instance, payload, volume, epoch, gate.signal, check)
        this.#atlasFailure = error ? { epoch, payload, volume, recoverable: true } : null
      } catch (error) {
        if (gate.signal.aborted || this.#previewRoots.size || epoch !== this.#spatialEpoch || !this.#current(instance)) return
        this.#atlasFailure = { epoch, payload, volume }
        this.#atlasError = error.message
        this.#graph.host.log?.(error.message, 'warn', 'Century Radiance')
      } finally {
        if (this.#atlasJob === gate) {
          this.#atlasJob = null
          this.#restoreTask = null
          if (this.#current(instance)) this.#graph.vp.requestRender()
        }
      }
    })()
    return this.#restoreTask
  }

  diagnostics() {
    return {
      apiVersion: this.#api?.browserConsumerApiVersion ?? null,
      authority: this.directActive ? 'century-radiance' : 'native-host',
      scope: this.directActive ? 'native-direct-lighting' : 'scene-inspection',
      directEmitters: this.#directIds.size,
      shadows: this.#instance?.shadows.diagnostics() ?? null,
      shadowAdapter: this.#lighting?.diagnostics() ?? null,
      lightmaps: this.#atlas?.diagnostics() ?? null,
      indirect: this.#indirect?.diagnostics() ?? null,
      environment: this.#environment?.status() ?? null,
      visual: this.#visual?.diagnostics() ?? null,
      context: { lost: this.#contextLost, losses: this.#contextLosses, restores: this.#contextRestores, revision: this.#revision, spatialEpoch: this.#spatialEpoch, renderer: this.#graph.vp.pipeline.contextDiagnostics?.() ?? null },
      buildingAll: !!this.#buildingAll,
      environmentConfigured: !!this.#environment && this.#environmentEpoch === this.#spatialEpoch,
      environmentArchivePresent: this.#environmentPayload != null,
      environmentArchiveRestored: this.#environmentPayload != null && !!this.#environment && this.#environmentEpoch === this.#spatialEpoch && !this.#invalidatedArchives && !this.#environmentError && !this.#environmentFailure && !this.#atlasJob,
      environmentError: this.#environmentError,
      lightmapPending: !!this.#atlasJob,
      lightingNeedsBuild: this.#bakePending,
      lightmapError: this.#atlasError,
      state: this.#disposed ? 'disposed' : this.#contextLost ? 'context-lost' : this.#instance ? this.#instance.getDiagnostics().state : this.#pending ? 'initializing' : 'idle',
      module: this.#instance?.getDiagnostics() ?? null,
      lights: this.#instance?.lights.diagnostics() ?? null,
      inspection: this.#report ? structuredClone(this.#report) : null,
      spatial: this.#spatial ? structuredClone(this.#spatial) : null,
      spatialInProgress: !!this.#spatialJob,
      lastError: this.#error,
    }
  }

  reset() {
    this.#revision++
    this.releaseVisual()
    this.#buildingAll?.abort()
    this.#buildingAll = null
    this.#unlistenContext()
    this.#contextLost = false
    this.#environmentFailure = null
    this.#atlasFailure = null
    this.#skyMotion?.abort()
    this.#skyMotion = null
    this.#skyMotionFailure = null
    this.#environment?.dispose()
    this.#environment = null
    this.#environmentEpoch = -1
    this.#environmentBakeRevision = -1
    this.#environmentPayload = null
    this.#environmentError = null
    this.#environmentInputsDirty = false
    this.#lighting?.dispose()
    this.#lighting = null
    this.#directIds.clear()
    this.#lightChanges.clear()
    this.#lightInputs.clear()
    this.#resolveMobility = null
    this.#runtimeLighting = false
    this.#celestialState = ''
    this.#previewRoots.clear()
    this.#receiversDirty = false
    this.#receiverChanges.clear()
    this.#rasterCastersDirty = true
    this.#shadowProfile = null
    this.#shadowLimit = null
    this.#archivesChecked = false
    this.#invalidatedArchives = null
    this.#setBakePending(false)
    this.#atlasJob?.abort()
    this.#atlasJob = null
    this.#restoreTask = null
    this.#atlas?.dispose()
    this.#indirect?.dispose()
    this.#atlas = null
    this.#indirect = null
    this.#atlasPayload = null
    this.#volumePayload = null
    this.#atlasEpoch = -1
    this.#atlasError = null
    this.#receivers.clear()
    this.#spatialJob?.abort()
    this.#spatialJob = null
    this.#spatial = null
    this.#spatialIdentity = createSpatialIdentity()
    this.#spatialIds = { geometries: new Set(), materials: new Set() }
    this.#renderer = null
    this.#gl = null
    this.#scene = null
    this.#pending = null
    const instance = this.#instance
    this.#instance = null
    this.#lightsInitialized = false
    this.#api = null
    this.#report = null
    this.#error = null
    instance?.dispose()
  }

  dispose() {
    if (this.#disposed) return
    this.#disposed = true
    this.reset()
  }
}
