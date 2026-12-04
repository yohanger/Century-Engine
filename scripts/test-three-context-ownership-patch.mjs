// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Comprueba el parche contra las fuentes auditadas y la separación de callbacks entre generaciones y renderizadores.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { patchGeometrySource, patchTextureSource, patchRendererSource, patchBundle, prepareThreeContextOwnership } from './prepare-three-context-ownership.mjs'

const root=fileURLToPath(new URL('..',import.meta.url))
const auditDir=process.env.CE_THREE_AUDIT_SOURCE_DIR
const source=(file,subdir='')=>readFileSync(auditDir?join(auditDir,file):join(root,'node_modules/three/src/renderers',subdir,file),'utf8')
const geometry=source('WebGLGeometries.js','webgl'), renderer=source('WebGLRenderer.js'), textures=source('WebGLTextures.js','webgl')
const patched=patchGeometrySource(geometry)
const factory=new Function(patched.replace(/^import[^\n]*\n/m,'').replace(/^export[^\n]*\n?/m,'')+'\nreturn WebGLGeometries')()
function model(id) {
  const listeners=new Set(), index={array:[0,1,2]}, position={array:[1,2,3]}
  return {id,index,attributes:{position},listeners,addEventListener(name,fn){assert.equal(name,'dispose');listeners.add(fn)},removeEventListener(name,fn){assert.equal(name,'dispose');listeners.delete(fn)},dispose(){for(const fn of [...listeners])fn({target:this})}}
}
function manager(make=factory) {
  const removed=[], states=[], info={memory:{geometries:0}}
  const api=make({}, {remove:value=>removed.push(value)},info,{releaseStatesOfGeometry:value=>states.push(value)})
  return {api,removed,states,info}
}
test('El parche de las fuentes exactas es reproducible e idempotente',()=>{
  assert.equal(patchGeometrySource(patched),patched)
  const next=patchRendererSource(renderer);assert.match(next,/geometries\.invalidateContext\(\)/);assert.equal(patchRendererSource(next),next)
  assert.throws(()=>patchGeometrySource(geometry.replace('const geometries = {};','const geometries = new Map();')))
})
test('Retira callbacks antiguos de geometrías visibles y retiradas, sin emitir borrados',()=>{
  const a=model(1), b=model(2), old=manager();old.api.get(null,a);old.api.get(null,b)
  old.api.invalidateContext();assert.equal(a.listeners.size,0);assert.equal(b.listeners.size,0);assert.deepEqual(old.removed,[]);assert.deepEqual(old.states,[])
  const next=manager();next.api.get(null,a);a.dispose();b.dispose()
  assert.deepEqual(next.removed,[a.index,a.attributes.position]);assert.deepEqual(next.states,[a]);assert.deepEqual(old.removed,[]);assert.equal(next.info.memory.geometries,0)
})
test('Invalidar una generación conserva callbacks de otro renderizador y datos CPU',()=>{
  const a=model(3), first=manager(), second=manager(), original=a.attributes.position
  first.api.get(null,a);second.api.get(null,a);assert.equal(a.listeners.size,2)
  first.api.invalidateContext();first.api.invalidateContext();assert.equal(a.listeners.size,1);assert.equal(a.attributes.position,original)
  const third=manager();third.api.get(null,a);third.api.invalidateContext();const fourth=manager();fourth.api.get(null,a);assert.equal(a.listeners.size,2)
  a.dispose();assert.equal(a.listeners.size,0);assert.deepEqual(second.removed,[a.index,original]);assert.deepEqual(fourth.removed,[a.index,original]);assert.deepEqual(first.removed,[]);assert.deepEqual(third.removed,[])
})
test('La liberación ordinaria mantiene el contrato existente de atributos y VAO',()=>{
  const a=model(4), m=manager();m.api.get(null,a);m.api.get(null,a);assert.equal(m.info.memory.geometries,1);a.dispose();assert.equal(m.info.memory.geometries,0);assert.deepEqual(m.removed,[a.index,a.attributes.position]);assert.deepEqual(m.states,[a])
})
test('Las anclas del bundle permiten aplicación idempotente sin modificar contenido ajeno',()=>{
  const text=geometry+'\n'+textures+'\n'+renderer, next=patchBundle(text);assert.equal(patchBundle(next),next);assert.match(next,/new WeakRef\( geometry \)/);assert.match(next,/geometries\.invalidateContext\(\)/);assert.match(next,/textures\.invalidateContext\(\)/);assert.throws(()=>patchBundle(text.replace('function WebGLGeometries(','function Unexpected(')))
})
test('El paquete instalado y el bundle WebGL pasan la preparación reproducible',{skip:auditDir?'Modo auditoría de fuentes entregadas; paquete npm no disponible':false},()=>{prepareThreeContextOwnership(root);assert.equal(prepareThreeContextOwnership(root),0)})

// Se ejecutan las rutas reales de registro y liberación del administrador auditado; GL simula únicamente sus recursos.
const texturePatched=patchTextureSource(textures)
const constants=[...textures.matchAll(/^import \{ ([^}]+) \} from ['"][^'"]+['"];$/gm)].flatMap(m=>m[1].split(',').map(x=>x.trim())).filter(x=>!['createElementNS','warn','error','ColorManagement','Vector2','getByteLength'].includes(x))
const textureFactory=new Function(...constants,'Vector2','ColorManagement','warn','error',texturePatched.replace(/^import[^\n]*\n/gm,'').replace(/^export[^\n]*\n?/gm,'')+'\nreturn WebGLTextures')(...constants.map((_,i)=>100+i),class {},{getTransfer:()=>0,getPrimaries:()=>0},()=>{},()=>{})
function resource(props={}){const listeners=new Set();return {...props,listeners,addEventListener(n,fn){assert.equal(n,'dispose');listeners.add(fn)},removeEventListener(n,fn){assert.equal(n,'dispose');listeners.delete(fn)},dispose(){for(const fn of [...listeners])fn({target:this})}}}
function textureManager(){
  const removed=[],memory={textures:0}, cache=new WeakMap();let id=0
  const gl=new Proxy({}, {get(target,key){if(key.startsWith('create'))return()=>({id:++id});if(key.startsWith('delete'))return value=>removed.push([key,value]);if(!Reflect.has(target,key))target[key]=key.toUpperCase()===key?key:()=>{};return target[key]}})
  const properties={get(obj){if(!cache.has(obj))cache.set(obj,{});return cache.get(obj)},remove(obj){cache.delete(obj)}}
  const state=new Proxy({}, {get:()=>()=>{}}),extensions={has:()=>false,get:()=>null}
  const api=new textureFactory(gl,extensions,state,properties,{maxTextureSize:1024,maxTextures:8,maxSamples:4},{convert:()=>gl.RGBA},{memory,render:{frame:0}})
  return {api,removed,memory,properties}
}
function tex(){return resource({source:{version:1,dataReady:false},version:1,image:{width:2,height:2},colorSpace:constants.indexOf('NoColorSpace')+100,isRenderTargetTexture:false,isDataTexture:true,mipmaps:[],updateRanges:[],generateMipmaps:false,format:constants.indexOf('RGBAFormat')+100,type:constants.indexOf('UnsignedByteType')+100})}
function target(){const texture=tex();texture.isRenderTargetTexture=true;return resource({isRenderTarget:true,texture,textures:[texture],width:2,height:2,depthBuffer:true,stencilBuffer:false,depthTexture:null,samples:0})}
test('Texturas y targets de una generación perdida retiran solo sus callbacks sin borrar recursos',()=>{
  const a=tex(), b=target(), old=textureManager(), shared=textureManager()
  old.api.setTexture2D(a,0);old.api.setupRenderTarget(b);shared.api.setTexture2D(a,0);shared.api.setupRenderTarget(b)
  assert.equal(a.listeners.size,2);assert.equal(b.listeners.size,2)
  old.api.invalidateContext();old.api.invalidateContext();assert.equal(a.listeners.size,1);assert.equal(b.listeners.size,1);assert.deepEqual(old.removed,[])
  const next=textureManager();next.api.setTexture2D(a,0);next.api.setupRenderTarget(b);a.dispose();b.dispose()
  assert.deepEqual(old.removed,[]);for(const m of [shared,next]){assert.equal(m.removed.filter(([n])=>n==='deleteTexture').length,2);assert.equal(m.removed.filter(([n])=>n==='deleteFramebuffer').length,1);assert.equal(m.removed.filter(([n])=>n==='deleteRenderbuffer').length,1);assert.equal(m.memory.textures,0)}
  assert.equal(a.listeners.size,0);assert.equal(b.listeners.size,0)
})
test('Asociaciones de profundidad se retiran sin disponer la textura compartida',()=>{
  const a=target(),d=tex();d.isDepthTexture=true;d.format=constants.indexOf('DepthFormat')+100;a.depthTexture=d
  const old=textureManager(),shared=textureManager();old.api.setupRenderTarget(a);shared.api.setupRenderTarget(a)
  assert.equal(d.listeners.size,4);old.api.invalidateContext();assert.equal(d.listeners.size,2);assert.equal(a.depthTexture,d);assert.deepEqual(old.removed,[])
  a.dispose();assert.equal(d.listeners.size,0);assert.deepEqual(old.removed,[]);assert.equal(shared.memory.textures,0)
})
test('El parche de texturas es idempotente y actualiza el renderer con el parche anterior',()=>{
  assert.equal(patchTextureSource(texturePatched),texturePatched)
  const current=patchRendererSource(renderer)
  const previous=current.replace('\n\t\t\ttextures.invalidateContext();','')
  assert.notEqual(previous,current)
  assert.equal(patchRendererSource(previous),current)
  const previousBundle=patched+'\n'+textures+'\n'+previous
  const expected=patchBundle(geometry+'\n'+textures+'\n'+renderer)
  assert.equal(patchBundle(previousBundle),expected)
  const duplicate=current.replace('geometries.invalidateContext();','geometries.invalidateContext();\n\t\t\tgeometries.invalidateContext();')
  assert.throws(()=>patchBundle(patched+'\n'+textures+'\n'+duplicate),/secuencia de invalidación de contexto incompatible/)
  assert.throws(()=>patchTextureSource(textures.replace('const _sources = new WeakMap();','const _sources = new Map();')))
})
