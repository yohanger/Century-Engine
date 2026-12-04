// Render, materiales y vista de la escena. Lee el proyecto y la vista a través de `this.host` (no importa el store).
import * as THREE from 'three'
import { createImportedTexture } from '../render/texture-import.js'
import { halfExtentAll } from '../geometry/terrains.js'
import { nodeEffectiveActive } from '../nodes/hierarchy.js'
import { getDef } from '../nodes/index.js'
import { effectiveView, resolveRenderBase } from '../viewport/view-settings.js'
import { setPbrEnv } from '../render/pbr.js'
import { isRadianceEmitter } from '../../integrations/radiance/light-snapshot.js'

export const environmentMethods = {
  syncEnvironment() {
    this.refreshWaterMap()
    if (!this.isPlaying) this.refreshPhysicalWaterPreview()
  },

  syncSettings(s = this.host.project?.settings) {
    if (!s) return
    const ext = this.terrains.length ? halfExtentAll(this.terrains) * 2 : 64
    this.vp.setGrid(s.gridSize, Math.max(ext, 32))
    this.vp.setFar(Math.max(2000, ext * 3))
  },

  gameplayView() { return !!(this.isPlaying || this.player?.runtime || this.vp.playing || this.vp.drawEditorPreview || (this.player?.session?.world?.playResources && this.player.session.world.playResources === this.resources)) },

  baseRender() { return resolveRenderBase(this.host.project?.render, this.host.view, this.gameplayView()) },

  applyRender() {
    const cfg = this.baseRender()
    this.vp.setViewOptions(this.host.view, this.gameplayView())
    this.vp.pipeline.setShaderGraphDocs(this.host.project?.shaders)
    this.vp.pipeline.configure(cfg)
    this._syncViewDiagnosticLod(this.host.view.mode || 'lit')
    this.syncPsxModels()
    this._loadLut(cfg.lut)
    this._renderApplied()
    this.refreshMaterials()
  },

  /** LUT de color del render (Ajustes ▸ Render ▸ Color y tonos): carga la imagen del asset una sola vez por cambio. */
  async _loadLut(id) {
    const scope = this.resources
    if (id === this._lutId && scope === this._lutScope) return
    this._lutId = id
    this._lutScope = scope
    const request = this._lutRequest = (this._lutRequest || 0) + 1
    if (!id) { this.vp.pipeline.look.setLut(null); return }
    const img = await this.host.assetImage(id, this.host.project?.id)
    if (scope.closed || this.resources !== scope || this._lutRequest !== request) return
    this.vp.pipeline.look.setLut(img || null)
    if (this.vp.pipeline.look.lutError) this.host.toast?.(this.vp.pipeline.look.lutError, 'error', 6000)
  },

  /** Vuelve a calcular los materiales PBR (cambió un shader, el shader por defecto o el look). */
  refreshMaterials() {
    if (this.pbrEnvironment) setPbrEnv(this.pbrEnvironment)
    for (const [id, n] of this.nodes) {
      if (!n.userData.modelMaterialBindings && !n.userData.mat?.isMeshPhysicalMaterial && !Object.values(n.userData.mats || {}).some((m) => m?.isMeshPhysicalMaterial)) continue
      const obj = this.host.getObject(id)
      if (obj) getDef(obj.type).update(n, obj)
    }
    this.vp.requestRender()
  },

  _mapTexture(id, srgb = true, flipY = true) {
    const key = `${id}|${srgb ? 's' : 'l'}${flipY ? '' : '|gltf'}`
    const texture = this._maps?.get(key)
    if (texture) return texture
    void this._loadMapTexture(id, srgb, flipY)
    return null
  },

  _loadMapTexture(id, srgb = true, flipY = true, projectId = this.host.project?.id, scope = this.resources) {
    if (scope.closed) return Promise.resolve(null)
    const key = `${id}|${srgb ? 's' : 'l'}${flipY ? '' : '|gltf'}`
    if (scope.maps.has(key)) return Promise.resolve(scope.maps.get(key))
    if (scope.mapLoading.has(key)) return scope.mapLoading.get(key)
    if (scope.mapFailed.has(key)) return Promise.resolve(null)
    const pending = Promise.resolve().then(() => this.host.assetImage(id, projectId)).then(img => {
      if (scope.closed || scope.mapLoading.get(key) !== pending) return null
      if (!img) throw Error(`Textura inexistente: ${id}`)
      const tx = createImportedTexture(img, THREE, this.host.project?.assets?.find(a => a.id === id), { srgb, flipY })
      scope.maps.set(key, tx); scope.retainCached(tx)
      if (scope === this.resources) this.refreshMaterials()
      return tx
    }).catch(error => {
      if (!scope.closed && scope.mapLoading.get(key) === pending) {
        scope.mapFailed.set(key, error)
        console.warn('Textura no legible', id, error)
      }
      return null
    })
      .finally(() => { if (scope.mapLoading.get(key) === pending) scope.mapLoading.delete(key) })
    scope.mapLoading.set(key, pending)
    return pending
  },

  forgetMaterialTexture(id) {
    const scope = this.resources
    for (const key of scope.mapLoading.keys()) if (key.startsWith(`${id}|`)) scope.mapLoading.delete(key)
    for (const key of scope.mapFailed.keys()) if (key.startsWith(`${id}|`)) scope.mapFailed.delete(key)
    for (const [key, texture] of scope.maps) if (key.startsWith(`${id}|`)) {
      scope.maps.delete(key); scope.forgetCached(texture)
    }
    this.refreshMaterials()
  },

  _releaseViewDiagnosticLod() {
    this._viewDiagToken = (this._viewDiagToken || 0) + 1
    this._viewDiagnosticRequested = false
    if (!this._viewDiagnosticLod) return
    const detail = this._viewDiagnosticLod
    this._viewDiagnosticLod = null
    this.vp._editorDiagnosticLod = null
    detail.detach() // restaura índices/geometrías y detiene el worker temporal
  },

  _syncViewDiagnosticLod(mode) {
    // La autoridad nativa funciona en Lit y en TODAS las vistas; el modo diagnóstico solo observa.
    const eligible = !this.isPlaying && !this.player?.on && !this.vp.playing
    if (!eligible) return this._releaseViewDiagnosticLod()
    const cfg = this.baseRender()
    const key = JSON.stringify([cfg.lod !== false, cfg.lodQuality, cfg.drawDistance])
    if ((this._viewDiagnosticLod || this._viewDiagnosticRequested) && this._viewDiagnosticLodKey !== key)
      this._releaseViewDiagnosticLod()
    if (this._viewDiagnosticLod || this._viewDiagnosticRequested) return
    this._viewDiagnosticLodKey = key
    this._viewDiagnosticRequested = true
    const token = this._viewDiagToken = (this._viewDiagToken || 0) + 1
    import('./geometry-detail.js').then(({ GeometryDetail }) => {
      if (token !== this._viewDiagToken || !this._viewDiagnosticRequested || this._viewDiagnosticDestroyed ||
          this._viewDiagnosticLod || this.isPlaying || this.player?.on || this.vp.playing) return
      const detail = new GeometryDetail(this, { ...cfg, editorDiagnostics: true, batchStatic: false })
      try { detail.attach() } catch (error) {
        try { detail.detach() } catch (cleanup) { throw new AggregateError([error, cleanup], 'Detalle geométrico editorial') }
        throw error
      }
      this._viewDiagnosticLod = detail
      this.vp._editorDiagnosticLod = detail
      this.vp.requestRender()
    }).catch(error => { this._viewDiagnosticError = String(error?.message || error) })
      .finally(() => { if (token === this._viewDiagToken) this._viewDiagnosticRequested = false })
  },

  applyView() {
    const v = effectiveView(this.host.view, this.gameplayView())
    this._syncViewDiagnosticLod(v.mode || 'lit')
    this.vp.viewMode = this.isPlaying || this.player?.on ? 'lit' : v.mode || 'lit'
    const prev = this.vp.pipeline.config
    this.vp.setViewOptions(this.host.view, this.gameplayView())
    const cfg = this.vp.pipeline.config
    if (prev && cfg && ['psx', 'psxAffine', 'psxSnap'].some(k => prev[k] !== cfg[k])) { this.syncPsxModels(); this.refreshMaterials() }
    this.vp.grid.visible = v.grid
    for (const t of this.terrains) {
      const obj = this.host.getObject(t.id)
      const on = !!obj && (this.player?.on ? this.player._nodeEnabled(obj) : nodeEffectiveActive(this.host.project.objects, obj))
      const liveVisibility = this.player?.on ? this.nodes.get(t.id)?.userData._lfRuntimeVisible : undefined
      const shown = liveVisibility ?? (obj?.visible !== false)
      t.mesh.visible = v.terrain && t.enabled && on && shown && t.visible !== false
      t.mesh.material.wireframe = v.wireframe
      t.foliage.group.visible = v.foliage && t.enabled && on && shown && t.visible !== false
    }
    this.vp.setLightPreview(v.lights)
    for (const n of this.nodes.values()) this._applyViewToNode(n)
    this.vp.requestRender()
  },

  _applyViewToNode(node) {
    const v = effectiveView(this.host.view, this.gameplayView())
    const light = node.userData.light
    if (light) light.visible = !node.userData.rtOff && (isRadianceEmitter(light) || v.lights)
    if (node.userData.editorOnlyVisual) node.userData.editorOnlyVisual.visible = !this.isPlaying && !this.player?.runtime
    if (node.userData.areaFrame && (this.isPlaying || this.player?.runtime)) node.userData.areaFrame.visible = false // helper oficial es hijo de la luz, no de visual
    if (node.userData.mat) node.userData.mat.wireframe = v.wireframe
  },
}
