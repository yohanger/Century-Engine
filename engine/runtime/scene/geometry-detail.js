// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Coordina las autoridades geométricas de una escena y asigna la modificación de cada malla a un único proveedor.
import { LodManager } from '../lod/lodmgr.js'
import { ClusterMeshes } from '../clusters/cluster-mesh.js'
import { StaticBatcher } from '../render/static-batch.js'

const detailTypes = new Set(['model', 'mesh', 'primitive', 'road', 'nature'])

export class GeometryDetail {
  constructor(scene, cfg = {}) {
    this.ed = scene
    this.vp = scene.vp
    this.editorDiagnostics = cfg.editorDiagnostics === true
    const vp = this.vp
    const pipeline = vp.pipeline
    const scope = scene.resources
    const view = Object.freeze({
      get scene() { return vp.scene },
      get pixelHeight() { return pipeline.pixelHeight },
      get scenePixelHeight() { return pipeline.scenePixelHeight },
      get supportsMultiDraw() { return pipeline.supportsMultiDraw },
      requiresSourceMesh: mesh => scene.radiance?.requiresSourceMesh(mesh) === true,
      get metrics() { return pipeline.perf.stats.extra },
      requestRender: () => vp.requestRender(),
      invalidateShadows: () => vp.invalidateShadows(),
      retainGeometry: geometry => scope.retainCached(geometry),
      releaseGeometry: geometry => scope.forgetCached(geometry),
    })
    this.lod = new LodManager(view, cfg)
    this.clusters = new ClusterMeshes(view, this.lod.quality)
    this.enableBatching = !this.editorDiagnostics && cfg.batchStatic === true
    this.batcher = null
    this._geometryChanged = mesh => this.clusters.sync(mesh, null, true)
  }

  get enableLod() { return this.lod.enableLod }
  get quality() { return this.lod.quality }
  get meshes() { return this.lod.meshes }
  get terrains() { return this.lod.terrains }
  get foliages() { return this.lod.foliages }
  get stats() { return this.lod.stats }
  get canAdjustGeometry() { return this.enableLod && !!(this.meshes.length || this.terrains.length || this.foliages.length || this.clusters.entries.length) }

  _terrain(t) {
    if (!t.mesh) return
    t.mesh.userData._lfNativeTerrain = true
    // Un índice de terreno permanece bajo su propietario hasta cambiar la geometría.
    if (this.lod.hasTerrain(t.mesh)) return
    if (!this.clusters.sync(t.mesh, { terrain: t })) this.lod.addTerrain(t)
  }

  _visit(node) {
    const visual = node?.userData.visual ?? node
    const visit = mesh => {
      if (mesh !== visual && mesh.userData.kind === 'object') return
      if (mesh.visible && mesh.isMesh && !mesh.userData.helper) {
        // Una malla gestionada por LOD solo es observada por la partición directa.
        const managed = this.lod.hasMesh(mesh)
        const accepted = this.clusters.sync(mesh, null, managed)
        if (this.enableLod && (!accepted || this.clusters.isDirect(mesh)) && !managed) {
          this.clusters.prepareLod(mesh)
          if (this.lod.addMesh(mesh, true)) this.clusters.sync(mesh, null, true)
        }
      }
      mesh.children.forEach(visit)
    }
    if (visual) visit(visual)
  }

  attach() {
    if (!this.editorDiagnostics && this.vp._editorDiagnosticLod) {
      const previous = this.vp._editorDiagnosticLod
      this.vp._editorDiagnosticLod = null
      this.ed._viewDiagnosticLod = null
      previous.detach()
    }
    this.vp.geometryDetail = this
    this.lod.attach()
    if (this.enableBatching) {
      this.batcher = new StaticBatcher(this.ed)
      this.batcher.attach()
    }
    this.clusters.refreshGeometryUsers()
    for (const t of this.ed.terrains) this._terrain(t)
    if (this.enableLod && !this.editorDiagnostics)
      for (const t of this.ed.terrains) this.lod.addFoliage(t.foliage)
    for (const o of this.ed.host.project?.objects || [])
      if (detailTypes.has(o.type)) this._visit(this.ed.nodes?.get(o.id))
  }

  _reconcileEditor() {
    const revision = this.ed._clusterGraphRevision || 0
    if (revision !== this._seenGraphRevision) {
      this.clusters.refreshGeometryUsers()
      this.lod.prune()
    }
    if (!this.editorDiagnostics) { this._seenGraphRevision = revision; return }
    for (const t of this.ed.terrains) this._terrain(t)
    if (revision === this._seenGraphRevision) return
    this._seenGraphRevision = revision
    for (const [id, node] of this.ed.nodes) {
      if (detailTypes.has(this.ed.host.getObject(id)?.type)) this._visit(node)
    }
  }

  setBudgetQuality(quality) {
    this.lod.setBudgetQuality(quality)
    this.clusters.quality = quality
  }

  update(cam) {
    this._reconcileEditor()
    this.batcher?.reconcileSourceOwnership()
    this.lod.update(cam, this._geometryChanged)
    this.clusters.update(cam, performance.now())
  }

  detach() {
    if (this.vp.geometryDetail === this) this.vp.geometryDetail = null
    const errors = []
    for (const release of [() => this.clusters.dispose(), () => this.batcher?.detach(), () => this.lod.detach()]) {
      try { release() } catch (error) { errors.push(error) }
    }
    this.batcher = null
    if (errors.length) throw new AggregateError(errors, 'No se pudo desmontar el detalle geométrico')
  }
}
