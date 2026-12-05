import assert from 'node:assert/strict';
import test from 'node:test';
import { LightRegistry, ShadowManager, SceneRegistry, sampleDirect, lightPolicy, shadowProfiles, influenceBounds, lightShadowClip } from '../dist/index.js';

const descriptor=(id,kind='Point',changes={})=>({id,kind,mobility:'Movable',color:[1,.5,.25],intensity:4,position:[0,0,2],direction:[0,0,-1],range:10,innerAngle:.2,outerAngle:.6,enabled:true,castShadow:true,shadowExtent:10,shadowBias:0,shadowNormalBias:0,priority:0,...changes});
const matrix=(x=0,y=0,z=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
function setup(){const scene=new SceneRegistry();scene.setGeometry('g',{positions:[-1,-1,0,1,-1,0,0,1,0]});scene.setMaterial('m',{color:[1,1,1],roughness:.5,metalness:0});scene.setPrimitive({id:'door',geometryId:'g',materialId:'m',transform:matrix(),mobility:'Movable'});const lights=new LightRegistry(),shadows=new ShadowManager(lights,scene);return {scene,lights,shadows};}
function acknowledgeAll(shadows){for(const p of shadows.plan())if(p.needsUpdate)assert.equal(shadows.acknowledge(p.id,p.token),true);}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('light descriptors are validated, defensively copied and unchanged edits are no-ops',()=>{
  const lights=new LightRegistry(),d=descriptor('p');lights.set(d);d.color[0]=99;assert.equal(lights.get('p').color[0],1);const copy=lights.get('p');copy.position[0]=100;assert.equal(lights.get('p').position[0],0);lights.set(lights.get('p'));assert.equal(lights.getRevision(),1);
  for(const changes of [{range:0},{range:-1},{decay:3},{shadowNear:2,shadowFar:1},{shadowFar:Infinity},{shadowNear:null},{shadowFar:null},{color:[-1,0,0]},{intensity:NaN},{direction:[0,0,0]},{outerAngle:Math.PI},{innerAngle:1},{mobility:'Other'}])assert.throws(()=>lights.set(descriptor('p','Spot',changes)),{code:'INVALID_ARGUMENT'});
  assert.equal(lights.getRevision(),1);assert.equal(lights.remove('p'),true);assert.equal(lights.remove('p'),false);
});
test('mobility classifies preview and future bake eligibility, with runtime restrictions',()=>{
  const lights=new LightRegistry();for(const mobility of ['Static','Stationary','Movable'])lights.set(descriptor(mobility,'Directional',{mobility}));assert.deepEqual(lightPolicy(lights.get('Static')),{direct:'preview-dynamic',bakeDirectEligible:true,bakeIndirectEligible:true});assert.equal(lightPolicy(lights.get('Stationary')).bakeDirectEligible,false);assert.equal(lightPolicy(lights.get('Movable')).bakeIndirectEligible,false);
  assert.throws(()=>lights.set({...lights.get('Static'),intensity:5},'runtime'),{code:'INVALID_ARGUMENT'});assert.throws(()=>lights.set({...lights.get('Stationary'),position:[1,0,2]},'runtime'),{code:'INVALID_ARGUMENT'});lights.set({...lights.get('Stationary'),intensity:5},'runtime');lights.set({...lights.get('Movable'),position:[1,0,2]},'runtime');
});
test('directional, point and spot direct irradiance obey direction, cutoff and distance',()=>{
  assert.deepEqual(sampleDirect(descriptor('sun','Directional'),[0,0,0],[0,0,1]),[4,2,1]);assert.deepEqual(sampleDirect(descriptor('sun','Directional'),[0,0,0],[0,0,-1]),[0,0,0]);const point=descriptor('p');close(sampleDirect(point,[0,0,0],[0,0,1])[0],(1-(2/10)**4)**2);assert.deepEqual(sampleDirect(point,[0,0,-10],[0,0,1]),[0,0,0]);
  const spot=descriptor('s','Spot');close(sampleDirect(spot,[0,0,0],[0,0,1])[0],sampleDirect(point,[0,0,0],[0,0,1])[0]);assert.deepEqual(sampleDirect(spot,[3,0,0],[0,0,1]),[0,0,0]);assert.deepEqual(sampleDirect({...spot,enabled:false},[0,0,0],[0,0,1]),[0,0,0]);
});
test('influence queries reuse TLAS and reject AABB corners beyond local sphere',()=>{
  const {scene,lights}=setup();lights.set(descriptor('p','Point',{range:3}));scene.setPrimitive({...scene.getPrimitive('door'),id:'far',transform:matrix(10)});scene.setPrimitive({...scene.getPrimitive('door'),id:'corner',transform:matrix(3,3,2)});assert.deepEqual(lights.affectedPrimitives('p',scene),['door','corner'].filter(id=>id==='door'||Math.hypot(2,2)<=3).sort());scene.updateTransform('corner',matrix(3.8,3.8,2));assert.deepEqual(lights.affectedPrimitives('p',scene),['door']);
});
test('shadow budgets account for point views, atlas reservation and stable priority',()=>{
  const {lights,shadows}=setup();lights.set(descriptor('sun','Directional',{priority:3}));lights.set(descriptor('p','Point',{priority:2}));lights.set(descriptor('s','Spot',{priority:1}));const plan=shadows.plan();assert.deepEqual(plan.map(p=>p.id),['sun','p']);assert.equal(shadows.diagnostics().faces,7);assert.equal(shadows.diagnostics().reservedTexels,9*512**2);assert.deepEqual(shadows.diagnostics().denied,['s']);
  shadows.setBudget(shadowProfiles.Balanced);assert.equal(shadows.plan().length,3);assert.ok(shadows.plan().every(p=>p.resolution===1024));assert.throws(()=>shadows.setBudget({...shadowProfiles.Balanced,resolution:500}),{code:'INVALID_ARGUMENT'});
});
test('stable scene and optical edits reuse submitted maps, camera is not a planner input',()=>{
  const {lights,shadows,scene}=setup();lights.set(descriptor('sun','Directional'));acknowledgeAll(shadows);const initial=shadows.diagnostics();for(let i=0;i<100;i++)assert.equal(shadows.plan()[0].needsUpdate,false);assert.equal(shadows.diagnostics().planBuilds,initial.planBuilds);
  lights.set({...lights.get('sun'),intensity:9,color:[.2,.2,.2]});scene.setMaterial('m',{color:[0,0,0],roughness:.2,metalness:.1});assert.equal(shadows.plan()[0].token,initial.entries[0].token);assert.equal(shadows.plan()[0].needsUpdate,false);
});
test('old and new bounds invalidate only relevant local lights, directional is conservative',()=>{
  const {scene,lights,shadows}=setup();lights.set(descriptor('near','Spot',{priority:2,range:3}));lights.set(descriptor('far','Spot',{position:[50,0,2],range:3,priority:1}));shadows.setBudget(shadowProfiles.Balanced);acknowledgeAll(shadows);const first=new Map(shadows.plan().map(p=>[p.id,p.token]));scene.updateTransform('door',matrix(4));const next=shadows.plan();assert.notEqual(next.find(p=>p.id==='near').token,first.get('near'));assert.equal(next.find(p=>p.id==='far').token,first.get('far'));acknowledgeAll(shadows);scene.updateTransform('door',matrix(50));assert.equal(shadows.plan().find(p=>p.id==='far').needsUpdate,true);
});
test('geometry replacement even with unchanged AABB invalidates map; history overflow falls back conservatively',()=>{
  const {scene,lights,shadows}=setup();lights.set(descriptor('sun','Directional'));acknowledgeAll(shadows);const token=shadows.plan()[0].token;scene.setGeometry('g',{positions:[-1,-1,0,1,-1,0,0,1,0]});assert.notEqual(shadows.plan()[0].token,token);acknowledgeAll(shadows);const cursor=scene.getSpatialRevision();for(let i=0;i<140;i++)scene.updateTransform('door',matrix(i+1));assert.equal(scene.spatialChangesSince(cursor).bounds,null);assert.equal(shadows.plan()[0].needsUpdate,true);
});
test('stale shadow submission cannot acknowledge newer geometry or removed light',()=>{
  const {scene,lights,shadows}=setup();lights.set(descriptor('p'));const first=shadows.plan()[0];scene.updateTransform('door',matrix(1));assert.equal(shadows.acknowledge(first.id,first.token),false);const next=shadows.plan()[0];assert.equal(shadows.acknowledge(next.id,next.token),true);assert.equal(shadows.acknowledge(next.id,next.token),false);lights.remove('p');assert.equal(shadows.acknowledge(next.id,next.token),false);assert.equal(shadows.plan().length,0);
});
test('disable, budget reassignment, context invalidation and reset require fresh tokens',()=>{
  const {lights,shadows,scene}=setup();lights.set(descriptor('p'));acknowledgeAll(shadows);const token=shadows.plan()[0].token;lights.setEnabled(false);assert.equal(shadows.plan().length,0);lights.setEnabled(true);assert.notEqual(shadows.plan()[0].token,token);acknowledgeAll(shadows);shadows.invalidate();assert.equal(shadows.plan()[0].needsUpdate,true);lights.reset();scene.reset();shadows.reset();assert.equal(shadows.plan().length,0);lights.dispose();assert.throws(()=>lights.list(),{code:'INVALID_STATE'});
});

test('device texture limit constrains point atlas reservation and rejects unsupported resolution',()=>{
  const {lights,shadows}=setup();lights.set(descriptor('point'));shadows.setBudget(shadowProfiles.Quality);shadows.setMaxTextureSize(2048);const p=shadows.plan()[0];assert.equal(p.resolution,512);assert.equal(p.reservedTexels,8*512**2);shadows.setMaxTextureSize(256);assert.equal(shadows.plan().length,0);assert.deepEqual(shadows.diagnostics().denied,['point']);
});


test('authored inverse-linear falloff and finite cutoff are independent of shadow clipping',()=>{
  const a=descriptor('linear','Point',{decay:1});close(sampleDirect(a,[0,0,0],[0,0,1])[0],2*(1-(2/10)**4)**2);
  assert.deepEqual(sampleDirect(a,[0,0,-10],[0,0,1]),[0,0,0]);
  const b=descriptor('unbounded','Point',{decay:1,range:0,shadowNear:.1,shadowFar:5});
  close(sampleDirect(b,[0,0,-18],[0,0,1])[0],.2);assert.equal(influenceBounds(b),null);assert.deepEqual(lightShadowClip(b),{near:.1,far:5});
  const c=descriptor('square','Point',{range:0,shadowFar:5});close(sampleDirect(c,[0,0,-18],[0,0,1])[0],.01);
});
test('unbounded local light retains distant members and clipping change invalidates its shadow token',()=>{
  const {scene,lights,shadows}=setup();scene.setPrimitive({...scene.getPrimitive('door'),id:'far',transform:matrix(50)});
  lights.set(descriptor('p','Point',{range:0,shadowFar:60}));assert.deepEqual(lights.affectedPrimitives('p',scene),['door','far']);acknowledgeAll(shadows);
  const token=shadows.plan()[0].token;lights.set({...lights.get('p'),shadowFar:80});assert.notEqual(shadows.plan()[0].token,token);
  acknowledgeAll(shadows);scene.updateTransform('far',matrix(60));assert.equal(shadows.plan()[0].needsUpdate,true);
});

test('authored shadow resolution and priority respect live and static capture budgets',()=>{
  const {lights,shadows}=setup();
  lights.set(descriptor('moving','Point',{priority:10,shadowResolution:256}));
  lights.set(descriptor('static','Directional',{mobility:'Static',priority:2,shadowResolution:2048}));
  lights.set(descriptor('stationary','Point',{mobility:'Stationary',priority:1,shadowResolution:128}));
  assert.deepEqual(shadows.plan().map(p=>[p.id,p.resolution]),[['moving',256],['static',512]]);
  const before=shadows.diagnostics();assert.deepEqual(shadows.capturePlan().map(p=>[p.id,p.resolution]),[['static',512],['stationary',128]]);assert.deepEqual(shadows.diagnostics(),before);
  assert.throws(()=>lights.set(descriptor('invalid','Point',{shadowResolution:300})),{code:'INVALID_ARGUMENT'});
  lights.set({...lights.get('stationary'),priority:20});assert.deepEqual(shadows.plan().map(p=>p.id),['stationary','static']);
});
test('raster-only caster changes invalidate affected maps without rebuilding transport membership',()=>{
  const {lights,shadows}=setup();lights.set(descriptor('near','Spot',{range:5}));lights.set(descriptor('far','Spot',{position:[50,0,0],range:5}));acknowledgeAll(shadows);
  const before=shadows.diagnostics();shadows.invalidateRaster([[-1,-1,-1,1,1,1]]);const next=shadows.diagnostics();
  assert.equal(next.entries.find(p=>p.id==='near').needsUpdate,true);assert.equal(next.entries.find(p=>p.id==='far').needsUpdate,false);assert.equal(next.fullMembershipQueries,before.fullMembershipQueries);acknowledgeAll(shadows);
  shadows.invalidateRaster();assert.ok(shadows.plan().every(p=>p.needsUpdate));assert.equal(shadows.diagnostics().fullMembershipQueries,before.fullMembershipQueries);
});

test('shadow resolution and priority do not invalidate static transport fingerprints',async()=>{
  const {scene,lights}=setup();const {staticLightingFingerprint}=await import('../dist/lightmass/SceneFingerprint.js');
  lights.set(descriptor('static','Directional',{mobility:'Static'}));
  const revision=lights.getBakeRevision(),before=await staticLightingFingerprint(scene,lights);
  lights.set({...lights.get('static'),shadowResolution:1024,priority:4});
  assert.equal(lights.getBakeRevision(),revision);assert.equal(await staticLightingFingerprint(scene,lights),before);
});


test('Stationary runtime intensity, color and activation preserve the authored bake and fingerprint',async()=>{
  const {scene,lights,shadows}=setup();const {staticLightingFingerprint}=await import('../dist/lightmass/SceneFingerprint.js');
  const source=descriptor('stationary','Directional',{mobility:'Stationary',intensity:4});lights.set(source);
  const baked=lights.listBakeLights(),revision=lights.getBakeRevision(),fingerprint=await staticLightingFingerprint(scene,lights),capture=shadows.capturePlan();
  for(const change of [{intensity:2},{color:[0,1,0]},{enabled:false}]){
    const before=lights.getRevision();lights.set({...lights.get(source.id),...change},'runtime');
    assert.equal(lights.getRevision(),before+1);assert.equal(lights.getBakeRevision(),revision);
    assert.deepEqual(lights.listBakeLights(),baked);assert.equal(await staticLightingFingerprint(scene,lights),fingerprint);
    assert.deepEqual(shadows.capturePlan(),capture);
  }
  assert.equal(lights.isDirectVisible(source.id),false);assert.equal(shadows.plan().length,0);
  const copy=lights.listBakeLights();copy[0].color[0]=9;assert.deepEqual(lights.listBakeLights(),baked);
  for(const change of [{position:[1,0,2]},{direction:[1,0,0]},{range:5},{castShadow:false},{decay:1},{bakeIntensity:3},{rasterOnly:true}]){
    assert.throws(()=>lights.set({...lights.get(source.id),...change},'runtime'),{code:'INVALID_ARGUMENT'});assert.equal(lights.getBakeRevision(),revision);
  }
  lights.set(lights.get(source.id),'authoring');assert.equal(lights.getBakeRevision(),revision+1);
  assert.notEqual(await staticLightingFingerprint(scene,lights),fingerprint);assert.equal(lights.listBakeLights()[0].enabled,false);
  lights.set(lights.get(source.id),'authoring');assert.equal(lights.getBakeRevision(),revision+1);
  assert.equal(lights.remove(source.id),true);assert.equal(lights.listBakeLights().length,0);
  lights.set(source);lights.reset();assert.equal(lights.listBakeLights().length,0);lights.dispose();scene.dispose();
});

test('Stationary runtime changes preserve explicit bake intensity and Movable edits do not affect the bake',()=>{
  const lights=new LightRegistry(),source=descriptor('stationary','Point',{mobility:'Stationary',bakeIntensity:7});
  lights.set(source);lights.set(descriptor('moving'));const revision=lights.getBakeRevision();
  lights.set({...lights.get(source.id),intensity:12},'runtime');lights.set({...lights.get('moving'),position:[2,0,2]},'runtime');
  assert.equal(lights.getBakeRevision(),revision);assert.equal(lights.listBakeLights()[0].intensity,7);assert.equal(lights.listBakeLights().length,1);
  lights.set({...lights.get(source.id),mobility:'Movable'},'authoring');assert.equal(lights.getBakeRevision(),revision+1);assert.deepEqual(lights.listBakeLights(),[]);
  lights.dispose();
});

test('runtime emitter lifecycle keeps authored indirect energy and accepts new Movable emitters only',()=>{
  const lights=new LightRegistry(),stationary=descriptor('stationary','Point',{mobility:'Stationary'}),fixed=descriptor('fixed','Point',{mobility:'Static'});
  lights.set(stationary);lights.set(fixed);const revision=lights.getBakeRevision(),baked=lights.listBakeLights();
  lights.set(descriptor('spawned'),'runtime');assert.equal(lights.getBakeRevision(),revision);
  assert.throws(()=>lights.set(descriptor('invalid','Point',{mobility:'Stationary'}),'runtime'),/requires Movable/);
  assert.throws(()=>lights.remove('fixed','runtime'),/Static/);
  assert.equal(lights.remove('stationary','runtime'),true);assert.equal(lights.get('stationary'),undefined);assert.deepEqual(lights.listBakeLights(),baked);assert.equal(lights.getBakeRevision(),revision);
  lights.set({...stationary,intensity:8},'runtime');assert.equal(lights.get('stationary').intensity,8);assert.deepEqual(lights.listBakeLights(),baked);
  lights.remove('spawned','runtime');lights.remove('stationary','runtime');assert.equal(lights.remove('stationary','authoring'),true);assert.equal(lights.getBakeRevision(),revision+1);
});


test('Stationary native partition omits only represented casters when every affected receiver has valid visibility',()=>{
  const {scene,lights,shadows}=setup();
  const primitive=scene.getPrimitive('door');
  scene.setPrimitive({...primitive,id:'receiver',mobility:'Static'});
  scene.setPrimitive({...primitive,id:'wall',mobility:'Static',transform:matrix(0,0,1)});
  scene.setPrimitive({...primitive,id:'no-cast',mobility:'Static',castShadow:false});
  scene.setPrimitive({...primitive,id:'remote',transform:matrix(50)});
  const covered={primitiveId:'receiver',covered:true},mobile={primitiveId:'door',covered:false},remote={primitiveId:'remote',covered:false},unknown={primitiveId:null,covered:false};
  const casters=['wall','door','no-cast','unknown'];
  for(const kind of ['Directional','Point','Spot']){
    lights.set(descriptor('stationary',kind,{mobility:'Stationary'}));
    assert.deepEqual(shadows.stationaryRasterExclusions('stationary',true,[covered],casters),['wall']);
    assert.deepEqual(shadows.stationaryRasterExclusions('stationary',true,[covered,mobile],casters),[]);
    assert.deepEqual(shadows.stationaryRasterExclusions('stationary',true,[covered,unknown],casters),[]);
    assert.deepEqual(shadows.stationaryRasterExclusions('stationary',false,[covered],casters),[]);
    assert.deepEqual(shadows.stationaryRasterExclusions('stationary',true,[covered,remote],casters),kind==='Directional'?[]:['wall']);
    assert.deepEqual(shadows.stationaryRasterExclusions('stationary',true,[],casters),[]);
  }
  lights.set(descriptor('stationary','Directional',{mobility:'Movable'}));
  assert.deepEqual(shadows.stationaryRasterExclusions('stationary',true,[covered],casters),[]);
  scene.dispose();lights.dispose();
});
