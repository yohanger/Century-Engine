// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica la transformación UV por material y el aislamiento de los mapas compartidos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeMaterial, normalizeMaterialUV, effectiveMaterialObject, STANDARD_SHADER_ID } from '../engine/runtime/render/material-resource.js'
import { syncNativeMaps, syncNativeMap, releaseNativeMapViews } from '../engine/runtime/render/native-maps.js'
import { editModelSlotMaterial, inheritedModelMap, syncInheritedModelMaps } from '../engine/runtime/render/model-material.js'
import { SceneResources } from '../engine/runtime/scene/resources.js'

// Doble de frontera de Three; la integración del mismo código con Texture/Matrix3 reales se verifica en Electron.
class Matrix {
  constructor(values = [1,0,0,0,1,0,0,0,1]) { this.values = [...values] }
  clone() { return new Matrix(this.values) }
  copy(matrix) { this.values = [...matrix.values]; return this }
  setUvTransform(x,y,sx,sy,rotation,cx,cy) {
    const c = Math.cos(rotation), s = Math.sin(rotation)
    this.values = [sx*c,sx*s,-sx*(c*cx+s*cy)+cx+x,-sy*s,sy*c,-sy*(-s*cx+c*cy)+cy+y,0,0,1]
    return this
  }
  multiply(matrix) {
    const a=this.values,b=matrix.values
    this.values=Array.from({length:9},(_,i)=>{const row=Math.floor(i/3), col=i%3;return a[row*3]*b[col]+a[row*3+1]*b[col+3]+a[row*3+2]*b[col+6]})
    return this
  }
}
class Texture {
  constructor(source = {}) { this.isTexture=true; this.source=source; this.offset={x:0,y:0}; this.repeat={x:1,y:1}; this.center={x:0,y:0}; this.rotation=0; this.matrix=new Matrix(); this.matrixAutoUpdate=true; this.disposals=0; this.clones=0; this.listeners=new Set() }
  clone() { this.clones++;const texture=new Texture(this.source);texture.matrix.copy(this.matrix);texture.colorSpace=this.colorSpace;texture.channel=this.channel;return texture }
  addEventListener(name,fn) { if(name==='dispose')this.listeners.add(fn) }
  removeEventListener(name,fn) { this.listeners.delete(fn) }
  dispose() { this.disposals++;for(const fn of this.listeners)fn() }
}
const uv = {tiling:[2,3],offset:[.25,.5]}
const material = () => ({userData:{},map:null,normalMap:null,bumpMap:null,dispose(){}})

test('UV por material es serializable, conserva identidad previa y rechaza coordenadas inválidas',()=>{
  const previous=normalizeMaterial({id:'m'});assert.equal(Object.hasOwn(previous.mat,'uv'),false)
  const m=normalizeMaterial({id:'m',mat:{shader:STANDARD_SHADER_ID,uv}})
  assert.deepEqual(normalizeMaterial(JSON.parse(JSON.stringify(m))),m)
  assert.notEqual(m.mat.uv.tiling,uv.tiling)
  assert.deepEqual(effectiveMaterialObject({materialId:'m'},[m]).mat.uv,uv)
  for(const invalid of [{tiling:[NaN,1]},{offset:[0,Infinity]},{tiling:[1]},{tiling:['1',2]},[]]) assert.throws(()=>normalizeMaterialUV(invalid),/Invalid material UV/)
})
test('Los mapas nativos reutilizan Source, preservan la matriz de origen y actualizan UV sin recrear la vista',()=>{
  const source=new Texture();source.offset={x:.1,y:.2};source.repeat={x:4,y:5};source.colorSpace='srgb';source.channel=1
  const a=material(),b=material();const getMap=()=>source
  syncNativeMaps(a,{albedo:'image'},getMap,{uv});syncNativeMaps(b,{albedo:'image'},getMap)
  const view=a.map
  assert.notEqual(view,source);assert.equal(view.source,source.source);assert.equal(view.colorSpace,'srgb');assert.equal(view.channel,1)
  assert.equal(b.map,source);assert.deepEqual(source.repeat,{x:4,y:5});assert.deepEqual(source.offset,{x:.1,y:.2});assert.deepEqual(source.matrix.values,new Matrix().values)
  assert.deepEqual(view.matrix.values,[8,0,1.1,0,15,2.7,0,0,1])
  a.needsUpdate=false;syncNativeMaps(a,{albedo:'image'},getMap,{uv:{tiling:[3,2],offset:[0,0]}})
  assert.equal(a.map,view);assert.equal(a.needsUpdate,false);assert.equal(source.clones,1);assert.deepEqual(view.matrix.values,[12,0,.1,0,10,.2,0,0,1])
})
test('SceneResources libera las vistas retiradas sin liberar la textura compartida',()=>{
  const source=new Texture(),a=material(),scope=new SceneResources('UV');scope.retainCached(source)
  const root={material:a,children:[]};syncNativeMap(a,'map',source,uv);const view=a.map;scope.captureNode(root)
  syncNativeMap(a,'map',source);scope.captureNode(root)
  assert.equal(a.map,source);assert.equal(view.disposals,1);assert.equal(source.disposals,0)
  scope.releaseNode(root);scope.close();assert.equal(source.disposals,1)
})
test('Los slots heredados conservan el original y aplican la misma autoridad UV',()=>{
  const original=new Texture(),slot={material:{map:original,userData:{}}}
  const state=editModelSlotMaterial(slot,null,{mat:{uv}}),m=material()
  const inheritedMap=key=>inheritedModelMap(state,slot.material,key)
  syncNativeMaps(m,state.mat.maps,null,{uv:state.mat.uv,inheritedMap});const view=m.map
  syncInheritedModelMaps(m,state,slot.material);assert.equal(m.map,view);assert.equal(original.clones,1);assert.equal(slot.material.map,original)
  const cleared=editModelSlotMaterial(slot,state,{mat:{maps:{albedo:''}}});syncNativeMaps(m,cleared.mat.maps,null,{uv:cleared.mat.uv,inheritedMap:key=>inheritedModelMap(cleared,slot.material,key)})
  assert.equal(m.map,null);assert.equal(slot.material.map,original)
})
test('Preview libera sus vistas sustituidas y normal/bump sin destruir la textura fuente',()=>{
  const source=new Texture(),a=material(),releaseView=t=>t.dispose()
  syncNativeMap(a,'normalMap',source,uv,releaseView);const normal=a.normalMap
  syncNativeMap(a,'bumpMap',source,uv,releaseView);const bump=a.bumpMap
  syncNativeMap(a,'normalMap',source,null,releaseView);assert.equal(normal.disposals,1)
  releaseNativeMapViews(a);assert.equal(bump.disposals,1);assert.equal(source.disposals,0);assert.equal(a.normalMap,source)
})
test('Las copias de la extensión coinciden byte a byte con sus fuentes',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
  assert.equal(read('platforms/vscode-extension/lib/apiParse.mjs'),read('apps/authoring/events/apiParse.js'))
  assert.equal(read('platforms/vscode-extension/media/game-api.d.ts'),read('apps/authoring/events/game-api.d.ts'))
  assert.equal(read('platforms/vscode-extension/lib/node-owner-types/script-editables.cjs'),'// Generado por scripts/sync-extension.mjs desde script-editables.js.\n'+read('engine/runtime/scene/script-editables.js').replace(/^export function /gm,'function ')+'\nmodule.exports = { analyzeScriptEditables }\n')
})
