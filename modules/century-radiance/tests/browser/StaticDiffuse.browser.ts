import * as THREE from 'three';
import { GlErrorTrace } from './GlErrorTrace.mjs';
import { ThreeLightingAdapter } from '../../adapters/three/ThreeLightingAdapter.js';
import { ThreeLightmapAdapter } from '../../adapters/three/ThreeLightmapAdapter.js';
import { CenturyRadiance, WebGL2Backend, bakeSettings, type WorkerEndpoint, type LightDescriptor } from '../../src/index.js';
type Check=(name:string,pass:boolean,detail:string)=>void;
export async function staticDiffuseQA(check:Check,traceEnabled=false):Promise<void>{
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(64,32,false);renderer.toneMapping=THREE.NoToneMapping;
  const scene=new THREE.Scene(),target=new THREE.WebGLRenderTarget(64,32),g=new THREE.PlaneGeometry(2,2),m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.65,metalness:0});
  const left=new THREE.Mesh(g,m),right=new THREE.Mesh(g,m);left.position.x=-1;right.position.x=1;scene.add(left,right);scene.updateMatrixWorld(true);
  const camera=new THREE.OrthographicCamera(-2,2,1,-1,.1,10);camera.position.z=4;camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
  const radiance=new CenturyRadiance(new WebGL2Backend(renderer.getContext() as WebGL2RenderingContext),{workerFactory:()=>new Worker(new URL('../../src/workers/RadianceWorker.ts',import.meta.url),{type:'module'}) as unknown as WorkerEndpoint});
  const native=new ThreeLightingAdapter(radiance.lights,radiance.shadows,scene,renderer),maps=new ThreeLightmapAdapter(radiance.lightmaps,[left,right],renderer.capabilities.maxTextureSize);
  const bytes=new Uint8Array(64*32*4);let generation=1,drawIndex=0,lastDrawGeneration=1;
  const gl=renderer.getContext(),trace=traceEnabled?new GlErrorTrace(gl):null;
  const mark=(stage:string,allowLoss=false)=>trace?.sample(stage,allowLoss);
  const traceResourceCalls=(stage:string,action:()=>void)=>{
    if(!trace){action();return;}
    const methods=['deleteBuffer','deleteVertexArray','deleteTexture','deleteProgram','deleteShader','deleteFramebuffer','deleteRenderbuffer','bindVertexArray','bindBuffer','bindTexture','useProgram'] as const;
    const restore:(()=>void)[]=[];
    try{
      let call=0;
      for(const name of methods){
        const original=Reflect.get(gl,name);if(typeof original!=='function')throw new Error(`Unavailable GL method: ${name}`);
        const descriptor=Object.getOwnPropertyDescriptor(gl,name);
        Object.defineProperty(gl,name,{configurable:true,writable:true,value:(...args:unknown[])=>{
          const result=Reflect.apply(original,gl,args);mark(`${stage}:gl.${name}:${++call}`);return result;
        }});
        restore.push(()=>{if(descriptor)Object.defineProperty(gl,name,descriptor);else Reflect.deleteProperty(gl,name);});
      }
      action();
    }finally{for(const reset of restore.reverse())reset();}
  };
  let releasedDuringLoss=false;
  const releaseLostMaps=()=>{
    const hadBindings=maps.diagnostics().boundMeshes===1&&maps.diagnostics().staticDirectTextureResident;
    maps.contextLost();
    releasedDuringLoss=hadBindings&&gl.isContextLost()&&left.geometry===g&&left.material===m&&maps.diagnostics().boundMeshes===0&&!maps.diagnostics().textureResident&&!maps.diagnostics().staticDirectTextureResident&&radiance.lightmaps.diagnostics().valid;
  };
  renderer.domElement.addEventListener('webglcontextlost',releaseLostMaps);
  mark('renderer-and-adapters-created');
  const draw=(mode:'off'|'hybrid'|'indirect',forceCombined=false)=>{
    const stage=`draw-${++drawIndex}:${mode}:g${generation}`;
    mark(stage+':before-sync');native.sync(generation);mark(stage+':native-sync');
    const syncMaps=()=>maps.sync(mode,generation,()=>native.staticDiffusePlan(camera));
    if(generation!==lastDrawGeneration)traceResourceCalls(stage+':lightmap-sync',syncMaps);else syncMaps();lastDrawGeneration=generation;mark(stage+':lightmap-sync');
    renderer.setRenderTarget(target);mark(stage+':set-target');const renderStart=performance.now();native.renderStationaryShadows(radiance.scene,()=>forceCombined?null:maps.stationaryShadowCoverage(),mesh=>mesh.uuid,()=>renderer.render(scene,camera));const renderCpuMs=performance.now()-renderStart;mark(stage+':render');
    native.afterRender();mark(stage+':after-render');renderer.readRenderTargetPixels(target,0,0,64,32,bytes);mark(stage+':readback');
    renderer.setRenderTarget(null);mark(stage+':restore-target');
    const pixel=(x:number)=>Array.from(bytes.subarray((16*64+x)*4,(16*64+x)*4+3));return {left:pixel(16),right:pixel(48),renderCpuMs};
  };
  const base:LightDescriptor={id:'static',kind:'Directional',mobility:'Static',enabled:true,castShadow:false,color:[0,0,1],intensity:1.5,position:[-1,0,3],direction:[0,0,-1],range:10,innerAngle:.3,outerAngle:1,shadowExtent:4,shadowBias:0,shadowNormalBias:0,priority:1};
  const near=(a:number[],b:number[],t=2)=>a.every((v,i)=>Math.abs(v-b[i]!)<=t);
  try{
    await radiance.initialize();mark('radiance-initialized');const pos=g.getAttribute('position'),positions=new Float32Array(pos.count*3);for(let i=0;i<pos.count;i++)positions.set([pos.getX(i),pos.getY(i),pos.getZ(i)],i*3);
    radiance.scene.setGeometry('plane',{positions,...(g.index?{indices:g.index.array}:{})});radiance.scene.setMaterial('m',{color:[1,1,1],roughness:.65,metalness:0});
    radiance.scene.setPrimitive({id:left.uuid,geometryId:'plane',materialId:'m',mobility:'Static',transform:left.matrixWorld.elements});radiance.scene.setPrimitive({id:right.uuid,geometryId:'plane',materialId:'m',mobility:'Movable',transform:right.matrixWorld.elements});
    radiance.lights.set(base);radiance.lights.set({...base,id:'dynamic-red',mobility:'Stationary',color:[1,0,0],intensity:1,castShadow:true,priority:3});radiance.lights.set({...base,id:'dynamic-green',mobility:'Movable',color:[0,1,0],intensity:1,castShadow:false});
    const bake=async()=>radiance.lightmaps.build(bakeSettings('Preview',{rays:1,bounces:0}),{texelsPerEdge:4,maxAtlasSize:64,maxTexels:4096});
    let r=await bake();const original=draw('off');
    const zero={...r,direct:r.direct.map((v,i)=>i%4===3?v:0)};await radiance.lightmaps.importResult(JSON.stringify(zero));const removed=draw('hybrid');
    check('static-diffuse-directional-mask',removed.left[2]!<original.left[2]!*.6&&removed.left[2]!<=2&&near(removed.left.slice(0,2),original.left.slice(0,2))&&maps.diagnostics().staticDirectTextureResident,JSON.stringify({original,removed,adapter:maps.diagnostics()}));
    check('static-diffuse-movable-native',near(removed.right,original.right)&&maps.diagnostics().boundMeshes===1&&right.material===m&&right.geometry===g,JSON.stringify({original,removed}));
    await radiance.lightmaps.importResult(JSON.stringify(r));const baked=draw('hybrid');
    check('static-diffuse-real-atlas',baked.left[2]!>removed.left[2]!+20&&baked.left[2]!<original.left[2]!*1.25+3&&near(baked.left.slice(0,2),original.left.slice(0,2)),JSON.stringify({original,removed,baked}));
    radiance.shadows.setEnabled(false);const reordered=draw('hybrid');check('static-diffuse-shadow-order-change',near(reordered.left,baked.left,3)&&maps.diagnostics().lastError===null,'same composition after native light order changes');
    draw('off');m.metalness=1;m.needsUpdate=true;
    radiance.scene.setMaterial('m',{color:[1,1,1],roughness:.65,metalness:1});radiance.lights.set({...base,intensity:.25});await bake();
    const metalNative=draw('off'),metalHybrid=draw('hybrid');check('static-diffuse-metal-specular',metalNative.left[2]!>0&&metalNative.left[2]!<250&&metalHybrid.left[2]!<=2&&near(metalNative.left.slice(0,2),metalHybrid.left.slice(0,2))&&near(metalNative.right,metalHybrid.right),JSON.stringify({metalNative,metalHybrid}));
    draw('off');m.metalness=0;m.needsUpdate=true;radiance.scene.setMaterial('m',{color:[1,1,1],roughness:.65,metalness:0});
    // Local light kinds suppress their own direct PBR terms on covered receivers.
    for(const kind of ['Point','Spot'] as const){radiance.lights.set({...base,kind,intensity:10});r=await bake();const a=draw('off');await radiance.lightmaps.importResult(JSON.stringify({...r,direct:r.direct.map((v,i)=>i%4===3?v:0)}));const b=draw('hybrid');check(`static-diffuse-${kind.toLowerCase()}-mask`,b.left[2]!<a.left[2]!*.6&&near(a.left.slice(0,2),b.left.slice(0,2))&&near(a.right,b.right),JSON.stringify({a,b}));}
    await radiance.lightmaps.importResult(JSON.stringify(r));const preRestore=draw('hybrid');
    const loss=gl.getExtension('WEBGL_lose_context');mark('before-context-loss');
    const waitFor=async(predicate:()=>boolean)=>{const end=performance.now()+10000;while(!predicate()){if(performance.now()>end)throw new Error('Context restore timeout');await new Promise(resolve=>setTimeout(resolve,20));}};
    if(loss){loss.loseContext();await waitFor(()=>radiance.getDiagnostics().state==='context-lost');mark('context-lost',true);check('static-diffuse-loss-releases-owned-bindings',releasedDuringLoss,'owned bindings released during loss; host and CPU atlas preserved');loss.restoreContext();await waitFor(()=>radiance.getDiagnostics().state==='ready');mark('context-restored-before-draw');generation=radiance.getDiagnostics().generation;const postRestore=draw('hybrid');check('static-diffuse-generation-rebind',generation>1&&near(preRestore.left,postRestore.left)&&maps.diagnostics().staticDirectTextureResident,'actual context restoration and both textures recreated');}
    else {check('static-diffuse-generation-rebind',false,'WEBGL_lose_context unavailable');check('static-diffuse-loss-releases-owned-bindings',false,'WEBGL_lose_context unavailable');}
    radiance.lights.setEnabled(false);draw('hybrid');check('static-diffuse-global-off',!maps.diagnostics().staticDirectTextureResident&&maps.diagnostics().composition.startsWith('indirect-only'),'direct switch does not leave baked direct');radiance.lights.setEnabled(true);
    native.object('static')!.layers.set(2);draw('hybrid');check('static-diffuse-layer-fallback',!maps.diagnostics().staticDirectTextureResident&&maps.diagnostics().lastError!==null,'excluded Static light cannot consume full baked direct');native.object('static')!.layers.set(0);
    radiance.lights.set({...base,kind:'Spot',intensity:5});const stale=draw('hybrid'),fallback=draw('off');check('static-diffuse-stale-fallback',near(stale.left,fallback.left)&&left.geometry===g&&left.material===m&&!maps.diagnostics().textureResident,'stale revisions restore native bindings');
    // Un oclusor real en el transporte está fuera de la capa de cámara. El mapa nativo se desactiva para aislar la visibilidad horneada.
    radiance.lights.remove('static');radiance.lights.remove('dynamic-green');
    const red={...base,id:'dynamic-red',mobility:'Stationary' as const,color:[1,0,0] as const,intensity:1,castShadow:true};radiance.lights.set(red);
    left.receiveShadow=true;right.receiveShadow=true;
    const blocker=new THREE.Mesh(g,m);blocker.position.set(-1,0,1);blocker.layers.set(2);blocker.castShadow=true;scene.add(blocker);scene.updateMatrixWorld(true);
    try{
      radiance.scene.setPrimitive({id:blocker.uuid,geometryId:'plane',materialId:'m',mobility:'Static',transform:blocker.matrixWorld.elements,receiveIndirect:false,castShadow:true});
      await bake();const lit=draw('off'),masked=draw('hybrid'),revision=radiance.lights.getBakeRevision();
      check('stationary-precomputed-visibility-pixels',lit.left[0]!>20&&masked.left[0]!<=2&&near(masked.right,lit.right)&&maps.diagnostics().stationaryShadowTextureResident,JSON.stringify({lit,masked,adapter:maps.diagnostics()}));
      radiance.lights.set({...red,enabled:false},'runtime');const disabled=draw('hybrid');
      check('stationary-runtime-off-preserves-atlas',radiance.lights.getBakeRevision()===revision&&radiance.lightmaps.diagnostics().valid&&disabled.right[0]!<=2,JSON.stringify({disabled,revision,atlas:radiance.lightmaps.diagnostics()}));
    }finally{radiance.scene.removePrimitive(blocker.uuid);scene.remove(blocker);}
    // El receptor móvil exige un mapa completo; al dejar de recibir sombras se conserva solo el caster dinámico.
    radiance.lights.set(red,'runtime');
    radiance.shadows.setEnabled(true);
    const casterMaterial=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.65,metalness:0,side:THREE.DoubleSide,colorWrite:false,depthWrite:false});
    const wall=new THREE.Mesh(g,casterMaterial),moving=new THREE.Mesh(g,casterMaterial);
    wall.position.set(1,0,1);moving.position.set(-1,0,1);wall.castShadow=moving.castShadow=true;scene.add(wall,moving);scene.updateMatrixWorld(true);
    let staticDraws=0,movingDraws=0;wall.onBeforeShadow=()=>{staticDraws++;};moving.onBeforeShadow=()=>{movingDraws++;};
    try{
      radiance.scene.setPrimitive({id:wall.uuid,geometryId:'plane',materialId:'m',mobility:'Static',transform:wall.matrixWorld.elements,receiveIndirect:false,castShadow:true});
      radiance.scene.setPrimitive({id:moving.uuid,geometryId:'plane',materialId:'m',mobility:'Movable',transform:moving.matrixWorld.elements,receiveIndirect:false,castShadow:true});
      await bake();const mixed=draw('hybrid'),mixedStatic=staticDraws,mixedMoving=movingDraws;
      check('stationary-mixed-receiver-full-shadow',mixedStatic>0&&mixedMoving>0&&mixed.left[0]!<=3&&mixed.right[0]!<=3&&native.diagnostics().stationaryPartitionedMaps===0,JSON.stringify({mixed,staticDraws,movingDraws,native:native.diagnostics()}));
      right.receiveShadow=false;
      radiance.shadows.invalidate();
      const combinedStart=[staticDraws,movingDraws],combined=draw('hybrid',true);
      const referenceStatic=staticDraws,referenceMoving=movingDraws;
      const referenceCounts=[referenceStatic-combinedStart[0]!,referenceMoving-combinedStart[1]!];
      radiance.shadows.invalidate();
      const split=draw('hybrid'),splitMoving=movingDraws;
      check('stationary-raster-partition-real-casters',referenceCounts[0]!>0&&referenceCounts[1]!>0&&staticDraws===referenceStatic&&splitMoving>referenceMoving&&near(split.left,combined.left,3)&&near(split.right,combined.right,3)&&split.left[0]!<=3&&split.right[0]!>20&&wall.castShadow&&moving.castShadow&&native.diagnostics().stationaryExcludedCasters===1,JSON.stringify({combined,split,referenceCounts,partitionCounts:[staticDraws-referenceStatic,splitMoving-referenceMoving],native:native.diagnostics(),atlas:maps.diagnostics()}));
      moving.position.x=3;scene.updateMatrixWorld(true);radiance.scene.updateTransform(moving.uuid,moving.matrixWorld.elements);
      const moved=draw('hybrid');check('stationary-raster-partition-dynamic-update',moved.left[0]!>20&&staticDraws===referenceStatic&&radiance.lightmaps.diagnostics().valid,JSON.stringify({moved,staticDraws,movingDraws,native:native.diagnostics()}));
      const submissions=native.diagnostics().stationaryPartitionSubmissions;const stable=draw('hybrid');check('stationary-raster-partition-cached',near(stable.left,moved.left)&&native.diagnostics().stationaryPartitionSubmissions===submissions,'stable scope and native map reused');
      right.receiveShadow=true;
      const restored=draw('hybrid');check('stationary-raster-partition-restores-mobile-fallback',restored.right[0]!<=3&&restored.left[0]!>20&&staticDraws>referenceStatic&&native.diagnostics().stationaryPartitionedMaps===0&&wall.castShadow,JSON.stringify({restored,staticDraws,native:native.diagnostics()}));
    }finally{right.receiveShadow=true;radiance.scene.removePrimitive(wall.uuid);radiance.scene.removePrimitive(moving.uuid);scene.remove(wall,moving);casterMaterial.dispose();}
    if(trace){
      mark('final');check('static-diffuse-no-gl-error',trace.pass,JSON.stringify({mode:'trace',records:trace.records}));
    }else{
      const code=gl.getError();check('static-diffuse-no-gl-error',code===gl.NO_ERROR,JSON.stringify({code,hex:'0x'+code.toString(16),contextLost:gl.isContextLost()}));
    }
  }catch(error){if(trace)check('static-diffuse-trace-interrupted',false,JSON.stringify({error:String(error),records:trace.records}));throw error;}finally{renderer.domElement.removeEventListener('webglcontextlost',releaseLostMaps);maps.dispose();native.dispose();radiance.dispose();target.dispose();g.dispose();m.dispose();renderer.dispose();}
}
