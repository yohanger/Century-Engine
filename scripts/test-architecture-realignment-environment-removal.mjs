// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Verifica la retirada de proveedores ambientales y la conservación de los contratos esenciales.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { normalizeMaterial } from '../engine/runtime/render/material-resource.js'
import { normalizeRender } from '../engine/runtime/render/config.js'
import { COMMANDS, newCommand } from '../engine/runtime/events/commandDefs.js'
import { EXEC } from '../engine/runtime/events/exec-commands.js'
const file = path => new URL('../' + path, import.meta.url)
const read = path => readFileSync(file(path), 'utf8')
const runtime = 'engine/runtime/'
test('Material resource removes rain audio without changing maps, roughness or independent physical data', () => {
  const input={id:'m',name:'Metal.material',color:'#aabbcc',roughness:0.25,metallic:0.8,mat:{ maps:{albedo:'texture'},physical:{clearcoat:0.6},runoff:{enabled:true,retentionMm:10,runoffMps:0.5},rainAudio:{enabled:true,clips:['rain.wav']} }}
  const before=structuredClone(input)
  const expected=normalizeMaterial({...input,mat:{...input.mat,rainAudio:undefined}})
  const actual=normalizeMaterial(input)
  assert.deepEqual(actual,expected)
  assert.equal(Object.hasOwn(actual.mat,'rainAudio'),false)
  assert.equal(actual.mat.runoff.enabled,true)
  assert.equal(actual.mat.maps.albedo,'texture'); assert.equal(actual.roughness,0.25)
  assert.deepEqual(input,before)
})

test('Render normalization preserves independent settings and removes retired provider settings', () => {
  const old = { backend:'webgpu', ao:0.4, bloom:0.7, resScale:0.5, reflections:true, ssr:true, screenBounce:true, indirectProbeGrid:4, worldRayBounce:true, dynamicReflections:true }
  const original=structuredClone(old), cfg=normalizeRender(old)
  assert.equal(cfg.backend,'webgl');assert.equal(cfg.ao,0.4);assert.equal(cfg.bloom,0.7);assert.equal(cfg.resScale,0.5)
  for (const k of ['reflections','ssr','screenBounce','indirectProbeGrid','worldRayBounce','dynamicReflections']) assert.equal(Object.hasOwn(cfg,k),false,k)
  assert.deepEqual(old,original)
})
test('Retired event commands have neither authoring nor execution; sound remains', () => {
  for(const k of [...Object.keys(COMMANDS),...Object.keys(EXEC)]) assert.doesNotMatch(k,/weather|lightning|thunder|tornado|^clock/i)
  assert.equal(newCommand('sound').code,'sound');assert.equal(typeof EXEC.sound,'function')
})
test('World has no active source modules; previous optical providers and bake state are absent',()=>{
  assert.equal(existsSync(file(runtime+'world')) ? readdirSync(file(runtime+'world')).filter(x=>/\.js$/.test(x)).length : 0,0)
  for(const p of ['bake/runtime.js','bake/baker.js','render/skylib.js','render/viewport-env.js','render/sky-cloud-volume.js','render/world-irradiance.js','render/reflection-probe.js','render/screen-bounce.js','render/atmofog.js','render/volumetric.js','render/wet-reflections.js','nodes/atmovolume.js','events/play-lightning.js'])assert.equal(existsSync(file(runtime+p)),false,p)
  assert.equal(existsSync(file('apps/authoring/state/bake.js')),false)
  assert.doesNotMatch(read(runtime+'scene-graph.js'),/new World\(|new BakeRuntime\(/)
  assert.doesNotMatch(read(runtime+'viewport/viewport.js'),/new (ReflectionProbe|WorldIrradiance|WetReflections)\(/)
})
test('Native lights, PBR, Three renderer and suspended Radiance boundary are retained',()=>{
  const light=read(runtime+'nodes/light.js')
  for(const type of ['PointLight','SpotLight','DirectionalLight','RectAreaLight'])assert.match(light,new RegExp('new THREE\\.'+type))
  assert.match(read(runtime+'viewport/viewport.js'),/new Renderer\(\)/)
  assert.match(read(runtime+'render/renderer.js'),/new THREE\.WebGLRenderer/)
  assert.match(read(runtime+'render/pbr.js'),/new THREE\.MeshPhysicalMaterial/)
  assert.match(read(runtime+'scene-graph.js'),/new RadianceSceneSession\(this\)/)
  assert.doesNotMatch(read(runtime+'viewport/viewport.js'),/_casterSig\(/)
})
test('Independent audio, physics and hydraulic effects retain their native execution paths',()=>{
  assert.match(read(runtime+'events/play.js'),/new AudioScene\(/)
  assert.match(read(runtime+'events/play.js'),/this\._bodiesInit\(\)/)
  assert.match(read(runtime+'events/play-liquid.js'),/this\.water\.fluidImpact=\(a,b\)=>this\.ed\.rainImpact\(a,b\)/)
  assert.match(read(runtime+'events/play-liquid.js'),/this\.water\.fluidOnImpact=p=>this\.ed\.rainWaterRipple/)
  assert.match(read(runtime+'geometry/waterworld.js'),/containerParcels/)
  assert.match(read(runtime+'geometry/water-terrain.js'),/return this\.water\.step\(dt\)/)
  assert.doesNotMatch(read(runtime+'geometry/water-terrain.js'),/precipitationAt|precipMm|weatherOn|entry\.cover/)
})
