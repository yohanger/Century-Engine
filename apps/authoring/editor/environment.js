// Vista previa de perfiles de post-proceso (solo editor). El resto de la escena vive en engine/runtime/scene/environment.js
import { applyProfile, findProfile } from '../../../engine/runtime/render/profiles.js'
import { syncPostVolumeVisual } from '../../../engine/runtime/nodes/postvolume.js'
import { volumeRender, renderChanged } from '../../../engine/runtime/render/postvolumes.js'

export const environmentMethods = {
  /** Vista previa de un perfil de post-proceso en el visor del editor (null = el render normal del proyecto). */
  previewProfile(profile) {
    this._postPreviewProfile = profile || null
    const base = this.baseRender()
    this.vp.pipeline.configureLive(profile ? applyProfile(base, profile) : base)
    this._postVolumeDisplay = null
    this._postVolumeWeights?.clear()
    this._postVolumeEditorActive = false
  },
  setPostVolumePreview(id, enabled) {
    const disabled = this._postVolumePreviewDisabled ??= new Set()
    if (enabled) disabled.delete(String(id)); else disabled.add(String(id))
    this.vp.requestRender?.()
  },
  _postVolumeEditorTick(dt) {
    const gamePreview = !!this.vp.drawEditorPreview
    if (this.player?.on || (this._postPreviewProfile && !gamePreview)) return
    const p = this.host.project
    const sceneChanged = this._postVolumeResources !== this.resources
    const seedWeights = sceneChanged || this._postVolumeGamePreview !== gamePreview
    if (seedWeights) {
      this._postVolumeResources = this.resources
      this._postVolumeGamePreview = gamePreview
      this._postVolumeWeights?.clear()
      if (sceneChanged) this._postVolumePreviewDisabled?.clear()
      this._postVolumeTime = 0
    }
    const camera = gamePreview
      ? this.getGamePreviewCamera(this.vp.dom.width / Math.max(1, this.vp.dom.height))
      : this.vp.camera
    const profile = gamePreview ? findProfile(p?.profiles, camera?.userData.gamePreviewProfile) : null
    if (!profile && !this._postVolumeEditorActive && !p?.objects?.some(o => o.type === 'postvolume')) return
    for (const obj of p?.objects || []) if (obj.type === 'postvolume') {
      const root = this.nodes.get(obj.id)
      if (root && this.edit?.objId !== obj.id) syncPostVolumeVisual(root,obj)
    }
    this._postVolumeTime = (this._postVolumeTime ?? 0) + (Number.isFinite(dt) ? Math.max(0, dt) : 0)
    const weights = this._postVolumeWeights ??= new Map()
    const base = this.baseRender()
    const result = volumeRender(profile ? applyProfile(base, profile) : base, p?.objects, this.nodes, camera, p?.profiles,
      weights, dt, this._postVolumeTime, gamePreview ? null : this._postVolumePreviewDisabled, seedWeights)
    if (!result.active && !profile && !this._postVolumeEditorActive) return
    const previous = this.vp.pipeline.requestedConfig || this._postVolumeDisplay || this.baseRender()
    if (renderChanged(previous, result.render)) {
      this.vp.pipeline.configureLive(result.render)
      this._postVolumeDisplay = result.render
    }
    this._postVolumeEditorActive = result.active || !!profile
  }
}
