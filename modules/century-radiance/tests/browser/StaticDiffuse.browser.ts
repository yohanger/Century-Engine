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
  const draw=(mode:'off'|'hybrid'|'indirect')=>{
    const stage=`draw-${++drawIndex}:${mode}:g${generation}`;
    mark(stage+':before-sync');native.sync(generation);mark(stage+':native-sync');
    const syncMaps=()=>maps.sync(mode,generation,()=>native.staticDiffusePlan(camera));
    if(generation!==lastDrawGeneration)traceResourceCalls(stage+':lightmap-sync',syncMaps);else syncMaps();lastDrawGeneration=generation;mark(stage+':lightmap-sync');
    renderer.setRenderTarget(target);mark(stage+':set-target');renderer.render(scene,camera);mark(stage+':render');
    native.afterRender();mark(stage+':after-render');renderer.readRenderTargetPixels(target,0,0,64,32,bytes);mark(stage+':readback');
    renderer.setRenderTarget(null);mark(stage+':restore-target');
    const pixel=(x:number)=>Array.from(bytes.subarray((16*64+x)*4,(16*64+x)*4+3));return {left:pixel(16),right:pixel(48)};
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
    check('static-diffuse-directional-mask',removed.left[2]!<original.left[2]!*.6&&removed.left[2]!>0&&near(removed.left.slice(0,2),original.left.slice(0,2))&&maps.diagnostics().staticDirectTextureResident,JSON.stringify({original,removed,adapter:maps.diagnostics()}));
    check('static-diffuse-movable-native',near(removed.right,original.right)&&maps.diagnostics().boundMeshes===1&&right.material===m&&right.geometry===g,JSON.stringify({original,removed}));
    await radiance.lightmaps.importResult(JSON.stringify(r));const baked=draw('hybrid');
    check('static-diffuse-real-atlas',baked.left[2]!>removed.left[2]!+20&&baked.left[2]!<original.left[2]!*1.25+3&&near(baked.left.slice(0,2),original.left.slice(0,2)),JSON.stringify({original,removed,baked}));
    radiance.shadows.setEnabled(false);const reordered=draw('hybrid');check('static-diffuse-shadow-order-change',near(reordered.left,baked.left,3)&&maps.diagnostics().lastError===null,'same composition after native light order changes');
    draw('off');m.metalness=1;m.needsUpdate=true;
    radiance.scene.setMaterial('m',{color:[1,1,1],roughness:.65,metalness:1});radiance.lights.set({...base,intensity:.25});await bake();
    const metalNative=draw('off'),metalHybrid=draw('hybrid');check('static-diffuse-metal-specular',metalNative.left[2]!>0&&metalNative.left[2]!<250&&near(metalNative.left,metalHybrid.left),JSON.stringify({metalNative,metalHybrid}));
    draw('off');m.metalness=0;m.needsUpdate=true;radiance.scene.setMaterial('m',{color:[1,1,1],roughness:.65,metalness:0});
    // Local light kinds must also suppress only their own diffuse terms.
    for(const kind of ['Point','Spot'] as const){radiance.lights.set({...base,kind,intensity:10});r=await bake();const a=draw('off');await radiance.lightmaps.importResult(JSON.stringify({...r,direct:r.direct.map((v,i)=>i%4===3?v:0)}));const b=draw('hybrid');check(`static-diffuse-${kind.toLowerCase()}-mask`,b.left[2]!<a.left[2]!*.6&&near(a.left.slice(0,2),b.left.slice(0,2))&&near(a.right,b.right),JSON.stringify({a,b}));}
    await radiance.lightmaps.importResult(JSON.stringify(r));const preRestore=draw('hybrid');
    const loss=gl.getExtension('WEBGL_lose_context');mark('before-context-loss');
    const waitFor=async(predicate:()=>boolean)=>{const end=performance.now()+10000;while(!predicate()){if(performance.now()>end)throw new Error('Context restore timeout');await new Promise(resolve=>setTimeout(resolve,20));}};
    if(loss){loss.loseContext();await waitFor(()=>radiance.getDiagnostics().state==='context-lost');mark('context-lost',true);check('static-diffuse-loss-releases-owned-bindings',releasedDuringLoss,'owned bindings released during loss; host and CPU atlas preserved');loss.restoreContext();await waitFor(()=>radiance.getDiagnostics().state==='ready');mark('context-restored-before-draw');generation=radiance.getDiagnostics().generation;const postRestore=draw('hybrid');check('static-diffuse-generation-rebind',generation>1&&near(preRestore.left,postRestore.left)&&maps.diagnostics().staticDirectTextureResident,'actual context restoration and both textures recreated');}
    else {check('static-diffuse-generation-rebind',false,'WEBGL_lose_context unavailable');check('static-diffuse-loss-releases-owned-bindings',false,'WEBGL_lose_context unavailable');}
    radiance.lights.setEnabled(false);draw('hybrid');check('static-diffuse-global-off',!maps.diagnostics().staticDirectTextureResident&&maps.diagnostics().composition.startsWith('indirect-only'),'direct switch does not leave baked direct');radiance.lights.setEnabled(true);
    native.object('static')!.layers.set(2);draw('hybrid');check('static-diffuse-layer-fallback',!maps.diagnostics().staticDirectTextureResident&&maps.diagnostics().lastError!==null,'excluded Static light cannot consume full baked direct');native.object('static')!.layers.set(0);
    radiance.lights.set({...base,kind:'Spot',intensity:5});const stale=draw('hybrid'),fallback=draw('off');check('static-diffuse-stale-fallback',near(stale.left,fallback.left)&&left.geometry===g&&left.material===m&&!maps.diagnostics().textureResident,'stale revisions restore native bindings');
    if(trace){
      mark('final');check('static-diffuse-no-gl-error',trace.pass,JSON.stringify({mode:'trace',records:trace.records}));
    }else{
      const code=gl.getError();check('static-diffuse-no-gl-error',code===gl.NO_ERROR,JSON.stringify({code,hex:'0x'+code.toString(16),contextLost:gl.isContextLost()}));
    }
  }catch(error){if(trace)check('static-diffuse-trace-interrupted',false,JSON.stringify({error:String(error),records:trace.records}));throw error;}finally{renderer.domElement.removeEventListener('webglcontextlost',releaseLostMaps);maps.dispose();native.dispose();radiance.dispose();target.dispose();g.dispose();m.dispose();renderer.dispose();}
}
