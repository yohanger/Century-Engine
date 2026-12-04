// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Comprueba las referencias de texturas del grafo, la selección de activos y el contrato de materiales ambientales.
import test from 'node:test'
import assert from 'node:assert/strict'
import { newGraph, newNode, normalizeGraph, compileGraph, graphTextureProperty, assignGraphTexture } from '../engine/shared/shader-graph/compile.js'
import { writeAssetDrag, resolveAssetDrop } from '../apps/authoring/editor/asset-drop.js'
import { STANDARD_SHADER_ID, SKYBOX_SHADER_ID, normalizeMaterial, materialRenderingState, applyMaterialRendering, compatibleMaterialParams, effectiveMaterialObject, environmentMaterialAsset, isEnvironmentMaterial, isEnvironmentAsset } from '../engine/runtime/render/material-resource.js'
import { captureHostEnvironment } from '../engine/integrations/radiance/environment-snapshot.js'
const transfer = () => { const data = new Map(); return { setData:(k,v)=>data.set(k,v), getData:k=>data.get(k)||'' } }
test('Texture default is preserved through graph normalization and GLSL metadata', () => {
  const g = newGraph(), p = graphTextureProperty(g, 'Brick Albedo.png','tx_brick')
  const n = newNode('texture', 200, 200, {params:{prop:p.id}});g.nodes.push(n)
  const normalized = normalizeGraph(JSON.parse(JSON.stringify(g)))
  assert.equal(normalized.props[0].def,'tx_brick')
  const result = compileGraph(normalized)
  assert.deepEqual(result.errors,[]); assert.match(result.code,/uniform sampler2D .*default=tx_brick/)
  assert.equal(graphTextureProperty(g,'Brick Albedo.png','tx_other').name,'BrickAlbedo2')
})
test('Assignment uses the graph property and rejects incompatible destinations', () => {
  const g = newGraph(), n = newNode('packedOrm'); g.nodes.push(n)
  assert.equal(assignGraphTexture(g,n,'tx_orm','ORM.png'),true)
  const p = g.props[0];assert.equal(p.srgb,false);assert.equal(p.def,'tx_orm')
  const m = { mat:{params:{[p.name]:'tx_override'}} }
  assert.equal(assignGraphTexture(g,n,'tx_next'),true);assert.equal(g.props.length,1);assert.equal(p.def,'tx_next');assert.equal(m.mat.params[p.name],'tx_override')
  assert.equal(assignGraphTexture(g,g.nodes[0],'tx_bad'),false)
  assert.equal(assignGraphTexture(g,n,'bad\nvalue'),false)
  assert.equal(assignGraphTexture(g,n,''),true);assert.equal(p.def,null)
  const post = newGraph('post');assert.equal(assignGraphTexture(post,n,'tx_bad'),false)
})
test('Drag payload resolves only known compatible entries, rejects multiple and forged assets', () => {
  const entries = [{kind:'texture',id:'tx_brick'}, {kind:'liquid',id:'l_water'}, {kind:'animation',id:'an_walk'}, {kind:'cinematic',id:'ci_intro'}]
  for (const e of entries) { const t=transfer();assert.equal(writeAssetDrag(t,[e]),true);assert.equal(resolveAssetDrop(t,entries,{kinds:[e.kind]}),e);assert.equal(resolveAssetDrop(t,entries,{kinds:['shader']}),null) }
  const t=transfer();writeAssetDrag(t,[entries[0],entries[1]]);assert.equal(resolveAssetDrop(t,entries),null)
  const bad=transfer();writeAssetDrag(bad,[{kind:'texture',id:'unknown'}]);assert.equal(resolveAssetDrop(bad,entries),null)
})
test('Environment material survives serialization without overwriting surface properties', () => {
  const m = normalizeMaterial({id:'mt_sky',mat:{environment:{assetId:'as_hdr'}}})
  assert.equal(isEnvironmentMaterial(m),true);assert.deepEqual(normalizeMaterial(JSON.parse(JSON.stringify(m))),m)
  const obj={type:'primitive',materialId:m.id,color:'#abcdef'}
  assert.equal(effectiveMaterialObject(obj,[m]),obj)
  assert.equal(isEnvironmentMaterial(normalizeMaterial({id:'mt_surface'})),false)
  assert.equal(isEnvironmentAsset({name:'sky.HDR'}),true);assert.equal(isEnvironmentAsset({name:'wall.png'}),false)
})
test('SkyMap resolves shared environment assets and never consumes direct assignments', () => {
  const map={id:'sky',type:'skyMap',props:{assetId:'as_direct'}}
  const project={objects:[map],materials:[normalizeMaterial({id:'mt_sky',mat:{environment:{assetId:'as_hdr'}}})]}
  const host={host:{project},nodes:new Map([['sky',{visible:true,parent:null}]])}
  assert.equal(captureHostEnvironment(host).skyMap.assetId,'')
  map.materialId='mt_sky';assert.equal(captureHostEnvironment(host).skyMap.assetId,'as_hdr')
  project.materials[0].mat.environment.assetId='as_other';assert.equal(captureHostEnvironment(host).skyMap.assetId,'as_other')
  assert.equal(map.props.assetId,'as_direct')
  map.materialId='missing';assert.throws(()=>environmentMaterialAsset(project,map),/invalid environment material/)
})

test('Shader determines material context without discarding the identity or surface values', () => {
  const standard = normalizeMaterial({id:'mt',name:'Shared.material',color:'#abcdef',roughness:.31,mat:{shader:STANDARD_SHADER_ID,maps:{albedo:'tx'}}})
  const sky = normalizeMaterial({...standard,mat:{...standard.mat,shader:SKYBOX_SHADER_ID,environment:{assetId:'hdr'}}})
  assert.equal(isEnvironmentMaterial(sky),true)
  assert.equal(environmentMaterialAsset({materials:[sky]},{materialId:'mt'}),'hdr')
  const back = normalizeMaterial({...sky,mat:{...sky.mat,shader:STANDARD_SHADER_ID}})
  assert.equal(isEnvironmentMaterial(back),false)
  assert.equal(back.id,standard.id);assert.equal(back.color,standard.color);assert.equal(back.roughness,.31)
  assert.deepEqual(back.mat.maps,standard.mat.maps);assert.equal(back.mat.environment.assetId,'hdr')
  assert.throws(()=>environmentMaterialAsset({materials:[back]},{materialId:'mt'}),/invalid environment material/)
  assert.equal(normalizeMaterial({mat:{shader:SKYBOX_SHADER_ID}}).mat.environment.assetId,'')
  assert.equal(normalizeMaterial({mat:{environment:{assetId:'hdr'}}}).mat.shader,SKYBOX_SHADER_ID)
})

test('Explicit rendering modes preserve material values and control depth and alpha',()=>{
  const m=normalizeMaterial({opacity:.4,mat:{shader:STANDARD_SHADER_ID,renderingMode:'cutout',alphaCutoff:.3}})
  assert.equal(m.opacity,.4);assert.equal(m.mat.alphaCutoff,.3)
  const states={auto:[.4,true,true,0,false],opaque:[1,false,true,0,false],cutout:[.4,false,true,.3,false],fade:[.4,true,false,0,false],transparent:[.4,true,false,0,true]}
  for(const [mode,expected] of Object.entries(states)){
    m.mat.renderingMode=mode
    assert.deepEqual(Object.values(materialRenderingState(m)),expected)
  }
  assert.deepEqual(Object.values(materialRenderingState(m,false)),states.auto)
  const render={};applyMaterialRendering(render,m);assert.equal(render.depthWrite,false);assert.equal(render.premultipliedAlpha,true)
  render.needsUpdate=false;applyMaterialRendering(render,m);assert.equal(render.needsUpdate,false)
  m.mat.renderingMode='opaque';applyMaterialRendering(render,m);assert.equal(render.needsUpdate,true);assert.equal(render.alphaTest,0);assert.equal(render.premultipliedAlpha,false)
  assert.equal(normalizeMaterial(JSON.parse(JSON.stringify(m))).mat.renderingMode,'opaque')
})
test('Shader replacement retains only parameters with compatible declarations',()=>{
  const field=(key,glsl,type,srgb=false)=>({key,glsl,type,srgb})
  const old=[field('x','float','number'),field('t','sampler2D','texture',true),field('y','float','number')]
  const next=[field('x','float','number'),field('t','sampler2D','texture',false),field('y','vec3','color'),field('z','float','number')]
  assert.deepEqual(compatibleMaterialParams({x:0,t:'texture',y:1},old,next),{x:0})
})

test('Native map factors are serializable, reset and preserve imported values unless explicitly overridden',async()=>{
 const {applyNativeMapFactors}=await import('../engine/runtime/render/native-maps.js')
 const initial={id:'m',mat:{shader:STANDARD_SHADER_ID,mapFactors:{occlusion:.25,emissionIntensity:2,emissionColor:'#123456'}}}
 const m=normalizeMaterial(initial);assert.deepEqual(m.mat.mapFactors,initial.mat.mapFactors);assert.deepEqual(normalizeMaterial(JSON.parse(JSON.stringify(m))),m)
 const native={emissive:{set(v){this.value=v},copy(c){this.value=c.value}}}
 applyNativeMapFactors(native,m);assert.equal(native.aoMapIntensity,.25);assert.equal(native.emissiveIntensity,2);assert.equal(native.emissive.value,'#123456')
 applyNativeMapFactors(native,m,false);assert.equal(native.aoMapIntensity,1);assert.equal(native.emissiveIntensity,1);assert.equal(native.emissive.value,'#000000')
 const original={aoMapIntensity:.8,emissiveIntensity:3,emissive:{value:'#fedcba'}}
 const state={inheritImportedMaps:true,mat:{}}
 applyNativeMapFactors(native,state,true,original);assert.equal(native.aoMapIntensity,.8);assert.equal(native.emissiveIntensity,3);assert.equal(native.emissive.value,'#fedcba')
 applyNativeMapFactors(native,{...state,mat:{mapFactors:{occlusion:.1,emissionIntensity:4}}},true,original);assert.equal(native.aoMapIntensity,.1);assert.equal(native.emissiveIntensity,4);assert.equal(native.emissive.value,'#fedcba')
 applyNativeMapFactors(native,{mat:{maps:{emission:'id'}}});assert.equal(native.emissive.value,'#ffffff');assert.equal(native.emissiveIntensity,1)
 for(const f of [{occlusion:-1},{emissionIntensity:NaN},{emissionColor:'red'}])assert.throws(()=>normalizeMaterial({mat:{mapFactors:f}}),/Invalid/)
})
