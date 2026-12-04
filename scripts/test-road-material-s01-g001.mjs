import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { ROAD_DEFAULTS, normalizeRoad, roadGeoKey, roadTintEnabled, roadSurfaceColor } from '../engine/runtime/geometry/road.js'
import roadDefinition from '../engine/runtime/nodes/road.js'
import { texturesMethods } from '../engine/runtime/scene/textures.js'
import { SceneResources } from '../engine/runtime/scene/resources.js'
import { godotNode } from '../apps/authoring/godot/nodes.js'
import { releaseNativeMapViews } from '../engine/runtime/render/native-maps.js'

const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const tex = 'a_road'
const base = (key) => ({ ...ROAD_DEFAULTS.slots[key], texture: tex })

test('ROAD-01 · textura predeterminada no multiplica el color por el tinte oscuro', () => {
  assert.equal(roadSurfaceColor(base('asphalt'), 'asphalt'), '#ffffff')
  for (const key of ['asphalt', 'center', 'lanes', 'side']) assert.equal(roadSurfaceColor(base(key), key), '#ffffff')
})
test('ROAD-02 · tinte personalizado heredado persiste sin migración destructiva', () => {
  const saved = { ...base('asphalt'), color: '#b0a024' }
  assert.equal(roadTintEnabled(saved, 'asphalt'), true)
  assert.equal(roadSurfaceColor(saved, 'asphalt'), '#b0a024')
  assert.equal(roadSurfaceColor({ ...saved, tintEnabled: false }, 'asphalt'), '#ffffff')
  assert.equal(roadSurfaceColor({ ...saved, tintEnabled: true }, 'asphalt'), '#b0a024')
})
test('ROAD-03 · el color base sigue operativo sin imagen', () => {
  const s = { ...base('side'), texture: null, tintEnabled: false, color: '#112233' }
  assert.equal(roadSurfaceColor(s, 'side'), '#112233')
})
test('ROAD-04 · normalización mantiene los datos de carretera y los ajustes por superficie', () => {
  const old = { points: [[0,0,0],[8,0,0]], slots: { asphalt: { texture: tex, color: '#112233', tile: 2.5 }, center: { texture: null } } }
  const p = normalizeRoad(old)
  assert.equal(p.slots.asphalt.tile, 2.5)
  assert.equal(roadSurfaceColor(p.slots.asphalt, 'asphalt'), '#112233')
  assert.equal(p.slots.center.color, ROAD_DEFAULTS.slots.center.color)
  assert.equal(p.points.length, 2)
  assert.equal('tintEnabled' in old.slots.asphalt, false)
})
test('ROAD-05 · el paso UV se recalcula por superficie sin regenerar al cambiar el color', () => {
  const p = normalizeRoad()
  const old = roadGeoKey(p)
  p.slots.asphalt.color = '#ffffff'
  p.slots.asphalt.tintEnabled = false
  assert.equal(roadGeoKey(p), old)
  p.slots.asphalt.tile = 2
  assert.notEqual(roadGeoKey(p), old)
})

test('ROAD-06 · nodo original aplica el tinte neutro y conserva rugosidad por superficie', (t) => {
  const texture = new THREE.Texture()
  const obj = { type:'road', position:[0,0,0], rotation:[0,0,0], scale:[1,1,1], visible:true, props:normalizeRoad({sidewalks:true,slots:{asphalt:{texture:tex},center:{roughness:0.2,texture:tex,tintEnabled:true,color:'#edac22'}}}), opacity:1 }
  const root = roadDefinition.build(obj,{getTexture:id=>id===tex?texture:null})
  t.after(()=>{root.traverse(n=>{n.geometry?.dispose();if(n.material){releaseNativeMapViews(n.material);n.material.userData.rt?.depthMat?.dispose();n.material.userData.rt?.distMat?.dispose();n.material.dispose()}});texture.dispose()})
  roadDefinition.update(root,obj)
  const {mats,gkey,parts}=root.userData
  assert.equal(mats.asphalt.color.getHexString(),'ffffff')
  assert.equal(mats.center.color.getHexString(),'edac22')
  assert.equal(mats.center.roughness,0.2)
  assert.equal(mats.asphalt.map,texture)
  assert.equal(mats.center.emissive.getHexString(),'edac22')
  assert.ok(gkey && parts.asphalt.geometry.attributes.position.count>0)
})
const flush = async () => { await new Promise(r=>setImmediate(r)); await new Promise(r=>setImmediate(r)) }
function sourceHost(t,loader){
  const calls=[], errors=[],resources=new SceneResources('RoadQA')
  const host={project:{id:'road-qa',objects:[{id:'r',type:'road',props:{slots:{asphalt:{texture:tex}}}},{id:'w',type:'water',props:{texture:tex}},{id:'z',type:'road',props:{slots:{asphalt:{texture:'another'}}}}]},assetImage:loader,toast:v=>errors.push(v)}
  const graph={...texturesMethods,host,resources,get _roadTexLoading(){return resources.roadLoading},get _roadTex(){return resources.roadTextures},get _roadTexFailed(){return resources.roadFailed},syncObject:id=>calls.push(id)}
  t.after(()=>resources.close())
  return {graph,calls,errors}
}
test('ROAD-07 · caché carga una vez y sincroniza solo consumidores directos',async t=>{
  let n=0
  const {graph,calls}=sourceHost(t,async()=>{n++;return {width:4,height:4}})
  assert.equal(graph._roadTexture(tex),null)
  assert.equal(graph._roadTexture(tex),null)
  await flush()
  assert.equal(n,1)
  assert.deepEqual(calls,['r','w'])
  assert.equal(graph._roadTexture(tex).colorSpace,THREE.SRGBColorSpace)
  assert.equal(graph._roadTexture(tex,'normal'),null)
  await flush()
  assert.equal(graph._roadTexture(tex,'normal').colorSpace,THREE.NoColorSpace)
})
test('ROAD-08 · reemplazo invalida, libera GPU y evita respuesta antigua',async t=>{
  const pending=[]
  const {graph}=sourceHost(t,()=>new Promise((res)=>pending.push(res)))
  graph._roadTexture(tex)
  await flush()
  assert.equal(pending.length,1)
  graph.forgetRoadTexture(tex)
  graph._roadTexture(tex) // el harness no realiza update() dentro de syncObject
  await flush()
  assert.equal(pending.length,2)
  pending[0]({old:true,width:4,height:4}); await flush()
  assert.equal(graph._roadTexture(tex),null)
  pending[1]({new:true,width:4,height:4}); await flush()
  const texture=graph._roadTexture(tex)
  assert.equal(texture.image.new,true)
  let disposed=false; texture.addEventListener('dispose',()=>{disposed=true})
  graph.forgetRoadTexture(null)
  assert.equal(disposed,true)
})
test('ROAD-09 · fallos de carga no dejan promesas bloqueadas y permiten reintento',async t=>{
  let err=true
  const {graph,errors}=sourceHost(t,async()=> {if(err) throw new Error('decodificación'); return {ok:true,width:4,height:4}})
  graph._roadTexture(tex);await flush()
  assert.equal(errors.length,1)
  assert.equal(graph._roadTexture(tex),null)
  err=false;graph.forgetRoadTexture(tex)
  graph._roadTexture(tex)
  await flush()
  assert.equal(graph._roadTexture(tex).image.ok,true)
})

test('ROAD-10 · Godot exporta cuatro materiales con color efectivo idéntico',()=>{
  const out=[]
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a2ZkAAAAASUVORK5CYII=','base64')
  godotNode('road')({name:'Prueba',props:{sidewalks:true,slots:{asphalt:{texture:tex}}},opacity:1,collision:false},{meshResource:(_,bytes)=>{const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);out.push(JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+view.getUint32(12,true)))));return out.length},texture:()=>({bytes:png})})
  assert.equal(out.length,4)
  assert.equal(out[0].materials[0].pbrMetallicRoughness.baseColorFactor[0],1)
  assert.ok(out[1].materials[0].pbrMetallicRoughness.baseColorFactor[0]<1)
  assert.ok(out[0].materials[0].pbrMetallicRoughness.baseColorTexture)
  assert.equal(out[1].materials[0].emissiveFactor,undefined)
})
test('ROAD-11 · Inspector y guardado incorporan tintEnabled a props, sin recurso paralelo',()=>{
  const panel=src('apps/editor/ui/components/RoadPanel.vue')
  assert.match(panel,/chooseTexture\(k, \$event\.target\.value\)/)
  assert.match(panel,/tintEnabled/)
  assert.match(panel,/set\(slotPatch\(k, patch\)\)/)
  assert.match(src('apps/editor/ui/components/ExportModal.vue'),/Carretera «\$\{o.name\}»: textura inexistente/)
  assert.match(src('apps/authoring/state/objects.js'),/forgetRoadTexture\(id\)/)
})
