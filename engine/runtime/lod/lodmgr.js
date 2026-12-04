import { meshHasTriangHorPlan } from '../../integrations/trianghor/mesh-consumer.js'
// Detalle adaptativo en el modo Jugar: LOD del terreno (por índices), de las mallas pesadas (por simplificación) y culling.
// La vegetación se trocea en chunks dentro de foliage.js (enterPlay / updatePlay). Todo se deshace al salir de Jugar (detach).
// La lógica de decisión está en lod.js (pura y probada); aquí solo se toca three.
import * as THREE from 'three'
import { terrainIndex, terrainStrides, pickStride, lodRatios, pickLevel, pickErrorLod, distToBox } from './lod.js'
import { lodBufferGeometry, lodTransferables, serializeLodGeometry, trianglesOf, simplifiable } from '../geometry/lodgeo.js'
import LodWorker from '../geometry/lod.worker.js?worker&inline'

const MIN_MESH_TRIS = 1500   // por debajo no merece la pena
const TERRAIN_PX = 6         // lado de celda del terreno (px) a partir del cual sobra detalle
const MESH_PX = 4            // lado de triángulo de las mallas (px)

export class LodManager {
  /** @param {object} view Servicios de visualización y métricas geométricas. */
  constructor(view, cfg = {}) {
    this.view = view
    this.enableLod = cfg.lod !== false
    this.meshErrorLod = cfg.meshErrorLod === true
    this.indexedLevels = new Map()
    this.quality = Math.max(0.25, cfg.lodQuality || 1)
    this.drawScale = Math.max(0.25, cfg.drawDistance || 1)
    this.terrains = []   // { t, mesh, strides, idx: Map, orig, cur, box, wasCulled }
    this.meshes = []     // LOD actual de cada instancia
    this.byMesh = new WeakMap()
    this.meshLevels = new Map() // una sola copia de cada nivel por BufferGeometry original
    this._worker = null
    this._job = null
    this._workerUnavailable = false
    this._dirty = false
    this._lastFocal = 0
    this.foliages = []
    this._last = new THREE.Vector3(1e9, 0, 0)
    this._frame = 0
    this.stats = { swaps: 0, culled: 0, chunks: 0 }
    this._p = new THREE.Vector3(); this._c = new THREE.Vector3()
    this._lastForward = new THREE.Vector3()
    this._forward = new THREE.Vector3()
    this._worldSphere = new THREE.Sphere()
    this._frustum = new THREE.Frustum()
    this._vpMatrix = new THREE.Matrix4()
  }

  attach() {
    this._workerUnavailable = false
    this._last.set(1e9, 0, 0)
  }

  /** El coordinador decide qué autoridad puede modificar el índice del terreno. */
  addTerrain(t) {
    const previous = this.terrains.find(x => x.mesh === t.mesh)
    if (previous && previous.geometry === t.mesh?.geometry) return
    if (previous) {
      previous.bakeTask?.abort()
      previous.mesh.frustumCulled = previous.wasCulled
      this.terrains.splice(this.terrains.indexOf(previous), 1)
    }
    this._addTerrain(t)
  }

  hasMesh(mesh) {
    const entry = this.byMesh.get(mesh)
    return !!entry && mesh.geometry === entry.set.levels[entry.cur].geo
  }

  hasTerrain(mesh) { return this.terrains.some(t => t.mesh === mesh && t.geometry === mesh.geometry) }

  removeTerrain(mesh) {
    const index = this.terrains.findIndex(t => t.mesh === mesh)
    if (index < 0) return
    const [entry] = this.terrains.splice(index, 1)
    entry.bakeTask?.abort()
    if (entry.mesh.geometry === entry.geometry) entry.geometry.setIndex(entry.orig)
    entry.mesh.frustumCulled = entry.wasCulled
  }

  prune() {
    this.meshes = this.meshes.filter(entry => {
      if (entry.mesh.parent && this.hasMesh(entry.mesh) && this.byMesh.get(entry.mesh) === entry) return true
      if (this.byMesh.get(entry.mesh) === entry) {
        if (entry.mesh.geometry === entry.set.levels[entry.cur].geo) entry.mesh.geometry = entry.base
        this.byMesh.delete(entry.mesh)
      }
      return false
    })
    for (const entry of [...this.terrains]) if (!entry.mesh.parent || entry.mesh.geometry !== entry.geometry) this.removeTerrain(entry.mesh)
    const used = new Set(this.meshes.map(e => e.set))
    for (const cache of [this.meshLevels, this.indexedLevels]) for (const [base, set] of cache) {
      if (used.has(set)) continue
      cache.delete(base)
      for (const level of set.levels) if (level.geo && level.geo !== base) this.view.releaseGeometry(level.geo)
    }
  }

  addFoliage(foliage) {
    foliage.enterPlay()
    this.foliages.push(foliage)
  }

  _addTerrain(t) {
    const mesh = t.mesh
    if (!mesh) return
    const geo = mesh.geometry, strides = terrainStrides(t.segments, t.terrainBake ? 64 : 8, t.segmentsZ)
    geo.computeBoundingBox(); geo.computeBoundingSphere()
    mesh.updateMatrixWorld(true)
    const box = new THREE.Box3().copy(geo.boundingBox).applyMatrix4(mesh.matrixWorld)
    this.terrains.push({ t, mesh, geometry: geo, strides, idx: new Map(), orig: geo.index, cur: 1, box, wasCulled: mesh.frustumCulled })
    mesh.frustumCulled = true // una pieza fuera de pantalla no se dibuja (en el editor se deja siempre dibujada)
  }

  /** Registra una malla para LOD si es lo bastante pesada. Devuelve si se registró. */
  addMesh(m, indexed = false) {
    if (meshHasTriangHorPlan(m)) return false
    if (this.hasMesh(m)) return true
    if (!m.visible || !m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry || m.userData.helper || m.userData.isHelper) return false
    const mat = m.material
    const g = m.geometry
    // El simplificador conserva atributos, pero no los rangos de grupos ni los desplazamientos de un material.
    if (!mat || Array.isArray(mat) || mat.wireframe || mat.lightMap || mat.displacementMap ||
        !simplifiable(g) || g.drawRange.start || g.drawRange.count < trianglesOf(g) * 3) return false
    if (mat.isShaderMaterial || mat.isRawShaderMaterial) return false
    indexed = true // todas las mallas usan error geométrico; nunca agrupar superficies por proximidad
    const cache = indexed ? this.indexedLevels : this.meshLevels
    let set = cache.get(g)
    if (!set) {
      const tris = trianglesOf(g)
      const ratios = lodRatios(tris, MIN_MESH_TRIS)
      if (ratios.length < 2) return false
      if (!g.boundingSphere) g.computeBoundingSphere()
      set = indexed
        ? { ratios: ratios.slice(1), ready: false, levels: [{ geo: g, error: 0 }] }
        : { lodTriangles: ratios.map(r => Math.round(tris * r)), levels: ratios.map((ratio, i) => ({ ratio, geo: i === 0 ? g : null })) }
      cache.set(g, set)
    }
    const entry = { mesh: m, base: g, set, indexed, cur: 0 }
    this.meshes.push(entry)
    this.byMesh.set(m, entry)
    this._dirty = true
    return true
  }

  _buildLevel(base, level, indexedSet) {
    if (this._job || this._workerUnavailable) return
    try {
      if (!this._worker) {
        const worker = new LodWorker()
        this._worker = worker
        worker.onmessage = ({ data }) => {
          if (this._worker !== worker || !this._job) return
          const job = this._job
          this._job = null
          if (job.indexedSet) {
            if (this.indexedLevels.get(job.base) !== job.indexedSet) return
            for (const result of data || []) {
              const geo = lodBufferGeometry(job.base, result)
              if (geo) { this.view.retainGeometry(geo); job.indexedSet.levels.push({ geo, error: result.error }) }
            }
            job.indexedSet.ready = true
          } else {
            if (!this.meshLevels.get(job.base)?.levels.includes(job.level)) return
            const geo = lodBufferGeometry(job.base, data)
            if (geo) this.view.retainGeometry(geo)
            job.level.geo = geo || job.base
          }
          this._dirty = true
          this.view.requestRender()
        }
        worker.onerror = () => this._stopWorker()
        worker.onmessageerror = () => this._stopWorker()
      }
      const input = serializeLodGeometry(base)
      this._job = { base, level, indexedSet }
      this._worker.postMessage({ input, ratio: level?.ratio, ratios: indexedSet?.ratios }, lodTransferables(input))
    } catch {
      this._stopWorker()
    }
  }

  _stopWorker() {
    this._worker?.terminate()
    this._worker = null
    this._job = null
    this._workerUnavailable = true
  }

  /** Presupuesto transitorio: reutiliza niveles existentes y fuerza selección incluso con cámara inmóvil. */
  setBudgetQuality(quality) {
    if (this.quality === quality) return
    this.quality = quality
    this._dirty = true
  }

  /** Actualiza la selección por cámara y publica los niveles terminados por el worker. */
  update(cam, onGeometryChanged) {
    if (!this.enableLod) return
    this._frame++
    cam.getWorldPosition(this._p)
    const height = this.view.pixelHeight || 720
    const fullFocal = cam.projectionMatrix.elements[5] * height * 0.5
    const focal = cam.projectionMatrix.elements[5] * (this.view.scenePixelHeight || height) * 0.5
    this._forward.setFromMatrixColumn(cam.matrixWorld, 2).normalize()
    const rotated = this._forward.dot(this._lastForward) < 0.9998
    if (!this._dirty && !rotated && focal === this._lastFocal && this._p.distanceToSquared(this._last) < 0.09 && this._frame % 45) return
    this._lastForward.copy(this._forward)
    this._dirty = false
    this._lastFocal = focal
    this._last.copy(this._p)
    let swaps = 0
    for (const s of this.terrains) {
      if (s.strides.length < 2) continue
      const bakeRevision = s.t.version
      if (s.t.terrainBake && bakeRevision !== s.bakeRevision) {
        if(s.t.bakeInfo && s.t._bakeVersion===bakeRevision) {
          s.bakePlan=s.t.bakeInfo
          s.bakeRevision=bakeRevision
          s.idx.clear()
          this._setTerrainIndex(s)
        } else if(s.bakeTaskRevision!==bakeRevision) {
          if (s.bakePlan) {
            // Nunca continuar dibujando índices derivados de un relieve ya editado.
            s.bakePlan=null
            this._setTerrainIndex(s)
          }
          s.bakeTask?.abort()
          const controller=new AbortController()
          s.bakeTask=controller;s.bakeTaskRevision=bakeRevision
          import('../../integrations/trianghor/worker-client.js').then(({bakeTerrainOffThread})=>
            bakeTerrainOffThread(s.t,s.t.terrainBake,controller.signal)).then(plan=>{
            if(controller.signal.aborted || s.t.version!==bakeRevision || s.mesh.geometry!==s.geometry) return
            s.t.bakeInfo=plan;s.t._bakeVersion=bakeRevision
            this._dirty=true;this.view.requestRender()
          }).catch(error=>{if(!controller.signal.aborted)console.warn('TriangHor LOD',error)})
            .finally(()=>{if(s.bakeTask===controller)s.bakeTask=null})
        }
      } else if (!s.t.terrainBake) { s.bakeTask?.abort();s.bakePlan = null; s.bakeRevision = null; s.t.bakeInfo = null }
      const d = distToBox(this._p.x, this._p.z, s.box.min.x, s.box.min.z, s.box.max.x, s.box.max.z)
      const next = Math.max(s.bakePlan?.stride || 1, pickStride(Math.max(s.t.step, s.t.depth / s.t.segmentsZ), Math.hypot(d, Math.max(0, this._p.y - s.box.max.y)), focal, TERRAIN_PX / this.quality, s.strides, s.cur))
      if (next !== s.cur) { s.cur = next; this._setTerrainIndex(s) }
      if (s.cur > 1) swaps++
    }
    this._frustum.setFromProjectionMatrix(this._vpMatrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (const e of this.meshes) {
      const { levels } = e.set
      if (e.mesh.geometry !== levels[e.cur].geo) continue
      e.mesh.updateWorldMatrix(true, false)
      const sphere = e.base.boundingSphere, world = e.mesh.matrixWorld
      this._c.copy(sphere.center).applyMatrix4(world)
      const scale = world.getMaxScaleOnAxis()
      const radius = sphere.radius * scale
      if (e.indexed && !e.set.ready && !this._workerUnavailable && !this._job) {
        this._worldSphere.set(this._c, radius)
        if (e.mesh.visible && this._frustum.intersectsSphere(this._worldSphere)) this._buildLevel(e.base, null, e.set)
      }
      const dist = cam.isOrthographicCamera ? 1 : Math.max(this._c.distanceTo(this._p), radius * 0.5)
      const near = cam.isOrthographicCamera ? 1 : Math.max(cam.near, dist - radius)
      const next = e.indexed
        ? pickErrorLod(levels, scale * focal / near, 1.5 / this.quality, e.cur)
        : pickLevel(e.set.lodTriangles, radius, dist, focal, MESH_PX / this.quality, e.cur)
      if (next !== e.cur) {
        const target = levels[next]
        if (target.geo) { e.cur = next; e.mesh.geometry = target.geo; onGeometryChanged?.(e.mesh) }
        else this._buildLevel(e.base, target)
      }
      if (e.mesh.geometry !== e.base) swaps++
    }
    let culled = 0, chunks = 0
    for (const f of this.foliages) { const r = f.updatePlay(this._p, fullFocal, this.drawScale); culled += r.hidden; chunks += r.chunks; swaps += r.lod }
    this.stats = { swaps, culled, chunks }
    const ex = this.view.metrics; ex.lodSwaps = swaps; ex.culled = culled
    this.view.requestRender()
  }

  _setTerrainIndex(s) {
    const geo = s.mesh.geometry
    if (s.cur === 1) {
      if (s.bakePlan?.index) {
        if (!s.bakeIndex || s.bakeIndex.array !== s.bakePlan.index)
          s.bakeIndex = new THREE.BufferAttribute(s.bakePlan.index, 1)
        geo.setIndex(s.bakeIndex)
      } else geo.setIndex(s.orig)
      return
    }
    let a = s.idx.get(s.cur)
    if (!a) { a = new THREE.BufferAttribute(terrainIndex(s.t.segments, s.cur, s.t.segmentsZ), 1); s.idx.set(s.cur, a) }
    geo.setIndex(a)
  }

  detach() {
    const errors = []
    const release = fn => { try { fn() } catch (error) { errors.push(error) } }
    for (const s of this.terrains) release(() => {
      s.bakeTask?.abort()
      if (s.mesh.geometry === s.geometry) s.mesh.geometry.setIndex(s.orig)
      s.mesh.frustumCulled = s.wasCulled
    })
    release(() => this._stopWorker())
    for (const e of this.meshes) if (e.mesh.geometry === e.set.levels[e.cur].geo) e.mesh.geometry = e.base
    for (const cache of [this.meshLevels, this.indexedLevels]) {
      for (const [base, { levels }] of cache) {
        for (const level of levels) if (level.geo && level.geo !== base) release(() => this.view.releaseGeometry(level.geo))
      }
      cache.clear()
    }
    for (const f of this.foliages) release(() => f.exitPlay())
    this.terrains = []; this.meshes = []; this.foliages = []; this.byMesh = new WeakMap()
    this.view.requestRender()
    if (errors.length) throw new AggregateError(errors, 'No se pudieron liberar todos los niveles de detalle')
  }
}
