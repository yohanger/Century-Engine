import assert from 'node:assert/strict';
import test from 'node:test';
import { Worker } from 'node:worker_threads';
import { SceneRegistry, RadianceWorkerClient, CenturyRadiance } from '../dist/index.js';

const positions = [-1,-1,0, 1,-1,0, 1,1,0, -1,1,0];
const indices = [0,1,2,0,2,3];
const material = { color:[0.7,0.5,0.2], roughness:0.6, metalness:0.1 };
const matrix = (x=0,y=0,z=0,sx=1,sy=1,sz=1,angle=0) => {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [c*sx,s*sx,0,0,-s*sy,c*sy,0,0,0,0,sz,0,x,y,z,1];
};
const descriptor = (id,transform=matrix(),mobility='Static',geometryId='g',materialId='m') => ({id,geometryId,materialId,transform,mobility});
const create = () => {const scene=new SceneRegistry();scene.setGeometry('g',{positions,indices});scene.setMaterial('m',material);return scene;};
const close = (a,b,epsilon=1e-9) => assert.ok(Math.abs(a-b)<=epsilon,`${a} != ${b}`);

class NodeEndpoint extends EventTarget {
  constructor() {
    super();this.worker=new Worker(new URL('../dist/workers/RadianceNodeWorker.js',import.meta.url));
    this.worker.on('message',data=>this.dispatchEvent(new MessageEvent('message',{data})));
    this.worker.on('error',error=>{const event=new Event('error');Object.defineProperty(event,'message',{value:error.message});this.dispatchEvent(event);});
  }
  postMessage(message,transfer=[]) {this.worker.postMessage(message,transfer);}
  terminate() {void this.worker.terminate();}
}
function withWorker(t) { const client=new RadianceWorkerClient(new NodeEndpoint());t.after(()=>client.dispose());return {client,scene:new SceneRegistry((packet,options)=>client.buildGeometry(packet,options))}; }

// An independent world-space plane/edge intersection, rather than the local-space BVH ray algorithm.
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function world(m,p){return [0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]);}
function exhaustive(descriptors,origin,direction,max=100){
  const len=Math.hypot(...direction),d=direction.map(v=>v/len);let best=null;
  for(const p of descriptors)for(let t=0;t<indices.length/3;t++){
    const [a,b,c]=indices.slice(t*3,t*3+3).map(index=>world(p.transform,positions.slice(index*3,index*3+3)));
    const n=cross(minus(b,a),minus(c,a)),denom=dot(n,d);if(Math.abs(denom)<1e-13)continue;
    const dist=dot(n,minus(a,origin))/denom;if(dist<0||dist>max)continue;
    const point=origin.map((v,i)=>v+d[i]*dist);
    if([[a,b],[b,c],[c,a]].some(([u,v])=>dot(cross(minus(v,u),minus(point,u)),n)<-1e-10))continue;
    if(!best||dist<best.distance-1e-10||(Math.abs(dist-best.distance)<1e-10&&(p.id<best.id||(p.id===best.id&&t<best.triangle))))best={id:p.id,distance:dist,triangle:t};
  }return best;
}

test('shared geometry creates one BLAS, immutable consumer copies and separate instances',()=>{
  const scene=create(),source=Float32Array.from(positions);scene.setGeometry('shared',{positions:source,indices});source.fill(999);
  scene.setPrimitive(descriptor('a',matrix(), 'Static','shared'));scene.setPrimitive(descriptor('b',matrix(4), 'Movable','shared'));
  const d=scene.diagnostics();assert.equal(d.geometries,2);assert.equal(d.blasBuilds,2);assert.equal(d.uniqueTriangles,4);assert.equal(d.instanceTriangles,4);assert.equal(d.primitives,2);
  const copy=scene.getGeometry('shared');copy.positions.fill(123);assert.equal(scene.getGeometry('shared').positions[0],-1);
  const p=scene.getPrimitive('b');p.transform[12]=999;assert.equal(scene.getPrimitive('b').transform[12],4);
  const mat=scene.getMaterial('m');mat.color[0]=99;assert.equal(scene.getMaterial('m').color[0],0.7);
  assert.equal(scene.raycast([4,0,5],[0,0,-1]).primitiveId,'b');
});

test('ray query matches independent exhaustive world-space intersections across 400 deterministic rays',()=>{
  const scene=create(),ds=[];for(let i=0;i<36;i++){const p=descriptor(`p${String(i).padStart(2,'0')}`,matrix((i%6)*3-7.5,Math.floor(i/6)*3-7.5,(i%3)-1,i%2?-1.15:0.7,1.2,1.6,i*.23));ds.push(p);scene.setPrimitive(p);}
  let seed=1234;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<400;i++){const origin=[random()*20-10,random()*20-10,8],direction=[random()*.4-.2,random()*.4-.2,-1],a=scene.raycast(origin,direction,20),b=exhaustive(ds,origin,direction,20);assert.equal(a?.primitiveId,b?.id,`ray ${i}`);if(a&&b)close(a.distance,b.distance,1e-8);}
});

test('negative and nonuniform scale, rotation around Y, world distance, parallel ray and max distance',()=>{
  const scene=create();const m=[0,0,2,0,0,3,0,0,4,0,0,0,5,2,-1,1];scene.setPrimitive(descriptor('a',m));
  const h=scene.raycast([10,2,-1],[-2,0,0]);assert.equal(h.primitiveId,'a');close(h.distance,5);assert.deepEqual(h.point,[5,2,-1]);
  assert.equal(scene.raycast([10,2,-1],[-2,0,0],4.99),null);assert.equal(scene.raycast([10,2,-1],[0,1,0]),null);
  assert.equal(scene.raycast([5,2,-1],[1,0,0]).distance,0);
});

test('moving a primitive refits ancestors without rebuilding BLAS/TLAS or static revision',()=>{
  const scene=create();for(let i=0;i<128;i++)scene.setPrimitive(descriptor(`p${i}`,matrix(i*4),i===17?'Movable':'Static'));
  const initial=scene.diagnostics();scene.updateTransform('p17',matrix(1000));const d=scene.diagnostics();assert.equal(d.blasBuilds,initial.blasBuilds);assert.equal(d.tlasBuilds,initial.tlasBuilds);assert.equal(d.refits,1);assert.equal(d.refitNodes,8);assert.equal(d.staticRevision,initial.staticRevision);assert.equal(d.revision,initial.revision+1);
  assert.equal(scene.raycast([1000,0,8],[0,0,-1]).primitiveId,'p17');assert.equal(scene.raycast([68,0,8],[0,0,-1]),null);
  scene.updateTransform('p17',matrix(1000));assert.equal(scene.diagnostics().refits,1);
  for(let i=0;i<100;i++)scene.raycast([i,0,10],[0,0,-1]);assert.equal(scene.diagnostics().tlasBuilds,1);assert.equal(scene.diagnostics().blasBuilds,1);
});

test('bounds queries match exhaustive AABB tests and observe removal/reinsertion',()=>{
  const scene=create(),xs=Array.from({length:100},(_,i)=>i*2);for(let i=0;i<xs.length;i++)scene.setPrimitive(descriptor(`p${i}`,matrix(xs[i])));
  for(let k=0;k<100;k++){const a=k*2-.6,b=a+7;assert.deepEqual(scene.queryBounds([a,-.3,-.3,b,.3,.3]),xs.flatMap((x,i)=>x-1<=b&&x+1>=a?[`p${i}`]:[]).sort());}
  assert.equal(scene.removePrimitive('p1'),true);assert.equal(scene.removePrimitive('p1'),false);assert.deepEqual(scene.queryBounds([1.5,-.2,-.1,2.5,.2,.1]),[]);
  scene.setPrimitive(descriptor('new',matrix(2)));assert.deepEqual(scene.queryBounds([1.5,-.2,-.1,2.5,.2,.1]),['new']);
});

test('regions are lazy, subdivision occupied-only, bounded LRU and selective invalidation',()=>{
  const scene=new SceneRegistry(undefined,4,2);scene.setGeometry('g',{positions,indices});scene.setMaterial('m',material);scene.setPrimitive(descriptor('a',matrix(1,1,1),'Movable'));scene.setPrimitive(descriptor('b',matrix(21,1,1)));
  assert.equal(scene.diagnostics().regions,0);const a=scene.queryRegion([1,1,1]);assert.equal(a.microchunks.length,0);const sub=scene.queryRegion([1,1,1],true);assert.ok(sub.microchunks.length>0&&sub.microchunks.length<=8);assert.ok(sub.microchunks.every(x=>x.primitives.length));
  scene.queryRegion([21,1,1],true);assert.equal(scene.diagnostics().regions,2);scene.updateTransform('a',matrix(9,1,1));assert.equal(scene.diagnostics().regions,1);assert.equal(scene.debug().regions[0].key,'5,0,0');
  const empty=scene.queryRegion([-100,-100,-100],true);assert.equal(empty.key,'-25,-25,-25');assert.equal(empty.microchunks.length,0);assert.equal(empty.primitives.length,0);scene.queryRegion([9,1,1],true);assert.equal(scene.diagnostics().regions,2);
  assert.equal(scene.debug().regions.some(x=>x.key==='5,0,0'),false);
});

test('geometry edits replace only affected BLAS, material edits do not change spatial tree',()=>{
  const scene=create();scene.setGeometry('other',{positions,indices});scene.setPrimitive(descriptor('a'));scene.setPrimitive(descriptor('b',matrix(20),'Movable','other'));scene.diagnostics();const first=scene.diagnostics();
  scene.setMaterial('m',{...material,roughness:.2});let d=scene.diagnostics();assert.equal(d.refits,first.refits);assert.equal(d.blasBuilds,first.blasBuilds);assert.equal(d.staticRevision,first.staticRevision+1);
  scene.setGeometry('other',{positions:positions.map((x,i)=>i%3===2?x+3:x),indices});d=scene.diagnostics();assert.equal(d.blasBuilds,first.blasBuilds+1);assert.equal(d.tlasBuilds,first.tlasBuilds);assert.equal(d.staticRevision,first.staticRevision+1);close(scene.raycast([20,0,10],[0,0,-1]).distance,7);
  scene.setMaterial('n',material);const oldRefits=d.refits;scene.setPrimitive(descriptor('a',matrix(),'Static','g','n'));assert.equal(scene.diagnostics().refits,oldRefits);
});

test('invalid input is rejected atomically and references must be released before resources',()=>{
  const scene=create();scene.setPrimitive(descriptor('a'));const initial=scene.diagnostics();
  for(const bad of [{positions:[0,0,0]},{positions,indices:[0,1,999]},{positions:[NaN,...positions.slice(1)],indices},{positions,indices:[0,1,2.5]}])assert.throws(()=>scene.setGeometry('g',bad),{code:'INVALID_ARGUMENT'});
  assert.throws(()=>scene.updateTransform('a',matrix(0,0,0,0)),{code:'INVALID_ARGUMENT'});assert.throws(()=>scene.removeGeometry('g'),{code:'INVALID_ARGUMENT'});assert.throws(()=>scene.removeMaterial('m'),{code:'INVALID_ARGUMENT'});
  assert.throws(()=>scene.raycast([0,0,1],[0,0,0]),{code:'INVALID_ARGUMENT'});assert.throws(()=>scene.queryBounds([1,1,1,0,0,0]),{code:'INVALID_ARGUMENT'});
  assert.equal(scene.diagnostics().revision,initial.revision);assert.ok(scene.raycast([0,0,1],[0,0,-1]));scene.removePrimitive('a');assert.equal(scene.removeGeometry('g'),true);assert.equal(scene.removeMaterial('m'),true);assert.equal(scene.diagnostics().primitives,0);assert.equal(scene.diagnostics().geometries,0);assert.equal(scene.raycast([0,0,1],[0,0,-1]),null);scene.dispose();assert.throws(()=>scene.diagnostics(),{code:'INVALID_STATE'});
});

test('real Worker builds geometry, returns typed binary and reports monotonic progress',async t=>{
  const {scene,client}=withWorker(t);const progress=[];await scene.setGeometryAsync('g',{positions,indices},{onProgress:f=>progress.push(f)});scene.setMaterial('m',material);scene.setPrimitive(descriptor('a'));
  assert.equal(scene.diagnostics().workerBuilds,1);assert.equal(scene.diagnostics().blasBuilds,1);assert.equal(scene.raycast([0,0,5],[0,0,-1]).distance,5);assert.equal(progress.at(-1),1);assert.ok(progress.every((v,i)=>i===0||v>=progress[i-1]));assert.equal(client.getDiagnostics().completed,1);assert.ok(client.getDiagnostics().transferredBytes>0);
});

test('real Worker cancellation keeps the previous geometry and prevents stale publication',async t=>{
  const {scene}=withWorker(t);scene.setGeometry('g',{positions,indices});scene.setMaterial('m',material);scene.setPrimitive(descriptor('a'));const controller=new AbortController();
  const pending=scene.setGeometryAsync('g',{positions:positions.map((v,i)=>i%3===2?3:v),indices},{signal:controller.signal,onProgress:f=>{if(f>=.4)controller.abort();}});
  await assert.rejects(pending,{code:'WORKER_CANCELLED'});assert.equal(scene.raycast([0,0,5],[0,0,-1]).distance,5);assert.equal(scene.diagnostics().pendingBuilds,0);assert.equal(scene.diagnostics().discardedBuilds,1);
  const old=scene.setGeometryAsync('g',{positions,indices});scene.setGeometry('g',{positions:positions.map((v,i)=>i%3===2?2:v),indices});await assert.rejects(old,{code:'WORKER_CANCELLED'});assert.equal(scene.raycast([0,0,5],[0,0,-1]).distance,3);
});

test('reset cancels publication, clears owned registry resources, and allows reuse',async t=>{
  const {scene}=withWorker(t);const pending=scene.setGeometryAsync('g',{positions,indices});scene.reset();await assert.rejects(pending,{code:'WORKER_CANCELLED'});assert.equal(scene.diagnostics().geometries,0);assert.equal(scene.diagnostics().pendingBuilds,0);await scene.setGeometryAsync('g',{positions,indices});assert.equal(scene.diagnostics().geometries,1);
});

test('malformed Worker tree packet cannot replace a valid BLAS',async()=>{
  const scene=new SceneRegistry(async()=>({buffer:new ArrayBuffer(16),checksum:0,bytes:16}));scene.setGeometry('g',{positions,indices});scene.setMaterial('m',material);scene.setPrimitive(descriptor('a'));await assert.rejects(scene.setGeometryAsync('g',{positions,indices}),{code:'INVALID_ARGUMENT'});assert.equal(scene.raycast([0,0,5],[0,0,-1]).distance,5);assert.equal(scene.diagnostics().discardedBuilds,1);
});

test('CenturyRadiance owns scene lifetime without making geometry dependent on WebGL',async()=>{
  const backend={name:'fake',initialize:()=>({}),reset(){},dispose(){},contextLost(){},getDiagnostics(){return {};}};const radiance=new CenturyRadiance(backend);await radiance.initialize();radiance.scene.setGeometry('g',{positions,indices});await radiance.reset();assert.equal(radiance.scene.diagnostics().geometries,0);await radiance.initialize();radiance.scene.setGeometry('g',{positions,indices});radiance.dispose();assert.throws(()=>radiance.scene.diagnostics(),{code:'INVALID_STATE'});
});

test('binary Worker BLAS with multiple branches matches synchronous construction',async t=>{
  const {scene}=withWorker(t),other=new SceneRegistry();const vertices=[];
  for(let i=0;i<1024;i++)vertices.push(i*2,0,0,i*2+1,0,0,i*2,1,0);
  await scene.setGeometryAsync('g',{positions:vertices});other.setGeometry('g',{positions:vertices});
  for(const s of [scene,other]){s.setMaterial('m',material);s.setPrimitive(descriptor('a'));}
  assert.equal(scene.diagnostics().blasNodes,other.diagnostics().blasNodes);assert.ok(scene.diagnostics().blasNodes>1);
  for(let i=0;i<1024;i+=11)assert.deepEqual(scene.raycast([i*2+.2,.2,5],[0,0,-1]),other.raycast([i*2+.2,.2,5],[0,0,-1]));
});
