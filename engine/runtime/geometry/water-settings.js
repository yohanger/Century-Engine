// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Configuración compartida del agua y su interacción con el terreno.

/** Parámetros compartidos de interacción agua-terreno del mapa. */
export const WFX_DEFAULTS = {
  wfOn: true, // el terreno y el agua reaccionan entre sí
  wfWetBand: 0.6, // m sobre el agua que quedan mojados
  wfWetDarken: 0.4, // cuánto se oscurece lo mojado (0..1)
  wfWetGloss: 0.5, // cuánto brilla lo mojado (0..1)
  wfTint: '#1d5f73', // color del fondo a profundidad
  wfAbsorb: 0.45, // absorción por metro de agua (el fondo tira al color anterior)
}
export const normalizeWaterFx = (env) => {
  const o = {}
  for (const k of Object.keys(WFX_DEFAULTS)) o[k] = env && env[k] !== undefined ? env[k] : WFX_DEFAULTS[k]
  return o
}

export const WATER_CURRENT_DEFAULT = 1
export function normalizeWaterCurrent(value) {
  return value !== '' && value != null && Number.isFinite(+value) ? Math.min(3, Math.max(0, +value)) : WATER_CURRENT_DEFAULT
}
