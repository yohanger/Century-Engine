// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Catálogo, parámetros y modulación temporal normalizada de volúmenes de postproceso.
export const POST_BEHAVIORS = Object.freeze({
  steady: 'Constante', pulse: 'Pulso', breathing: 'Respiración', flicker: 'Parpadeo',
  intermittent: 'Intermitente', disturbance: 'Perturbación', custom: 'Custom',
})
export const POST_BEHAVIOR_FIELDS = Object.freeze([
  ['behaviorMin', 'Intensidad mínima', 'number', .25, { min: 0, max: 1, step: .01 }],
  ['behaviorMax', 'Intensidad máxima', 'number', .85, { min: 0, max: 1, step: .01 }],
  ['behaviorSpeed', 'Velocidad', 'number', 1.2, { min: 0, max: 5, step: .01 }],
  ['behaviorVariation', 'Variación', 'number', .35, { min: 0, max: 1, step: .01 }],
  ['behaviorSmoothness', 'Suavidad', 'number', .65, { min: 0, max: 1, step: .01 }],
  ['behaviorPhase', 'Fase', 'number', .1, { min: 0, max: 1, step: .01 }],
  ['behaviorSeed', 'Semilla', 'number', 42, { min: 0, max: 99999, step: 1 }],
])
export const POST_BEHAVIOR_DEFAULTS = Object.freeze(Object.fromEntries([
  ['behavior', 'steady'], ...POST_BEHAVIOR_FIELDS.map(([key, , , def]) => [key, def]),
]))
const field = Object.fromEntries(POST_BEHAVIOR_FIELDS.map(f => [f[0], f]))
const clamp = (v, min, max, def) => typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def
export const postBehaviorType = p => Object.hasOwn(POST_BEHAVIORS, p?.behavior) ? p.behavior : 'steady'
export function postBehaviorValue(p, key) {
  const [, , , def, { min, max }] = field[key]
  const n = clamp(p?.[key], min, max, def)
  return key === 'behaviorSeed' ? Math.round(n) : n
}
const PRESETS = {
  pulse: { behaviorMin: .25, behaviorMax: 1, behaviorSpeed: 1.2 },
  breathing: { behaviorMin: .15, behaviorMax: .85, behaviorSpeed: .4 },
  flicker: { behaviorMin: .1, behaviorMax: 1, behaviorSpeed: 2.5 },
  intermittent: { behaviorMin: 0, behaviorMax: 1, behaviorSpeed: .8 },
  disturbance: { behaviorMin: .2, behaviorMax: .9, behaviorSpeed: .7 },
}
export function postBehaviorPreset(type) {
  const behavior = postBehaviorType({ behavior: type })
  if (behavior === 'steady' || behavior === 'custom') return { behavior }
  return { ...POST_BEHAVIOR_DEFAULTS, ...PRESETS[behavior], behavior }
}
export function randomPostBehavior(random = Math.random) {
  const round = v => Math.round(v * 100) / 100
  const low = round(random() * .45)
  return { behaviorMin: low, behaviorMax: round(low + (1 - low) * (.5 + random() * .5)),
    behaviorSpeed: round(.2 + random() * 2.8), behaviorVariation: round(random()),
    behaviorSmoothness: round(random()), behaviorPhase: round(random()), behaviorSeed: Math.floor(random() * 100000) }
}
/** La modulación es una función pura del tiempo del mundo, no del número de fotogramas. */
export function postBehaviorMultiplier(p, seconds = 0) {
  const mode = postBehaviorType(p)
  if (mode === 'steady') return 1
  const a = postBehaviorValue(p, 'behaviorMin'), b = postBehaviorValue(p, 'behaviorMax')
  const min = Math.min(a, b), max = Math.max(a, b)
  if (min === max) return min
  const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0
  const s = t * postBehaviorValue(p, 'behaviorSpeed') + postBehaviorValue(p, 'behaviorPhase')
  const wave = Math.sin(s * 2 * Math.PI)
  let f
  if (mode === 'pulse') f = .5 + .5 * wave
  else if (mode === 'breathing') f = .5 + .5 * Math.sin(s * 2.3)
  else if (mode === 'intermittent') f = s - Math.floor(s) < .5 ? 1 : 0
  else {
    const seed = postBehaviorValue(p, 'behaviorSeed')
    const n1 = Math.sin(s * 13.2 + seed * .13), n2 = Math.sin(s * 24.5 + seed)
    if (mode === 'flicker') f = .75 + .16 * n1 + .2 * n2
    else if (mode === 'disturbance') f = .5 + .3 * wave + .15 * n1 + .05 * n2
    else {
      const variation = postBehaviorValue(p, 'behaviorVariation'), smooth = postBehaviorValue(p, 'behaviorSmoothness')
      f = .5 + .5 * wave * (1 - variation) + (.35 * n1 + .15 * n2) * variation * (1 - smooth * .8)
    }
  }
  return min + (max - min) * Math.max(0, Math.min(1, f))
}
