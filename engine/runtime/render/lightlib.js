import shadowDefaults from '../../../modules/century-radiance/adapters/three/shadow-defaults.json' with { type: 'json' }

// Datos de luz y de niebla volumétrica (sin DOM). Las luces guardan sus campos nuevos con valores por defecto
// que reproducen el comportamiento anterior: una luz antigua se ve exactamente igual.

export const LIGHT_MODES = { dynamic: 'Dinámica', mixed: 'Mixta', baked: 'Estática (horneada)' }
export const SHADOW_RES = [512, 1024, 2048, 4096]

export const LIGHT_DEFAULTS = {
  mode: 'dynamic',          // Modalidad de iluminación; ShadowManager decide la actualización rasterizada.
  temperature: 0,           // K; 0 = sin temperatura (sólo el color)
  shadowRes: 1024, shadowPriority: 0, shadowBias: -shadowDefaults.shadowBias, shadowNormalBias: shadowDefaults.shadowNormalBias, shadowDistance: shadowDefaults.shadowExtent,
  decay: 1,                    // luces guardadas sin el campo conservan la atenuación anterior
  penumbra: 1, areaWidth: 2, areaHeight: 1,
  flareOn: false, flareSize: 72, flareIntensity: 1,
}

const num = (v, d, a, b) => (Number.isFinite(+v) && v !== '' && v !== null && v !== undefined ? Math.min(b, Math.max(a, +v)) : d)

/** Campos de luz válidos (lo que falta se rellena con los valores por defecto). */
export function normalizeLight(l = {}) {
  const d = LIGHT_DEFAULTS
  return {
    ...l,
    // RectAreaLight no tiene sombras ni baking en el trazador actual.
    mode: l.type === 'area' ? 'dynamic' : LIGHT_MODES[l.mode] ? l.mode : d.mode,
    areaWidth: num(l.areaWidth, d.areaWidth, 0.05, 100), areaHeight: num(l.areaHeight, d.areaHeight, 0.05, 100),
    flareOn: !!l.flareOn && ['omni', 'spot', 'directional', 'area'].includes(l.type),
    flareSize: num(l.flareSize, d.flareSize, 16, 256),
    flareIntensity: num(l.flareIntensity, d.flareIntensity, 0, 2),
    temperature: l.temperature ? num(l.temperature, 0, 1000, 20000) : 0,
    shadowRes: SHADOW_RES.includes(+l.shadowRes) ? +l.shadowRes : d.shadowRes,
    shadowPriority: num(l.shadowPriority, d.shadowPriority, -100, 100),
    shadowBias: num(l.shadowBias, d.shadowBias, 0, 0.05), shadowNormalBias: num(l.shadowNormalBias, d.shadowNormalBias, 0, 1),
    shadowDistance: num(l.shadowDistance, d.shadowDistance, 5, 500),
    decay: +l.decay === 2 ? 2 : d.decay,
    penumbra: num(l.penumbra, d.penumbra, 0, 1),
  }
}

/** Color de un cuerpo negro (K) → [r,g,b] en 0..1 sRGB (aproximación de Tanner Helland). */
export function kelvinToRgb(k) {
  const t = Math.min(40000, Math.max(1000, k)) / 100
  let r, g, b
  if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661 } else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492) }
  if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307
  const c = (v) => Math.min(255, Math.max(0, v)) / 255
  return [c(r), c(g), c(b)]
}

