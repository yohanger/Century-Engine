// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Consumo y construcción ambiental de Radiance dentro del contexto gráfico de una escena.
import { Euler, Quaternion } from 'three'
import { prepareCaptureTextureIdentity } from './texture-identity.js'
import { captureHostEnvironment } from './environment-snapshot.js'
import { decodeImageEnvironment, textureEnvironmentMapping } from '../../runtime/render/environment-texture.js'

export async function decodeEnvironmentAsset(data, api, mapping = '', onDecoded) {
  if (!data) throw Error('Recurso ambiental inexistente')
  const bytes = data.bytes instanceof ArrayBuffer ? data.bytes : ArrayBuffer.isView(data.bytes) ? data.bytes.buffer.slice(data.bytes.byteOffset, data.bytes.byteOffset + data.bytes.byteLength) : await data.bytes.arrayBuffer()
  if (bytes.byteLength > 32 * 1024 * 1024) throw Error('Recurso ambiental fuera del presupuesto')
  const ext = data.name.split('.').pop().toLowerCase()
  if (mapping) return decodeImageEnvironment(bytes, mapping, api, onDecoded)
  return ext === 'json' ? api.validateCube(JSON.parse(new TextDecoder().decode(bytes))) : api.importHDRPanorama(bytes, ext)
}

export class RadianceEnvironmentSession {
  #background = null
  #backgroundAsset = ''
  #backgroundRotation = [0,0,0]
  #oriented = null
  #previewRotation = null
  #assets = new Map()
  #disposed = false
  #snapshot = null
  #captured = null
  constructor(graph, instance, api, renderer, scene, receivers) {
    this.graph = graph
    this.instance = instance
    this.api = api
    this.scene = scene
    this.renderer = renderer
    this.receivers = receivers
    this.adapter = new api.ThreeEnvironmentAdapter(instance, renderer, scene, [...receivers.keys()], undefined,
      mesh => this.receivers.get(mesh)?.id, light => { for(let node=light;node;node=node.parent) if(node._lfNodeOwner?.type==='light') return node._lfNodeOwner.id })
  }
  setReceivers(receivers) {
    // El adaptador recibe referencias de la sesión, no administra el registro espacial.
    this.receivers = receivers
    this.adapter.setMeshes([...receivers.keys()])
  }
  #mapping(id) { return textureEnvironmentMapping(this.graph.host.project?.assets?.find(asset => asset.id === id)) }
  #key(id, mapping = this.#mapping(id)) { return id ? JSON.stringify([id, mapping]) : '' }
  async #cube(id, mapping = this.#mapping(id), onDecoded) {
    if (!id) return null
    const key = JSON.stringify([id, mapping])
    if (!onDecoded && this.#assets.has(key)) return this.#assets.get(key)
    const data = await this.graph.host.assetData(id, this.graph.host.project?.id)
    if (!data) throw Error(`Recurso ambiental inexistente: ${id}`)
    const cube = await decodeEnvironmentAsset(data, this.api, mapping, onDecoded)
    if (this.#disposed) throw Error('Contexto ambiental cerrado')
    this.#assets.set(key, cube)
    if (this.#assets.size > 6) this.#assets.delete(this.#assets.keys().next().value)
    return cube
  }
  async configure(stored, signal, capture = false, validate = () => {}, liveMap = undefined) {
    const motion = liveMap !== undefined
    const snapshot = motion ? { ...this.#snapshot, skyMap: liveMap } : captureHostEnvironment(this.graph)
    const mapId = snapshot.skyMap?.assetId || ''
    const sky = snapshot.sky
    const linked = sky?.source === 'SpecifiedCubemap' && !!sky.skyMapId
    const hasLinkedMap = linked && sky.skyMapId === snapshot.skyMap?.id
    if (!motion && linked && !hasLinkedMap) throw Error('Sky Light referencia un SkyMap no disponible')
    const mapMapping = snapshot.skyMap?.mapping || this.#mapping(mapId), mapKey = this.#key(mapId, mapMapping)
    const sourceId = sky?.source === 'SpecifiedCubemap' && !linked ? sky.assetId : ''
    const changedBackground = mapKey !== this.#backgroundAsset
    const rotation = snapshot.skyMap?.rotation || [0,0,0]
    let nextBackground = null
    try {
      const createBackground = changedBackground && mapMapping ? (image, layout) => {
        nextBackground = this.api.createVisualBackground(image, layout, this.renderer.capabilities)
      } : undefined
      const mapCube = await this.#cube(mapId, mapMapping, createBackground)
      const sourceCube = hasLinkedMap ? mapCube : await this.#cube(sourceId)
      if (signal?.aborted || this.#disposed) throw Error('Operación ambiental cancelada')
      validate()
      if (changedBackground && !nextBackground && mapCube) nextBackground = this.adapter.createBackground(mapCube)
      if (!motion || linked) {
        const orientation = linked ? rotation : sky?.rotation || [0,0,0]
        const captureKey = sky?.source === 'CapturedScene' ? JSON.stringify([sky.id,sky.center,sky.captureDistance,mapId,...(mapMapping ? [mapMapping] : []),...(rotation.some(v=>v!==0)?[rotation]:[])]) : null
        let cube = sourceCube, oriented = null
        if (sourceCube && orientation.some(v=>v!==0)) {
          const key = JSON.stringify(orientation)
          oriented = this.#oriented?.source === sourceCube && this.#oriented.key === key
            ? this.#oriented : { source: sourceCube, key, cube: this.api.rotateCube(sourceCube,orientation) }
          cube = oriented.cube
        }
        if (captureKey) {
          const record = stored?.captured
          if (capture) {
            const background = changedBackground ? nextBackground : this.#background
            cube = this.#withBackground(() => this.adapter.captureSky(sky.center, sky.captureDistance), background, rotation)
          } else if (record?.key === captureKey) cube = this.api.validateCube(record.cube)
        }
        const previousSky = this.instance.lights.getSky()
        const runtime = !!this.#snapshot && !!(this.graph.isPlaying || this.graph.vp?.playing) && !capture
        const nextSky = sky && cube ? { enabled:true, intensity:sky.intensity, mobility:sky.mobility, source:sky.source, lowerHemisphereBlack:sky.lowerHemisphereBlack, cube } : null
        // Ocultar una Sky Light Stationary durante el juego conserva su fuente de construcción.
        this.instance.lights.setSky(runtime && !nextSky && previousSky?.mobility === 'Stationary' ? { ...previousSky, enabled:false } : nextSky, runtime ? 'runtime' : 'authoring')
        this.#oriented = oriented
        this.#captured = captureKey && cube ? { key: captureKey, cube } : null
      }
      if (changedBackground) {
        this.#background?.dispose(); this.#background = nextBackground; this.#backgroundAsset = mapKey
        nextBackground = null
      }
    } finally { nextBackground?.dispose() }
    this.#backgroundRotation = rotation
    if (!motion) {
      const ids = new Set(snapshot.captures.map(c => c.id))
      for (const c of this.instance.reflections.list()) if (!ids.has(c.id)) this.instance.reflections.remove(c.id)
      for (const c of snapshot.captures) this.instance.reflections.set(c)
    }
    this.#snapshot = snapshot
    return snapshot
  }
  previewSkyRotation(rotation) { this.#previewRotation = rotation }

  needsSkyMapUpdate(skyMap) {
    if (!this.#snapshot) return false
    const current = this.#snapshot.skyMap
    if (skyMap?.id !== current?.id || skyMap?.assetId !== current?.assetId || skyMap?.mapping !== current?.mapping) return true
    if (!skyMap || this.#snapshot.sky?.source !== 'SpecifiedCubemap' || this.#snapshot.sky.skyMapId !== skyMap.id) return false
    // El fondo y las luces direccionales giran continuamente. Reorientar la sonda CPU en pasos pequeños limita las reconstrucciones GPU.
    const previous = new Quaternion().setFromEuler(new Euler(...current.rotation, 'ZYX'))
    const next = new Quaternion().setFromEuler(new Euler(...skyMap.rotation, 'ZYX'))
    return previous.angleTo(next) > Math.PI / 36
  }

  refreshSkyMap(skyMap, signal, validate) {
    return this.configure(null, signal, false, validate, skyMap)
  }

  #withBackground(draw, background = this.#background, orientation = this.#previewRotation || this.#backgroundRotation) {
    const previous = this.scene.background
    const rotation=this.scene.backgroundRotation?.clone()
    if (background) {
      this.scene.background = background
      this.scene.backgroundRotation?.set(...orientation,'ZYX')
    }
    try { return draw() } finally { this.scene.background = previous; if(rotation)this.scene.backgroundRotation.copy(rotation) }
  }
  renderBackground(draw) { return this.#withBackground(draw) }
  render(generation, draw, baked) {
    return this.#withBackground(() => {
      this.adapter.sync(!!this.#snapshot?.sky || !!this.#snapshot?.captures.length, generation, baked)
      try { return draw() } finally { this.adapter.detach() }
    })
  }
  async #prepareTextures(signal, validate = () => {}) {
    for(const texture of this.adapter.captureTextures()) { await prepareCaptureTextureIdentity(texture,signal); validate() }
  }
  async restore(stored, generation, signal, validate = () => {}) {
    const errors=[]
    if (!stored) { this.adapter.discardVisibility(); return errors }
    if (stored.schema !== 'century-native-environment/v1') throw Error('Archivo ambiental incompatible')
    if (stored.visibility) {
      try { await this.adapter.importVisibility(stored.visibility); validate() }
      catch(error) { validate(); this.adapter.discardVisibility(); errors.push(error); return errors }
    } else this.adapter.discardVisibility()
    if (stored.captures) {
      try { await this.#prepareTextures(signal,validate); await this.adapter.importCaptures(stored.captures,generation); validate() }
      catch(error) { validate(); this.adapter.discardCaptures(); errors.push(error) }
    } else this.adapter.discardCaptures()
    return errors
  }
  archive(visibility = null, captures = null) { return JSON.stringify({schema:'century-native-environment/v1', captured:this.#captured, visibility, captures}) }
  async build(settings, generation, signal) {
    if (this.#snapshot?.sky?.source === 'CapturedScene' && !this.#captured) throw Error('Captura Sky Light no disponible')
    let visibility = null, captures = null
    if (this.#snapshot?.sky || this.#snapshot?.captures.length) {
      await this.adapter.buildVisibility(settings, signal)
      if (signal?.aborted || this.#disposed) throw Error('Construcción ambiental cancelada')
      visibility = await this.adapter.exportVisibility()
      if (this.#snapshot.captures.length) {
        await this.#prepareTextures(signal)
        this.adapter.buildCaptures(generation)
        captures = await this.adapter.exportCaptures()
      }
    }
    return this.archive(visibility, captures)
  }
  status() {
    const image = Array.isArray(this.#background?.image) ? this.#background.image[0] : this.#background?.image
    return { ...this.adapter.status(), backgroundSize: image ? [image.width, image.height] : null }
  }
  dispose() { this.#disposed = true; this.adapter.dispose(); this.#background?.dispose(); this.#background = null; this.#assets.clear(); this.#oriented=null }
}
