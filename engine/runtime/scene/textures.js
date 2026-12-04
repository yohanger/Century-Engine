// Texturas de carretera y de sprites
import * as THREE from 'three'
import { createImportedTexture } from '../render/texture-import.js'

export const texturesMethods = {
  // ---------- carreteras ----------
  _roadTexture(id, mode = 'color') {
    const scope = this.resources, projectId = this.host.project?.id
    if (scope.closed) return null
    const key = `${id}|${mode}`
    const cached = scope.roadTextures.get(key)
    if (cached) return cached
    if (scope.roadFailed.has(key) || scope.roadLoading.has(key)) return null
    const token = Promise.resolve().then(() => this.host.assetImage(id, projectId)).then((img) => {
      if (scope.closed || scope.roadLoading.get(key) !== token) return // la imagen se reemplazó antes de terminar
      if (!img) throw new Error('Imagen inexistente')
      const tx = createImportedTexture(img, THREE, this.host.project?.assets?.find(a => a.id === id), { srgb: mode !== 'normal' })
      scope.roadTextures.set(key, tx); scope.retainCached(tx)
      if (scope === this.resources) this._resyncRoadTexture(id)
    }).catch((err) => {
      if (scope.closed || scope.roadLoading.get(key) !== token) return
      scope.roadFailed.add(key)
      if (scope === this.resources) this.host.toast?.(`No se pudo cargar la textura de carretera: ${err.message || err}`, 'error')
      if (scope === this.resources) this._resyncRoadTexture(id)
    }).finally(() => {
      if (scope.roadLoading.get(key) === token) scope.roadLoading.delete(key)
    })
    scope.roadLoading.set(key, token)
    return null
  },
  _resyncRoadTexture(id) {
    for (const o of this.host.project?.objects || []) {
      if (o.type === 'road' && Object.values(o.props?.slots || {}).some((s) => s?.texture === id)) this.syncObject(o.id)
      else if (o.type === 'water' && (this.nodes.get(o.id)?.userData.timelineVisualFields?.props?.texture ?? o.props?.texture) === id) this.syncObject(o.id)
    }
  },
  /** Reimportar o repintar una imagen invalida todas las variantes y cargas pendientes. */
  forgetRoadTexture(id = null) {
    for (const key of [...this._roadTexLoading?.keys() || []]) {
      if (id == null || key.startsWith(`${id}|`)) this._roadTexLoading.delete(key)
    }
    for (const [key, tex] of [...this._roadTex?.entries() || []]) {
      if (id == null || key.startsWith(`${id}|`)) { this._roadTex.delete(key); this.resources.forgetCached(tex) }
    }
    for (const key of [...this._roadTexFailed || []]) {
      if (id == null || key.startsWith(`${id}|`)) this._roadTexFailed.delete(key)
    }
    if (id != null) this._resyncRoadTexture(id)
  },

  // ---------- sprites (nodes/sprite.js) ----------
  /** Textura de la imagen de un sprite (una por recurso; se reutiliza). null mientras carga: al cargar se redibujan los sprites. */
  spriteTexture(id) {
    const scope = this.resources, projectId = this.host.project?.id
    if (scope.closed) return null
    const t = scope.sprites.get(id)
    if (t) return t
    if (scope.spriteFailed.has(id)) return null
    if (!scope.spriteLoading.has(id)) {
      const token = Promise.resolve().then(() => this.host.assetImage(id, projectId)).then((img) => {
        if (scope.closed || scope.spriteLoading.get(id) !== token) return
        if (!img) { scope.spriteFailed.add(id); return }
        const tx = createImportedTexture(img, THREE, this.host.project?.assets?.find(a => a.id === id), { wrap:'clamp', anisotropy:1 })
        scope.sprites.set(id, tx); scope.retainCached(tx)
        if (scope === this.resources) this._resyncSprites(id)
      }).catch(error => {
        if (!scope.closed && scope.spriteLoading.get(id) === token) {
          scope.spriteFailed.add(id)
          if (scope === this.resources) this.host.toast?.(`No se pudo importar la textura: ${error.message || error}`, 'error')
        }
      }).finally(() => {
        if (scope.spriteLoading.get(id) === token) scope.spriteLoading.delete(id)
      })
      scope.spriteLoading.set(id, token)
    }
    return null
  },
  /** La imagen de un recurso cambió (se pintó o se reimportó): se vuelve a cargar en los sprites y eventos que la usan. */
  forgetSpriteTexture(id) {
    const wasRequested = this._spriteLoading.has(id) || this._spriteTex?.has(id) || this._spriteFailed?.has(id)
    this._spriteLoading.delete(id)
    const t = this._spriteTex?.get(id)
    if (t) { this._spriteTex.delete(id); this.resources.forgetCached(t) }
    this._spriteFailed?.delete(id)
    if (wasRequested) this.spriteTexture(id)
  },
  _resyncSprites(id) {
    for (const o of this.host.project?.objects || []) {
      if ((o.type === 'sprite3d' || o.type === 'sprite2d' || o.type === 'decal') && (this.nodes.get(o.id)?.userData.timelineVisualFields?.props?.image ?? o.props?.image) === id) this.syncObject(o.id)
      else if (o.type === 'vfx' && (this.host.project?.vfx || []).some((fx) => fx.id === o.props?.vfxId && fx.appearance.textureId === id)) this.syncObject(o.id)
      else if (o.type === 'event') this.syncObject(o.id)
    }
  },
}
