import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { SceneRegistry, LightRegistry, LightmassController, RadianceWorkerClient, bakeSettings, bakePresets, CenturyRadiance } from '../dist/index.js';
import { computeBake } from '../dist/lightmass/Transport.js';

const matrix=(x=0,y=0,z=0,sx=1,sy=1,sz=1)=>[sx,0,0,0,0,sy,0,0,0,0,sz,0,x,y,z,1];
const mat=(color=[1,1,1],emissive=[0,0,0],metalness=0)=>({color,emissive,metalness,roughness:1});
const light=(id='sun',mobility='Static',overrides={})=>({id,kind:'Directional',mobility,color:[1,1,1],intensity:2,position:[0,0,5],direction:[0,0,-1],range:10,innerAngle:.2,outerAngle:.6,enabled:true,castShadow:true,shadowExtent:10,shadowBias:0,shadowNormalBias:0,priority:0,...overrides});
function plane(scene,id,z=0,m='white',mobility='Static',x=0,size=1,flip=false){
  scene.setPrimitive({id,geometryId:flip?'down':'up',materialId:m,mobility,transform:matrix(x,0,z,size,size,1)});
}
function setup(){const scene=new SceneRegistry(),lights=new LightRegistry();const positions=[-1,-1,0,1,-1,0,1,1,0,-1,1,0];scene.setGeometry('up',{positions,indices:[0,1,2,0,2,3]});scene.setGeometry('down',{positions,indices:[2,1,0,3,2,0]});scene.setMaterial('white',mat());plane(scene,'floor');return {scene,lights};}
const settings=(o={})=>bakeSettings('Preview',{samples:64,rays:16,bounces:1,...o});
function request(scene,lights,s){return {scene:scene.createStaticSnapshot(),lights:lights.list(),lightRevision:lights.getBakeRevision(),settings:s};}
const run=(scene,lights,s=settings())=>computeBake(request(scene,lights,s),{signal:new AbortController().signal,progress:()=>{},yieldControl:()=>Promise.resolve()});
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const energy=s=>s.indirect.reduce((a,b)=>a+b,0);
class NodeEndpoint extends EventTarget {
  constructor(){super();this.worker=new Worker(new URL('../dist/workers/RadianceNodeWorker.js',import.meta.url));this.worker.on('message',data=>this.dispatchEvent(new MessageEvent('message',{data})));this.worker.on('error',error=>{const e=new Event('error');Object.defineProperty(e,'message',{value:error.message});this.dispatchEvent(e);});}
  postMessage(message,transfer=[]){this.worker.postMessage(message,transfer);}
  terminate(){void this.worker.terminate();}
}
function workerController(t,scene,lights){const client=new RadianceWorkerClient(new NodeEndpoint());const controller=new LightmassController(scene,lights,(r,o)=>client.bakeLighting(r,o));t.after(()=>{controller.dispose();client.dispose();});return {controller,client};}

test('presets and bounds validate explicit finite work budgets',()=>{
  assert.deepEqual(bakePresets.Production,{rays:256,bounces:4});assert.equal(bakeSettings().samples,256);
  for(const o of [{samples:0},{rays:257},{bounces:9},{maxRays:1},{importance:[1,0,0,0,1,1]},{seed:NaN}])assert.throws(()=>settings(o),{code:'INVALID_ARGUMENT'});
});
test('dark scene has no artificial direct or indirect energy',async()=>{
  const {scene,lights}=setup(),r=await run(scene,lights);
  assert.equal(r.samples.length,64);assert.ok(r.samples.every(s=>[...s.direct,...s.indirect,...s.emission].every(v=>v===0)));assert.equal(r.stats.trajectories,1024);
});
test('Static direct irradiance equals analytic directional cosine; Stationary and Movable excluded from baked direct',async()=>{
  const {scene,lights}=setup();lights.set(light());lights.set(light('stationary','Stationary',{intensity:8}));lights.set(light('movable','Movable',{intensity:16}));
  const r=await run(scene,lights,settings({bounces:0}));for(const s of r.samples){assert.deepEqual(s.direct,[2,2,2]);assert.deepEqual(s.indirect,[0,0,0]);}
  assert.equal(r.stats.trajectories,0);assert.equal(r.stats.lightTests,64);
});
test('point source matches inverse-square attenuation with cosine and smooth cutoff',async()=>{
  const {scene,lights}=setup();lights.set(light('point','Static',{kind:'Point',position:[0,0,2],intensity:4,range:10,castShadow:false}));
  const r=await run(scene,lights,settings({bounces:0}));for(const s of r.samples){const d=Math.hypot(s.point[0],s.point[1],2);near(s.direct[0],4*(1-(d/10)**4)**2/d**2*2/d);}
});
test('static occluder blocks direct transport, movable occluder is excluded',async()=>{
  const {scene,lights}=setup();lights.set(light());plane(scene,'ceiling',1,'white','Movable',0,2);
  const a=await run(scene,lights,settings({bounces:0}));assert.ok(a.samples.every(s=>s.primitiveId==='floor'&&s.direct[0]===2));
  plane(scene,'ceiling',1,'white','Static',0,2);const b=await run(scene,lights,settings({samples:256,bounces:0}));const floor=b.samples.filter(s=>s.primitiveId==='floor');assert.ok(floor.length>0&&floor.every(s=>s.direct[0]===0));assert.ok(b.stats.occluded>0);
});
test('emitting plane transfers real chromatic irradiance; zero bounce and black scene do not',async()=>{
  const {scene,lights}=setup();scene.setMaterial('red',mat([1,0,0],[2,0,0]));plane(scene,'emitter',.4,'red','Static',0,1,true);
  const r=await run(scene,lights,settings({samples:128,rays:64}));const floor=r.samples.filter(s=>s.primitiveId==='floor');assert.ok(floor.length>0&&floor.some(s=>s.indirect[0]>1));assert.ok(floor.every(s=>s.indirect[1]===0&&s.indirect[2]===0&&s.indirect[0]<=2*Math.PI+1e-9));
  const z=await run(scene,lights,settings({samples:128,rays:64,bounces:0}));assert.ok(z.samples.every(s=>energy(s)===0));
});
test('stationary source contributes at diffuse bounces and metallic surface contributes no diffuse reflection',async()=>{
  const {scene,lights}=setup();scene.setMaterial('red',mat([1,0,0]));plane(scene,'ceiling',.5,'red','Static',0,1,true);
  lights.set(light('stationary','Stationary',{direction:[0,0,1],castShadow:false}));
  const s=settings({samples:128,rays:32});const a=await run(scene,lights,s);assert.ok(a.samples.every(x=>x.direct[0]===0));const floor=a.samples.filter(x=>x.primitiveId==='floor');assert.ok(floor.some(x=>x.indirect[0]>0));assert.ok(floor.every(x=>x.indirect[1]===0));
  scene.setMaterial('red',mat([1,0,0],[0,0,0],1));const b=await run(scene,lights,s);assert.ok(b.samples.every(x=>energy(x)===0));
});
test('multi-bounce uses bounded paths, identical sample locations and nonnegative added energy',async()=>{
  const {scene,lights}=setup();scene.setMaterial('emitter',mat([.5,.5,.5],[1,1,1]));plane(scene,'ceiling',.2,'emitter','Static',0,1,true);scene.setMaterial('white',mat([.5,.5,.5]));
  const a=await run(scene,lights,settings({rays:32,bounces:1})),b=await run(scene,lights,settings({rays:32,bounces:3}));
  assert.equal(a.stats.trajectories,b.stats.trajectories);assert.ok(b.stats.rays>=a.stats.rays);let increased=false;
  for(let i=0;i<a.samples.length;i++){assert.deepEqual(a.samples[i].point,b.samples[i].point);assert.ok(energy(b.samples[i])+1e-9>=energy(a.samples[i]));if(energy(b.samples[i])>energy(a.samples[i])+1e-6)increased=true;assert.ok(b.samples[i].indirect.every(v=>v<=Math.PI*(1+.5+.25)+1e-9));}assert.ok(increased);
});
test('importance prioritizes equal-area triangles without removing outside transport geometry',async()=>{
  const {scene,lights}=setup();plane(scene,'other',0,'white','Static',10);const base=await run(scene,lights,settings({samples:512,bounces:0}));const weighted=await run(scene,lights,settings({samples:512,bounces:0,importance:[-2,-2,-1,2,2,1],importanceWeight:4}));
  const count=r=>r.samples.filter(s=>s.primitiveId==='floor').length;assert.ok(count(weighted)>count(base)+80);assert.equal(weighted.stats.surfaceTriangles,4);assert.equal(weighted.stats.importanceSamples,count(weighted));assert.ok(count(weighted)<512);
});
test('snapshot reuses existing BLAS packet; mirror normal uses inverse transpose and source remains isolated',()=>{
  const {scene}=setup();plane(scene,'mirror',0,'white','Static',5,-2);plane(scene,'movable',1,'white','Movable');const before=scene.diagnostics();const snapshot=scene.createStaticSnapshot();assert.equal(snapshot.geometries.length,1);assert.equal(snapshot.primitives.length,2);assert.deepEqual(scene.getWorldTriangle('mirror',0).normal,[0,0,1]);
  const copy=SceneRegistry.fromStaticSnapshot(snapshot);scene.updateTransform('floor',matrix(100));assert.ok(copy.raycast([0,0,1],[0,0,-1]));assert.equal(scene.diagnostics().blasBuilds,before.blasBuilds);assert.equal(copy.diagnostics().primitives,2);copy.dispose();
});
test('real Worker publishes valid HDR result, movable edit leaves it valid, static edit marks stale without auto bake',async t=>{
  const {scene,lights}=setup();plane(scene,'door',1,'white','Movable');lights.set(light());const {controller,client}=workerController(t,scene,lights);const progress=[];
  const r=await controller.build(settings({samples:16}),{onProgress:f=>progress.push(f)});assert.equal(controller.diagnostics().valid,true);assert.equal(controller.diagnostics().published,1);assert.equal(client.getDiagnostics().completed,1);assert.ok(progress.every((v,i)=>i===0||v>=progress[i-1]));
  r.samples[0].direct[0]=999;assert.equal(controller.getResult().samples[0].direct[0],2);scene.updateTransform('door',matrix(0,0,2));assert.equal(controller.diagnostics().valid,true);lights.set(light('dynamic','Movable'));assert.equal(controller.diagnostics().valid,true);
  scene.updateTransform('floor',matrix(1));assert.equal(controller.diagnostics().valid,false);assert.equal(controller.diagnostics().builds,1);assert.equal(controller.getPreviewSamples(4).length,4);
});
test('real Worker cancellation and stale revision preserve last published result',async t=>{
  const {scene,lights}=setup();lights.set(light());const {controller}=workerController(t,scene,lights);const original=await controller.build(settings({samples:8}));const abort=new AbortController();
  await assert.rejects(controller.build(settings({samples:128,rays:64}),{signal:abort.signal,onProgress:f=>{if(f>=.05)abort.abort();}}),{code:'WORKER_CANCELLED'});assert.equal(controller.diagnostics().state,'cancelled');assert.deepEqual(controller.getResult(),original);
  await assert.rejects(controller.build(settings({samples:16}),{onProgress:f=>{if(f>=.05)lights.set(light('sun','Static',{intensity:3}));}}),/stale/);assert.deepEqual(controller.getResult(),original);assert.equal(controller.diagnostics().valid,false);assert.equal(controller.diagnostics().published,1);
});
test('ray budget exhaustion and corrupt response never publish partial results',async t=>{
  const {scene,lights}=setup();lights.set(light());const {controller}=workerController(t,scene,lights);await controller.build(settings({samples:8}));
  await assert.rejects(controller.build(settings({samples:8,rays:1,bounces:1,maxRays:8})),/budget exceeded/);assert.equal(controller.diagnostics().published,1);
  const bad=new LightmassController(scene,lights,async()=>({buffer:new TextEncoder().encode('{}').buffer,bytes:2,checksum:0}));await assert.rejects(bad.build(settings({samples:8})));assert.equal(bad.getResult(),null);bad.dispose();
});
test('reset cancels pending Worker and prevents old publication; module lifecycle owns Lightmass',async t=>{
  const {scene,lights}=setup();lights.set(light());const {controller}=workerController(t,scene,lights);const p=controller.build(settings({samples:128,rays:64}));controller.reset();await assert.rejects(p);assert.equal(controller.getResult(),null);assert.equal(controller.diagnostics().state,'idle');
  const backend={name:'fake',initialize:()=>({}),reset(){},dispose(){},contextLost(){},getDiagnostics(){return {};}};const radiance=new CenturyRadiance(backend);await radiance.initialize();await radiance.reset();assert.equal(radiance.lightmass.diagnostics().state,'idle');radiance.dispose();assert.throws(()=>radiance.lightmass.diagnostics(),{code:'INVALID_STATE'});
});


test('real worker preserves inverse-linear unbounded authored light in baked direct transport',async t=>{
  const {scene,lights}=setup();lights.set(light('point','Static',{kind:'Point',position:[0,0,2],intensity:4,decay:1,range:0,shadowFar:1,castShadow:false}));
  const {controller}=workerController(t,scene,lights);const r=await controller.build(settings({samples:16,bounces:0}));
  for(const sample of r.samples){const d=Math.hypot(sample.point[0],sample.point[1],2);near(sample.direct[0],8/(d*d));}
  assert.equal(controller.diagnostics().valid,true);
});
