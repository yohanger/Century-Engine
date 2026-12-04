// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Parámetros de presentación y título del nivel.

export const LEVEL_DEFAULTS = { name: '', showName: false, namePos: 'bottom-right', nameDelay: 0.6, nameIn: 1, nameHold: 2.5, nameOut: 1.4 }
export const NAME_POSITIONS = [['bottom-right', 'Abajo a la derecha'], ['bottom-left', 'Abajo a la izquierda'], ['top-right', 'Arriba a la derecha'], ['top-left', 'Arriba a la izquierda'], ['center', 'Centro']]
const num = (min, max, step) => ({ type: 'number', min, max, step })

export const LEVEL_PARAMS = [
  { key: 'name', label: 'Nombre del nivel', type: 'text', def: '', hint: 'Vacío = nombre de la escena. Disponible en los textos como \\L y en game.level.name' },
  { key: 'showName', label: 'Mostrar el nombre al entrar', type: 'bool', def: false },
  { key: 'namePos', label: 'Posición del nombre', type: 'select', def: 'bottom-right', options: NAME_POSITIONS, when: { showName: true } },
  { key: 'nameDelay', label: 'Aparece tras (s)', ...num(0, 30, 0.1), def: 0.6, when: { showName: true } },
  { key: 'nameIn', label: 'Fundido de entrada (s)', ...num(0, 10, 0.1), def: 1, when: { showName: true } },
  { key: 'nameHold', label: 'Se queda (s)', ...num(0, 60, 0.1), def: 2.5, when: { showName: true } },
  { key: 'nameOut', label: 'Fundido de salida (s)', ...num(0, 10, 0.1), def: 1.4, when: { showName: true } },
]

const fin = (v, d, a, b) => (v !== '' && v !== null && v !== undefined && Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d)
const limits = Object.fromEntries(LEVEL_PARAMS.filter(p => p.type === 'number').map(p => [p.key, p]))
export function normalizeScenePresentation(v = {}) {
  const o = { ...LEVEL_DEFAULTS }
  o.name = typeof v?.name === 'string' ? v.name : ''
  for (const k of ['nameDelay', 'nameIn', 'nameHold', 'nameOut']) o[k] = fin(v?.[k], LEVEL_DEFAULTS[k], limits[k].min, limits[k].max)
  o.showName = !!v?.showName
  o.namePos = NAME_POSITIONS.some(([k]) => k === v?.namePos) ? v.namePos : LEVEL_DEFAULTS.namePos
  return o
}
/**
 * Rótulo con el nombre del mapa: transparencia en el segundo `t` (retraso → entrada → se queda → salida), con curva suave.
 * Devuelve -1 cuando ya terminó. `o` = { delay, in, hold, out } en segundos.
 */
export function titleAlpha(t, o) {
  const d = +o.delay || 0, a = +o.in || 0, hd = +o.hold || 0, z = +o.out || 0
  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
  if (t < d) return 0
  if (t < d + a) return ease((t - d) / a)
  if (t < d + a + hd) return 1
  if (t < d + a + hd + z) return 1 - ease((t - d - a - hd) / z)
  return -1
}

/** Nombre del nivel que ve el jugador: el escrito en la configuración de presentación o, si está vacío, el de la escena. */
export const levelName = (env, sceneName = '') => (normalizeScenePresentation(env?.level).name.trim() || sceneName || '')
