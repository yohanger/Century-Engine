// Recurso Material de Century: datos serializables; el renderer sigue siendo el único consumidor PBR.
import { textureEnvironmentMapping, isEnvironmentImage, MATERIAL_ENVIRONMENT_MAPPINGS, materialEnvironmentMapping } from './environment-texture.js'
export const MATERIAL_FOLDER = 'Assets/Materials'
export const SKYBOX_SHADER_ID = 'builtin:skybox'
export const STANDARD_SHADER_ID = 'builtin:standard'
export const isEnvironmentMaterial = material => material?.mat?.shader === SKYBOX_SHADER_ID
export const isEnvironmentAsset = asset => /\.(hdr|exr|json)$/i.test(asset?.name || '') || !!textureEnvironmentMapping(asset)
export const isSkyboxTexture = asset => isEnvironmentAsset(asset) || isEnvironmentImage(asset)
export function environmentMaterialAsset(project, object) {
  if (!object?.materialId) return ''
  const material = (project?.materials || []).find(m => m.id === object.materialId)
  if (!isEnvironmentMaterial(material)) throw Error('SkyMap: invalid environment material')
  return material.mat.environment?.assetId || ''
}
export function environmentMaterialProjection(project, object) {
  const id = environmentMaterialAsset(project, object)
  const material = project?.materials?.find(m => m.id === object?.materialId)
  return materialEnvironmentMapping(project?.assets?.find(a => a.id === id), material?.mat.environment?.mapping)
}
export const MATERIAL_EXT = '.material'
const own = (o, k, fallback) => o && Object.hasOwn(o, k) ? o[k] : fallback
const validColor = (v, def) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : def
const scalar = (v, def, lo, hi) => v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : def
import { normalizeSurfaceDetail } from './surface-detail.js'
export const MATERIAL_RENDERING_MODES = Object.freeze(['auto', 'opaque', 'cutout', 'fade', 'transparent'])
const UV_IDENTITY = Object.freeze({ tiling: Object.freeze([1, 1]), offset: Object.freeze([0, 0]) })
export function normalizeMaterialUV(raw) {
  if (raw == null) return UV_IDENTITY
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Invalid material UV transform')
  const pair = (value, fallback) => {
    if (value === undefined) return [...fallback]
    if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite)) throw new RangeError('Invalid material UV coordinates')
    return [...value]
  }
  return { tiling: pair(raw.tiling, UV_IDENTITY.tiling), offset: pair(raw.offset, UV_IDENTITY.offset) }
}
export function normalizeMaterialMapFactors(raw) {
  if (raw == null) return {}
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Invalid material map factors')
  const result={}
  for (const [key,max] of [['occlusion',1],['emissionIntensity',100]]) if (Object.hasOwn(raw,key)) {
    if (typeof raw[key] !== 'number' || !Number.isFinite(raw[key]) || raw[key]<0 || raw[key]>max) throw new RangeError(`Invalid material ${key}`)
    result[key]=raw[key]
  }
  if (Object.hasOwn(raw,'emissionColor')) {
    if (typeof raw.emissionColor!=='string' || !/^#[0-9a-f]{6}$/i.test(raw.emissionColor)) throw new RangeError('Invalid emission color')
    result.emissionColor=raw.emissionColor
  }
  return result
}
export function materialRenderingState(obj, standard = true) {
  const opacity = scalar(obj.opacity, 1, 0, 1)
  const mode = standard ? obj.mat?.renderingMode : 'auto'
  if (mode === 'opaque') return { opacity: 1, transparent: false, depthWrite: true, alphaTest: 0, premultipliedAlpha: false }
  if (mode === 'cutout') return { opacity, transparent: false, depthWrite: true, alphaTest: scalar(obj.mat?.alphaCutoff, .5, 0, 1), premultipliedAlpha: false }
  if (mode === 'fade' || mode === 'transparent') return { opacity, transparent: true, depthWrite: false, alphaTest: 0, premultipliedAlpha: mode === 'transparent' }
  return { opacity, transparent: opacity < 1, depthWrite: true, alphaTest: 0, premultipliedAlpha: false }
}
export function applyMaterialRendering(material, object, standard = true) {
  const state = materialRenderingState(object, standard)
  const programChanged = material.transparent !== state.transparent || material.premultipliedAlpha !== state.premultipliedAlpha
  for (const [key, value] of Object.entries(state)) if (material[key] !== value) material[key] = value
  if (programChanged) material.needsUpdate = true
}
// Conserva los valores únicamente cuando ambos shaders declaran la misma propiedad y tipo.
export function compatibleMaterialParams(values = {}, previous = [], next = []) {
  const fields = new Map(previous.map(p => [p.key, p]))
  return Object.fromEntries(next.filter(p => {
    const before = fields.get(p.key)
    return before && before.glsl === p.glsl && before.type === p.type && before.srgb === p.srgb && Object.hasOwn(values, p.key)
  }).map(p => [p.key, values[p.key]]))
}
const clone = (v) => JSON.parse(JSON.stringify(v))

/** Mantiene el contrato anterior color/roughness/metallic/mat, ahora dentro de un recurso. */
export function normalizeMaterial(raw = {}) {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const m = o.mat && typeof o.mat === 'object' && !Array.isArray(o.mat) ? o.mat : {}
  const environment = m.environment && typeof m.environment === 'object' && !Array.isArray(m.environment) ? m.environment : null
  const shader = typeof m.shader === 'string' && m.shader ? m.shader : (environment ? SKYBOX_SHADER_ID : '')
  return {
    id: String(o.id || ''), name: String(o.name || 'Material.material'), folder: String(o.folder || MATERIAL_FOLDER),
    color: validColor(o.color, '#ffffff'), roughness: scalar(o.roughness, 0.8, 0, 1),
    metallic: scalar(o.metallic, 0, 0, 1), opacity: scalar(o.opacity, 1, 0.05, 1),
    mat: {
      shader,
      ...(MATERIAL_RENDERING_MODES.includes(m.renderingMode) ? { renderingMode: m.renderingMode } : {}),
      ...(m.uv !== undefined ? { uv: normalizeMaterialUV(m.uv) } : {}),
      ...(m.mapFactors !== undefined ? { mapFactors: normalizeMaterialMapFactors(m.mapFactors) } : {}),
      ...(m.alphaCutoff != null ? { alphaCutoff: scalar(m.alphaCutoff, 0.5, 0, 1) } : {}),
      mapping: m.mapping === 'object' ? 'object' : 'world',
      params: m.params && typeof m.params === 'object' && !Array.isArray(m.params) ? clone(m.params) : {},
      ...(m.maps && typeof m.maps === 'object' ? { maps: Object.fromEntries(Object.entries(m.maps).filter(([k,v]) => ['albedo','normal','roughness','metallic','ao','emission'].includes(k) && typeof v === 'string')) } : {}),
      ...((shader === SKYBOX_SHADER_ID || environment) ? { environment: { assetId: typeof environment?.assetId === 'string' ? environment.assetId : '', mapping: MATERIAL_ENVIRONMENT_MAPPINGS.includes(environment?.mapping) ? environment.mapping : 'auto' } } : {}),
      physical: m.physical && typeof m.physical === 'object' && !Array.isArray(m.physical) ? clone(m.physical) : {},
      ...(m.surfaceDetail ? { surfaceDetail: normalizeSurfaceDetail(m.surfaceDetail) } : {}),
      ...(m.runoff != null ? { runoff: normalizedRunoff(m.runoff) } : {}),
    },
  }
}
export const normalizeMaterials = (list) => Array.isArray(list) ? list.map(normalizeMaterial) : []
export function materialFromObject(obj, id, name, folder = MATERIAL_FOLDER) {
  return normalizeMaterial({ id, name, folder, color: own(obj,'color','#ffffff'), roughness: own(obj,'roughness',0.8),
    metallic: own(obj,'metallic',0), opacity: own(obj,'opacity',1), mat: obj?.mat })
}
/** Si falta el recurso no se cambia nada: los proyectos antiguos y refs rotas conservan su material local. */
export function effectiveMaterialObject(obj, materials = []) {
  const material = obj?.materialId && materials.find((m) => m.id === obj.materialId)
  return material && !isEnvironmentMaterial(material) ? { ...obj, color: material.color, roughness: material.roughness, metallic: material.metallic,
    opacity: material.opacity, mat: material.mat } : obj
}

/** Perfil óptico no: propiedades físicas de escurrimiento expresadas en mm y m/s. */
export function normalizedRunoff(raw) {
  if (raw == null) return { enabled: false, retentionMm: 0, runoffMps: 0.25 }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.enabled !== 'boolean' ||
      !(typeof (raw.retentionMm ?? 0) === 'number' && Number.isFinite(raw.retentionMm ?? 0) && (raw.retentionMm ?? 0) >= 0) || (raw.retentionMm ?? 0) > 1000 ||
      !(typeof (raw.runoffMps ?? 0.25) === 'number' && Number.isFinite(raw.runoffMps ?? 0.25) && (raw.runoffMps ?? 0.25) >= 0) || (raw.runoffMps ?? 0.25) > 20)
    throw new RangeError('Material: escurrimiento hidráulico inválido')
  return { enabled: raw.enabled, retentionMm: raw.retentionMm ?? 0, runoffMps: raw.runoffMps ?? 0.25 }
}

