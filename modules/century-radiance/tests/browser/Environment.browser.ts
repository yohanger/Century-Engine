import { ThreeVisualAdapter } from '../../adapters/three/ThreeVisualAdapter.js';
import * as THREE from 'three';
import { reflectionBindingTrace } from './ReflectionBindingTrace.js';
import { visualSettings, CenturyRadiance, WebGL2Backend, sampleCube } from '../../src/index.js';
import { ThreeEnvironmentAdapter } from '../../adapters/three/ThreeEnvironmentAdapter.js';
import { captureHDR } from '../../adapters/three/HDRCapture.js';
import { captureDependencyRecord } from '../../adapters/three/CaptureDependencies.js';
import { importHDRPanorama } from '../../adapters/three/HDRImport.js';
type Check=(name:string,pass:boolean,detail:string)=>void;
export async function environmentQA(check:Check,traceEnabled=false):Promise<void>{
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(32,32,false);renderer.toneMapping=THREE.NoToneMapping;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.1,20),target=new THREE.WebGLRenderTarget(32,32);
  camera.position.set(0,0,2);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  const g=new THREE.SphereGeometry(.4,24,16),m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.65,metalness:0,clearcoat:.2}),mesh=new THREE.Mesh(g,m);scene.add(mesh);
  const wallG=new THREE.BoxGeometry(10,10,10),wallM=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xff0000,emissiveIntensity:1,side:THREE.BackSide}),wall=new THREE.Mesh(wallG,wallM);scene.add(wall);scene.updateMatrixWorld(true);
  const barrierG=new THREE.BoxGeometry(.1,8,8),barrierM=new THREE.MeshStandardMaterial({color:0x000000,roughness:1}),barrier=new THREE.Mesh(barrierG,barrierM);barrier.position.x=-.8;
  const radiance=new CenturyRadiance(new WebGL2Backend(renderer.getContext() as WebGL2RenderingContext)),adapter=new ThreeEnvironmentAdapter(radiance,renderer,scene,[mesh,wall,barrier]);
  const bytes=new Uint8Array(4),draw=(enabled:boolean,baked=false)=>{adapter.sync(enabled,radiance.getDiagnostics().generation,x=>x===mesh&&baked);renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,16,16,1,1,bytes);renderer.setRenderTarget(null);return [...bytes.slice(0,3)];};
  const trace=traceEnabled?reflectionBindingTrace(renderer,adapter,mesh):null;
  const traceStage=(stage:string,pixel:number[],reference:number[])=>{if(!trace)return;const report=trace(stage,pixel);check('environment-trace-'+stage,report.coherent&&pixel[0]!>reference[0]!+10&&report.adapter.selectedCaptureSlots>=2,JSON.stringify(report));};
  try{
    await radiance.initialize();const register=([id,o,mobility]:readonly [string,THREE.Mesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>,'Movable'|'Static'])=>{const pos=o.geometry.getAttribute('position'),positions=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)positions.set([pos.getX(i),pos.getY(i),pos.getZ(i)],i*3);radiance.scene.setGeometry(id,{positions,...(o.geometry.index?{indices:o.geometry.index.array}:{})});radiance.scene.setMaterial(id,{color:[o.material.color.r,o.material.color.g,o.material.color.b],roughness:o.material.roughness,metalness:o.material.metalness,emissive:[o.material.emissive.r,o.material.emissive.g,o.material.emissive.b]});radiance.scene.setPrimitive({id:o.uuid,geometryId:id,materialId:id,mobility,transform:o.matrixWorld.elements});};register(['mobile',mesh,'Movable']);
    const visibility={bounds:[-1,-1,-1,1,1,1] as const,spacing:1,maxProbes:64,maxBytes:65536};await adapter.buildVisibility(visibility);
    const sky={enabled:true,intensity:1,cube:{size:1,rgb:Array.from({length:6},()=>[0,0,.8]).flat()}};radiance.lights.setSky(sky);
    const off=draw(false),on=draw(true),suppressed=draw(true,true);check('environment-sky-pixel',on[2]!>off[2]!+10&&adapter.diagnostics().boundMeshes===1,JSON.stringify({off,on}));
    check('environment-diffuse-suppression',suppressed[2]!<on[2]!-10,JSON.stringify({on,suppressed}));
    draw(false);const bakedTexture=new THREE.DataTexture(new Uint8Array([128,0,0,255]),1,1);bakedTexture.needsUpdate=true;m.lightMap=bakedTexture;m.lightMapIntensity=1;m.needsUpdate=true;
    try{const bakedOnly=draw(false),combined=draw(true,true);check('environment-baked-diffuse-energy-retained',bakedOnly[0]!>10&&Math.abs(bakedOnly[0]!-combined[0]!)<=3,JSON.stringify({bakedOnly,combined}));}finally{draw(false);m.lightMap=null;m.needsUpdate=true;bakedTexture.dispose();}
    adapter.detach();const sheenColor=m.sheenColor.clone();m.clearcoat=.7;m.sheen=.4;m.sheenColor.setRGB(.8,.3,.1);m.iridescence=.3;m.anisotropy=.4;m.needsUpdate=true;
    try{const patched=draw(true),map=mesh.material.envMap!;adapter.detach();m.envMap=map;m.needsUpdate=true;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,16,16,1,1,bytes);renderer.setRenderTarget(null);const native=[...bytes.slice(0,3)];check('environment-pbr-native-sky-parity',patched.every((v,i)=>Math.abs(v-native[i]!)<=3)&&native.some(v=>v>0),JSON.stringify({patched,native}));}
    finally{m.envMap=null;m.clearcoat=.2;m.sheen=0;m.sheenColor.copy(sheenColor);m.iridescence=0;m.anisotropy=0;m.needsUpdate=true;}
    adapter.detach();m.metalness=1;m.roughness=.2;const metal=draw(true),metalBaked=draw(true,true);check('environment-metal-specular-retained',metal[2]!>10&&metal.every((v,i)=>Math.abs(v-metalBaked[i]!)<=2),JSON.stringify({metal,metalBaked}));
    register(['wall',wall,'Static']);await adapter.buildVisibility(visibility);
    radiance.reflections.set({id:'sphere',shape:'Sphere',center:[0,0,0],radius:3,blend:1,priority:1});radiance.reflections.set({id:'box',shape:'Box',center:[0,0,0],halfExtent:[3,3,3],rotation:[0,.4,0],blend:1,priority:1});adapter.buildCaptures(radiance.getDiagnostics().generation);check('environment-hdr-captures',adapter.diagnostics().publishedCaptures===2&&adapter.diagnostics().capturesValid,'explicit sphere and box cubemap capture');
    if(trace)traceStage('build',draw(true),metal);
    const archive=await adapter.exportCaptures();await adapter.importCaptures(archive,radiance.getDiagnostics().generation);check('environment-capture-archive',adapter.diagnostics().captureImports===1&&adapter.diagnostics().captureBuilds===1,'no recapture on import');
    if(trace)traceStage('import',draw(true),metal);
    let rejectedArchive=false;try{await adapter.importCaptures(archive.replace(/"checksum":"[0-9a-f]/,'"checksum":"x'),radiance.getDiagnostics().generation);}catch{rejectedArchive=true;}check('environment-invalid-archive-atomic',rejectedArchive&&adapter.diagnostics().captureImports===1&&adapter.diagnostics().capturesValid&&adapter.diagnostics().residentCaptures===2,'failed archive preserves resident captures');
    adapter.contextLost();draw(true);check('environment-capture-resource-rehydration',adapter.diagnostics().captureRestores===1&&adapter.diagnostics().captureBuilds===1,'resource release and rehydration, not an actual lost context');
    const reflected=draw(true);if(trace)traceStage('rehydration',reflected,metal);check('environment-local-reflection-pixel',reflected[0]!>metal[0]!+10&&adapter.diagnostics().selectedCaptureSlots>=2,JSON.stringify({metal,reflected}));
    const loss=renderer.getContext().getExtension('WEBGL_lose_context');
    const waitFor=async(predicate:()=>boolean)=>{const end=performance.now()+10000;while(!predicate()){if(performance.now()>end)throw new Error('Environment context restore timeout');await new Promise(resolve=>setTimeout(resolve,20));}};
    if(loss){const priorGeneration=radiance.getDiagnostics().generation;loss.loseContext();await waitFor(()=>radiance.getDiagnostics().state==='context-lost');adapter.contextLost();loss.restoreContext();await waitFor(()=>radiance.getDiagnostics().state==='ready');const restored=draw(true);if(trace)traceStage('real-restore',restored,metal);check('environment-real-context-restore',radiance.getDiagnostics().generation>priorGeneration&&adapter.diagnostics().captureRestores===2&&adapter.diagnostics().captureBuilds===1&&restored.every((v,i)=>Math.abs(v-reflected[i]!)<=3),JSON.stringify({reflected,restored}));}
    else check('environment-real-context-restore',false,'WEBGL_lose_context unavailable');
    const visual=new ThreeVisualAdapter(renderer);try{const material=mesh.material,prior=adapter.status();visual.render(scene,camera,visualSettings({bloomStrength:.5,autoExposure:1,saturation:.7,aoStrength:1}));visual.render(scene,camera,visualSettings());const after=draw(true);check('visual-hdr-capture-isolation',mesh.material===material&&after.every((v,i)=>Math.abs(v-reflected[i]!)<=3)&&adapter.status().captureBuilds===prior.captureBuilds&&adapter.status().captureImports===prior.captureImports&&adapter.status().visibilityBuilds===prior.visibilityBuilds&&renderer.getContext().getError()===renderer.getContext().NO_ERROR,JSON.stringify({reflected,after}));}finally{visual.dispose();}
    const originalMaterial=mesh.material,originalHook=mesh.material.onBeforeCompile,originalVersion=mesh.material.version,wallHook=wall.material.onBeforeCompile;mesh.position.x=.1;mesh.updateMatrixWorld(true);radiance.scene.updateTransform(mesh.uuid,mesh.matrixWorld.elements);const incremental=adapter.updateTransforms([mesh.uuid],true,radiance.getDiagnostics().generation);check('environment-incremental-transform',incremental&&mesh.material===originalMaterial&&mesh.material.onBeforeCompile===originalHook&&mesh.material.version===originalVersion&&wall.material.onBeforeCompile===wallHook&&adapter.status().captureBuilds===1,'only receiver uniforms; no material/hook replacement or capture');
    // La presentación del host desacopla las variantes entre fotogramas. La revisión de primitivas debe seguir siendo incremental.
    adapter.detach();draw(true);adapter.detach();const idleBefore=adapter.status();draw(true);const idleAfter=adapter.status();adapter.detach();
    mesh.position.x=.2;mesh.updateMatrixWorld(true);radiance.scene.updateTransform(mesh.uuid,mesh.matrixWorld.elements);const moved=draw(true),movedStatus=adapter.status();
    check('environment-detached-frame-incremental',movedStatus.incrementalUpdates===idleAfter.incrementalUpdates+1&&idleAfter.incrementalUpdates===idleBefore.incrementalUpdates&&idleAfter.incrementalFrames===idleBefore.incrementalFrames+1&&movedStatus.fullSyncs===idleBefore.fullSyncs&&movedStatus.captureBuilds===idleBefore.captureBuilds&&mesh.material===originalMaterial&&moved.some(v=>v>0),'only moved receiver updated on production sync; idle frame unchanged');
    adapter.detach();m.roughness=.45;const edited=draw(true),editedStatus=adapter.status();check('environment-incremental-material-change',mesh.material!==originalMaterial&&mesh.material.roughness===.45&&editedStatus.captureBuilds===movedStatus.captureBuilds&&edited.some(v=>v>0),'material edits force binding refresh without recapture');adapter.detach();m.roughness=.2;mesh.position.x=.1;mesh.updateMatrixWorld(true);radiance.scene.updateTransform(mesh.uuid,mesh.matrixWorld.elements);
    camera.position.x=.2;camera.lookAt(0,0,0);camera.updateMatrixWorld(true);draw(true);check('environment-camera-no-recapture',adapter.diagnostics().captureBuilds===1,'no capture triggered by camera');
    radiance.lights.setSky({...sky,intensity:.5});const stale=draw(true);check('environment-stale-fallback',!adapter.diagnostics().capturesValid&&adapter.diagnostics().selectedCaptureSlots===0&&stale.every(v=>v<=2),JSON.stringify(stale));
    draw(false);check('environment-native-material-restored',mesh.material===m&&m.clearcoat===.2&&m.envMap===null&&m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile,'exact original hooks restored');
    scene.background=new THREE.Color(.1,.5,.2);const capturedSky=adapter.captureSky([0,0,0],10);check('environment-captured-scene',capturedSky.rgb[1]!>capturedSky.rgb[0]!&&capturedSky.rgb[1]!>capturedSky.rgb[2]!,'background capture excludes near geometry');
    // Exercise a fresh auxiliary light with native cached-shadow state inherited from the viewport.
    const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(0,2,0);light.castShadow=true;light.shadow.mapSize.set(128,128);light.shadow.autoUpdate=false;light.shadow.needsUpdate=false;light.userData.radianceLightId='sky-test-sun';scene.add(light,light.target);
    const priorAuto=renderer.shadowMap.autoUpdate,priorNeeds=renderer.shadowMap.needsUpdate,priorEnabled=renderer.shadowMap.enabled;
    try{radiance.lights.set({id:'sky-test-sun',kind:'Directional',mobility:'Stationary',color:[1,1,1],intensity:2,position:[0,2,0],direction:[0,-1,0],range:20,innerAngle:.2,outerAngle:.5,enabled:true,castShadow:true,shadowExtent:10,shadowBias:0,shadowNormalBias:0,priority:1});renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;wall.castShadow=true;wall.receiveShadow=true;const result=adapter.captureSky([0,0,0],.05);const history=adapter.diagnostics().captureHistory;check('environment-sky-cached-shadow-regression',result.rgb.some(v=>v>0)&&renderer.shadowMap.autoUpdate===false&&renderer.shadowMap.needsUpdate===false&&light.shadow.map===null,'fresh auxiliary capture and renderer shadow state restored');check('environment-capture-history-independent',history.attempts.some(a=>a.capture==='sphere'&&a.status==='PASS')&&history.attempts.some(a=>a.capture==='box'&&a.status==='PASS')&&history.attempts.filter(a=>a.capture==='Sky Light').length>=2,'independent capture records including resource rehydration');}
    finally{renderer.shadowMap.enabled=priorEnabled;renderer.shadowMap.autoUpdate=priorAuto;renderer.shadowMap.needsUpdate=priorNeeds;scene.remove(light,light.target);light.shadow.dispose();radiance.lights.remove('sky-test-sun');wall.castShadow=false;wall.receiveShadow=false;}
    for(const [ext,url] of [['hdr',new URL('../fixtures/environment-linear.hdr',import.meta.url)],['exr',new URL('../fixtures/environment-linear.exr',import.meta.url)]] as const){const response=await fetch(url);const cube=importHDRPanorama(await response.arrayBuffer(),ext),north=sampleCube(cube,[0,1,0]),south=sampleCube(cube,[0,-1,0]);check('environment-'+ext+'-import',response.ok&&north[0]>.9&&north[2]<.01&&south[2]>1.9&&south[0]<.01,JSON.stringify({north,south}));}
    const hdrScene=new THREE.Scene();hdrScene.background=new THREE.Color(4,.5,.125);
    const panelGeometry=new THREE.PlaneGeometry(.4,.4),panelMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color(.125,4,.5),side:THREE.DoubleSide,toneMapped:false}),panel=new THREE.Mesh(panelGeometry,panelMaterial);panel.position.set(2,.5,-.5);panel.rotation.y=Math.PI/2;hdrScene.add(panel);
    try{const events:unknown[]=[],hdr=captureHDR(renderer,hdrScene,[0,0,0],.1,10,64,event=>events.push(event)),background=sampleCube(hdr,[-1,0,0]),quadrant=sampleCube(hdr,[1,.25,-.25]),opposite=sampleCube(hdr,[1,.25,.25]);check('environment-hdr-over-one',background[0]>3.9&&Math.abs(background[1]-.5)<.01&&events.length===31,JSON.stringify({background,events:events.length}));check('environment-hdr-face-orientation',quadrant[1]>3.9&&opposite[0]>3.9,JSON.stringify({quadrant,opposite}));}finally{panelGeometry.dispose();panelMaterial.dispose();}
    const texture=new THREE.DataTexture(new Uint8Array([255,0,0,255]),1,1);wallM.map=texture;
    try{let rejected=false;try{captureDependencyRecord(wall,true);}catch{rejected=true;}texture.userData.radianceContentSHA256='a'.repeat(64);const before=JSON.stringify(captureDependencyRecord(wall,false));texture.needsUpdate=true;const after=JSON.stringify(captureDependencyRecord(wall,false));check('environment-texture-identity',rejected&&before!==after&&!!captureDependencyRecord(wall,true),'missing content hash rejected; changed source version invalidates');}finally{wallM.map=null;texture.dispose();}
    wall.material=m;draw(true);const isolated=mesh.material!==m&&wall.material!==m&&mesh.material!==wall.material;adapter.detach();check('environment-shared-material-isolated',isolated&&mesh.material===m&&wall.material===m,'independent per-object uniforms, exact host material restored');wall.material=wallM;
    const externalMap=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1);externalMap.mapping=THREE.EquirectangularReflectionMapping;externalMap.needsUpdate=true;m.envMap=externalMap;m.needsUpdate=true;
    try{adapter.sync(true,radiance.getDiagnostics().generation,()=>false);const d=adapter.diagnostics();check('environment-external-map-fallback',mesh.material===m&&m.envMap===externalMap&&d.receiverConflicts.length===1&&d.boundMeshes===1,'external authority preserved; compatible wall still attached');}finally{adapter.detach();m.envMap=null;m.needsUpdate=true;externalMap.dispose();}
    scene.add(barrier);scene.updateMatrixWorld(true);register(['barrier',barrier,'Static']);radiance.lights.setSky({...sky,intensity:0});radiance.reflections.remove('sphere');radiance.reflections.remove('box');radiance.reflections.set({id:'blocked-high',shape:'Sphere',center:[-2,0,0],radius:6,blend:1,priority:2});radiance.reflections.set({id:'visible-low',shape:'Box',center:[1.5,0,0],halfExtent:[6,4,4],rotation:[0,.4,0],blend:1,priority:1});await adapter.buildVisibility(visibility);adapter.buildCaptures(radiance.getDiagnostics().generation);const unblocked=draw(true);check('environment-occluded-priority-fallback-pixel',unblocked[0]!>15&&adapter.diagnostics().selectedCaptureSlots>=2&&adapter.diagnostics().capturesValid,JSON.stringify({unblocked,scope:'black sky, blocked high priority, red visible low priority',...(trace?{binding:trace('occluded-priority',unblocked)}:{})}));
    check('environment-no-gl-error',renderer.getContext().getError()===renderer.getContext().NO_ERROR,'GL error state clear');
    const overlay=mesh.material,hook=overlay.onBeforeCompile,version=overlay.version;
    adapter.detach();const hostRestored=mesh.material===m&&m.envMap===null&&m.onBeforeCompile===THREE.Material.prototype.onBeforeCompile;
    renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);
    const resumed=draw(true),stable=mesh.material===overlay&&overlay.onBeforeCompile===hook&&overlay.version===version;
    check('environment-native-overlay-cache-isolation',hostRestored&&overlay!==m&&stable&&resumed[0]!>15&&resumed.every((v,i)=>Math.abs(v-unblocked[i]!)<=3),JSON.stringify({hostRestored,stable,unblocked,resumed}));
    check('environment-native-overlay-no-gl-error',renderer.getContext().getError()===renderer.getContext().NO_ERROR,'GL error state clear after native/overlay transition');
    adapter.detach();
    wallM.defines={...wallM.defines,RADIANCE_TEST_SURFACE:''};
    wallM.customProgramCacheKey=()=> 'radiance-test-surface/v1';
    wallM.onBeforeCompile=shader=>{
      const anchor='#include <emissivemap_fragment>';
      shader.fragmentShader=shader.fragmentShader.replace(anchor, anchor+
        '\n#ifdef RADIANCE_TEST_SURFACE\n totalEmissiveRadiance=vec3(0.0,2.0,0.0);\n#endif');
    };
    wallM.needsUpdate=true;
    const generation=radiance.getDiagnostics().generation;
    const skyPixel=sampleCube(adapter.captureSky([0,0,0],.05),[0,0,1]);
    adapter.buildCaptures(generation);
    const customArchive=await adapter.exportCaptures();
    const reflection=JSON.parse(customArchive).payload.captures.find((record:{descriptor:{id:string}})=>record.descriptor.id==='visible-low');
    const reflectionPixel=sampleCube(reflection.cube,[0,0,1]);
    adapter.sync(true,generation,()=>false);
    const overlayDefines=Object.hasOwn(wall.material.defines??{},'RADIANCE_TEST_SURFACE');
    adapter.detach();
    check('environment-capture-keeps-custom-material-program',skyPixel[1]>1.9&&skyPixel[0]<.01&&reflectionPixel[1]>1.9&&reflectionPixel[0]<.01&&overlayDefines,JSON.stringify({skyPixel,reflectionPixel,overlayDefines}));
    wallM.customProgramCacheKey=()=> 'radiance-test-surface/v2';
    wallM.needsUpdate=true;
    let programRejected=false;
    try{await adapter.importCaptures(customArchive,generation);}catch{programRejected=true;}
    check('environment-custom-material-program-invalidates-capture',programRejected&&!adapter.status().capturesValid,'shader key changed since capture');

  }finally{adapter.dispose();radiance.dispose();target.dispose();g.dispose();m.dispose();wallG.dispose();wallM.dispose();barrierG.dispose();barrierM.dispose();renderer.dispose();}
}
