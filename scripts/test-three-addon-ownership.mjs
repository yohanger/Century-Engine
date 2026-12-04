// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Comprueba el aislamiento de Lensflare y la captura nativa de los controles sobre las fuentes verificadas de Three.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { patchAddonSource } from './prepare-three-context-ownership.mjs'
import { SceneResources } from '../engine/runtime/scene/resources.js'
const root=fileURLToPath(new URL('..',import.meta.url)), audit=process.env.CE_THREE_AUDIT_SOURCE_DIR
const paths={orbit:'examples/jsm/controls/OrbitControls.js', transform:'examples/jsm/controls/TransformControls.js', flare:'examples/jsm/objects/Lensflare.js'}
const source=key=>readFileSync(audit?join(audit,paths[key].split('/').at(-1)):join(root,'node_modules/three',paths[key]),'utf8')
const original=Object.fromEntries(Object.keys(paths).map(k=>[k,source(k)]))
const patched=Object.fromEntries(Object.keys(paths).map(k=>[k,patchAddonSource(paths[k],original[k])]))

test('Las tres fuentes exactas son verificables e idempotentes; se rechaza contenido diferente',()=>{
 for(const k of Object.keys(paths)){
  assert.equal(patchAddonSource(paths[k],patched[k]),patched[k])
  assert.throws(()=>patchAddonSource(paths[k],patched[k]+'\n// unexpected content'),/fuente auditada|ancla incompatible/)
 }
})

// Se ejecuta el constructor y el renderizador de Lensflare recibidos; se simulan las primitivas y la API GL.
class Resource {
 constructor(){this.releases=0;this.listeners=new Set()}
 addEventListener(name,fn){this.listeners.add(fn)}
 removeEventListener(name,fn){this.listeners.delete(fn)}
 dispose(){this.releases++;for(const fn of [...this.listeners])fn({target:this})}
}
class Geometry extends Resource {
 setIndex(i){this.index=i}
 setAttribute(k,v){(this.attributes??={})[k]=v}
 clone(){const g=new Geometry();g.index=structuredClone(this.index);g.attributes=structuredClone(this.attributes);return g}
}
class Material extends Resource {constructor(options){super();Object.assign(this,options)}}
class Mesh {constructor(g,m){this.geometry=g;this.material=m;this.children=[]}}
class Vector {constructor(x=0,y=0,z=0,w=0){Object.assign(this,{x,y,z,w})}set(x,y){this.x=x;this.y=y;return this}setFromMatrixPosition(){return this}applyMatrix4(){return this}copy(v){Object.assign(this,v);return this}}
class Box2 {constructor(){this.min=new Vector();this.max=new Vector()}containsPoint(){return true}}
class Buffer {constructor(array,stride){Object.assign(this,{array,stride})}}
class Attribute {constructor(data,size,offset){Object.assign(this,{data,size,offset})}}
function lensflare(text){
 const imports={AdditiveBlending:1,Box2,BufferGeometry:Geometry,Color:Vector,FramebufferTexture:Resource,InterleavedBuffer:Buffer,InterleavedBufferAttribute:Attribute,Mesh,MeshBasicMaterial:Material,RawShaderMaterial:Material,UnsignedByteType:1,Vector2:Vector,Vector3:Vector,Vector4:Vector}
 return new Function(...Object.keys(imports),text.replace(/^import\s*\{[\s\S]*?\}\s*from\s*'three';/,'').replace(/^export \{.*\};$/m,'')+'\nreturn {Lensflare,LensflareElement} ')(...Object.values(imports))
}
test('Lensflare original infringe propiedad entre mundos; la versión corregida mantiene instancias independientes',()=>{
 const {Lensflare:Before}=lensflare(original.flare)
 const raw=new Before(),raw2=new Before(),a=new SceneResources(),b=new SceneResources()
 if(original.flare.includes('super( Lensflare.Geometry, new MeshBasicMaterial')){
  assert.equal(raw.geometry,raw2.geometry);a.captureNode(raw);assert.throws(()=>b.captureNode(raw2),/otro contexto de escena/)
 }else{assert.notEqual(raw.geometry,raw2.geometry);a.captureNode(raw);b.captureNode(raw2)}
 a.close();b.close()
 const {Lensflare,LensflareElement}=lensflare(patched.flare),one=new Lensflare(),two=new Lensflare(),editor=new SceneResources('EditorWorld'),play=new SceneResources('PlayWorld')
 editor.captureNode(one);play.captureNode(two)
 assert.notEqual(one.geometry,two.geometry);assert.notEqual(one.geometry,Lensflare.Geometry);assert.notEqual(one.geometry.attributes.position.data.array,two.geometry.attributes.position.data.array)
 const texture=new Resource();one.addElement(new LensflareElement(texture));one.addElement(new LensflareElement(texture))
 const rendered=[];const renderer={getCurrentViewport(v){v.w=100;v.z=100},getRenderTarget(){return null},copyFramebufferToTexture(){},renderBufferDirect(c,s,g){rendered.push(g)}}
 one.onBeforeRender(renderer,null,{});assert.equal(rendered.length,4);assert.ok(rendered.every(g=>g===one.geometry))
 one.dispose();editor.close();assert.equal(one.geometry.releases,1);assert.equal(one.material.releases,1);assert.equal(texture.releases,1);assert.equal(two.geometry.releases,0)
 two.dispose();play.close();assert.equal(two.geometry.releases,1);assert.equal(Lensflare.Geometry.releases,0)
})
function handlers(key,text){
 const start=text.indexOf('function onPointerDown( event )'), end=text.indexOf(key==='orbit'?'function onMouseDown( event )':'function intersectObjectWithRay(',start)
 assert.ok(start>=0&&end>start)
 return new Function('MOUSE','_STATE','_endEvent',text.slice(start,end)+'\nreturn {down:onPointerDown,move:onPointerMove,up:onPointerUp}')({ROTATE:0,DOLLY:1,PAN:2},{NONE:-1},{type:'end'})
}
function control(key,{axis='X',lock=false,error=null,connected=true}={}){
 const captured=new Set(),calls=[],listeners=new Set(),doc={pointerLockElement:lock?{}:null,addEventListener(n){listeners.add(n)},removeEventListener(n){listeners.delete(n)}}
 const dom={ownerDocument:doc,isConnected:connected,style:{},setPointerCapture(id){calls.push('capture');if(error)throw error;captured.add(id)},hasPointerCapture:id=>captured.has(id),releasePointerCapture(id){calls.push('release');assert.ok(captured.delete(id))},addEventListener(n){listeners.add(n)},removeEventListener(n){listeners.delete(n)}}
 const c={enabled:true,enableRotate:true,enablePan:true,enableZoom:true,domElement:dom,object:{},axis,dragging:false,_activePointerId:null,_pointers:[],_pointerPositions:{},mouseButtons:{LEFT:-1,MIDDLE:0,RIGHT:-1},_cursorStyle:'auto',_getPointer:e=>e,pointerHover(){calls.push('hover')},pointerDown(){calls.push('down');this.dragging=true},pointerMove(){calls.push('move')},pointerUp(){calls.push('up');this.dragging=false},reset(){calls.push('reset')},_isTrackingPointer(e){return this._pointers.includes(e.pointerId)},_addPointer(e){this._pointers.push(e.pointerId)},_removePointer(e){this._pointers=this._pointers.filter(id=>id!==e.pointerId)},_onMouseDown(){calls.push('down')},_onMouseMove(){calls.push('move')},dispatchEvent(){calls.push('end')}}
 const event=(button=key==='orbit'?1:0,id=7,type='pointerdown')=>({button,pointerType:'mouse',pointerId:id,type})
 const h=handlers(key,patched[key]);return {c,calls,captured,listeners,doc,event,down:(e=event())=>h.down.call(c,e),move:(e=event())=>h.move.call(c,e),up:(e=event())=>h.up.call(c,e)}
}
for(const key of ['orbit','transform']){
 test(`${key}: no captura sin gesto válido, durante lock ni con canvas separado`,()=>{
  for(const opts of [{lock:true},{connected:false}]){const f=control(key,opts);f.down();assert.equal(f.calls.includes('capture'),false)}
  const f=control(key);f.down(f.event(key==='orbit'?0:2));assert.equal(f.calls.includes('capture'),false)
  if(key==='orbit'){const disabled=control(key);disabled.c.enableRotate=false;disabled.down();assert.equal(disabled.calls.includes('capture'),false)}
  if(key==='transform'){const miss=control(key,{axis:null});miss.down();assert.equal(miss.calls.includes('capture'),false);miss.c.object=undefined;miss.down();assert.equal(miss.calls.includes('capture'),false)}
 })
 test(`${key}: un rechazo DOM esperado no abre gesto; un error inesperado se propaga`,t=>{
  const logs=[];t.mock.method(console,'info',(...args)=>logs.push(args));const f=control(key,{error:new DOMException('inactive','InvalidStateError')});f.down();assert.equal(f.calls.includes('down'),false);assert.equal(f.listeners.size,0);assert.equal(logs.length,1)
  const bad=control(key,{error:Error('unexpected')});assert.throws(()=>bad.down(),/unexpected/)
 })
 test(`${key}: captura y liberación de puntero correcto; otros punteros no modifican gesto`,()=>{
  const f=control(key);f.down();assert.ok(f.captured.has(7));assert.ok(f.calls.includes('down'));f.move(f.event(0,8));assert.equal(f.calls.includes('move'),false);f.up(f.event(0,8));assert.ok(f.captured.has(7));f.move();assert.ok(f.calls.includes('move'));f.c.enabled=false;f.up();assert.equal(f.captured.size,0);assert.equal(f.listeners.size,0)
 })
}
test('TransformControls cancela la transformación y retira listener de movimiento',()=>{const f=control('transform');f.down();f.up(f.event(0,7,'pointercancel'));assert.deepEqual(f.calls.slice(-3),['release','reset','up']);assert.equal(f.c.dragging,false);assert.equal(f.listeners.size,0)})
