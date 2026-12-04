// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Pruebas del evaluador temporal productivo de PostProcessVolume.
import test from 'node:test'
import assert from 'node:assert/strict'
import { POST_BEHAVIORS, POST_BEHAVIOR_DEFAULTS, POST_BEHAVIOR_FIELDS, postBehaviorMultiplier, postBehaviorPreset, postBehaviorValue, randomPostBehavior } from '../engine/runtime/render/postvolume-behavior.js'
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-10, `${a} != ${b}`)
test('PB-01 · ausencia de configuración conserva peso constante', () => {
  for (const p of [undefined, {}, POST_BEHAVIOR_DEFAULTS, {behavior:'invalid'}]) assert.equal(postBehaviorMultiplier(p, 123),1)
})
for (const mode of Object.keys(POST_BEHAVIORS)) test(`PB · ${mode} respeta rango y es reproducible`, () => {
  const p = {...postBehaviorPreset(mode),behaviorMin:.2,behaviorMax:.8}
  for (let i=0;i<=360;i++) { const t=i/60, a=postBehaviorMultiplier(p,t); assert.equal(a,postBehaviorMultiplier(p,t)); assert.ok(mode==='steady'? a===1 : a>=.2-1e-12&&a<=.8+1e-12) }
})
test('PB-09 · pulso e intermitente en tiempos conocidos', () => {
  const p={behavior:'pulse',behaviorMin:0,behaviorMax:1,behaviorSpeed:1,behaviorPhase:0}
  near(postBehaviorMultiplier(p,0),.5);near(postBehaviorMultiplier(p,.25),1);near(postBehaviorMultiplier(p,.75),0)
  assert.equal(postBehaviorMultiplier({...p,behavior:'intermittent'},.25),1);assert.equal(postBehaviorMultiplier({...p,behavior:'intermittent'},.75),0)
})
test('PB-10 · límites invertidos, valores no finitos y semillas enteras', () => {
  const p={behavior:'pulse',behaviorMin:2,behaviorMax:-2,behaviorSpeed:Infinity,behaviorPhase:NaN,behaviorSeed:3.7}
  assert.equal(postBehaviorValue(p,'behaviorSeed'),4); assert.ok(Number.isFinite(postBehaviorMultiplier(p,NaN)))
  near(postBehaviorMultiplier({behavior:'custom',behaviorMin:.4,behaviorMax:.4},8),.4)
})
test('PB-11 · Random genera únicamente parámetros válidos y conserva la configuración', () => {
  for(const n of [0,.123456,.5,.999999]) { const p=randomPostBehavior(()=>n); assert.deepEqual(p,randomPostBehavior(()=>n)); assert.ok(p.behaviorMin<=p.behaviorMax);assert.deepEqual(Object.keys(p),POST_BEHAVIOR_FIELDS.map(f=>f[0]));for(const [key,,, ,bounds] of POST_BEHAVIOR_FIELDS) assert.ok(p[key]>=bounds.min&&p[key]<=bounds.max);assert.ok(Number.isInteger(p.behaviorSeed));const copy={...p};postBehaviorMultiplier({...p,behavior:'custom'},12);assert.deepEqual(p,copy) }
})
test('PB-12 · semilla modifica la señal sin estado global', () => {
  const p={...POST_BEHAVIOR_DEFAULTS,behavior:'custom',behaviorVariation:1};assert.notEqual(postBehaviorMultiplier(p,.37),postBehaviorMultiplier({...p,behaviorSeed:43},.37));assert.equal(postBehaviorMultiplier(p,.37),postBehaviorMultiplier({...p},.37))
})
test('PB-13 · cero velocidad y evaluación independiente de muestreo', () => {
  const p={...postBehaviorPreset('pulse'),behaviorSpeed:0};near(postBehaviorMultiplier(p,0),postBehaviorMultiplier(p,100)); const q=postBehaviorPreset('disturbance');for(let i=0;i<60;i++)postBehaviorMultiplier(q,i/60);const a=postBehaviorMultiplier(q,1);for(let i=0;i<144;i++)postBehaviorMultiplier(q,i/144);near(a,postBehaviorMultiplier(q,1))
})
