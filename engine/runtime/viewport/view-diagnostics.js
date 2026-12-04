// Herramientas editoriales de inspección del renderer real. No serializan ni modifican materiales de autoría.
// Las vistas sin un dato auténtico se declaran no disponibles, nunca se colorean con números fabricados.
import * as THREE from 'three'
import { VIEW_MODES, modeCapability, geometryTriangles, DIAGNOSTIC_HEAT_COLORS, DIAGNOSTIC_LOD_COLORS } from './view-diagnostics-contract.js'
import { effectiveTriangleSpan, effectiveTriangleSpans, faceColorBuffers } from '../render/face-topology.js'
import { fragmentSourceMetrics } from '../render/shader-source-metrics.js'
import { TERRAIN_COMPLEXITY_VERTEX, TERRAIN_COMPLEXITY_FRAGMENT } from '../../integrations/trianghor/terrain-shader-cost.js'
export { VIEW_MODES, modeCapability, geometryTriangles } from './view-diagnostics-contract.js'

const LOD_COLORS = DIAGNOSTIC_LOD_COLORS
const WHITE = new THREE.Color('#ffffff')
const DEFAULT_GRAY = new THREE.Color('#778294')
const LIGHTING_NEUTRAL = new THREE.Color('#a0a0a0')
const LOD_TONES = LOD_COLORS.map(c => new THREE.Color(c))
const COST_TONES = DIAGNOSTIC_HEAT_COLORS.map(c => new THREE.Color(c))
// Escalas editoriales basadas en CONTEO, no en tiempo de GPU.
export const heatIndex = (count, cuts) => cuts.reduce((n, cut) => n + Number(count > cut), 0)

function materialParams(m) {
  return { side: m.side, transparent: !!m.transparent, opacity: m.opacity ?? 1,
    alphaTest: m.alphaTest || 0, alphaMap: m.alphaMap || null, vertexColors: !!m.vertexColors,
    depthTest: m.depthTest !== false, depthWrite: m.depthWrite !== false, clippingPlanes: m.clippingPlanes || null,
    clipIntersection: !!m.clipIntersection, alphaHash: !!m.alphaHash, premultipliedAlpha: !!m.premultipliedAlpha,
    visible: m.visible !== false }
}

// La salida de Surface y las extensiones de material pertenecen al compilador productivo.
// Un shader opaco sin contrato de superficie no permite garantizar un albedo.
function surfaceCompatible(m) {
  if (!m || m.isShaderMaterial || m.isRawShaderMaterial) return false
  if (m.isMeshBasicMaterial || m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
    return m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile || !!(m.userData?.rt || m.userData?.rtLfEffects || m.userData?._lfTerrainSplatUniforms || m.userData?.lfMeshPaint?.active) || /(?:\|radiance-|\|century-volume-sh|\|century-environment|^century-capture-baked-sky)/.test(m.customProgramCacheKey())
  }
  return false
}
const PBR_DIAGNOSTIC_FIELDS = ['map','alphaMap','normalMap','bumpMap','displacementMap','roughnessMap','metalnessMap','aoMap','lightMap','envMap','emissiveMap','normalMapType','bumpScale','displacementScale','displacementBias','roughness','metalness','aoMapIntensity','lightMapIntensity','envMapIntensity','flatShading','side','vertexColors','opacity','transparent','alphaTest','alphaHash','depthTest','depthWrite','clippingPlanes','clipIntersection','premultipliedAlpha','visible','emissiveIntensity','alphaToCoverage']
function syncPbrDiagnostic(target, source) {
  for (const key of PBR_DIAGNOSTIC_FIELDS) if (key in target && key in source) target[key] = source[key]
  target.color.copy(source.color || WHITE)
  if (source.emissive && target.emissive) target.emissive.copy(source.emissive)
  target.normalScale.copy(source.normalScale || new THREE.Vector2(1,1))
  if (source.envMapRotation && target.envMapRotation) target.envMapRotation.copy(source.envMapRotation)
}
function surfaceDiagnostic(source, mode) {
  const target = source.isMeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial() : new THREE.MeshStandardMaterial()
  syncPbrDiagnostic(target, source)
  target.defines = { ...source.defines }
  target.toneMapped = false; target.fog = false
  target.onBeforeRender = source.onBeforeRender
  if (mode === 'unlit') { target.blending = source.blending; target.blendSrc = source.blendSrc; target.blendDst = source.blendDst; target.blendEquation = source.blendEquation }
  const compile = source.onBeforeCompile
  const key = source.customProgramCacheKey()
  target.onBeforeCompile = (shader, renderer) => {
    compile.call(source, shader, renderer)
    if (mode === 'lighting') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>',
        'diffuseColor.rgb = vec3(0.3515326); metalnessFactor = 0.0;\n#include <lights_physical_fragment>')
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular;\n#include <opaque_fragment>')
    } else {
      const output = mode === 'unlit' ? 'diffuseColor.rgb' : mode === 'normals' ? 'normalize(normal) * 0.5 + 0.5'
        : mode === 'depth' ? 'vec3(1.0 - gl_FragCoord.z)' : mode === 'overdraw' ? 'vec3(0.10)' : 'reflectedLight.indirectDiffuse + reflectedLight.indirectSpecular'
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = ${output};\n#include <opaque_fragment>`)
      if (mode === 'normals' || mode === 'depth') shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', '')
    }
  }
  target.customProgramCacheKey = () => `${key}|lf-view-${mode}-surface`
  return target
}

function materialOf(source, mode, color = WHITE) {
  const m = source || {}
  const procedural = m.userData?.rt || m.userData?.rtLfEffects || m.userData?._lfTerrainSplatUniforms || m.userData?.lfMeshPaint?.active
  const pbr = m.isMeshStandardMaterial || m.isMeshPhysicalMaterial
  if (pbr && surfaceCompatible(m) && ['normals','depth','overdraw'].includes(mode) && (procedural || mode === 'normals' && (m.alphaTest || m.alphaMap || m.map))) {
    const target = surfaceDiagnostic(m, mode)
    if (mode === 'overdraw') { target.transparent = true; target.blending = THREE.AdditiveBlending; target.depthTest = false; target.depthWrite = false }
    return target
  }
  if (mode === 'unlit' || mode === 'lighting' || mode === 'indirect') {
    if (!surfaceCompatible(m)) {
      // Gris significa falta de salida diagnóstica, no color base del material.
      return new THREE.MeshBasicMaterial({ ...materialParams(m), color: DEFAULT_GRAY, fog: false, toneMapped: false })
    }
    if ((m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) && (procedural || mode !== 'unlit')) return surfaceDiagnostic(m, mode)
    if (mode === 'unlit') return new THREE.MeshBasicMaterial({ ...materialParams(m), color: m.color || WHITE, map: m.map || null, blending: m.blending, blendSrc:m.blendSrc, blendDst:m.blendDst, blendEquation:m.blendEquation, fog: false, toneMapped: false })
    // Una superficie explícitamente no iluminada no aporta luz indirecta.
    if (mode === 'indirect') return new THREE.MeshBasicMaterial({ ...materialParams(m), color: 0x000000, fog: false, toneMapped: false })
    return new THREE.MeshStandardMaterial({ ...materialParams(m), color: LIGHTING_NEUTRAL, roughness: m.roughness ?? 1, metalness: 0, toneMapped: false })
  }
  if (mode === 'shader' && m.userData?._lfTerrainSplatUniforms) {
    // Las ramas por capa/textura dependen de los pesos interpolados de CADA píxel.
    // No colorear Terrain según ocho texturas potenciales que quizá no usa.
    return new THREE.ShaderMaterial({
      uniforms: { uLTex: m.userData._lfTerrainSplatUniforms.uLTex },
      vertexShader: TERRAIN_COMPLEXITY_VERTEX,
      fragmentShader: TERRAIN_COMPLEXITY_FRAGMENT,
      side:m.side,depthTest:m.depthTest!==false,depthWrite:m.depthWrite!==false,
      toneMapped:false,
    })
  }
  if (mode === 'overdraw') {
    const material = new THREE.MeshBasicMaterial({ ...materialParams(m), color:0xffffff, map:m.map || null,
      transparent:true, opacity:m.opacity ?? 1, blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false,fog:false })
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight = vec3(0.10);\n#include <opaque_fragment>')
    }
    material.customProgramCacheKey = () => 'lf-view-overdraw-alpha'
    return material
  }
  if (mode === 'depth') return new THREE.MeshDepthMaterial({ ...materialParams(m), map: m.map || null, displacementMap: m.displacementMap || null, displacementScale: m.displacementScale ?? 1, displacementBias: m.displacementBias ?? 0, depthPacking: THREE.BasicDepthPacking })
  if (mode === 'normals') {
    const { alphaMap, ...params } = materialParams(m)
    return new THREE.MeshNormalMaterial({ ...params, normalMap: m.normalMap || null,
    normalMapType: m.normalMapType ?? THREE.TangentSpaceNormalMap, normalScale: m.normalScale || new THREE.Vector2(1,1),
    bumpMap: m.bumpMap || null, bumpScale: m.bumpScale ?? 1, displacementMap: m.displacementMap || null,
    displacementScale: m.displacementScale ?? 1, displacementBias: m.displacementBias ?? 0 })
  }
  return new THREE.MeshBasicMaterial({ ...materialParams(m), color, fog: false, wireframe: mode === 'wireframe' })
}

function activeLightCandidate(light, mesh, center, radius) {
  if (!light.visible || light.intensity <= 0 || !light.layers.test(mesh.layers)) return false
  if (light.isAmbientLight || light.isHemisphereLight) return false // luz ambiental no es una luz local individual
  if (light.isDirectionalLight) return true
  if (!light.isPointLight && !light.isSpotLight && !light.isRectAreaLight) return false
  const distance = light.getWorldPosition(new THREE.Vector3()).distanceTo(center)
  if (light.distance > 0 && distance > light.distance + radius) return false
  // Spot/Rect pueden depender de ángulo y geometría superficial: broad-phase conservador, no influencia por píxel.
  return true
}

export function candidateLightCount(mesh, lights) {
  const g = mesh.geometry
  if (!g) return 0
  if (!g.boundingSphere) g.computeBoundingSphere()
  mesh.updateWorldMatrix(true, false)
  const sphere = mesh.isInstancedMesh ? (mesh.boundingSphere || (mesh.computeBoundingSphere(), mesh.boundingSphere)) : g.boundingSphere
  const center = sphere.center.clone().applyMatrix4(mesh.matrixWorld)
  const radius = sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis()
  return lights.reduce((n, l) => n + Number(activeLightCandidate(l, mesh, center, radius)), 0)
}

/** La visualización es una transacción temporal: swap → renderer → restore incluso ante errores WebGL. */
export class ViewDiagnostics {
  constructor(viewport) {
    this.vp = viewport
    this._cache = new Map() // materiales de diagnóstico reutilizables; barrido por inactividad para no retener assets antiguos
    this._frame = 0
    this._background = new THREE.Color('#171c25')
    this._topologyCache = new Map()
    this._topologyProxies = new Map()
    this._bufferIds = new WeakMap()
    this._nextBufferId = 0
    this._shaderMetrics = new WeakMap()
    this._topologyMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
    this._wireframeMaterial = new THREE.MeshBasicMaterial({ color: '#c5d5e7', side: THREE.DoubleSide, wireframe: true, toneMapped: false })
    this._directTopologyMaterial = new THREE.MeshBasicMaterial({ color: DEFAULT_GRAY, side: THREE.DoubleSide, toneMapped: false })
    this._last = { mode: 'lit', supported: true, inspected: 0, triangles: 0, details: '' }
  }

  /** El objeto WebGLProgram lo publica el renderer al compilar el material de autoría. */
  _compiledShaderMetrics(source) {
    const gl = this.vp.pipeline.renderer.getContext()
    const program = this.vp.pipeline.renderer.properties?.get(source)?.currentProgram
    if (!program?.program) return null
    const previous = this._shaderMetrics.get(source)
    if (previous?.program === program) {
      previous.version = source.version
      return previous.metrics
    }
    const shader = gl.getAttachedShaders(program.program)?.find(shader =>
      gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER)
    const code = shader ? gl.getShaderSource(shader) : program.fragmentShader
    const metrics = fragmentSourceMetrics(code)
    this._shaderMetrics.set(source, { program, version: source.version, metrics })
    return metrics
  }

  /**
   * Copia EXACTA de los triángulos enviados por la geometría seleccionada.
   * Solo existe durante un modo diagnóstico. No altera índices, assets ni materiales fuente.
   * Una geometría indexada debe expandirse: el mismo vértice puede pertenecer a caras de distinto color.
   */
  _bufferId(attribute) {
    if (!attribute) return 0
    let id = this._bufferIds.get(attribute)
    if (!id) { id = ++this._nextBufferId; this._bufferIds.set(attribute, id) }
    return id
  }

  _topology(geometry, mode, clusterId = 0, span = effectiveTriangleSpan(geometry)) {
    const position = geometry.attributes?.position
    if (!position) return null
    const index = geometry.index
    const { first, faces } = span
    if (!faces) return null
    const topologyMode = mode === 'wireframe' ? 'triangles' : mode
    const key = [geometry.uuid, topologyMode, clusterId, first, faces, this._bufferId(index), index?.version || 0,
      this._bufferId(position), position.version, position.data?.version || 0].join(':')
    let record = this._topologyCache.get(key)
    if (record) { record.last = this._frame; return record.geometry }
    const { xyz, colors } = faceColorBuffers(geometry, topologyMode, clusterId, span)
    const out = new THREE.BufferGeometry()
    out.setAttribute('position', new THREE.BufferAttribute(xyz, 3))
    out.setAttribute('color', new THREE.BufferAttribute(colors, 3, true))
    out.computeBoundingSphere()
    this._topologyCache.set(key, { geometry: out, last: this._frame })
    return out
  }

  _drawTopology(mode) {
    const { scene, camera } = this.vp
    const { renderer, occlusion, perf } = this.vp.pipeline
    const invisible = []
    const debugMeshes = []
    const background = scene.background
    const shadowEnabled = renderer.shadowMap.enabled
    let faces = 0, sourceMeshes = 0, gpuClusters = 0, direct = 0, unclustered = 0, unsupportedGeometry = 0
    const material = mode === 'wireframe' ? this._wireframeMaterial : this._topologyMaterial
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    // Recopilar antes de añadir sustitutos para no visitar nuestros propios meshes.
    const subjects = []
    scene.traverseVisible(obj => {
      if (!obj.isMesh || !obj.geometry || obj.layers?.test && !obj.layers.test(camera.layers)) return
      if (obj.userData?.helper || obj.userData?.isHelper || obj.userData?.pickProxy) return
      if ([this.vp.overlay, this.vp.grid].includes(obj)) return
      for (let parent = obj.parent; parent; parent = parent.parent) if ([this.vp.overlay, this.vp.grid].includes(parent)) return
      subjects.push(obj)
    })
    const add = (geometry, source, id, fallback = false) => {
      if (!geometry) return
      if (source.isSkinnedMesh || source.morphTargetInfluences?.length || geometry.isInstancedBufferGeometry) { unsupportedGeometry++; return }
      const spans = effectiveTriangleSpans(geometry, source.material)
      for (const span of spans) {
        const g = this._topology(geometry, mode, id, span)
        if (!g) continue
        const proxyKey = `${g.uuid}:${source.uuid || id}:${mode}:${fallback}`
        let rec = this._topologyProxies.get(proxyKey)
        const count = source.isInstancedMesh ? source.count : 1
        if (rec && source.isInstancedMesh && rec.mesh.instanceMatrix.count !== source.instanceMatrix.count) {
          rec.mesh.dispose(); this._topologyProxies.delete(proxyKey); rec = null
        }
        if (!rec) {
          const mat = fallback && mode === 'clusters' ? this._directTopologyMaterial : material
          const mesh = source.isInstancedMesh ? new THREE.InstancedMesh(g, mat, source.instanceMatrix.count) : new THREE.Mesh(g, mat)
          rec = { mesh, last: this._frame, instanceRevision: -1, instanceSource: null }
          this._topologyProxies.set(proxyKey, rec)
        }
        const debug = rec.mesh
        rec.last = this._frame
        if (source.isInstancedMesh) {
          debug.count = count
          if (rec.instanceRevision !== source.instanceMatrix.version || rec.instanceSource !== source.instanceMatrix || rec.count !== count) {
            debug.instanceMatrix.array.set(source.instanceMatrix.array)
            debug.instanceMatrix.needsUpdate = true
            debug.computeBoundingSphere()
            rec.instanceRevision = source.instanceMatrix.version; rec.instanceSource = source.instanceMatrix; rec.count = count
          }
        }
        debug.matrixAutoUpdate = false
        debug.matrix.copy(source.matrixWorld)
        debug.matrixWorldNeedsUpdate = true
        debug.layers.mask = source.layers.mask
        debug.frustumCulled = source.frustumCulled !== false
        debug.castShadow = false
        debug.receiveShadow = false
        debug.renderOrder = source.renderOrder
        scene.add(debug)
        debugMeshes.push(debug)
        faces += g.attributes.position.count / 3 * count
      }
    }
    try {
      this._frame++
      for (const obj of [this.vp.overlay, this.vp.grid]) {
        if (obj) { invisible.push([obj, obj.visible]); obj.visible = false }
      }
      // Mantener el cielo volumétrico activo en TODOS los modos: su coste es real.
      scene.background = this._background
      for (const obj of subjects) {
        if (!obj.visible) continue
        const owner = obj._lfClusterSource
        const entry = this.vp.geometryDetail?.clusters?.byMesh.get(owner || obj)
        if (entry?.terrain && entry.terrainActive) {
          invisible.push([obj, obj.visible]); obj.visible = false
          for (const page of entry.terrainActive) {
            if (!page.debugGeometry) {
              const slice = new THREE.BufferGeometry()
              slice.setAttribute('position', obj.geometry.attributes.position)
              slice.setIndex(new THREE.BufferAttribute(page.index, 1))
              slice.boundingSphere = page.sphere.clone()
              page.debugGeometry = slice
            }
            add(page.debugGeometry, obj, sourceMeshes * 65536 + page.id)
            gpuClusters++
          }
          sourceMeshes++
        } else if (entry?.batch === obj && entry.shared?.pages && entry.ids) {
          invisible.push([obj, obj.visible]); obj.visible = false
          owner.updateWorldMatrix(true, false)
          for (let i = 0; i < entry.ids.length; i++) {
            const level = entry.ids[i].level
            const geo = entry.shared.pages[i]?.[level]?.geo
            if (!geo?.boundingSphere) continue
            const bounds = geo.boundingSphere.clone().applyMatrix4(owner.matrixWorld)
            if (!frustum.intersectsSphere(bounds)) continue
            add(geo, owner, i)
            gpuClusters++
          }
          sourceMeshes++
        } else if (entry?.directActive?.some(page => page.index)) {
          invisible.push([obj, obj.visible]); obj.visible = false
          obj.updateWorldMatrix(true, false)
          for (const page of entry.directActive) {
            if (!page.debugGeometry) {
              const slice = new THREE.BufferGeometry()
              slice.setAttribute('position', obj.geometry.attributes.position)
              slice.setIndex(new THREE.BufferAttribute(page.index, 1))
              slice.boundingSphere = page.bounds.clone()
              page.debugGeometry = slice
            }
            add(page.debugGeometry, obj, sourceMeshes * 65536 + page.id)
            gpuClusters++
          }
          direct++; sourceMeshes++
        } else if (!obj.isBatchedMesh) {
          obj.updateWorldMatrix(true, false)
          if (obj.frustumCulled && frustum.intersectsObject && !frustum.intersectsObject(obj)) continue
          invisible.push([obj, obj.visible]); obj.visible = false
          obj.updateWorldMatrix(true, false)
          add(obj.geometry, obj, sourceMeshes, true)
          direct++; unclustered++; sourceMeshes++
        } else { invisible.push([obj,obj.visible]); obj.visible = false; unsupportedGeometry++ }
      }
      renderer.shadowMap.enabled = false
      perf.time(`Diagnóstico · ${mode}`, () => occlusion.draw(camera, () => renderer.render(scene, camera)))
      this._last = { mode, supported: true, triangles: faces, inspected: sourceMeshes, gpuClusters, direct, unclustered, unsupportedGeometry, partial: unsupportedGeometry > 0,
        details: mode === 'triangles'
          ? `${faces} caras de la geometría efectiva; ID de triángulo por color`
          : mode === 'wireframe'
            ? `${faces} triángulos efectivos representados por sus aristas; la triangulación coincide con Triangles`
            : `${gpuClusters} páginas geométricas inspeccionadas (incluye partición de dibujo directo); ${direct} fuentes de dibujo directo. La partición no implica un draw call por página.` }
    } finally {
      for (const m of debugMeshes) m.removeFromParent()
      for (const [o, visible] of invisible.reverse()) o.visible = visible
      scene.background = background
      renderer.shadowMap.enabled = shadowEnabled
      this._sweep()
    }
  }

  capability(mode) { return modeCapability(mode, { geometryDetail: this.vp.geometryDetail, renderer: this.vp.pipeline.renderer, renderConfig: this.vp.pipeline.config }) }
  get last() { return this._last }

  _material(source, mode, tone) {
    const id = source.uuid || source.id
    const key = `${id}:${mode}:${['lod','lights','shader'].includes(mode) ? tone.getHexString() : ''}`
    const signature = [source.version, source.customProgramCacheKey(), source.side, source.transparent, source.alphaTest > 0, source.alphaHash, source.vertexColors, source.visible, source.flatShading, source.normalMapType, ...PBR_DIAGNOSTIC_FIELDS.filter(k=>k.endsWith('Map') || k==='map').map(k=>source[k]?.uuid || '')].join('|')
    let rec = this._cache.get(key)
    if (rec && rec.signature !== signature) {
      rec.material.dispose()
      this._cache.delete(key)
      rec = null
    }
    if (!rec) {
      rec = { material: materialOf(source, mode, tone), signature, last: this._frame }
      this._cache.set(key, rec)
    }
    rec.last = this._frame
    const m = rec.material
    if ((m.isMeshPhysicalMaterial || m.isMeshStandardMaterial) && (source.isMeshPhysicalMaterial || source.isMeshStandardMaterial) && surfaceCompatible(source)) syncPbrDiagnostic(m, source)
    if (mode === 'overdraw') { m.opacity = source.opacity ?? 1; m.alphaTest = source.alphaTest || 0; m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthTest = false; m.depthWrite = false; return m }
    if (mode === 'unlit' && m.isMeshBasicMaterial && surfaceCompatible(source)) m.color.copy(source.color || WHITE)
    m.visible = source.visible !== false
    m.opacity = source.opacity ?? 1
    m.transparent = !!source.transparent
    m.alphaTest = source.alphaTest || 0
    return m
  }

  _sweep() {
    if (this._frame % 120 && this._topologyCache.size <= 120 && this._cache.size <= 256) return
    for (const [key, rec] of this._topologyProxies) if (this._frame - rec.last > 12) { rec.mesh.dispose?.(); this._topologyProxies.delete(key) }
    for (const [key, rec] of this._topologyCache) if (this._frame - rec.last > 12) { rec.geometry.dispose(); this._topologyCache.delete(key) }
    for (const [key, rec] of this._cache) if (this._frame - rec.last > 180) {
      rec.material.dispose()
      this._cache.delete(key)
    }
  }

  draw(mode) {
    const { scene, camera } = this.vp
    const { renderer, occlusion, perf } = this.vp.pipeline
    if (mode === 'wireframe' || mode === 'triangles' || mode === 'clusters' && this.vp.geometryDetail?.clusters) {
      this._drawTopology(mode); return true
    }
    const status = this.capability(mode)
    if (!status.supported) {
      this._last = { mode, supported: false, reason: status.reason, inspected: 0, triangles: 0 }
      // El caller ejecuta el pipeline Lit completo; no fingir una vista ni saltarse el postprocesado.
      return false
    }
    this._frame++
    this._sweep()
    const viewFrustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (mode === 'shader') {
      // El WebGLProgram efectivo se publica DURANTE el dibujo, no solo con compile().
      let needsSourcePass = this._last.mode !== 'shader'
      scene.traverseVisible(obj => {
        if (!obj.isMesh || !obj.material) return
        // El cielo tiene su propia métrica por rayo y no entra en el caché de
        // materiales. Incluirlo aquí forzaba una segunda escena en CADA frame.
        if (obj.userData?.helper || obj.userData?.isHelper || obj.userData?.pickProxy) return
        for (let parent = obj; parent; parent = parent.parent)
          if (parent === this.vp.overlay || parent === this.vp.grid) return
        if (!obj.layers.test(camera.layers)) return
        obj.updateWorldMatrix(true, false)
        if (obj.frustumCulled && !viewFrustum.intersectsObject(obj)) return
        for (const m of (Array.isArray(obj.material) ? obj.material : [obj.material])) {
          if (this._shaderMetrics.get(m)?.version !== m.version) needsSourcePass = true
        }
      })
      if (needsSourcePass) renderer.render(scene, camera) // una precarga REAL de autoría, solo cuando cambia
    }
    const saved = []
    const visibility = []
    const lodProxies = [], pendingLodPages = [], lodHistogram = {}
    const originalBackground = scene.background
    const lod = this.vp.geometryDetail
    const lodLevels = new Map(), terrainLevels = new Map(), clusterLevels = new Map()
    if (lod) {
      for (const entry of lod.clusters?.entries || []) if (entry.batch) clusterLevels.set(entry.batch, entry.ids?.map(x => x.level) || [])
      for (const e of lod.meshes) lodLevels.set(e.mesh, e.cur)
      for (const t of lod.terrains) terrainLevels.set(t.mesh, Math.max(0, Math.round(Math.log2(t.cur))))
    }
    const lights = []
    if (mode === 'lights') scene.traverseVisible(o => { if (o.isLight) lights.push(o) })
    let inspected = 0, tris = 0, noLod = 0, maxLights = 0, shaderKnown = 0, shaderUnknown = 0, maxTextureCalls = 0, terrainDynamic = 0, unsupportedMaterials = 0
    const shadowEnabled = renderer.shadowMap.enabled
    const toneMapping = renderer.toneMapping
    try {
      renderer.toneMapping = THREE.NoToneMapping
      if (mode !== 'lighting') renderer.shadowMap.enabled = false
      if (mode === 'indirect') scene.traverseVisible(o => {
        if (o.isLight && !o.isAmbientLight && !o.isHemisphereLight && !o.isLightProbe) { visibility.push([o,o.visible]); o.visible = false }
      })
      // Se ocultan únicamente ayudas/editor overlay, no entidades autorales; el cielo se deja neutral en vistas de datos.
      for (const o of [this.vp.overlay, this.vp.grid]) if (o) { visibility.push([o, o.visible]); o.visible = false }
      // Las nubes del mismo SkyMaterial no se excluyen del diagnóstico.
      // Shader muestra además su carga volumétrica por rayo en el propio cielo.
      scene.background = mode === 'overdraw' ? new THREE.Color(0x000000) : this._background
      scene.traverseVisible(obj => {
          if (!obj.isMesh || !obj.geometry || !obj.material) return
          if (obj.userData?.helper || obj.userData?.isHelper || obj.userData?.pickProxy || !obj.layers.test(camera.layers)) return
          if (mode === 'lod' && obj.isBatchedMesh) {
            const entry = lod?.clusters?.byMesh.get(obj._lfClusterSource)
            if (entry?.batch === obj && entry.shared?.pages) {
              visibility.push([obj, obj.visible]); obj.visible = false
              entry.mesh.updateWorldMatrix(true, false)
              for (let i = 0; i < entry.ids.length; i++) {
                const level = entry.ids[i].level, geometry = entry.shared.pages[i]?.[level]?.geo
                if (!geometry?.boundingSphere || !viewFrustum.intersectsSphere(
                  geometry.boundingSphere.clone().applyMatrix4(entry.mesh.matrixWorld))) continue
                pendingLodPages.push({ geometry, source: entry.mesh, level })
              }
              return
            }
          }
          obj.updateWorldMatrix(true, false)
          if (obj.frustumCulled && !viewFrustum.intersectsObject(obj)) return
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
          let tone = WHITE, materialTones = null
          if (mode === 'lod' || mode === 'clusters') {
            const level = mode === 'clusters' ? clusterLevels.get(obj)?.[0]
              : lodLevels.get(obj) ?? terrainLevels.get(obj) ??
                (lod?.clusters?.byMesh.get(obj)?.terrain
                  ? Math.max(0, Math.round(Math.log2(lod.clusters.byMesh.get(obj).terrainStride || 1)))
                  : undefined)
            if (level === undefined) { tone = DEFAULT_GRAY; noLod++ }
            else {
              tone = LOD_TONES[Math.min(level, LOD_TONES.length - 1)]
              lodHistogram[level] = (lodHistogram[level] || 0) + geometryTriangles(obj)
            }
          } else if (mode === 'lights') {
            const count = candidateLightCount(obj, lights)
            maxLights = Math.max(maxLights, count)
            tone = COST_TONES[heatIndex(count, [0,1,2,4,8])]
          } else if (mode === 'shader') {
            if (mats.some(m=>m.userData?._lfTerrainSplatUniforms)) terrainDynamic++
            const scores = mats.map(m => m.visible === false ? null : this._compiledShaderMetrics(m))
            materialTones = scores.map((score,i) => {
              if (!score) { if (mats[i].visible !== false) shaderUnknown++; return DEFAULT_GRAY }
              shaderKnown++
              maxTextureCalls = Math.max(maxTextureCalls, score.textureCalls)
              return COST_TONES[heatIndex(score.textureCalls, [1,3,7,15,31])]
            })
          }
          if (['unlit','lighting','indirect','depth','normals','overdraw'].includes(mode)) unsupportedMaterials += mats.filter(m=>m.visible !== false && !surfaceCompatible(m)).length
          const replacements = mats.map((m,i) => this._material(m, mode === 'clusters' ? 'lod' : mode, materialTones?.[i] || tone))
          saved.push([obj, obj.material])
          obj.material = Array.isArray(obj.material) ? replacements : replacements[0]
          tris += geometryTriangles(obj); inspected++
        })
      // Cada página conserva su nivel y topología efectivos; el lote puede
      // contener varios LOD simultáneamente. No colorearlo con ids[0].level.
      for (const { geometry, source, level } of pendingLodPages) {
        const proxy = new THREE.Mesh(geometry, this._material(source.material, 'lod', LOD_TONES[Math.min(level, LOD_TONES.length - 1)]))
        proxy.matrixAutoUpdate = false
        proxy.matrix.copy(source.matrixWorld)
        proxy.layers.mask = source.layers.mask
        scene.add(proxy); lodProxies.push(proxy)
        const count = geometryTriangles(proxy)
        tris += count; inspected++
        lodHistogram[level] = (lodHistogram[level] || 0) + count
      }
      // No se usa el compositor ni los efectos de color: el diagnóstico muestra una salida directa y claramente identificada.
      perf.time(`Diagnóstico · ${mode}`, () => occlusion.draw(camera, () => renderer.render(scene, camera)))
      this._last = { mode, supported: true, inspected, triangles: tris, noLod, maxLights, shaderKnown, shaderUnknown, maxTextureCalls, terrainDynamic, clusterBatches: clusterLevels.size,
        lodHistogram, unsupportedMaterials, partial: unsupportedMaterials > 0,
        legend: mode === 'overdraw' ? 'Aportaciones aditivas de fragmentos geométricos sin prueba de profundidad; NO tiempo GPU.'
          : mode === 'shader' ? 'GLSL lecturas de textura: verde 0–1 · lima 2–3 · amarillo 4–7 · naranja 8–15 · rojo 16–31 · violeta >31.'
          : mode === 'lights' ? 'Luces candidatas por objeto: verde 0 · lima 1 · amarillo 2 · naranja 3–4 · rojo 5–8 · violeta >8. Estimación CPU, NO tiempo GPU.'
          : mode === 'lod' ? 'Niveles geométricos efectivos; gris = sin nivel gestionado. No es un mapa térmico de rendimiento.'
          : null,
        details: mode === 'lod' ? `Niveles geométricos efectivos (incluye Terrain nativo): ${tris} triángulos inspeccionados; ${noLod} mallas sin LOD. Acerca y aleja la cámara para ver el cambio.`
          : mode === 'lights' ? `Luces candidatas máximas por objeto: ${maxLights}; estimación CPU, NO coste de fragmentos`
          : mode === 'clusters' ? `Lotes residentes: ${clusterLevels.size}; otros objetos sin clúster: ${noLod}`
          : mode === 'indirect' ? 'Contribución indirecta PBR disponible; ScreenBounce excluido.'
          : mode === 'overdraw' ? `Acumulación aditiva de fragmentos; sin profundidad ni escritura, respeta alpha test nativo.`
          : mode === 'shader' ? `GLSL fragment original: ${shaderKnown} materiales compilados, ${shaderUnknown} sin fuente; máximo ${maxTextureCalls} llamadas de textura en código fuente. Métrica ESTÁTICA, NO tiempo GPU.`
          : mode === 'unlit' ? `Color base de materiales compatibles; ${unsupportedMaterials} sin salida verificable (gris).`
          : `Triángulos de objetos inspeccionados: ${tris}` }
    } finally {
      for (const proxy of lodProxies) proxy.removeFromParent()
      for (const [obj, material] of saved) obj.material = material
      for (const [obj, visible] of visibility) obj.visible = visible
      scene.background = originalBackground
      renderer.toneMapping = toneMapping
      renderer.shadowMap.enabled = shadowEnabled
    }
    return true
  }

  dispose() {
    for (const entry of this._cache.values()) entry.material.dispose()
    this._cache.clear()
    for (const entry of this._topologyProxies.values()) entry.mesh.dispose?.()
    this._topologyProxies.clear()
    for (const entry of this._topologyCache.values()) entry.geometry.dispose()
    this._topologyCache.clear()
    this._topologyMaterial.dispose()
    this._wireframeMaterial.dispose()
    this._directTopologyMaterial.dispose()
  }
}
