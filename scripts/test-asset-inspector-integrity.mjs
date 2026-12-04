// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Verifica la interpretación de imágenes ambientales y las referencias compartidas de textura.
import test from 'node:test'
import assert from 'node:assert/strict'
import {environmentLayout,linearImagePixels,linearCubeFaces,textureEnvironmentMapping,detectEnvironmentMapping,materialEnvironmentMapping,visualCubeFaces,environmentPreviewUrl} from '../engine/runtime/render/environment-texture.js'
import {isEnvironmentAsset,isSkyboxTexture,normalizeMaterial,SKYBOX_SHADER_ID} from '../engine/runtime/render/material-resource.js'
import {captureHostEnvironment} from '../engine/integrations/radiance/environment-snapshot.js'
import {resolveAssetDrop,writeAssetDrag} from '../apps/authoring/editor/asset-drop.js'

test('Cross layouts preserve face order and bound output to Radiance budget',()=>{
  const h=environmentLayout(4096,3072,'cross-horizontal'),v=environmentLayout(3072,4096,'cross-vertical')
  assert.equal(h.size,64);assert.equal(h.faceSize,1024)
  assert.deepEqual(h.faces,[[2,1],[0,1],[1,0],[1,2],[1,1],[3,1]])
  assert.deepEqual(v.faces.at(-1),[1,3,true]);assert.equal(environmentLayout(8,6,'cross-horizontal').size,2)
})
test('Panorama layout validates aspect ratio and dimensions',()=>{
  assert.equal(environmentLayout(2048,1024,'panoramic').size,64)
  for(const args of [[100,100,'panoramic'],[100,101,'cross-horizontal'],[6,6,'cross-vertical'],[0,0,'panoramic'],[16384,8192,'panoramic'],[4,3,'unknown']]) assert.throws(()=>environmentLayout(...args))
})
test('LDR sRGB is linearized and alpha does not affect incident radiance',()=>{
  const result=linearImagePixels(Uint8Array.from([128,255,0,0]));assert.ok(Math.abs(result[0]-.21586)<.00001);assert.equal(result[1],1);assert.equal(result[2],0);assert.equal(result[3],1)
  const faces=Array.from({length:6},(_,i)=>Uint8Array.from([i===0?255:0,i===1?255:0,i===2?255:0,255]));const cube=linearCubeFaces(faces,1);assert.deepEqual(cube.rgb.slice(0,9),[1,0,0,0,1,0,0,0,1]);assert.throws(()=>linearCubeFaces(faces,2))
})
test('Only declared supported textures become environment sources',()=>{
  const asset={id:'tex',name:'sky.png',kind:'texture'};assert.equal(isEnvironmentAsset(asset),false)
  for(const mapping of ['cross-horizontal','cross-vertical','panoramic']) assert.equal(isEnvironmentAsset({...asset,environmentMapping:mapping}),true)
  assert.equal(textureEnvironmentMapping({...asset,environmentMapping:'bogus'}),'');assert.equal(isEnvironmentAsset({...asset,name:'sky.svg',environmentMapping:'panoramic'}),false);assert.equal(isEnvironmentAsset({name:'sky.exr'}),true)
})
test('The same imported texture reference reaches the host environment through a material',()=>{
  const texture={id:'tex',name:'sky.png',kind:'texture',environmentMapping:'cross-horizontal'}, material=normalizeMaterial({id:'mt',mat:{shader:SKYBOX_SHADER_ID,environment:{assetId:'tex'}}});const project=JSON.parse(JSON.stringify({assets:[texture],materials:[material],objects:[{id:'sky',type:'skyMap',materialId:'mt',props:{}}]}));assert.equal(textureEnvironmentMapping(project.assets[0]),'cross-horizontal');assert.equal(captureHostEnvironment({host:{project},nodes:new Map([['sky',{visible:true,parent:null}]])}).skyMap.assetId,'tex')
  const values=new Map(),transfer={setData:(key,value)=>values.set(key,value),getData:key=>values.get(key)||''},entry={kind:'texture',id:'tex',name:'sky.png',ref:texture};writeAssetDrag(transfer,[entry]);assert.equal(resolveAssetDrop(transfer,[entry],{kinds:['texture'],accept:e=>isEnvironmentAsset(e.ref)}),entry)
})

test('Skybox material consumes ordinary LDR textures without changing import shape',()=>{
  const texture={id:'tex',name:'sky.png',kind:'texture'}
  assert.equal(isEnvironmentAsset(texture),false);assert.equal(isSkyboxTexture(texture),true)
  assert.equal(materialEnvironmentMapping(texture),'auto');assert.equal(detectEnvironmentMapping(2048,1024),'panoramic');assert.equal(detectEnvironmentMapping(2048,1536),'cross-horizontal');assert.equal(detectEnvironmentMapping(1536,2048),'cross-vertical');assert.throws(()=>detectEnvironmentMapping(512,512))
  const material=normalizeMaterial({id:'mt',mat:{shader:SKYBOX_SHADER_ID,environment:{assetId:'tex',mapping:'cross-horizontal'}}})
  const project={assets:[texture],materials:[material],objects:[{id:'sky',type:'skyMap',materialId:'mt'}]}
  const snapshot=captureHostEnvironment({host:{project},nodes:new Map([['sky',{visible:true,parent:null}]])})
  assert.equal(snapshot.skyMap.assetId,'tex');assert.equal(snapshot.skyMap.mapping,'cross-horizontal');assert.equal(textureEnvironmentMapping(texture),'')
  assert.equal(normalizeMaterial(JSON.parse(JSON.stringify(material))).mat.environment.mapping,'cross-horizontal')
  assert.equal(isSkyboxTexture({kind:'texture',name:'test.svg'}),false)
 })

test('Visual cubemap layout retains source face size and compensates native image X orientation',()=>{
  const layout=environmentLayout(2048,1536,'cross-horizontal')
  assert.equal(layout.faceSize,512);assert.equal(layout.size,64)
  assert.deepEqual(visualCubeFaces(layout),[[0,1],[2,1],[1,0],[1,2],[1,1],[3,1]].map(([x,y])=>({x,y,flipX:true,flipY:false})))
  assert.deepEqual(visualCubeFaces(environmentLayout(1536,2048,'cross-vertical')).at(-1),{x:1,y:3,flipX:false,flipY:true})
})

// Doble de Canvas exclusivamente en la frontera de salida; el muestreo real de Radiance se comprueba en Electron.
function previewCanvas() {
  let pixels, dimensions
  const canvas={width:0,height:0,getContext(){return {createImageData(width,height){return {data:new Uint8ClampedArray(width*height*4)}},putImageData(image){pixels=image.data}}},toDataURL(){dimensions=[this.width,this.height];return 'encoded-preview'}}
  return {owner:{createElement:()=>canvas},read:()=>({pixels,dimensions,released:canvas.width===0&&canvas.height===0})}
}
test('Environment sphere uses the full square and transparent perimeter, not a masked panorama',()=>{
  const target=previewCanvas(),cube={size:1},directions=[]
  const api={sampleCube(input,dir){assert.equal(input,cube);directions.push(dir);return [Math.max(0,dir[0]),Math.max(0,dir[1]),dir[2]]}}
  assert.equal(environmentPreviewUrl(cube,api,'sphere',target.owner),'encoded-preview')
  const {pixels,dimensions,released}=target.read();assert.deepEqual(dimensions,[96,96]);assert.equal(released,true)
  const at=(x,y)=>Array.from(pixels.slice((y*96+x)*4,(y*96+x)*4+4))
  for(let i=0;i<96;i++)for(const [x,y] of [[0,i],[95,i],[i,0],[i,95]])assert.equal(at(x,y)[3],0)
  for(const [x,y] of [[48,6],[48,89],[6,48],[89,48],[48,48]])assert.ok(at(x,y)[3]>128)
  assert.ok(at(48,48)[2]>at(48,48)[0]);assert.ok(at(48,12)[1]>at(48,83)[1]);assert.ok(at(83,48)[0]>at(12,48)[0])
  assert.ok(directions.every(d=>Math.abs(Math.hypot(...d)-1)<1e-9))
})
test('The full panorama retains its 2:1 aspect ratio and all directions',()=>{
  const target=previewCanvas(),directions=[]
  environmentPreviewUrl({}, {sampleCube(_,dir){directions.push(dir);return [1,.5,0]}}, 'panorama',target.owner)
  const {dimensions,pixels,released}=target.read();assert.deepEqual(dimensions,[256,128]);assert.equal(released,true)
  assert.equal(directions.length,256*128);assert.ok(directions.some(d=>d[0]>.99)&&directions.some(d=>d[0]<-.99));assert.ok(pixels.every((v,i)=>i%4!==3||v===255))
})
test('Invalid projection and failed sampling reject without retaining the canvas',()=>{
  const target=previewCanvas()
  assert.throws(()=>environmentPreviewUrl({}, {}, 'invalid',target.owner),/projection/)
  assert.throws(()=>environmentPreviewUrl({}, {sampleCube(){throw Error('sample failed')}},'sphere',target.owner),/sample failed/)
  assert.equal(target.read().released,true)
})
