// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verifica planificación de Lightmass y límites acumulados mediante Workers productivos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { SceneRegistry, LightRegistry, LightmassController, LightmapRegistry, IndirectLightingCache, RadianceWorkerClient, bakeSettings, planBakeWork, prepareLightingBuild, prepareSceneVolume, planVolume } from '../modules/century-radiance/dist/index.js'
class Endpoint extends EventTarget {
  constructor(){super();this.worker=new Worker(new URL('../modules/century-radiance/dist/workers/RadianceNodeWorker.js',import.meta.url));this.worker.on('message',data=>this.dispatchEvent(new MessageEvent('message',{data})));this.worker.on('error',error=>{const e=new Event('error');Object.defineProperty(e,'message',{value:error.message});this.dispatchEvent(e)})}
  postMessage(message,transfer=[]){this.worker.postMessage(message,transfer)}
  terminate(){void this.worker.terminate()}
}
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
function setup(t,triangles=1){
  const scene=new SceneRegistry(),lights=new LightRegistry(),client=new RadianceWorkerClient(new Endpoint());const pos=[]
  for(let i=0;i<triangles;i++){const x=i%12,z=Math.floor(i/12);pos.push(x,0,z,x+.8,0,z,x,0,z+.8)}
  scene.setGeometry('g',{positions:pos});scene.setMaterial('m',{color:[1,1,1],roughness:1,metalness:0});scene.setPrimitive({id:'surface',geometryId:'g',materialId:'m',transform:identity,mobility:'Static'})
  const lm=new LightmassController(scene,lights,(r,o)=>client.bakeLighting(r,o));const maps=new LightmapRegistry(scene,lights,lm);const volume=new IndirectLightingCache(scene,lights,(r,o)=>client.bakeVolume(r,o));
  t.after(()=>{maps.dispose();volume.dispose();lm.dispose();client.dispose();lights.dispose();scene.dispose()});return {lm,maps,volume,lights,scene}
}
test('Plan conserva límite global y validación estricta de horneado genérico',()=>{
  const production=bakeSettings('Production');assert.throws(()=>bakeSettings('Production',{samples:1980}),/Primary trajectory/)
  const p=planBakeWork(production,1980);assert.equal(p.settings.maxRays,2_000_000);assert.equal(p.primaryUpperBound,2_027_520);assert.equal(p.minimumPrimaryRays,506880);assert.deepEqual(p.batches,[{start:0,end:1953},{start:1953,end:1980}]);assert.throws(()=>planBakeWork(production,8000),/2048000.*2000000/);assert.throws(()=>planBakeWork(production,8193),/work budget/)
})
test('Cuatro calidades conservan muestras, rayos, rebotes y semilla en atlas reales',async t=>{
 const {maps,lm}=setup(t);const config={texelsPerEdge:2,maxAtlasSize:64,maxTexels:4096};
 for(const q of ['Preview','Medium','High','Production']){const input=bakeSettings(q),result=await maps.build(input,config);assert.equal(result.transport.rays,input.rays);assert.equal(result.transport.bounces,input.bounces);assert.equal(result.transport.seed,input.seed);assert.equal(lm.getResult().stats.trajectories,result.coveredTexels*input.rays);assert.ok(lm.getResult().stats.rays<=input.maxRays);assert.equal(maps.diagnostics().valid,true)}
})
test('Production procesa 1980 texels rechazados antes sin aumentar presupuesto',async t=>{
 const {maps,lm}=setup(t,132);const result=await maps.build(bakeSettings('Production'));assert.equal(result.coveredTexels,1980);assert.equal(result.transport.rays,256);assert.equal(result.transport.bounces,4);assert.equal(result.transport.maxRays,2_000_000);assert.equal(lm.getResult().stats.trajectories,506880);assert.equal(lm.getResult().stats.rays,506880);assert.equal(maps.diagnostics().valid,true);await maps.importResult(JSON.stringify(result));assert.deepEqual(maps.getResult().direct,result.direct)
})
test('Lotes y transporte sin división conservan resultados, fallo de presupuesto conserva atlas previo',async t=>{
 const {maps,lm}=setup(t);const config={texelsPerEdge:4,maxAtlasSize:64,maxTexels:4096};const base=bakeSettings('Preview',{samples:1,rays:4,bounces:4,seed:42});const direct=await maps.build(base,config);const original=lm.getResult();const divided=await maps.build({...base,maxRays:60},config);assert.deepEqual(divided.direct,direct.direct);assert.deepEqual(divided.indirect,direct.indirect);assert.deepEqual(lm.getResult().samples,original.samples);assert.equal(lm.getResult().stats.rays,original.stats.rays);assert.equal(planBakeWork({...base,maxRays:60},direct.coveredTexels).batches.length,4);await assert.rejects(maps.build({...base,maxRays:39},config),/presupuesto total/);assert.deepEqual(maps.getResult(),divided)
})
test('Volumen conserva coeficientes entre intervalos y rechaza mínimo imposible sin publicación',async t=>{
 const {volume}=setup(t);const v={bounds:[0,1,0,1,2,1],spacing:1,maxProbes:8192,maxBytes:1048576};const base=bakeSettings('Preview',{samples:1,rays:4,bounces:4,seed:2});const direct=await volume.build(base,v);const divided=await volume.build({...base,maxRays:64},v);assert.deepEqual(divided.coefficients,direct.coefficients);assert.deepEqual(divided.usable,direct.usable);assert.equal(divided.stats.trajectories,32);await assert.rejects(volume.build({...base,maxRays:31},v),/presupuesto total/);assert.deepEqual(volume.getResult(),divided)
})
test('Un atlas Preview de 8205 muestras usa dos lotes sin reducir calidad',async t=>{
 const {maps,lm}=setup(t,547);const settings=bakeSettings('Preview');const result=await maps.build(settings);
 assert.equal(result.coveredTexels,8205);assert.equal(result.transport.rays,16);assert.deepEqual(planBakeWork(settings,8205).batches,[{start:0,end:8192},{start:8192,end:8205}]);assert.equal(lm.getResult().stats.trajectories,131280);assert.ok(lm.getResult().stats.rays<=settings.maxRays);assert.equal(maps.diagnostics().valid,true);await maps.importResult(JSON.stringify(result));assert.deepEqual(maps.getResult().direct,result.direct)
})
test('Radiance planifica la región de sondas sin descartar emisores exteriores',async t=>{
 const {resolveVolumeSettings,planVolume,lightingRequestLimits,isLightingRequestValue}=await import('../modules/century-radiance/dist/index.js');const {volume,scene}=setup(t,132);const config={spacing:1,maxProbes:8192,maxBytes:1048576};
 const all=resolveVolumeSettings(config,[[-1,-1,-1,100,20,100]]);assert.throws(()=>planVolume(all),/budget/);const limited=resolveVolumeSettings(config,[[-1,-1,-1,100,20,100]],[0,1,0,1,2,1]);assert.equal(planVolume(limited).probes,8);const result=await volume.build(bakeSettings('Preview'),limited);assert.deepEqual(result.volume.bounds,[0,1,0,1,2,1]);assert.equal(scene.getPrimitive('surface').geometryId,'g');await assert.rejects(volume.importResult(JSON.stringify(result),{expectedBounds:[0,1,0,2,2,1]}),/importance bounds mismatch/);assert.deepEqual(volume.getResult(),result);await volume.importResult(JSON.stringify(result),{expectedBounds:limited.bounds});assert.equal(isLightingRequestValue('maxTexels',lightingRequestLimits.maxTexels[1]+1),false)
})

test('World Settings consume exactamente los límites y presets de la biblioteca',async()=>{
 const host=await import('../engine/runtime/scene/world-settings.js');const policy=await import('../modules/century-radiance/src/lightmass/WorkPolicy.ts');
 assert.equal(host.LIGHTING_LIMITS,policy.lightingRequestLimits);assert.equal(host.lightingSettings,policy.lightingRequest);assert.deepEqual(host.LIGHTING_QUALITIES,Object.keys(policy.bakePresets));
 assert.equal(host.isLightingRequestValue('maxTexels',1048577),false);assert.equal(host.lightingSettings({maxTexels:1048577}).maxTexels,1048577);
})

test('La preparación automática ajusta el atlas a la GPU y produce un archivo restaurable',async t=>{
  const {scene,lights,maps}=setup(t,24)
  const transport=bakeSettings('Medium')
  const {lightmaps,indirect}=prepareLightingBuild(scene,lights,{transport,atlas:{maxTextureSize:32,sourceUV:{}}})
  assert.equal(indirect,null)
  assert.equal(lightmaps.settings.texelsPerEdge,2)
  assert.equal(lightmaps.transport.rays,transport.rays)
  const baked=await maps.build(lightmaps.transport,lightmaps.settings)
  assert.equal(baked.layout.charts.length,24)
  assert.ok(baked.layout.width<=32)
  await maps.importResult(JSON.stringify(baked))
  assert.equal(maps.diagnostics().valid,true)
})

test('La preparación adapta un atlas denso y un volumen extenso antes de ejecutar transporte',t=>{
  const {scene,lights}=setup(t,2200)
  const transport=bakeSettings('Production')
  const importance=[-300,-25,-200,300,25,200]
  const request={transport,atlas:{maxTextureSize:1024,sourceUV:{}},indirect:{importance}}
  const {lightmaps,indirect}=prepareLightingBuild(scene,lights,request)
  assert.deepEqual(prepareLightingBuild(scene,lights,request),{lightmaps,indirect})
  assert.equal(lightmaps.settings.texelsPerEdge,2)
  assert.ok(lightmaps.transport.rays<transport.rays)
  assert.ok(2200*3*lightmaps.transport.rays*transport.bounces<=transport.maxRays)
  assert.deepEqual(indirect.settings.bounds,importance)
  assert.ok(indirect.settings.spacing>1)
  assert.equal(indirect.transport.rays,transport.rays)
  const probes=planVolume(indirect.settings).probes
  assert.ok(probes*indirect.transport.rays*transport.bounces<=transport.maxRays)
  assert.ok(planVolume(prepareSceneVolume(scene,importance)).probes>=probes)
})

test('El parpadeo de una luz Stationary conserva el atlas y las sondas durante el trabajo real',async t=>{
  const {maps,volume,lights}=setup(t)
  const candle={id:'candle',kind:'Point',mobility:'Stationary',color:[1,.6,.25],intensity:1,bakeIntensity:2,
    position:[.2,1,.2],direction:[0,0,-1],range:5,innerAngle:0,outerAngle:.5,enabled:true,
    castShadow:true,shadowExtent:9,shadowBias:0,shadowNormalBias:0,priority:0}
  lights.set(candle)
  const revision=lights.getBakeRevision()
  let ticks=0
  const animate=()=>{ lights.set({...candle,intensity:++ticks%2?0:3}) }
  const settings=bakeSettings('Preview')
  const atlas=await maps.build(settings,undefined,{onProgress:animate})
  assert.ok(ticks>0)
  const beforeVolume=ticks
  const indirect=await volume.build(settings,{bounds:[0,1,0,1,2,1],spacing:1,maxProbes:8,maxBytes:512},{onProgress:animate})
  assert.ok(ticks>beforeVolume)
  assert.equal(lights.getBakeRevision(),revision)
  assert.equal(lights.get('candle').intensity,ticks%2?0:3)
  assert.equal(lights.listBakeLights()[0].intensity,2)
  animate()
  await maps.importResult(JSON.stringify(atlas))
  await volume.importResult(JSON.stringify(indirect))
  assert.equal(maps.diagnostics().valid,true)
  assert.equal(volume.diagnostics().valid,true)
  lights.set({...candle,bakeIntensity:4})
  assert.equal(maps.diagnostics().valid,false)
  assert.equal(volume.diagnostics().valid,false)
})
