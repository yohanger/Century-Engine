import test from 'node:test'
import assert from 'node:assert/strict'
import { Worker } from 'node:worker_threads'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ShaderChunk } from 'three'
import { CenturyRadiance, LightRegistry, shadowProfiles } from '../modules/century-radiance/dist/index.js'
import { RadianceSceneSession } from '../engine/integrations/radiance/session.js'
import { captureHostLights } from '../engine/integrations/radiance/light-snapshot.js'
import { lightMethods } from '../engine/runtime/events/play-light.js'
import { PointLight } from 'three'
import { normalizeNodeMobility, mobilityResolver } from '../engine/runtime/nodes/mobility.js'
import { captureHostSpatial } from '../engine/integrations/radiance/spatial-snapshot.js'
import { editorSourceFingerprint } from './editor-build-fingerprint.mjs'
import { PerfMonitor } from '../engine/runtime/render/perf.js'
import { fixPointShadowFilter } from '../modules/century-radiance/adapters/three/PointShadowFilter.ts'

test('point PCF uses per-tap depth in the actual bundled WebGL shader', () => {
  const source = ShaderChunk.shadowmap_pars_fragment
  const fixed = fixPointShadowFilter(source)
  const basic = source.indexOf('float getPointShadow( samplerCube shadowMap')
  assert.ok(basic > 0)
  assert.notEqual(fixed, source)
  assert.match(fixed, /texture\( shadowMap, vec4\( direction, referenceDepth \) \)/)
  assert.equal(fixed.slice(fixed.indexOf('float getPointShadow( samplerCube shadowMap')), source.slice(basic))
  assert.equal(fixPointShadowFilter(fixed), fixed)
})

class WorkerEndpoint extends EventTarget {
  constructor() {
    super()
    this.worker = new Worker(new URL('../modules/century-radiance/dist/workers/RadianceNodeWorker.js', import.meta.url))
    this.worker.on('message', data => this.dispatchEvent(new MessageEvent('message', { data })))
    this.worker.on('error', error => { const event = new Event('error'); Object.defineProperty(event, 'message', { value: error.message }); this.dispatchEvent(event) })
  }
  postMessage(data, transfer = []) { this.worker.postMessage(data, transfer) }
  terminate() { void this.worker.terminate() }
}
const matrix = (x=0,y=0,z=0) => ({ elements:[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1], determinant:()=>1 })
const native = (type, props={}) => ({ isLight:true, type, visible:true, intensity:4, color:{r:0.2,g:0.4,b:0.8}, matrixWorld:matrix(4,5,6), updateWorldMatrix(){}, decay:2, distance:10, shadow:{bias:-0.001,normalBias:0.04,camera:{right:20}}, castShadow:true, ...props })
function hostFixture() {
  const gl = { texStorage2D(){}, isContextLost:()=>false }
  const objects=[], nodes=new Map(), all=[]
  const graph={host:{project:{objects}}, nodes, terrains:[], vp:{pipeline:{renderer:{isWebGLRenderer:true,getContext:()=>gl}},scene:{traverse:fn=>all.forEach(fn)}}}
  const add = (id,type,light,mode='dynamic') => { const root={userData:{light},visible:true}; light.parent=root; nodes.set(id,root); objects.push(normalizeNodeMobility({id,type:'light',light:{type,mode,shadow:light.castShadow}})); all.push(light); return root }
  const addMesh = (id,geometry,material,gi='lightmap',x=0) => {
    const mesh={isMesh:true,geometry,material,children:[],userData:{},visible:true,castShadow:true,receiveShadow:true,matrixWorld:matrix(x),updateWorldMatrix(){}}
    nodes.set(id,mesh);objects.push({id,type:'mesh',mobility:gi==='probes'?'Movable':'Static',receiveIndirect:gi!=='off'});return mesh
  }
  return {graph,gl,all,add,addMesh,objects,nodes}
}
const geometry = () => ({ attributes:{position:{count:3,itemSize:3,getX:i=>[0,1,0][i],getY:i=>[0,0,1][i],getZ:()=>0}}, drawRange:{start:0,count:Infinity} })
const material = () => ({ isMeshStandardMaterial:true, color:{r:1,g:1,b:1},roughness:0.5,metalness:0,visible:true })
function moduleApi(created, canvas = null) {
  return {browserConsumerApiVersion:1,LightRegistry,shadowProfiles,createBrowserRadiance(){
    const backend={name:'test', live:0,getContextEventTarget:()=>canvas,initialize(){this.live=1;return {webgl2:true}},reset(){this.live=0},dispose(){this.live=0},contextLost(){this.live=0},getDiagnostics(){return {liveResources:this.live}}}
    const module=new CenturyRadiance(backend,{workerFactory:()=>new WorkerEndpoint()});created.push({module,backend});return module
  }}
}

test('effective light inspection maps host mobility, linear color, world pose and target without touching native owners',()=>{
  const f=hostFixture();const point=native('PointLight',{isPointLight:true});f.add('point','omni',point,'mixed')
  f.add('sun','directional',native('DirectionalLight',{isDirectionalLight:true,target:{matrixWorld:matrix(4,5,5),updateWorldMatrix(){}}}),'baked')
  const report=captureHostLights(f.graph);assert.equal(report.blockers.length,0);assert.equal(report.descriptors.length,2)
  assert.deepEqual(report.descriptors[0].position,[4,5,6]);assert.deepEqual(report.descriptors[0].color,[0.2,0.4,0.8]);assert.equal(report.descriptors[0].mobility,'Stationary')
  assert.equal(report.descriptors[1].mobility,'Static');assert.deepEqual(report.descriptors[1].direction,[0,0,-1]);assert.equal(point.intensity,4);assert.equal(point.castShadow,true)
})
test('native attenuation and unbounded range are preserved; invalid lights remain blockers; area remains complementary',()=>{
  const f=hostFixture();f.add('old','omni',native('PointLight',{isPointLight:true,decay:1}));f.add('infinite','omni',native('PointLight',{isPointLight:true,distance:0,shadow:{bias:-0.001,normalBias:0.04,camera:{near:0.1,far:12}}}));Object.assign(f.objects.at(-1).light,{shadowNear:0.1,shadowFar:12});
  f.add('invalid','omni',native('PointLight',{isPointLight:true,decay:3}));f.add('no-clip','omni',native('PointLight',{isPointLight:true,distance:0}));f.objects.at(-1).light.shadowFar=0;
  f.add('rect','area',native('RectAreaLight',{isRectAreaLight:true}));f.all.push(native('HemisphereLight',{uuid:'hemi'}))
  const d=captureHostLights(f.graph);assert.deepEqual(d.blockers.map(x=>x.code),['attenuation','shadow-clip']);assert.deepEqual(d.exclusions.map(x=>x.code),['complementary-area','auxiliary-light']);assert.equal(d.descriptors.length,2);assert.equal(d.descriptors[0].decay,1);assert.equal(d.descriptors[1].range,0);assert.equal(d.descriptors[1].shadowFar,12);const registry=new LightRegistry();for(const descriptor of d.descriptors)registry.set(descriptor);assert.equal(registry.get('old').decay,1);assert.equal(registry.get('infinite').shadowNear,0.1)
})

test('a stale native bake mask does not suppress a Static light in Radiance', () => {
  const f = hostFixture()
  const light = native('PointLight', { isPointLight: true })
  const root = f.add('static-light', 'omni', light, 'baked')
  root.userData.bakedOff = true
  const members = new Map(f.objects.map(obj => [obj.id, obj]))
  const { blockers, descriptors } = captureHostLights(f.graph, members)
  assert.deepEqual(blockers, [])
  assert.equal(descriptors.length, 1)
  const registry = new LightRegistry()
  registry.set(descriptors[0])
  const bakedLights = registry.listBakeLights()
  assert.equal(bakedLights.length, 1)
  const [baked] = bakedLights
  assert.equal(baked.id, 'static-light')
  assert.equal(baked.mobility, 'Static')
  assert.equal(baked.enabled, true)
  assert.equal(baked.intensity, light.intensity)
})
test('spatial snapshot shares geometry and material, excludes nested authored roots and records unsupported surfaces',()=>{
  const f=hostFixture(),g=geometry(),m=material();const a=f.addMesh('a',g,m),b=f.addMesh('b',g,m,'probes',5);a.children.push(b)
  f.addMesh('multi',g,[m,m]);f.addMesh('off',g,m,'off');const report=captureHostSpatial(f.graph)
  assert.equal(report.geometries.length,1);assert.equal(report.materials.length,1);assert.equal(report.primitives.length,3);assert.deepEqual(report.primitives.map(p=>p.mobility),['Static','Movable','Static']);assert.equal(report.primitives[2].receiveIndirect,false);assert.deepEqual(report.omissions.map(x=>x.code),['material-layout']);assert.equal(report.bytes,84)
  assert.equal(captureHostSpatial(f.graph,1).primitives.length,0)
})
test('shared session uses actual Radiance registries and real Node worker; stable light edit and reset do not mutate host',async t=>{
  const f=hostFixture(),created=[];const light=native('PointLight',{isPointLight:true});f.add('p','omni',light);const g=geometry(),m=material();f.addMesh('a',g,m);f.addMesh('b',g,m,'probes',5)
  const api=moduleApi(created),session=new RadianceSceneSession(f.graph,async()=>api);t.after(()=>session.dispose())
  const [a,b]=await Promise.all([session.prepare(),session.prepare()]);assert.equal(a,b);assert.equal(created.length,1)
  let d=await session.inspectLights();assert.equal(d.lights.lights,1);assert.equal(d.authority,'native-host');const rev=d.lights.revision
  d=await session.inspectLights();assert.equal(d.lights.revision,rev);light.intensity=8;d=await session.inspectLights();assert.equal(a.lights.get('p').intensity,8);assert.equal(d.lights.revision,rev+1)
  d=await session.inspectSpatial();assert.equal(d.spatial.registry.geometries,1);assert.equal(d.spatial.registry.primitives,2);assert.equal(d.spatial.registry.workerBuilds,1);assert.equal(a.scene.raycast([5.2,0.2,1],[0,0,-1]).primitiveId,'node:b:root')
  assert.equal(light.visible,true);assert.equal(light.intensity,8);assert.equal(f.objects.length,3)
  session.reset();assert.equal(created[0].backend.live,0);assert.equal(session.diagnostics().state,'idle');assert.notEqual(await session.prepare(),a)
})
test('late module import cannot publish after scene reset or disposal',async()=>{
  const f=hostFixture(),created=[];let resolve;const session=new RadianceSceneSession(f.graph,()=>new Promise(r=>{resolve=r}))
  const pending=session.prepare();session.reset();resolve(moduleApi(created));await assert.rejects(pending,/cancelled/);assert.equal(created.length,0);assert.equal(session.diagnostics().state,'idle');session.dispose();await assert.rejects(session.prepare(),/disposed/)
})
test('unsupported API and non-WebGL2 renderer do not initialize a second backend',async()=>{
  const f=hostFixture(),created=[];const session=new RadianceSceneSession(f.graph,async()=>({...moduleApi(created),browserConsumerApiVersion:2}));await assert.rejects(session.prepare(),/Incompatible/);assert.equal(created.length,0)
  f.graph.vp.pipeline.renderer.isWebGLRenderer=false;await assert.rejects(session.prepare(),/WebGL2/);assert.equal(created.length,0);session.dispose()
})
test('editor build fingerprint includes Radiance functional sources but not documents or build outputs', t=>{
  const root=mkdtempSync(join(tmpdir(),'radiance-fingerprint-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const put=(name,text)=>{mkdirSync(join(root,name,'..'),{recursive:true});writeFileSync(join(root,name),text)}
  for(const name of ['apps/editor/bootstrap/main.js','apps/authoring/editor.js','apps/runtime-app/main.js','apps/shared/ui/styles.css','apps/assets/icon.png','engine/runtime/index.js','public/index.png','index.html','vite.config.js','package.json','package-lock.json','modules/century-radiance/adapters/browser.ts','modules/century-radiance/src/index.ts','modules/century-radiance/package.json'])put(name,'one')
  const start=editorSourceFingerprint(root);put('modules/century-radiance/docs/history.md','new');put('modules/century-radiance/dist/index.js','generated');assert.deepEqual(editorSourceFingerprint(root),start);put('modules/century-radiance/src/index.ts','two');assert.notEqual(editorSourceFingerprint(root).sha256,start.sha256)
})


test('pending initialization is cancelled when the graphical world changes on the same renderer',async t=>{
  const f=hostFixture(),created=[],resolvers=[];
  const session=new RadianceSceneSession(f.graph,()=>new Promise(r=>resolvers.push(r)));t.after(()=>session.dispose())
  const prior=session.prepare();const rejected=assert.rejects(prior,/cancelled/)
  f.graph.vp.scene={traverse:fn=>f.all.forEach(fn)}
  const next=session.prepare();assert.equal(resolvers.length,2)
  resolvers[0](moduleApi(created));await rejected;assert.equal(created.length,0)
  resolvers[1](moduleApi(created));const active=await next;assert.equal(created.length,1);assert.equal(await session.prepare(),active)
})
test('a mounted world owns an independent session even when sharing the same WebGL2 context',async t=>{
  const f=hostFixture(),created=[],session=new RadianceSceneSession(f.graph,async()=>moduleApi(created));t.after(()=>session.dispose())
  const a=await session.prepare();f.graph.vp.scene={traverse:fn=>f.all.forEach(fn)}
  const b=await session.prepare();assert.notEqual(a,b);assert.equal(a.getDiagnostics().state,'disposed');assert.equal(b.getDiagnostics().state,'ready');assert.equal(created[0].backend.live,0)
})


test('reconciling the same scene retains BLAS, refits movable transforms and retires only unused resources',async t=>{
  const f=hostFixture(),created=[],session=new RadianceSceneSession(f.graph,async()=>moduleApi(created));t.after(()=>session.dispose())
  const g=geometry(),m=material(),a=f.addMesh('a',g,m),b=f.addMesh('b',g,m,'probes',5)
  const module=await session.prepare();let result=await session.inspectSpatial();const initial=result.spatial.registry
  const staticRevision=module.scene.getStaticRevision(),aBefore=module.scene.getPrimitive('node:a:root'),bBefore=module.scene.getPrimitive('node:b:root')
  result=await session.inspectSpatial();assert.equal(result.spatial.registry.workerBuilds,initial.workerBuilds);assert.equal(module.scene.getStaticRevision(),staticRevision);assert.equal(result.spatial.registry.revision,initial.revision)
  b.matrixWorld=matrix(7);result=await session.inspectSpatial();assert.equal(result.spatial.registry.workerBuilds,initial.workerBuilds);assert.ok(result.spatial.registry.refits>initial.refits);assert.equal(module.scene.getStaticRevision(),staticRevision);assert.equal(module.scene.raycast([7.2,.2,1],[0,0,-1]).primitiveId,'node:b:root')
  const distinct=geometry();distinct.attributes.position.getX=i=>[0,2,0][i];b.geometry=distinct;result=await session.inspectSpatial();assert.equal(result.spatial.registry.workerBuilds,initial.workerBuilds+1);assert.equal(result.spatial.registry.geometries,2);assert.equal(module.scene.getPrimitive('node:a:root').geometryId,aBefore.geometryId);assert.notEqual(module.scene.getPrimitive('node:b:root').geometryId,bBefore.geometryId)
  f.nodes.delete('a');f.objects.splice(f.objects.findIndex(o=>o.id==='a'),1);result=await session.inspectSpatial();assert.equal(result.spatial.registry.geometries,1);assert.equal(result.spatial.registry.materials,1);assert.equal(module.scene.getGeometry(aBefore.geometryId),undefined);assert.equal(module.scene.getPrimitive('node:a:root'),undefined)
  assert.equal(a.geometry,g);assert.equal(b.geometry,distinct)
})

test('in-place position edits rebuild the affected geometry even when identity and triangle count are unchanged',async t=>{
  const f=hostFixture(),created=[],session=new RadianceSceneSession(f.graph,async()=>moduleApi(created));t.after(()=>session.dispose())
  const g=geometry(),m=material();f.addMesh('a',g,m);f.addMesh('b',geometry(),m,'probes',5)
  const module=await session.prepare();const initial=(await session.inspectSpatial()).spatial.registry
  g.attributes.position.getX=i=>[0,2,0][i]
  const result=(await session.inspectSpatial()).spatial.registry;assert.equal(result.workerBuilds,initial.workerBuilds+1);assert.equal(result.geometries,2);assert.ok(module.scene.raycast([1.2,.2,1],[0,0,-1]));assert.equal(module.scene.getPrimitive('node:b:root').geometryId,'geometry:1')
})


test('mobility is authored independently of GI and inherited through nonspatial parents',()=>{
  const f=hostFixture(),g=geometry(),m=material();f.addMesh('door',g,m,'probes');f.addMesh('child',g,m);
  const logical={id:'logical',type:'node',parentId:'door'};f.objects.push(logical);f.objects[1].parentId=logical.id;f.objects[1].gi='lightmap';
  assert.equal(mobilityResolver(f.objects)(f.objects[1]),'Movable');
  assert.deepEqual(captureHostSpatial(f.graph).primitives.map(p=>p.mobility),['Movable','Movable']);
  f.objects[0].mobility='Static';assert.deepEqual(captureHostSpatial(f.graph).primitives.map(p=>p.mobility),['Static','Static']);
  const legacy=normalizeNodeMobility({id:'legacy',type:'mesh',gi:'lightmap'});assert.equal(legacy.mobility,'Movable');assert.equal(Object.hasOwn(legacy,'gi'),false);
  const excluded=normalizeNodeMobility({type:'mesh',mobility:'Static',gi:'off'});assert.equal(excluded.mobility,'Static');assert.equal(excluded.receiveIndirect,false);
  const l=normalizeNodeMobility({type:'light',light:{type:'spot',mode:'mixed'}});assert.equal(l.mobility,'Stationary');assert.equal(Object.hasOwn(l.light,'mode'),false);
  assert.equal(normalizeNodeMobility({type:'rigidbody3d',mobility:'Static'}).mobility,'Movable');
})

test('shadow flags respect the ownership of nested primitive meshes', async () => {
  const { objectsMethods } = await import('../engine/runtime/scene/objects.js')
  const { BoxGeometry, Group, Mesh, MeshStandardMaterial } = await import('three')
  const parent = new Group(), child = new Group()
  const geometry = new BoxGeometry(), material = new MeshStandardMaterial()
  const parentMesh = new Mesh(geometry, material), childMesh = new Mesh(geometry, material)
  child._lfNodeOwner = { type: 'primitive', castShadow: false }
  child.add(childMesh)
  parent.add(parentMesh, child)
  objectsMethods._applyShadowFlags(child, child._lfNodeOwner)
  objectsMethods._applyShadowFlags(parent, { type: 'primitive', castShadow: true })
  assert.equal(parentMesh.castShadow, true)
  assert.equal(childMesh.castShadow, false)
  assert.equal(childMesh.receiveShadow, true)
  geometry.dispose()
  material.dispose()
})

test('environment nodes supply native world bounds, reflection descriptors and a SkyMap source',async()=>{
 const {captureHostEnvironment}=await import('../engine/integrations/radiance/environment-snapshot.js');const f=hostFixture();
 const put=(id,type,props={},x=0,scale=1)=>{const m=matrix(x);m.elements[0]=m.elements[5]=m.elements[10]=scale;const root={visible:true,userData:{},matrixWorld:m,updateWorldMatrix(){}};f.nodes.set(id,root);f.objects.push({id,type,props,mobility:'Static'});return root};
 put('sky','skyMap'); f.objects[0].materialId='sky-material'; f.graph.host.project.materials=[{id:'sky-material',mat:{shader:'builtin:skybox',environment:{assetId:'hdr'}}}];put('light','skyLight',{source:'SpecifiedCubemap',skyMapId:'sky',intensity:2});
 put('sphere','sphereReflectionCapture',{blend:1,priority:2},4,8);put('box','boxReflectionCapture',{blend:1},8,6);put('volume','lightmassImportanceVolume',{weight:4},0,12);
 const s=captureHostEnvironment(f.graph);assert.equal(s.skyMap.assetId,'hdr');assert.equal(s.sky.skyMapId,'sky');assert.equal(s.sky.mobility,'Static');assert.deepEqual(s.captures[0],{id:'sphere',center:[4,0,0],priority:2,blend:1,shape:'Sphere',radius:4});assert.deepEqual(s.captures[1].halfExtent,[3,3,3]);assert.deepEqual(s.importance.bounds,[-6,-6,-6,6,6,6]);
 const sky = f.objects.find(o=>o.id==='sky'), light = f.objects.find(o=>o.id==='light')
 sky.props.syncCelestial = true
 light.props.skyMapId = ''
 assert.equal(captureHostEnvironment(f.graph).sky.skyMapId, 'sky')
 assert.equal(captureHostEnvironment(f.graph).sky.mobility, 'Movable')
 assert.equal(light.props.skyMapId, '')
 light.props.assetId = 'own-cube'
 assert.equal(captureHostEnvironment(f.graph).sky.skyMapId, '')
 assert.equal(captureHostEnvironment(f.graph).sky.mobility, 'Static')
 f.objects.push({id:'door',type:'node3d',mobility:'Movable'});f.objects.find(o=>o.id==='box').parentId='door';assert.throws(()=>captureHostEnvironment(f.graph),/jerarquía móvil/);
});

test('SkyMap uses shared decoded HDR without emitting until a native Sky Light references it',async t=>{
 const {RadianceEnvironmentSession}=await import('../engine/integrations/radiance/environment-session.js');const {validateCube}=await import('../modules/century-radiance/dist/index.js');
 const f=hostFixture(),created=[],api=moduleApi(created),instance=api.createBrowserRadiance();await instance.initialize();t.after(()=>instance.dispose());
 const cube={size:1,rgb:Array(18).fill(.5)};let loads=0,disposed=0;f.graph.host.assetData=async()=>{loads++;return {name:'sky.json',bytes:new TextEncoder().encode(JSON.stringify(cube))}};
 const add=(id,type,props)=>{f.objects.push({id,type,props,mobility:'Static'});f.nodes.set(id,{visible:true,userData:{},matrixWorld:matrix(),updateWorldMatrix(){}})};
 add('sky','skyMap',{}); f.objects[0].materialId='sky-material'; f.graph.host.project.materials=[{id:'sky-material',mat:{shader:'builtin:skybox',environment:{assetId:'hdr'}}}];
 const scene={background:'original'},calls=[];
 class Adapter {createBackground(c){assert.deepEqual(c,cube);return {dispose(){disposed++}}} sync(enabled){calls.push(enabled)} detach(){} dispose(){} status(){return {}}}
 const session=new RadianceEnvironmentSession(f.graph,instance,{...api,validateCube,ThreeEnvironmentAdapter:Adapter},{},scene,new Map());t.after(()=>session.dispose());
 await session.configure(null);assert.equal(instance.lights.hasSky(),false);session.render(1,()=>assert.notEqual(scene.background,'original'),()=>false);assert.equal(scene.background,'original');assert.deepEqual(calls,[false]);
 add('light','skyLight',{skyMapId:'sky',source:'SpecifiedCubemap',intensity:2});await session.configure(null);assert.equal(loads,1);assert.equal(instance.lights.getSky().intensity,2);assert.deepEqual(instance.lights.getSky().cube,cube);session.render(1,()=>{},()=>false);assert.deepEqual(calls,[false,true]);session.dispose();assert.equal(disposed,1);
});

test('visual adapter is owned by the world even without an initialized lighting module',()=>{
  const f=hostFixture(), session=new RadianceSceneSession(f.graph), other=new RadianceSceneSession(f.graph)
  const owned=[];const create=renderer=>{const adapter={renderer,resets:0,disposals:0,resetExposure(){this.resets++},dispose(){this.disposals++},diagnostics(){return {targets:0}}};owned.push(adapter);return adapter}
  const first=session.visualAdapter(create);assert.equal(session.visualAdapter(create),first);assert.notEqual(other.visualAdapter(create),first)
  session.resetVisualExposure();assert.equal(first.resets,1);assert.equal(session.diagnostics().visual.targets,0)
  f.graph.vp.pipeline.renderer={isWebGLRenderer:true,getContext:()=>f.gl}
  const next=session.visualAdapter(create);assert.notEqual(next,first);assert.equal(first.disposals,1)
  session.reset();assert.equal(next.disposals,1);assert.equal(session.diagnostics().visual,null)
  session.dispose();assert.throws(()=>session.visualAdapter(create),/disposed/);other.dispose();assert.equal(owned.every(a=>a.disposals===1),true)
})


test('native shadow descriptors consume authored requests and timeline, never raster camera state',()=>{
  const f=hostFixture();const sun=native('DirectionalLight',{isDirectionalLight:true,target:{matrixWorld:matrix(4,5,5),updateWorldMatrix(){}}});const root=f.add('sun','directional',sun,'mixed');
  const authored=f.objects[0].light;Object.assign(authored,{shadow:true,shadowDistance:18,shadowBias:.0002,shadowNormalBias:.03,shadowRes:1024});
  sun.castShadow=false;sun.shadow.bias=-.01;sun.shadow.camera.right=500;sun.shadow.camera.near=.5;sun.shadow.camera.far=250;
  const registry=new LightRegistry();let d=captureHostLights(f.graph).descriptors[0];registry.set(d);
  assert.equal(d.castShadow,true);assert.equal(d.shadowExtent,18);assert.equal(d.shadowBias,-.0002);assert.equal(d.shadowNormalBias,.03);assert.equal(d.shadowNear,undefined);assert.equal(d.shadowFar,undefined);
  const original=structuredClone(authored),revision=registry.getRevision();sun.shadow.camera.right=4;sun.shadow.bias=-.005;registry.set(captureHostLights(f.graph).descriptors[0]);assert.equal(registry.getRevision(),revision);
  root.userData.timelineLight={shadowDistance:9,shadowBias:.00015,shadowNormalBias:.02};d=captureHostLights(f.graph).descriptors[0];registry.set(d);
  assert.equal(d.shadowExtent,9);assert.equal(d.shadowBias,-.00015);assert.equal(d.shadowNormalBias,.02);assert.deepEqual(authored,original);
  delete root.userData.timelineLight;assert.equal(captureHostLights(f.graph).descriptors[0].shadowExtent,18);
  root.userData.rtShadow=false;assert.equal(captureHostLights(f.graph).descriptors[0].castShadow,false);assert.deepEqual(authored,original);delete root.userData.rtShadow;assert.equal(captureHostLights(f.graph).descriptors[0].castShadow,true);
});

test('unbounded light retains bounded shadow request independent of native camera, defaults match Radiance',()=>{
  const f=hostFixture();f.add('local','omni',native('PointLight',{isPointLight:true,distance:0}));
  const report=captureHostLights(f.graph),d=report.descriptors[0];assert.deepEqual(report.blockers,[]);assert.equal(d.range,0);assert.equal(d.shadowFar,9);assert.equal(d.shadowExtent,9);assert.equal(d.shadowBias,-.00015);assert.equal(d.shadowNormalBias,.02);new LightRegistry().set(d);
});


function contextFixture() {
  const f = hostFixture(), canvas = new EventTarget()
  let lost = false, renders = 0
  f.gl.isContextLost = () => lost
  f.graph.vp.pipeline.renderer.domElement = canvas
  f.graph.vp.requestRender = () => { renders++ }
  return { ...f, canvas, renders: () => renders, lose() {
    lost = true
    const event = new Event('webglcontextlost', { cancelable: true })
    canvas.dispatchEvent(event)
    assert.equal(event.defaultPrevented, true)
  }, restore() { lost = false; canvas.dispatchEvent(new Event('webglcontextrestored')) } }
}

test('host releases visual resources at loss, preserves CPU light registry and reuses recovered Radiance generation', async t => {
  const f = contextFixture(), created = []
  const session = new RadianceSceneSession(f.graph, async () => moduleApi(created, f.canvas))
  t.after(() => session.dispose())
  const root = f.add('p', 'omni', native('PointLight', { isPointLight: true }))
  session.setLight(f.objects[0], root)
  const instance = await session.prepare()
  await session.inspectLights()
  const generation = instance.getDiagnostics().generation
  let disposals = 0
  const create = () => ({ dispose() { disposals++ }, diagnostics() { return {} } })
  const first = session.visualAdapter(create)
  f.lose()
  assert.equal(disposals, 1)
  assert.equal(session.diagnostics().visual, null)
  assert.equal(session.diagnostics().context.lost, true)
  assert.equal(session.diagnostics().state, 'context-lost')
  assert.equal(instance.getDiagnostics().contextLosses, 1)
  assert.equal(created[0].backend.live, 0)
  let draws = 0
  session.drawDirect(true, () => { draws++ })
  assert.equal(draws, 0)
  await assert.rejects(session.prepare(), /live WebGL2/)
  f.restore()
  assert.equal(await session.prepare(), instance)
  assert.equal(created.length, 1)
  assert.equal(instance.getDiagnostics().generation, generation + 1)
  assert.equal(session.diagnostics().context.restores, 1)
  assert.equal(instance.lights.get('p').id, 'p')
  assert.equal(created[0].backend.live, 1)
  assert.notEqual(session.visualAdapter(create), first)
  assert.ok(f.renders() > 0)
  session.dispose()
  assert.equal(disposals, 2)
  const losses = session.diagnostics().context.losses
  f.canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
  assert.equal(session.diagnostics().context.losses, losses)
})

test('loss during preparation cancels stale import; restored world initializes once', async t => {
  const f = contextFixture(), created = [], resolvers = []
  const session = new RadianceSceneSession(f.graph, () => new Promise(resolve => resolvers.push(resolve)))
  t.after(() => session.dispose())
  const prior = session.prepare()
  const cancelled = assert.rejects(prior, /cancelled/)
  f.lose(); f.restore()
  const next = session.prepare()
  resolvers[0](moduleApi(created, f.canvas))
  await cancelled
  assert.equal(created.length, 0)
  resolvers[1](moduleApi(created, f.canvas))
  assert.equal(await session.prepare(), await next)
  assert.equal(created.length, 1)
  assert.equal(session.diagnostics().lastError, null)
})

test('parked world and active world both discard their visual generation on shared canvas loss', async t => {
  const f = contextFixture(), created = []
  const author = new RadianceSceneSession(f.graph, async () => moduleApi(created, f.canvas))
  const play = new RadianceSceneSession(f.graph, async () => moduleApi(created, f.canvas))
  t.after(() => { play.dispose(); author.dispose() })
  const saved = f.graph.vp.scene
  const first = await author.prepare()
  let authorReleased = 0, playReleased = 0
  author.visualAdapter(() => ({ dispose() { authorReleased++ }, diagnostics() { return {} } }))
  f.graph.vp.scene = { traverse() {} }
  const second = await play.prepare()
  play.visualAdapter(() => ({ dispose() { playReleased++ }, diagnostics() { return {} } }))
  f.lose()
  assert.equal(authorReleased, 1); assert.equal(playReleased, 1)
  assert.equal(first.getDiagnostics().state, 'context-lost'); assert.equal(second.getDiagnostics().state, 'context-lost')
  f.restore()
  assert.equal(await play.prepare(), second)
  play.dispose(); f.graph.vp.scene = saved
  assert.equal(await author.prepare(), first)
  assert.equal(first.getDiagnostics().generation, 2)
  assert.equal(second.getDiagnostics().state, 'disposed')
})

test('explicit recovery reuses an idle module after failed automatic restoration', async t => {
  const f = contextFixture(), created = []
  const session = new RadianceSceneSession(f.graph, async () => moduleApi(created, f.canvas))
  t.after(() => session.dispose())
  const instance = await session.prepare()
  const backend = created[0].backend, initialize = backend.initialize.bind(backend)
  let attempts = 0
  backend.initialize = () => { if (++attempts === 1) throw Error('backend unavailable during automatic recovery'); return initialize() }
  f.lose(); f.restore()
  assert.equal(instance.getDiagnostics().state, 'idle')
  assert.equal(await session.prepare(), instance)
  assert.equal(attempts, 2)
  assert.equal(created.length, 1)
  assert.equal(session.diagnostics().lastError, null)
})

test('Build All excludes concurrent build and loss cancels pending publication', async t => {
  const f = contextFixture(), created = [], resolvers = []
  const session = new RadianceSceneSession(f.graph, () => new Promise(resolve => resolvers.push(resolve)))
  t.after(() => session.dispose())
  let published = 0
  const pending = session.buildAll({ publish: () => { published++ } })
  const rejected = assert.rejects(pending, /cancelled|cancelada|cambió/)
  assert.equal(session.diagnostics().buildingAll, true)
  await assert.rejects(session.buildLighting({ publish() {} }), /operación de iluminación/)
  f.lose(); f.restore()
  resolvers[0](moduleApi(created, f.canvas))
  await rejected
  assert.equal(published, 0)
  assert.equal(session.diagnostics().buildingAll, false)
  assert.equal(session.diagnostics().lightmapPending, false)
  const ready = session.prepare(); resolvers[1](moduleApi(created, f.canvas)); await ready
  assert.equal(session.diagnostics().state, 'ready')
})

test('ordinary emitter updates do not replace the module or generation', async t => {
  const f = contextFixture(), created = []
  let releases = 0
  let untouchedCaptures = 0
  const observations = []
  class Adapter {
    renderBorrowed(ids, draw, generation, options) { observations.push(options.observeCasters); return draw() }
    dispose() { releases++ }
    diagnostics() { return {} }
  }
  const session = new RadianceSceneSession(f.graph, async () => ({ ...moduleApi(created, f.canvas), ThreeLightingAdapter: Adapter }))
  t.after(() => session.dispose())
  const light = native('PointLight', { isPointLight: true }), root = f.add('p', 'omni', light)
  const other = native('PointLight', { isPointLight: true, updateWorldMatrix() { untouchedCaptures++ } })
  const otherRoot = f.add('other', 'omni', other)
  session.setLight(f.objects[0], root)
  session.setLight(f.objects[1], otherRoot)
  const instance = await session.prepare(), generation = instance.getDiagnostics().generation
  const draw = () => session.drawDirect(true, () => 'drawn')
  assert.equal(draw(), 'drawn')
  assert.equal(untouchedCaptures, 1)
  for (let frame = 0; frame < 3; frame++) draw()
  assert.equal(untouchedCaptures, 1)
  assert.deepEqual(observations, [true, false, false, false])
  for (const enabled of [false, true, false, true]) {
    light.visible = enabled; session.setLight(f.objects[0], root); assert.equal(draw(), 'drawn')
    assert.equal(instance.lights.get('p').enabled, enabled)
  }
  light.intensity = 12; session.setLight(f.objects[0], root); draw()
  assert.equal(instance.lights.get('p').intensity, 12)
  assert.equal(untouchedCaptures, 1)
  session.removeLight(f.objects[0]); session.removeLight(f.objects[1]); f.nodes.clear(); f.objects.length = 0
  assert.equal(draw(), 'drawn'); assert.equal(instance.lights.list().length, 0)
  assert.equal(instance.getDiagnostics().generation, generation)
  assert.equal(session.diagnostics().context.losses, 0)
  assert.equal(releases, 0)
})


test('gameplay synchronization preserves the Stationary bake and rejects incompatible native edits', async t => {
  const f = contextFixture(), created = []
  class Adapter { renderBorrowed(ids, draw) { return draw() } dispose() {} diagnostics() { return {} } }
  const session = new RadianceSceneSession(f.graph, async () => ({ ...moduleApi(created, f.canvas), ThreeLightingAdapter: Adapter }))
  t.after(() => session.dispose())
  const light = native('PointLight', { isPointLight: true }), root = f.add('stationary', 'omni', light, 'mixed')
  root.userData.fx = { style: 1, base: 4 }
  session.setLight(f.objects[0], root)
  const instance = await session.prepare(), draw = () => session.drawDirect(true, () => 'drawn')
  assert.equal(draw(), 'drawn')
  const before = instance.lights.listBakeLights(), revision = instance.lights.getBakeRevision()
  f.graph.isPlaying = true
  light.intensity = 8; root.userData.fx.base = 8; light.color.r = .8
  assert.equal(draw(), 'drawn')
  assert.equal(instance.lights.get('stationary').intensity, 8)
  assert.deepEqual(instance.lights.listBakeLights(), before)
  assert.equal(instance.lights.getBakeRevision(), revision)
  light.visible = false; assert.equal(draw(), 'drawn')
  assert.equal(instance.lights.get('stationary').enabled, false)
  assert.equal(instance.lights.getBakeRevision(), revision)
  light.distance = 20
  assert.throws(draw, /Stationary light runtime edit/)
  assert.equal(instance.lights.get('stationary').range, 10)
  assert.deepEqual(instance.lights.listBakeLights(), before)
  light.distance = 10; f.graph.isPlaying = false
  assert.equal(draw(), 'drawn')
  assert.ok(instance.lights.getBakeRevision() > revision)
})

test('GPU profiler discards queries of the lost context and reacquires the extension after restoration', () => {
  const oldExtension = { TIME_ELAPSED_EXT: 1 }, newExtension = { TIME_ELAPSED_EXT: 2 }
  let extension = oldExtension, invalidCalls = 0, lost = false, created = 0
  const gl = {
    getExtension: () => extension,
    createQuery: () => ({ id: ++created }),
    beginQuery() { if (lost) invalidCalls++ },
    endQuery() { if (lost) invalidCalls++ },
    deleteQuery() { if (lost) invalidCalls++ },
  }
  const monitor = new PerfMonitor({ getContext: () => gl })
  monitor.gpu.begin('old')
  monitor.gpu.end()
  monitor.gpu.begin('active')
  assert.equal(monitor.gpu.pending.length, 1)
  assert.ok(monitor.gpu.active)
  const sink = monitor.gpu.sinkFrame
  lost = true; monitor.contextLost()
  assert.equal(monitor.gpu.active, null)
  assert.equal(monitor.gpu.pending.length, 0)
  assert.equal(monitor.gpu.supported, false)
  monitor.gpu.begin('lost')
  assert.equal(invalidCalls, 0)
  lost = false; extension = newExtension; monitor.contextRestored()
  assert.equal(monitor.gpu.ext, newExtension)
  assert.equal(monitor.gpu.sinkFrame, sink)
  monitor.gpu.begin('restored')
  assert.ok(monitor.gpu.active)
  monitor.dispose()
  assert.equal(invalidCalls, 0)
})

test('stale environmental archive keeps live SkyMap configured; movable light edits do not trigger another restore', async t => {
  const f = contextFixture(), created = [], logs = []
  const { validateCube } = await import('../modules/century-radiance/dist/index.js')
  const sky = { id: 'sky', type: 'skyMap', mobility: 'Static', materialId: 'sky-material', props: {} }
  const root = { visible: true, userData: {}, children: [], matrixWorld:matrix(), updateWorldMatrix(){} }
  f.objects.push(sky); f.nodes.set(sky.id, root)
  f.graph.host.project.materials = [{ id:'sky-material', mat:{shader:'builtin:skybox',environment:{assetId:'sky-file'}} }]
  const point = native('PointLight', { isPointLight: true }), pointRoot = f.add('p', 'omni', point)
  pointRoot.children = []
  const skyCube = { size: 1, rgb: Array(18).fill(.5) }
  f.graph.host.project.environment = { radianceEnvironment: JSON.stringify({ schema: 'century-native-environment/v1', captures: 'stale' }) }
  f.graph.host.assetData = async () => ({ name: 'sky.json', bytes: new TextEncoder().encode(JSON.stringify(skyCube)) })
  f.graph.host.log = message => logs.push(message)
  f.graph.vp.scene.background = 'original'
  let imports = 0, skyDraws = 0
  class Env {
    createBackground(cube) { assert.deepEqual(cube, skyCube); return { dispose() {} } }
    captureTextures() { return [] }
    discardVisibility() {}
    discardCaptures() {}
    async importCaptures() { imports++; throw Error('Environmental capture archive is stale') }
    setMeshes() {}
    sync() {}
    detach() {}
    dispose() {}
    status() { return {} }
  }
  class Lighting { renderBorrowed(ids, draw) { return draw() } dispose() {} diagnostics() { return {} } }
  const session = new RadianceSceneSession(f.graph, async () => ({ ...moduleApi(created, f.canvas), validateCube, ThreeEnvironmentAdapter: Env, ThreeLightingAdapter: Lighting }))
  t.after(() => session.dispose())
  session.setLight(sky, root); session.setLight(f.objects[1], pointRoot)
  await session.prepare()
  const draw = () => session.drawDirect(true, () => { if (f.graph.vp.scene.background !== 'original') skyDraws++ })
  const settle = async () => {
    const until = performance.now() + 2000
    while (session.diagnostics().lightmapPending && performance.now() < until) await new Promise(resolve => setImmediate(resolve))
    assert.equal(session.diagnostics().lightmapPending, false)
  }
  draw(); await settle(); draw()
  assert.equal(session.diagnostics().environmentConfigured, true)
  assert.equal(session.diagnostics().environmentArchiveRestored, false)
  assert.match(session.diagnostics().environmentError, /stale/)
  assert.equal(imports, 1); assert.equal(logs.length, 1); assert.equal(skyDraws, 1)
  const epoch = session.diagnostics().context.spatialEpoch
  for (let i = 0; i < 4; i++) {
    point.visible = i % 2 === 0
    session.markSpatialDirty(f.objects[1], pointRoot)
    draw(); await settle()
  }
  assert.equal(session.diagnostics().context.spatialEpoch, epoch)
  assert.equal(imports, 1)
  assert.equal(skyDraws, 5)
  assert.equal(f.graph.vp.scene.background, 'original')
  f.objects[1].mobility = 'Static'
  session.markSpatialDirty(f.objects[1], pointRoot)
  draw(); await settle(); draw()
  assert.equal(imports, 1, 'confirmed edits do not reimport a stale capture')
  assert.equal(session.diagnostics().environmentConfigured, true)
  assert.equal(session.diagnostics().environmentArchiveRestored, false)
  assert.equal(skyDraws, 7)
  session.markSpatialDirty()
  draw()
  assert.equal(skyDraws, 8, 'the configured background remains visible while spatial data is stale')
  assert.equal(f.graph.vp.scene.background, 'original')
  await settle(); draw()
  assert.equal(skyDraws, 9)
})

test('light preview preserves the bake and only a successful build clears the confirmed warning', async t => {
  const f = contextFixture(), created = [], notices = []
  const { bakeSettings, prepareLightingBuild } = await import('../modules/century-radiance/dist/index.js')
  f.graph.host.project.environment = { radianceLightmaps: 'saved-lightmaps' }
  f.graph.host.onLightingBuildNeeded = value => notices.push(value)
  f.graph.vp.pipeline.renderer.capabilities = { maxTextureSize: 4096 }
  class Lighting {
    renderBorrowed(ids, draw) { return draw() }
    dispose() {}
    diagnostics() { return {} }
  }
  class Atlas {
    render(mode, generation, draw) { return draw() }
    diagnostics() { return {} }
    dispose() {}
  }
  const session = new RadianceSceneSession(f.graph, async () => ({
    ...moduleApi(created, f.canvas), bakeSettings, prepareLightingBuild, ThreeLightingAdapter: Lighting, ThreeLightmapAdapter: Atlas,
  }))
  t.after(() => session.dispose())
  const light = native('PointLight', { isPointLight: true }), root = f.add('fixed', 'omni', light, 'baked')
  const obj = f.objects[0]
  session.setLight(obj, root)
  const instance = await session.prepare()
  let imports = 0
  instance.lightmaps.importResult = async () => { imports++ }
  await session.prepareScene(true)
  const draw = () => session.drawDirect(true, () => {})
  const originalRevision = instance.lights.getBakeRevision()
  const originalMatrix = light.matrixWorld

  light.matrixWorld = matrix(7, 5, 6)
  session.previewTransform(obj, root); draw()
  assert.deepEqual(instance.lights.get('fixed').position, [7, 5, 6])
  assert.equal(instance.lights.getBakeRevision(), originalRevision)
  assert.deepEqual(notices, [])
  light.matrixWorld = originalMatrix
  session.restorePreview(obj, root); draw()
  assert.equal(instance.lights.getBakeRevision(), originalRevision)
  assert.deepEqual(notices, [])

  light.matrixWorld = matrix(8, 5, 6)
  session.markSpatialDirty(obj, root); draw(); draw()
  assert.deepEqual(notices, [true])
  assert.equal(imports, 1)
  await assert.rejects(session.buildLighting({ publish() { throw Error('publication failed') } }), /publication failed/)
  assert.equal(session.diagnostics().lightingNeedsBuild, true)
  await session.buildLighting({ publish(payload, indirect) {
    Object.assign(f.graph.host.project.environment, { radianceLightmaps: payload, radianceIndirect: indirect })
  } })
  assert.equal(session.diagnostics().lightingNeedsBuild, false)
  assert.deepEqual(notices, [true, false])
})


test('scene preparation awaits required module; an empty scene does not load it', async t => {
  const f = contextFixture(), created = []
  let loadCount = 0, resolveModule
  const gate = new Promise(resolve => { resolveModule = resolve })
  const session = new RadianceSceneSession(f.graph, () => { loadCount++; return gate })
  t.after(() => session.dispose())
  await session.prepareScene(true)
  assert.equal(loadCount, 0)
  const root = f.add('p', 'omni', native('PointLight', { isPointLight:true }))
  session.setLight(f.objects[0], root)
  let ready = false
  const task = session.prepareScene(true).then(() => { ready = true })
  await Promise.resolve(); assert.equal(loadCount, 1); assert.equal(ready, false)
  resolveModule(moduleApi(created, f.canvas))
  await task
  assert.equal(ready, true); assert.equal(created.length, 1)
  assert.equal(session.diagnostics().state, 'ready')
})

test('scene preparation waits for real environment loading and observer receives the configured background', async t => {
  const f = contextFixture(), created = []
  const { validateCube } = await import('../modules/century-radiance/dist/index.js')
  const sky = { id:'sky', type:'skyMap', mobility:'Static', materialId:'sky-material', props:{} }
  const root = {visible:true,userData:{},children:[],matrixWorld:matrix(),updateWorldMatrix(){}}
  f.objects.push(sky);f.nodes.set(sky.id,root)
  f.graph.host.project.materials=[{id:'sky-material',mat:{shader:'builtin:skybox',environment:{assetId:'sky-file'}}}]
  let requested, resolveAsset
  const requestedAsset = new Promise(resolve=>{requested=resolve})
  const asset = new Promise(resolve=>{resolveAsset=resolve})
  f.graph.host.assetData=()=>{requested();return asset}
  f.graph.vp.scene.background='original'
  const background={dispose(){}}
  class Env { createBackground(){return background} setMeshes(){} sync(){} detach(){} discardVisibility(){} discardCaptures(){} dispose(){} status(){return {}} }
  class Lighting { renderBorrowed(ids,draw){return draw()} renderObserver(renderer,draw){return draw()} dispose(){} diagnostics(){return {}} }
  const session=new RadianceSceneSession(f.graph,async()=>({...moduleApi(created,f.canvas),validateCube,ThreeEnvironmentAdapter:Env,ThreeLightingAdapter:Lighting}))
  t.after(()=>session.dispose());session.setLight(sky,root)
  let ready=false;const task=session.prepareScene(true).then(()=>{ready=true})
  await requestedAsset;assert.equal(ready,false)
  resolveAsset({name:'sky.json',bytes:new TextEncoder().encode(JSON.stringify({size:1,rgb:Array(18).fill(.5)}))})
  await task;assert.equal(ready,true)
  session.drawDirect(true,()=>assert.equal(f.graph.vp.scene.background,background))
  session.drawObserver({},()=>assert.equal(f.graph.vp.scene.background,background))
  assert.equal(f.graph.vp.scene.background,'original')
})

test('SkyMap phases share Skybox material types with the base and interpolate through 360 degrees', async () => {
  const { sampleSkyCycle } = await import('../engine/runtime/render/sky-cycle.js')
  const assets = [{ id: 'hdr', name: 'day.hdr' }, { id: 'exr', name: 'night.exr' }, { id: 'png', name: 'bg.png', kind: 'texture' }]
  const materials = assets.map(({ id }) => ({ id: 'mat-' + id, mat: { shader: 'builtin:skybox', environment: { assetId: id } } }))
  const o = { materialId: 'mat-hdr', props: { skyPhases: [
    { angle: 0, materialId: 'mat-hdr', sun: 1, moon: 0 },
    { angle: 180, materialId: 'mat-exr', sun: 0, moon: 1 },
  ] } }
  const project = { assets, materials }
  assert.equal(sampleSkyCycle(project, o, 0).materialId, 'mat-hdr')
  assert.equal(sampleSkyCycle(project, o, 180).materialId, 'mat-exr')
  assert.equal(sampleSkyCycle(project, o, -10).materialId, 'mat-hdr')
  assert.deepEqual(sampleSkyCycle(project, o, 90), { angle: 90, materialId: 'mat-exr', phaseAngle: 180, dynamic: true, sun: .5, moon: .5 })
  assert.equal(sampleSkyCycle(project, o, 270).sun, .5)
  const imagePhase = { angle: 270, materialId: 'mat-png', sun: 0, moon: 1 }
  const materialsWithStandard = [...materials, { id: 'standard', mat: { shader: 'builtin:standard', environment: { assetId: 'png' } } }]
  const mixed = { ...o, props: { skyPhases: [...o.props.skyPhases, imagePhase, { ...imagePhase, materialId: 'standard' }] } }
  assert.equal(sampleSkyCycle({ assets, materials: materialsWithStandard }, mixed, 270).materialId, 'mat-png')
  const before = JSON.stringify(o)
  assert.equal(sampleSkyCycle({ assets: [], materials }, o, 180).materialId, o.materialId)
  assert.equal(JSON.stringify(o), before)
})

test('celestial override is scoped, uses world rotation and ignores missing and unrelated lights', async () => {
  const { DirectionalLight, Group, Vector3 } = await import('three')
  const { withCelestialLights } = await import('../engine/integrations/radiance/celestial-lights.js')
  const graph = { host: { project: { objects: [] } }, nodes: new Map(), vp: { scene: new Group() } }
  const add = (id, name, role) => {
    const root = new Group(), light = new DirectionalLight(0xffffff, 4)
    light.position.set(0, 0, 0); light.target.position.set(0, 0, -1)
    root.add(light, light.target); root.userData.light = light; graph.nodes.set(id, root)
    graph.host.project.objects.push({ id, name, type: 'light', mobility: 'Static', light: { type: 'directional', celestialRole: role } })
    return light
  }
  const sun = add('sun', 'Sol'), unrelated = add('independent', 'Luna', 'none')
  const scope = { syncCelestial: true, rotation: [0, Math.PI / 2, 0], sun: .5, moon: 0 }
  assert.throws(() => withCelestialLights(graph, graph.host.project.objects, scope, () => {
    assert.equal(sun.intensity, 2); assert.equal(unrelated.intensity, 4)
    assert.ok(sun.target.getWorldPosition(new Vector3()).distanceTo(new Vector3(-1, 0, 0)) < 1e-8)
    assert.equal(captureHostLights(graph).descriptors[0].mobility, 'Movable')
    throw Error('draw failed')
  }), /draw failed/)
  assert.equal(sun.intensity, 4); assert.deepEqual(sun.target.position.toArray(), [0,0,-1])
  assert.equal(captureHostLights(graph).descriptors[0].mobility, 'Static')
  assert.equal(withCelestialLights(graph, [], scope, () => true), true)
})

test('Events reject immutable mobility before touching native lights or queuing fades',()=>{
  const obj={id:'lamp',type:'light',mobility:'Static',light:{type:'omni',energy:2,range:10},color:'#ffffff'};
  const emitter=new PointLight('#ffffff',2*Math.PI,10),node={_lfNodeOwner:obj,userData:{light:emitter}};
  const world={...lightMethods,on:true,project:{objects:[obj]},ed:{nodes:new Map([[obj.id,node]])},vp:{requestRender(){}}};world._lightInit();
  const h=world._lightHandle(obj);assert.throws(()=>{h.energy=3},/Static light runtime edit/);assert.throws(()=>{h.on=false},/Static light runtime edit/);assert.throws(()=>h.fadeTo({energy:3},1),/Static light runtime edit/);assert.equal(emitter.intensity,2*Math.PI);assert.equal(world._lightFades.length,0);
  obj.mobility='Stationary';h.energy=3;h.color='#ff0000';h.on=false;assert.equal(emitter.intensity,3*Math.PI);assert.equal(emitter.visible,false);
  assert.throws(()=>{h.range=20},/Stationary light runtime edit/);assert.throws(()=>{h.shadow=true},/Stationary light runtime edit/);assert.throws(()=>h.fadeTo({range:20},1),/Stationary light runtime edit/);assert.equal(emitter.distance,10);assert.equal(world._lightFades.length,0);
  obj.mobility='Movable';h.range=20;assert.equal(emitter.distance,20);
});

test('native shadow flags are transferred to the real scene registry without optical omissions',()=>{
  const f=hostFixture(),mesh=f.addMesh('no-shadow',geometry(),material());mesh.castShadow=false;mesh.receiveShadow=false;
  const report=captureHostSpatial(f.graph),primitive=report.primitives[0];assert.equal(primitive.castShadow,false);assert.equal(primitive.receiveShadow,false);assert.equal(report.receivers.get(mesh).castShadow,false);assert.equal(report.receivers.get(mesh).receiveShadow,false);
  assert.ok(!report.opticalLimitations.some(x=>x.code==='host-shadow-flags-not-represented'));
});

for (const mode of ['Static', 'Movable']) test(`#13: disposing a retired ${mode} subtree uses its previous receivers after the parent leaves the project`, async t => {
  const f = hostFixture(), created = []
  const light = f.add('seed', 'omni', native('PointLight', { isPointLight: true }), 'dynamic')
  const parent = { id: 'retired-parent', type: 'node3d', mobility: mode }
  f.objects.push(parent)
  const mesh = f.addMesh('retired-child', geometry(), material())
  const obj = f.objects.at(-1); obj.parentId = parent.id; mesh._lfNodeOwner = obj
  const session = new RadianceSceneSession(f.graph, async () => moduleApi(created))
  t.after(() => session.dispose())
  session.setLight(f.objects[0], light)
  await session.prepareScene(true)
  await session.inspectSpatial()
  const epoch = session.diagnostics().context.spatialEpoch
  // El estado de autoría cambia antes de liberar los Object3D antiguos (delete/Undo/scene switch).
  f.graph.host.project.objects = []
  f.graph.host.project.environment = { radianceLightmaps: { retained: true } }
  assert.doesNotThrow(() => session.markSpatialDirty(obj, mesh, { removing: true }))
  assert.equal(session.diagnostics().lightingNeedsBuild, mode === 'Static')
  assert.equal(session.diagnostics().context.spatialEpoch > epoch, mode === 'Static')
  // La excepción sigue denunciando una jerarquía inválida si el nodo continúa vivo.
  assert.throws(() => session.markSpatialDirty(obj, mesh), /Padre de movilidad inexistente/)
})

test('#13: an uncached retired subtree still invalidates a bake without resolving its missing parent', async t => {
  const f = hostFixture(), created = []
  const light = f.add('seed', 'omni', native('PointLight', { isPointLight: true }), 'dynamic')
  const mesh = f.addMesh('retired', geometry(), material()), obj = f.objects.at(-1)
  const session = new RadianceSceneSession(f.graph, async () => moduleApi(created))
  t.after(() => session.dispose())
  session.setLight(f.objects[0], light); await session.prepareScene(true)
  obj.parentId = 'already-removed'
  f.graph.host.project.objects = []
  f.graph.host.project.environment = { radianceLightmaps: { retained: true } }
  assert.doesNotThrow(() => session.markSpatialDirty(obj, mesh, { removing: true }))
  assert.equal(session.diagnostics().lightingNeedsBuild, true)
})
