// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Verifica la configuración de importación y su resolución según el consumidor de textura.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizeTextureImport, textureSampling, textureImportKey, importedTextureLayout, transformTexturePixels} from '../engine/runtime/render/texture-import.js'
test('Default metadata preserves consumer sampling policy',()=>{
  const policy={srgb:false,wrap:'clamp',anisotropy:2,filter:'point',mipmaps:false}
  assert.deepEqual(textureSampling({},policy),policy)
})
test('Normal maps force linear interpretation',()=>{
  const textureImport=normalizeTextureImport({type:'normal',colorSpace:'srgb'})
  assert.equal(textureImport.colorSpace,'linear')
  assert.equal(textureSampling({textureImport}).srgb,false)
})
test('Explicit texture sampling settings survive serialization',()=>{
  const textureImport=normalizeTextureImport({wrap:'mirror',filter:'point',mipmaps:'disabled',anisotropy:4,colorSpace:'linear'})
  const asset=JSON.parse(JSON.stringify({textureImport}))
  assert.deepEqual(textureSampling(asset),{srgb:false,wrap:'mirror',filter:'point',mipmaps:false,anisotropy:4})
  assert.equal(textureImportKey(asset),textureImportKey({textureImport}))
})
test('Color setting cannot convert data consumers to sRGB',()=>{
  assert.equal(textureSampling({textureImport:{colorSpace:'srgb'}},{srgb:false}).srgb,false)
})
test('Unsupported import types and invalid sampling values are rejected',()=>{
  for(const raw of [{type:'unknown'},{filter:'invalid'},{anisotropy:17},{anisotropy:-1},{anisotropy:1.5},null]) assert.throws(()=>normalizeTextureImport(raw))
})

test('Sprite region is cropped and resized without changing the original dimensions',()=>{
  const raw={type:'sprite',region:[.25,.25,.5,.5],pivot:[.2,.8],pixelsPerUnit:64,maxSize:32}
  assert.deepEqual(importedTextureLayout(128,64,raw),{left:32,top:16,sourceWidth:64,sourceHeight:32,width:32,height:16})
  const copy=normalizeTextureImport(raw);copy.region[0]=0;copy.pivot[0]=0
  assert.equal(raw.region[0],.25);assert.equal(raw.pivot[0],.2)
  assert.throws(()=>normalizeTextureImport({...raw,region:[.8,0,.5,1]}))
})
test('Single Channel preserves the selected source channel in every RGB component for native data maps',()=>{
  const src=new Uint8Array([20,40,80,160,30,60,90,120])
  for(const [channel,v,w] of [['red',20,30],['green',40,60],['blue',80,90],['alpha',160,120]]){
    const raw={type:'single-channel',channel,colorSpace:'srgb'}
    assert.equal(normalizeTextureImport(raw).colorSpace,'linear')
    assert.deepEqual([...transformTexturePixels(src,2,1,raw)],[v,v,v,255,w,w,w,255])
  }
  assert.deepEqual([...src],[20,40,80,160,30,60,90,120])
})
test('Alpha sources and transparent edge colors affect imported pixels without mutating source',()=>{
  const src=new Uint8Array([100,100,100,255,0,0,0,0])
  assert.deepEqual([...transformTexturePixels(src,2,1,{alphaSource:'none'})],[100,100,100,255,0,0,0,255])
  assert.deepEqual([...transformTexturePixels(src,2,1,{alphaSource:'grayscale'})],[100,100,100,100,0,0,0,0])
  assert.deepEqual([...transformTexturePixels(src,2,1,{alphaIsTransparency:true})],[100,100,100,255,100,100,100,0])
  assert.deepEqual([...src],[100,100,100,255,0,0,0,0])
})
test('Max Size preserves aspect ratio, does not enlarge, and rejects unsupported limits',()=>{
  assert.deepEqual(importedTextureLayout(2048,1024,{maxSize:512}),{left:0,top:0,sourceWidth:2048,sourceHeight:1024,width:512,height:256})
  assert.equal(importedTextureLayout(16,8,{maxSize:32}).width,16)
  assert.throws(()=>normalizeTextureImport({maxSize:17}))
  assert.throws(()=>normalizeTextureImport({format:'bc7'}))
})

test('Multiple keeps the atlas whole, with stable independent regions and source-space layout', async()=>{
  const {spriteImportRegion}=await import('../engine/runtime/render/texture-import.js')
  const raw={type:'sprite',spriteMode:'multiple',maxSize:64,pixelsPerUnit:32,regions:[{id:'a',name:'Left',region:[0,0,.25,1],pivot:[0,1]},{id:'b',name:'Right',region:[.5,0,.5,.5],pivot:[.75,.25]}]}
  const settings=normalizeTextureImport(raw)
  assert.deepEqual(settings,normalizeTextureImport(JSON.parse(JSON.stringify(settings))))
  const atlas=importedTextureLayout(256,128,settings)
  assert.deepEqual(atlas,{left:0,top:0,sourceWidth:256,sourceHeight:128,width:64,height:32})
  assert.deepEqual(spriteImportRegion(settings,atlas,'a'),{uv:[0,0,.25,1],sourceWidth:64,sourceHeight:128,width:16,height:32,pivot:[0,1],pixelsPerUnit:32})
  assert.deepEqual(spriteImportRegion(settings,atlas,'b').uv,[.5,0,.5,.5])
  settings.regions.reverse();settings.regions[0].name='Renamed'
  assert.deepEqual(spriteImportRegion(settings,atlas,'a').uv,[0,0,.25,1]);assert.equal(spriteImportRegion(settings,atlas,'missing'),null)
  assert.deepEqual(spriteImportRegion(settings,atlas).uv,[0,0,1,1])
  assert.throws(()=>normalizeTextureImport({...raw,regions:[raw.regions[0],raw.regions[0]]}),/identity/)
  assert.throws(()=>normalizeTextureImport({...raw,regions:[{...raw.regions[0],region:[.9,0,.2,1]}]}),/region/)
  assert.throws(()=>normalizeTextureImport({...raw,regions:[]}),/regions/)
  assert.equal(raw.regions[0].name,'Left')
})
test('Single continues using the cropped layout without applying the rectangle twice',async()=>{
  const {spriteImportRegion}=await import('../engine/runtime/render/texture-import.js')
  const s=normalizeTextureImport({type:'sprite',region:[.25,.25,.5,.5],pixelsPerUnit:20,maxSize:32})
  const l=importedTextureLayout(160,80,s),r=spriteImportRegion(s,l)
  assert.equal(r.sourceWidth,80);assert.equal(r.sourceHeight,40);assert.equal(r.width,32);assert.deepEqual(r.uv,[0,0,1,1]);assert.equal(spriteImportRegion(s,l,'a'),null)
  assert.equal(spriteImportRegion({type:'default'},l),undefined)
})
