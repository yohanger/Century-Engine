// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Política de visualización editorial independiente de los ajustes gráficos del juego.
import { normalizeRender, rendererPreset, GRADE_WHEEL_KEYS } from '../render/config.js'

export const SHOW_FLAGS = Object.freeze([
  ['showBloom','Bloom'], ['showAO','Ambient Occlusion'], ['showAutoExposure','Exposición automática'],
  ['showDOF','Profundidad de campo'], ['showColorGrade','Color Grading'], ['showVignette','Viñeta'],
  ['showGrain','Grano'], ['showChromatic','Aberración cromática'], ['showPostShader','Shader de post-proceso'], ['showPSX','Estilo PSX'],
])
export const DEFAULT_SHOW_FLAGS = Object.freeze(Object.fromEntries(SHOW_FLAGS.map(([key]) => [key, true])))

export function resolveRenderBase(projectRender, view = {}, gameplay = false) {
  const r = normalizeRender(projectRender), m = gameplay ? '' : view.renderMethod
  if (!m) return r
  const { shader, ...p } = rendererPreset(m)
  return normalizeRender({ ...r, ...p, backend: r.backend, psx: r.psx, psxHeight: r.psxHeight, psxSnap: r.psxSnap, psxContinuous: r.psxContinuous, psxAffine: r.psxAffine, staticOcclusion: r.staticOcclusion })
}

export function applyShowFlags(config, view = {}, gameplay = false) {
  if (gameplay) return { ...config }
  const c = { ...config }, enabled = key => view.fx !== false && view[key] !== false
  if (!enabled('showBloom')) c.bloom = 0
  if (!enabled('showAO')) c.ao = 0
  if (!enabled('showAutoExposure')) c.autoExposure = 0
  if (!enabled('showDOF')) c.dofBlur = 0
  if (!enabled('showColorGrade')) {
    Object.assign(c, { saturation: 1, contrast: 1, tintStrength: 0, temperature: 0, tintGreen: 0, hue: 0, vibrance: 0, lut: '', lutStrength: 0 })
    for (const k of GRADE_WHEEL_KEYS) c[k] = 0
  }
  if (!enabled('showVignette')) c.vignette = 0
  if (!enabled('showGrain')) c.grain = 0
  if (!enabled('showChromatic')) c.chromatic = 0
  if (!enabled('showPostShader')) c.postShader = ''
  if (!enabled('showPSX')) Object.assign(c, { psx: false, psxSnap: 0, psxContinuous: false, psxAffine: false })
  return c
}

export function effectiveView(view = {}, gameplay = false) {
  return gameplay ? { ...view, lights: true, terrain: true, foliage: true, wireframe: false, grid: false, fx: true, mode: 'lit' } : view
}
