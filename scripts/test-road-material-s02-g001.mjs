import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { normalizeRoad, ROAD_DEFAULTS } from '../engine/runtime/geometry/road.js'
import { roadSlotMaterial, defaultNewRoadAsphalt } from '../engine/runtime/render/road-material.js'
import { materialFromObject } from '../engine/runtime/render/material-resource.js'
import { PBR_ENV, listShaders } from '../engine/runtime/render/pbr.js'
import { releaseNativeMapViews } from '../engine/runtime/render/native-maps.js'
import def from '../engine/runtime/nodes/road.js'

const text = file => readFileSync(new URL(`../${file}`,import.meta.url),'utf8')
const pose = obj => Object.assign(obj,{type:'road',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],visible:true})
const build = (t,obj,ctx) => {
  pose(obj);obj.props.sidewalks=true
  const root=def.build(obj,ctx)
  t.after(()=>root.traverse(n=>{n.geometry?.dispose();if(n.material){releaseNativeMapViews(n.material);n.material.userData.rt?.depthMat?.dispose();n.material.userData.rt?.distMat?.dispose();n.material.dispose()}}))
  def.update(root,obj)
  return root
}

test('ROAD-S02-01 · carretera nueva utiliza el mismo builtin:blockout que la primitiva', () => {
  const road = def.create()
  assert.equal(road.props.slots.asphalt.mat.shader, 'builtin:blockout')
  assert.equal(road.props.slots.asphalt.mat.mapping, 'object')
  assert.equal(road.props.slots.asphalt.color, '#ffffff')
  assert.equal(road.props.slots.center.color, ROAD_DEFAULTS.slots.center.color)
})
test('ROAD-S02-02 · normalizar un proyecto anterior no inyecta Blockout ni recursos', () => {
  const old = normalizeRoad({ slots: { asphalt: { color: '#232323', roughness: 0.41, texture: 'old' } } })
  assert.equal(old.slots.asphalt.color, '#232323')
  assert.equal(old.slots.asphalt.mat, undefined)
  assert.equal(old.slots.asphalt.materialId, undefined)
  assert.equal(old.slots.asphalt.texture, 'old')
})
test('ROAD-S02-03 · un recurso compartido sobrescribe el slot sin mutarlo', () => {
  const slot = { color: '#ff1111', roughness: .9, texture: 'local', materialId: 'mt1' }
  const resource = { id: 'mt1', color: '#abcdef', roughness: .16, metallic: .4, opacity: .7,
    mat: { shader: 'builtin:realista', params: { uMicro: .4, uAlbedo: 'asset' } } }
  const before = JSON.stringify(slot)
  const r = roadSlotMaterial(slot, 'asphalt', [resource], .5)
  assert.equal(r.color, '#abcdef')
  assert.equal(r.roughness, .16)
  assert.equal(r.metallic, .4)
  assert.ok(Math.abs(r.opacity - .35) < 1e-6)
  assert.equal(r.mat.params.uAlbedo, 'asset')
  assert.equal(r.directTexture, null)
  assert.equal(r.materialId, '') // no repetir resolución del recurso dentro de syncPbrMaterial
  assert.equal(JSON.stringify(slot), before)
})
test('ROAD-S02-04 · material no encontrado conserva sus valores locales', () => {
  const s = { color: '#badcfe', roughness: .6, materialId: 'missing', mat: { shader: 'builtin:blockout', params: {} } }
  const r = roadSlotMaterial(s, 'asphalt', [])
  assert.equal(r.color, '#badcfe')
  assert.equal(r.mat.shader, 'builtin:blockout')
  assert.equal(r.shared, false)
})
test('ROAD-S02-05 · la textura local se vincula a uAlbedo con escala métrica en PBR', () => {
  const s = { color: '#ffffff', texture: 'tex', tile: 3, roughness: .8,
    mat: { shader: 'builtin:blockout', params: {} } }
  const r = roadSlotMaterial(s, 'asphalt', [])
  assert.equal(r.mat.params.uAlbedo, 'tex')
  assert.equal(r.mat.params.uTile, 3)
})
test('ROAD-S02-06 · el material creado se puede convertir a recurso estándar .material', () => {
  const data = roadSlotMaterial({ color: '#ffffff', roughness: .8, mat: defaultNewRoadAsphalt().mat }, 'asphalt')
  const resource = materialFromObject(data, 'mt2', 'Calzada.material')
  assert.equal(resource.mat.shader, 'builtin:blockout')
  assert.equal(resource.mat.mapping, 'object')
})
test('ROAD-S02-07 · los cuatro submeshes utilizan MeshPhysicalMaterial sin duplicar shaders', t => {
  const obj = { ...def.create(), opacity: 1 }
  const root = build(t,obj)
  assert.equal(root.children.filter(n=>n.isMesh).length, 4)
  assert.ok(Object.values(root.userData.parts).every(mesh=>mesh.material.isMeshPhysicalMaterial && mesh.visible && mesh.geometry.attributes.position.count>0))
  assert.equal(Object.keys(root.userData.mats).length, 4)
  assert.match(root.userData.mats.asphalt.userData.rt.key,/^builtin:blockout\|/)
  assert.equal(root.userData.parts.asphalt.material, root.userData.mats.asphalt)
})
test('ROAD-S02-08 · los atributos blockout están en metros, independientes de UV artísticas', t => {
  const obj = { ...def.create(), opacity: 1 }
  const root = build(t,obj)
  const g = root.userData.parts.asphalt.geometry
  const uv=g.attributes.uv.array, metric=g.attributes.lfBlockUV.array, size=g.attributes.lfBlockSize.array
  assert.ok(uv.length>0 && uv.some(v=>v>0))
  assert.equal(metric.length,uv.length)
  assert.equal(size.length,uv.length)
  for(let i=0;i<uv.length;i++){assert.ok(Math.abs(metric[i]-uv[i]*obj.props.slots.asphalt.tile)<.0001);assert.ok(Math.abs(size[i]-(i%2?root.userData.stats.length:obj.props.width*Math.max(...obj.props.pw)))<.0001)}
  assert.equal(root.userData.mats.asphalt.userData.lfBlockFaces, true)
})
test('ROAD-S02-09 · un cambio de recurso no regenera la geometría', t => {
  const obj = { ...def.create(), opacity: 1 }
  const root = build(t,obj), geo = root.userData.parts.asphalt.geometry
  obj.props.slots.asphalt.materialId = 'a'
  const previous=PBR_ENV.materials; t.after(()=>{PBR_ENV.materials=previous})
  PBR_ENV.materials = [{ id: 'a', color: '#abcdef', roughness: .5, metallic: 0, opacity: 1,
    mat: { shader: 'builtin:realista', params: {} } }]
  def.update(root, obj)
  assert.equal(root.userData.parts.asphalt.geometry, geo)
  assert.equal(root.userData.parts.asphalt.material.color.getHexString(), 'abcdef')
  PBR_ENV.materials = previous
})
test('ROAD-S02-10 · carretera antigua conserva material clásico aun con look realista', t => {
  const previous=PBR_ENV.look;PBR_ENV.look='realista';t.after(()=>{PBR_ENV.look=previous})
  const obj = { props: normalizeRoad({slots:{asphalt:{color:'#343434'}}}), opacity: 1 }
  const root = build(t,obj)
  assert.equal(root.userData.mats.asphalt.color.getHexString(), '343434')
  assert.equal(root.userData.mats.asphalt.userData.rt??null,null)
})
test('ROAD-S02-11 · al elegir imagen antigua se mantiene el mapa UV clásico', t => {
  const image=new THREE.Texture(); t.after(()=>image.dispose())
  const obj = { props: normalizeRoad({slots:{asphalt:{texture:'tex'}}}), opacity: 1 }
  const root = build(t,obj,{getTexture:(id)=>id==='tex'?image:null})
  assert.equal(root.userData.mats.asphalt.map, image)
})
test('ROAD-S02-12 · pantalla ofrece material por superficie, crear, hacer local y editor del recurso', () => {
  const panel = text('apps/editor/ui/components/RoadPanel.vue')
  assert.match(panel, /v-for="\[k, label\] in slotList"/)
  assert.match(panel, /selectMaterial\(k,/)
  assert.match(panel, /makeResource\(k\)/)
  assert.match(panel, /makeLocal\(k\)/)
  assert.match(panel, /MaterialShader/)
  assert.match(text('apps/editor/ui/components/MaterialShader.vue'), /options\.filter\(x => x\.builtin\)/)
  assert.ok(listShaders().some(x=>x.id==='builtin:blockout'&&x.builtin))
  assert.ok(listShaders().filter(x=>x.builtin).every(x=>x.id.startsWith('builtin:')))
})
test('ROAD-S02-13 · cambios de recursos y de texturas vuelven a sincronizar las carreteras', () => {
  assert.match(text('apps/authoring/state/materials.js'), /obj\.type === 'road'.*Object\.values\(obj\.props\?\.slots/)
  assert.match(text('engine/runtime/scene/environment.js'), /Object\.values\(n\.userData\.mats \|\| \{\}\)/)
  assert.match(text('engine/runtime/scene/environment.js'), /this\.refreshMaterials\(\)/)
})
test('ROAD-S02-14 · exportador Godot usa los valores de recurso como PBR estático', () => {
  const code = text('apps/authoring/godot/nodes.js')
  assert.match(code, /roadSlotMaterial\(s, k, ex\.project\?\.materials/)
  assert.match(code, /effective\.metallic/)
  assert.match(code, /effective\.mat\?\.params\?\.uAlbedo/)
})
