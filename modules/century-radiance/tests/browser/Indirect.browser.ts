import { ThreeVisualAdapter } from '../../adapters/three/ThreeVisualAdapter.js';
import * as THREE from 'three';
import { ThreeIndirectAdapter } from '../../adapters/three/ThreeIndirectAdapter.js';
import { ThreeEnvironmentAdapter } from '../../adapters/three/ThreeEnvironmentAdapter.js';
import { visualSettings, CenturyRadiance, WebGL2Backend, bakeSettings, type WorkerEndpoint } from '../../src/index.js';
type Check=(name:string,pass:boolean,detail:string)=>void;
export async function indirectQA(check:Check):Promise<void>{
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(32,32,false);renderer.toneMapping=THREE.NoToneMapping;
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-.5,.5,.5,-.5,.01,10),target=new THREE.WebGLRenderTarget(32,32);
  camera.position.set(0,0,.4);camera.lookAt(0,0,1);camera.updateMatrixWorld(true);
  const g=new THREE.PlaneGeometry(.6,.6),m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0}),mesh=new THREE.Mesh(g,m);mesh.position.z=1;mesh.rotation.y=Math.PI;scene.add(mesh);
  let nativeHookWithSH=false, nativeRenderWithSH=false;
  m.customProgramCacheKey=()=> 'consumer-pbr';
  m.onBeforeCompile=function(shader){
    if(this!==m)nativeHookWithSH=true;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight.g *= 0.875;\n#include <opaque_fragment>');
  };
  m.onBeforeRender=function(){if(this!==m)nativeRenderWithSH=true;};
  const native=new THREE.DirectionalLight(0x00ff00,.5);native.position.set(0,0,-2);scene.add(native);scene.updateMatrixWorld(true);
  const radiance=new CenturyRadiance(new WebGL2Backend(renderer.getContext() as WebGL2RenderingContext),{workerFactory:()=>new Worker(new URL('../../src/workers/RadianceWorker.ts',import.meta.url),{type:'module'}) as unknown as WorkerEndpoint});
  const adapter=new ThreeIndirectAdapter(radiance.indirect,[mesh]),bytes=new Uint8Array(4);
  const draw=(enabled:boolean)=>{adapter.sync(enabled,radiance.getDiagnostics().generation);renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,16,16,1,1,bytes);renderer.setRenderTarget(null);return [...bytes.slice(0,3)];};
  try{
    await radiance.initialize();const pos=g.getAttribute('position'),positions=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)positions.set([pos.getX(i),pos.getY(i),pos.getZ(i)],i*3);
    const s=radiance.scene;s.setGeometry('mobile',{positions,...(g.index?{indices:g.index.array}:{})});s.setGeometry('emitter',{positions:[-4,-4,0,4,-4,0,4,4,0,-4,4,0],indices:[0,1,2,0,2,3]});s.setMaterial('emitter',{color:[0,0,0],emissive:[.7,0,0],roughness:1,metalness:0});s.setMaterial('mobile',{color:[1,1,1],roughness:1,metalness:0});
    s.setPrimitive({id:'emitter',geometryId:'emitter',materialId:'emitter',mobility:'Static',transform:new THREE.Matrix4().elements});s.setPrimitive({id:mesh.uuid,geometryId:'mobile',materialId:'mobile',mobility:'Movable',transform:mesh.matrixWorld.elements});
    const config={bounds:[-1,-1,.5,1,1,1.5] as const,spacing:1,maxProbes:128,maxBytes:65536},settings=bakeSettings('Preview',{rays:64,bounces:1});
    const r=await radiance.indirect.build(settings,config);check('ilc-browser-worker',radiance.indirect.diagnostics().valid&&r.coefficients.some(v=>v>0),'real SH bake');
    const off=draw(false),on=draw(true);check('ilc-pixel-transfer',on[0]!>off[0]!+10&&adapter.diagnostics().boundMeshes===1&&adapter.diagnostics().lastError===null,JSON.stringify({off,on}));
    check('ilc-composes-consumer-pbr',nativeHookWithSH&&nativeRenderWithSH&&mesh.material.customProgramCacheKey().startsWith('consumer-pbr|'),'compile, render and cache key survive binding');
    check('ilc-native-direct-retained',off[1]!>0&&Math.abs(off[1]!-on[1]!)<=2&&Math.abs(off[2]!-on[2]!)<=2,JSON.stringify({off,on}));
    draw(false);check('ilc-material-restored',mesh.material===m&&adapter.diagnostics().boundMeshes===0,'OFF restores exact material');
    draw(true);const binding=mesh.material,hook=binding.onBeforeCompile,version=binding.version,generation=radiance.getDiagnostics().generation;
    mesh.position.x=3;mesh.updateMatrixWorld(true);s.updateTransform(mesh.uuid,mesh.matrixWorld.elements);const outsideUpdated=adapter.updateTransforms([mesh.uuid],true,generation);check('ilc-outside-fallback',outsideUpdated&&mesh.material===binding&&!adapter.isBound(mesh)&&adapter.diagnostics().residentBindings===1&&radiance.indirect.diagnostics().valid&&radiance.indirect.diagnostics().builds===1,'zero SH, no bake, no extrapolation');
    mesh.position.x=0;mesh.updateMatrixWorld(true);s.updateTransform(mesh.uuid,mesh.matrixWorld.elements);const returnedUpdated=adapter.updateTransforms([mesh.uuid],true,generation);const returned=draw(true);check('ilc-movement-rebind',returned.every((v,i)=>Math.abs(v-on[i]!)<=2)&&radiance.indirect.diagnostics().builds===1,'same lighting on return without rebuild');
    check('ilc-coverage-crossing-material-identity',returnedUpdated&&adapter.isBound(mesh)&&mesh.material===binding&&binding.onBeforeCompile===hook&&binding.version===version,'coverage transitions only update SH uniforms');
    const before=s.diagnostics().rays;draw(true);draw(true);check('ilc-runtime-cache',s.diagnostics().rays===before&&radiance.indirect.diagnostics().hits>0,'no runtime raycasts');
    await radiance.indirect.importResult(JSON.stringify(r));check('ilc-import',radiance.indirect.diagnostics().valid&&radiance.indirect.diagnostics().published===2,'validated volume import');
    s.setMaterial('emitter',{color:[0,0,0],emissive:[0,0,0],roughness:1,metalness:0});const stale=draw(true);check('ilc-stale-fallback',mesh.material===m&&!radiance.indirect.diagnostics().valid&&stale.every((v,i)=>Math.abs(v-off[i]!)<=2),'static edit restores native');
    check('ilc-no-gl-error',renderer.getContext().getError()===renderer.getContext().NO_ERROR,'GL error state clear');
    const environment=new ThreeEnvironmentAdapter(radiance,renderer,scene,[mesh]);
    try{
      s.setMaterial('emitter',{color:[0,0,0],emissive:[.7,0,0],roughness:1,metalness:0});
      radiance.lights.setSky({enabled:true,intensity:1,cube:{size:1,rgb:Array(18).fill(0)}});
      await radiance.indirect.build(settings,config);adapter.sync(true,generation);const host=mesh.material;
      environment.sync(true,generation,x=>adapter.isBound(x));const overlay=mesh.material,overlayHook=overlay.onBeforeCompile,overlayVersion=overlay.version,hostVersion=host.version;
      const read=()=>{renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.readRenderTargetPixels(target,16,16,1,1,bytes);renderer.setRenderTarget(null);return [...bytes.slice(0,3)];};
      const initial=read(),builds=radiance.indirect.diagnostics().builds,environmentBefore=environment.status(),indirectBefore=adapter.diagnostics();
      const move=(x:number)=>{mesh.position.x=x;mesh.updateMatrixWorld(true);s.updateTransform(mesh.uuid,mesh.matrixWorld.elements);camera.position.x=x;camera.lookAt(x,0,1);camera.updateMatrixWorld(true);};
      const update=()=>adapter.updateTransforms([mesh.uuid],true,generation,x=>environment.hostMaterial(x))&&environment.updateTransforms([mesh.uuid],true,generation);
      move(3);const outsideOK=update(),outside=read(),outsideCovered=adapter.isBound(mesh);move(0);const returnOK=update(),inside=read();
      const stable=mesh.material===overlay&&overlay!==host&&host!==m&&environment.hostMaterial(mesh)===host&&overlay.onBeforeCompile===overlayHook&&overlay.version===overlayVersion&&host.version===hostVersion;
      check('ilc-environment-incremental-composition',outsideOK&&returnOK&&stable&&!outsideCovered&&adapter.isBound(mesh)&&initial[0]!>outside[0]!+10&&inside.every((v,i)=>Math.abs(v-initial[i]!)<=2)&&radiance.indirect.diagnostics().builds===builds&&environment.status().captureBuilds===environmentBefore.captureBuilds&&environment.status().incrementalUpdates===environmentBefore.incrementalUpdates+2&&adapter.diagnostics().incrementalUpdates===indirectBefore.incrementalUpdates+2,JSON.stringify({outsideOK,returnOK,stable,outsideCovered,initial,outside,inside,environment:environment.status().incrementalUpdates-environmentBefore.incrementalUpdates,ilc:adapter.diagnostics().incrementalUpdates-indirectBefore.incrementalUpdates}));
      const visual=new ThreeVisualAdapter(renderer);try{visual.render(scene,camera,visualSettings({bloomStrength:.5,saturation:.8,autoExposure:1}));visual.render(scene,camera,visualSettings());const after=read();const screen=()=>{const data=new Uint8Array(4),gl=renderer.getContext();gl.readPixels(16,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);return [...data.slice(0,3)];};visual.render(scene,camera,visualSettings());const aoOff=screen();visual.render(scene,camera,visualSettings({aoStrength:1}),undefined,x=>adapter.isBound(x));const aoOn=screen(),aoDiagnostics=visual.diagnostics(),aoProtected=aoDiagnostics.ao.protectedReceivers;visual.render(scene,camera,visualSettings());const afterAO=read();check('visual-ao-ilc-environment-preserved',aoProtected>0&&aoDiagnostics.passes===0&&aoOn.every((v,i)=>Math.abs(v-aoOff[i]!)<=2)&&afterAO.every((v,i)=>Math.abs(v-initial[i]!)<=2)&&mesh.material===overlay&&environment.hostMaterial(mesh)===host&&renderer.getContext().getError()===renderer.getContext().NO_ERROR,JSON.stringify({initial,afterAO,aoOff,aoOn,aoProtected,passes:aoDiagnostics.passes}));check('visual-ilc-environment-coexistence',mesh.material===overlay&&environment.hostMaterial(mesh)===host&&overlay.onBeforeCompile===overlayHook&&overlay.version===overlayVersion&&after.every((v,i)=>Math.abs(v-initial[i]!)<=2)&&radiance.indirect.diagnostics().builds===builds&&environment.status().captureBuilds===environmentBefore.captureBuilds&&renderer.getContext().getError()===renderer.getContext().NO_ERROR,JSON.stringify({initial,after}));}finally{visual.dispose();}
      const foreign=m.clone();try{mesh.material=foreign;const rejected=!update();check('ilc-environment-foreign-material-rejected',rejected&&environment.hostMaterial(mesh)===foreign,'unowned replacement still requires reconciliation');}finally{mesh.material=overlay;foreign.dispose();}
      environment.detach();check('ilc-environment-incremental-gl-integrity',mesh.material===host&&renderer.getContext().getError()===renderer.getContext().NO_ERROR,'host restored and GL error state clear');
    }finally{environment.dispose();}
  }finally{adapter.dispose();radiance.dispose();target.dispose();g.dispose();m.dispose();renderer.dispose();}
}
