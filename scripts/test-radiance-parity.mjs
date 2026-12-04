// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Regresiones de identidad y restauración óptica del consumidor.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { captureDependencyRecord } from '../modules/century-radiance/adapters/three/CaptureDependencies.ts'
import { rotateCube, sampleCube } from '../modules/century-radiance/dist/index.js'
import { prepareCaptureTextureIdentity } from '../engine/integrations/radiance/texture-identity.js'
import { RadianceEnvironmentSession } from '../engine/integrations/radiance/environment-session.js'
import { captureHostEnvironment } from '../engine/integrations/radiance/environment-snapshot.js'

test('persistent primitive identity replaces ephemeral renderer UUID', () => {
  const a=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()),b=a.clone()
  try {
    assert.notEqual(a.uuid,b.uuid)
    assert.deepEqual(captureDependencyRecord(a,true,null,'node:wall'),captureDependencyRecord(b,true,null,'node:wall'))
    assert.notDeepEqual(captureDependencyRecord(a,true,null,'node:wall'),captureDependencyRecord(b,true,null,'node:other'))
  } finally {a.material.dispose();a.geometry.dispose()}
})
test('decoded texture identity survives recreation and changes on source edit',async()=>{
  const a=new THREE.DataTexture(new Uint8Array([255,0,0,255]),1,1),b=new THREE.DataTexture(new Uint8Array([255,0,0,255]),1,1)
  try {
    const original=await prepareCaptureTextureIdentity(a)
    assert.match(original,/^[a-f0-9]{64}$/);assert.equal(await prepareCaptureTextureIdentity(b),original)
    b.image.data[0]=0;b.needsUpdate=true;assert.notEqual(await prepareCaptureTextureIdentity(b),original)
    const controller=new AbortController();controller.abort();await assert.rejects(prepareCaptureTextureIdentity(b,controller.signal),/cancelada/)
    await assert.rejects(prepareCaptureTextureIdentity(new THREE.Texture()),/formato/)
  }finally{a.dispose();b.dispose()}
})
test('rotated directional HDR source is sampled in world space',()=>{
  const c={size:1,rgb:[1,0,0,0,1,0,0,0,1,0,0,0,1,1,0,0,1,1]}
  const r=rotateCube(c,[0,Math.PI/2,0]);assert.deepEqual(sampleCube(r,[0,0,-1]),[1,0,0]);assert.deepEqual(sampleCube(r,[1,0,0]),[1,1,0]);assert.deepEqual(c.rgb.slice(0,3),[1,0,0]);assert.throws(()=>rotateCube(c,[0,NaN,0]),/rotation/)
})
test('native sky rotation comes from world transform',()=>{
  const root=new THREE.Group();root.rotation.y=Math.PI/2;const graph={nodes:new Map([['sky',root]]),host:{project:{objects:[{id:'sky',type:'skyMap',mobility:'Static',props:{}}]}}};const rotation=captureHostEnvironment(graph).skyMap.rotation;assert.ok(Math.abs(rotation[1]-Math.PI/2)<1e-6)
})
test('rejected reflection archive preserves imported visibility and cancellation propagates',async()=>{
  const adapter={visibility:false,captures:false,captureTextures:()=>[],async importVisibility(){this.visibility=true},async importCaptures(){throw Error('dependency mismatch')},discardCaptures(){this.captures=false},discardVisibility(){this.visibility=false;this.captures=false},dispose(){}}
  const session=new RadianceEnvironmentSession({},null,{ThreeEnvironmentAdapter:class{constructor(){return adapter}}},null,{},new Map());const archive={schema:'century-native-environment/v1',visibility:'valid',captures:'invalid'}
  const errors=await session.restore(archive,1);assert.equal(errors.length,1);assert.equal(adapter.visibility,true);assert.equal(adapter.captures,false)
  adapter.importVisibility=async()=>{throw Error('visibility mismatch')};await session.restore(archive,1);assert.equal(adapter.visibility,false)
  await assert.rejects(session.restore(archive,1,undefined,()=>{throw Error('obsolete')}),/obsolete/);session.dispose()
})
