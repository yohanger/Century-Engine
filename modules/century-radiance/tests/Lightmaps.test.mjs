import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { SceneRegistry, LightRegistry, RadianceWorkerClient, LightmassController, LightmapRegistry, planAtlas, assembleAtlas, bakeSettings, planStationaryShadows } from '../dist/index.js';
const transform=(x=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1];
const light={id:'sun',kind:'Directional',mobility:'Static',enabled:true,castShadow:false,color:[1,.5,.25],intensity:2,position:[0,0,5],direction:[0,0,-1],range:10,innerAngle:.2,outerAngle:.5,shadowExtent:10,shadowBias:0,shadowNormalBias:0,priority:1};
const quality=bakeSettings('Preview',{rays:1,bounces:0});
const config={texelsPerEdge:4,maxAtlasSize:64,maxTexels:4096};
function sceneSetup(){const scene=new SceneRegistry(),lights=new LightRegistry();scene.setGeometry('g',{positions:[0,0,0,1,0,0,0,1,0]});scene.setMaterial('m',{color:[.5,.5,.5],metalness:0,roughness:.5});for(const [id,x,mobility] of [['a',0,'Static'],['b',2,'Stationary'],['moving',4,'Movable']])scene.setPrimitive({id,geometryId:'g',materialId:'m',mobility,transform:transform(x)});lights.set(light);return {scene,lights};}
class Endpoint extends EventTarget {constructor(){super();this.worker=new Worker(new URL('../dist/workers/RadianceNodeWorker.js',import.meta.url));this.worker.on('message',data=>this.dispatchEvent(new MessageEvent('message',{data})));this.worker.on('error',()=>this.dispatchEvent(new Event('error')));}postMessage(message,transfer=[]){this.worker.postMessage(message,transfer);}terminate(){void this.worker.terminate();}}
function setup(t){const {scene,lights}=sceneSetup(),client=new RadianceWorkerClient(new Endpoint()),lightmass=new LightmassController(scene,lights,(r,o)=>client.bakeLighting(r,o)),maps=new LightmapRegistry(scene,lights,lightmass);t.after(()=>{maps.dispose();lightmass.dispose();client.dispose();scene.dispose();lights.dispose();});return{scene,lights,maps,lightmass};}
test('deterministic chart packing, nonoverlapping tiles, movable excluded, per-instance texel targets',()=>{const {scene}=sceneSetup(),p=planAtlas(scene,config);assert.deepEqual(p,planAtlas(scene,config));assert.equal(p.layout.charts.length,2);assert.equal(p.targets.length,20);assert.equal(new Set(p.pixels).size,p.targets.length);assert.ok(p.targets.every(s=>s.primitiveId!=='moving'&&Math.abs(s.barycentric.reduce((a,b)=>a+b,0)-1)<1e-9));for(const c of p.layout.charts)assert.ok(c.uv.every(v=>v.every(x=>x>0&&x<1)));assert.notDeepEqual(p.layout.charts[0].uv,p.layout.charts[1].uv);});
test('valid source UV repacked, malformed and degenerate UV fall back without modifying source',()=>{const {scene}=sceneSetup(),uv={a:[[[.2,.2],[.8,.2],[.2,.8]]],b:[[[0,0],[0,0],[1,1]]]};const original=structuredClone(uv),p=planAtlas(scene,config,uv);assert.equal(p.layout.charts[0].supplied,true);assert.equal(p.layout.charts[1].supplied,false);assert.deepEqual(uv,original);});
test('dilation never mixes charts; HDR channels remain independent',()=>{const {scene}=sceneSetup(),p=planAtlas(scene,config),samples=p.targets.map(s=>({...s,direct:s.primitiveId==='a'?[4,0,0]:[0,4,0],indirect:s.primitiveId==='a'?[0,0,2]:[2,0,0]})),result=assembleAtlas(p,samples);for(const [i,owner] of p.owners.entries()){const offset=i*4;if(owner<0){assert.deepEqual(result.direct.slice(offset,offset+4),[0,0,0,0]);continue;}const id=p.targets[owner].primitiveId;assert.deepEqual(result.direct.slice(offset,offset+4),id==='a'?[4,0,0,1]:[0,4,0,1]);assert.deepEqual(result.indirect.slice(offset,offset+4),id==='a'?[0,0,2,1]:[2,0,0,1]);}});
test('atlas budgets reject excessive allocations and invalid HDR data',()=>{const {scene}=sceneSetup(),p=planAtlas(scene,config);assert.throws(()=>planAtlas(scene,{...config,maxTexels:1}),/budget/);assert.throws(()=>planAtlas(scene,{...config,texelsPerEdge:NaN}),/budget/);assert.throws(()=>assembleAtlas(p,p.targets.map(s=>({...s,direct:[Infinity,0,0],indirect:[0,0,0]}))),/HDR/);});
test('real Worker evaluates exact texel targets and analytic irradiance',async t=>{const {maps,lightmass}=setup(t),r=await maps.build(quality,config);assert.equal(r.coveredTexels,20);assert.equal(r.layout.charts.length,2);assert.equal(maps.diagnostics().valid,true);assert.ok(r.indirect.every((v,i)=>i%4===3||v===0));assert.deepEqual(r.direct.slice(0,4),[2,1,.5,1]);assert.deepEqual(lightmass.getResult().samples.map(s=>s.barycentric),planAtlas(sceneSetup().scene,config).targets.map(s=>s.barycentric));});
test('moving object does not invalidate atlas, static edit does',async t=>{const {scene,maps}=setup(t);await maps.build(quality,config);scene.updateTransform('moving',transform(8));assert.equal(maps.diagnostics().valid,true);scene.updateTransform('a',transform(5));assert.equal(maps.diagnostics().valid,false);assert.equal(maps.diagnostics().builds,1);});
test('cancel and budget failure retain the previous published atlas',async t=>{const {maps}=setup(t),previous=await maps.build(quality,config),abort=new AbortController();await assert.rejects(maps.build(bakeSettings('Preview',{rays:16}),config,{signal:abort.signal,onProgress:f=>{if(f>=.05)abort.abort();}}));assert.equal(maps.diagnostics().state,'cancelled');assert.deepEqual(maps.getResult(),previous);await assert.rejects(maps.build(quality,{...config,maxTexels:1}));assert.deepEqual(maps.getResult(),previous);});
test('validated import checks content fingerprint, layout and finite HDR; prior result preserved',async t=>{const {maps,lights}=setup(t),r=await maps.build(quality,config);await maps.importResult(JSON.stringify(r));assert.equal(maps.diagnostics().published,2);const bad=structuredClone(r);bad.direct[0]=-1;await assert.rejects(maps.importResult(JSON.stringify(bad)),/texture value/);assert.deepEqual(maps.getResult(),r);lights.set({...light,intensity:3});await assert.rejects(maps.importResult(JSON.stringify(r)),/mismatch/);assert.equal(maps.diagnostics().valid,false);});
test('stale Worker result rejected, reset clears atlas',async t=>{const {scene,maps}=setup(t);const r=await maps.build(quality,config);await assert.rejects(maps.build(quality,config,{onProgress:f=>{if(f>=.05)scene.updateTransform('a',transform(9));}}),/stale/);assert.deepEqual(maps.getResult(),r);maps.reset();assert.equal(maps.getResult(),null);assert.equal(maps.diagnostics().state,'idle');});
test('benchmark history retains complete measurements after cancellation or another benchmark',async()=>{const ts=(await import('typescript')).default,{readFile}=await import('node:fs/promises');const src=await readFile(new URL('../examples/playground/Diagnostics.ts',import.meta.url),'utf8');const {outputText}=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});const {BenchmarkHistory}=await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);const history=new BenchmarkHistory();const result={status:'COMPLETE',records:[1,2]};history.record('shadows',result,true);result.records.push(3);history.start();assert.equal(history.latest(),null);history.record('shadows',{status:'INCOMPLETE'},false);assert.deepEqual(history.lastComplete('shadows'),{status:'COMPLETE',records:[1,2]});history.record('lightmaps',{status:'COMPLETE',records:[5]},true);assert.deepEqual(history.lastComplete('lightmaps'),{status:'COMPLETE',records:[5]});assert.deepEqual(history.lastComplete('shadows'),{status:'COMPLETE',records:[1,2]});});
test('texel transport receives actual chromatic emission and never adds it to direct HDR',async t=>{const {scene,maps}=setup(t);scene.setGeometry('ceiling',{positions:[-5,-5,1,0,5,1,5,-5,1]});scene.setMaterial('emit',{color:[0,0,0],metalness:0,roughness:1,emissive:[4,0,0]});scene.setPrimitive({id:'emitter',geometryId:'ceiling',materialId:'emit',mobility:'Static',transform:transform()});const r=await maps.build(bakeSettings('Preview',{rays:32,bounces:1}),config);const chart=r.layout.charts.find(c=>c.primitiveId==='a');let max=0;for(let y=chart.y;y<chart.y+chart.size;y++)for(let x=chart.x;x<chart.x+chart.size;x++){const i=(y*r.layout.width+x)*4;max=Math.max(max,r.indirect[i]);assert.equal(r.indirect[i+1],0);assert.equal(r.indirect[i+2],0);}assert.ok(max>0);assert.ok(r.direct.every(Number.isFinite));});
test('disabling indirect reception keeps static geometry as a ray occluder but excludes its atlas charts',()=>{
 const {scene}=sceneSetup();scene.setPrimitive({...scene.getPrimitive('a'),receiveIndirect:false});
 const p=planAtlas(scene,config);assert.deepEqual(p.layout.charts.map(c=>c.primitiveId),['b']);
 assert.equal(scene.raycast([.2,.2,1],[0,0,-1]).primitiveId,'a');assert.ok(scene.createStaticSnapshot().primitives.some(p=>p.id==='a'));scene.dispose();
});


test('Stationary channels are deterministic, conservative and independent of live intensity',()=>{
  const point=(id,x)=>({...light,id,kind:'Point',mobility:'Stationary',castShadow:true,range:2,position:[x,0,3]});
  const global={...light,id:'global',mobility:'Stationary',castShadow:true,enabled:false,intensity:0};
  const lights=[point('a',0),point('b',0),point('c',0),point('d',0),point('e',10),global,{...point('raster',0),rasterOnly:true},{...point('moving',0),mobility:'Movable'}];
  const plan=planStationaryShadows(lights);
  assert.deepEqual(plan,{assignments:[{id:'global',channel:0},{id:'a',channel:1},{id:'b',channel:2},{id:'c',channel:3},{id:'e',channel:1}],fallback:['d']});
  assert.deepEqual(planStationaryShadows(lights.reverse().map(l=>({...l,intensity:0,enabled:false}))),plan);
});
test('real Worker bakes Stationary visibility for disabled lights, excludes movable occluders and validates persistence',async t=>{
  const {scene,lights,maps,lightmass}=setup(t);
  const source={...light,id:'stationary',mobility:'Stationary',castShadow:true,enabled:false,intensity:0};
  lights.set(source);
  scene.setGeometry('occluder',{positions:[-1,-1,1,0,4,1,2,-1,1]});
  scene.setPrimitive({id:'occluder',geometryId:'occluder',materialId:'m',mobility:'Static',receiveIndirect:false,transform:transform()});
  const r=await maps.build(quality,config);
  assert.deepEqual(r.stationaryShadows,{assignments:[{id:'stationary',channel:0}],fallback:[]});
  const samples=lightmass.getResult().samples;
  assert.ok(samples.filter(s=>s.primitiveId==='a').every(s=>s.stationaryVisibility[0]===0));
  assert.ok(samples.filter(s=>s.primitiveId==='b').every(s=>s.stationaryVisibility[0]===1));
  assert.ok(samples.every(s=>s.stationaryVisibility.slice(1).every(v=>v===1)));
  const plan=planAtlas(scene,config);
  for(const [i,owner] of plan.owners.entries())assert.deepEqual(r.stationaryVisibility.slice(i*4,i*4+4),owner<0?[0,0,0,0]:samples[owner].stationaryVisibility);
  assert.equal(maps.diagnostics().stationaryShadowBytes,r.layout.width*r.layout.height*4);
  lights.set({...source,enabled:true,intensity:5},'runtime');
  assert.equal(maps.diagnostics().valid,true);await maps.importResult(JSON.stringify(r));assert.deepEqual(maps.getResult().stationaryVisibility,r.stationaryVisibility);
  const malformed=structuredClone(r);malformed.stationaryVisibility[0]=.5;
  await assert.rejects(maps.importResult(JSON.stringify(malformed)),/stationary shadow texture/);
  const legacy=structuredClone(r);delete legacy.stationaryShadows;delete legacy.stationaryVisibility;
  await assert.rejects(maps.importResult(JSON.stringify(legacy)),/assignment mismatch/);
  scene.setPrimitive({...scene.getPrimitive('occluder'),mobility:'Movable'});
  assert.equal(maps.diagnostics().valid,false);
  const moved=await maps.build(quality,config);
  assert.ok(lightmass.getResult().samples.every(s=>s.stationaryVisibility[0]===1));
  assert.notDeepEqual(moved.stationaryVisibility,r.stationaryVisibility);
});

test('Stationary visibility uses authored caster and receiver flags without altering geometric raycasts',async t=>{
 const {scene,lights,maps,lightmass}=setup(t);
 lights.set({...light,id:'stationary',mobility:'Stationary',castShadow:true});
 scene.setGeometry('blocker',{positions:[-1,-1,1,0,4,1,2,-1,1]});
 scene.setPrimitive({id:'blocker',geometryId:'blocker',materialId:'m',mobility:'Static',receiveIndirect:false,castShadow:false,transform:transform()});
 assert.equal(scene.raycast([.2,.2,.1],[0,0,1]).primitiveId,'blocker');
 assert.equal(scene.raycast([.2,.2,.1],[0,0,1],Infinity,true),null);
 await maps.build(quality,config);assert.ok(lightmass.getResult().samples.every(s=>s.stationaryVisibility[0]===1));
 scene.setPrimitive({...scene.getPrimitive('blocker'),castShadow:true});assert.equal(maps.diagnostics().valid,false);
 await maps.build(quality,config);assert.ok(lightmass.getResult().samples.filter(s=>s.primitiveId==='a').every(s=>s.stationaryVisibility[0]===0));
 scene.setPrimitive({...scene.getPrimitive('a'),receiveShadow:false});assert.equal(maps.diagnostics().valid,false);
 await maps.build(quality,config);assert.ok(lightmass.getResult().samples.every(s=>s.stationaryVisibility[0]===1));
});
