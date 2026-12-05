import { applyShadowProjection } from './ThreeLightingAdapter.js';
import * as THREE from 'three';
import { sampleSky, sampleCube, CaptureHistory, RevisionWork, encodeCaptures, decodeCaptures, sha256Text, type RawCapture, captureAxes, reflectionCandidates, buildEnvironmentVisibility, sampleEnvironmentVisibility, planVolume, type EnvironmentVisibility, type VolumeSettings, type HDRCube, type CenturyRadiance, type ReflectionCapture, type Vec3 } from '../../src/index.js';
import { patchEnvironment, patchCaptureDiffuse } from './EnvironmentComposition.js';
import { ThreeLightmapAdapter, lightmapSourceMaterial } from './ThreeLightmapAdapter.js';
import { captureDependencyRecord, captureTextureDependencies } from './CaptureDependencies.js';
import { captureHDR } from './HDRCapture.js';
import { buildReflectionDepths, type ReflectionDepth } from '../../src/environment/ReflectionDepth.js';
import { validateCaptureBudget } from '../../src/environment/HDRReadback.js';
import { staticLightingFingerprint } from '../../src/lightmass/SceneFingerprint.js';
import { materialsOf, mapSlots, disposeSlots, type PBRMesh as Mesh, type PBRSlots } from './MaterialSlots.js';
type Captured={descriptor:ReflectionCapture;target:THREE.WebGLRenderTarget;depth:THREE.DataTexture};
type Uniforms={centurySkyDiffuse:{value:number};centurySkyVisibilityPositive:{value:THREE.Vector3};centurySkyVisibilityNegative:{value:THREE.Vector3};centuryCaptureActive:{value:THREE.Vector2};centuryCaptureBlend:{value:THREE.Vector2};centuryCapturePriority:{value:THREE.Vector2};centuryCaptureAxesA:{value:THREE.Matrix3};centuryCaptureAxesB:{value:THREE.Matrix3};centuryDepthA:{value:THREE.Texture};centuryDepthB:{value:THREE.Texture};centuryReflectionA:{value:THREE.Texture};centuryReflectionB:{value:THREE.Texture};centuryCaptureA:{value:THREE.Vector4};centuryCaptureB:{value:THREE.Vector4};centuryExtentA:{value:THREE.Vector3};centuryExtentB:{value:THREE.Vector3}};
type Binding={mesh:Mesh;host:PBRSlots;sourceKey:string;material:PBRSlots;hooks:readonly unknown[];uniforms:Uniforms};
const size=64;
export class ThreeEnvironmentAdapter {
  private sky:THREE.WebGLRenderTarget|null=null;
  private source:THREE.DataTexture|null=null;
  private captures=new Map<string,Captured>();private rawDepths=new Map<string,ReflectionDepth>();private rawCaptures:RawCapture[]=[];private captureRestores=0;private captureImports=0;
  private bindings=new Map<Mesh,Binding>();private readonly byId=new Map<string,Mesh>();private incrementalUpdates=0;private selectionCache=new Map<string,{key:string;selection:ReflectionCapture[];visibility:ReturnType<typeof sampleEnvironmentVisibility>}>();
  private conflicts=new Map<Mesh,string>();
  private syncRevision=-1;private syncResourceKey='';private fullSyncs=0;private incrementalFrames=0;
  private bakedReceiver:(mesh:Mesh)=>boolean=()=>false;
  private generation=-1;private skyRevision=-1;private captureKey='';private attached=false;private preflightGeneration=-1;
  private visibility:EnvironmentVisibility|null=null;private visibilitySettings:VolumeSettings|null=null;private visibilityBuilds=0;private visibilityRevision=0;private visibilityEpoch=0;private readonly captureHistory=new CaptureHistory();private cachedDependencyTokens:readonly (number|string|boolean)[]|null=null;private cachedDependencyKey='';private readonly runtime=new RevisionWork();private attachmentRevision=0;private captureBuilds=0;private captureMs=0;private error:string|null=null;private selections=0;
  constructor(private readonly radiance:CenturyRadiance,private readonly renderer:THREE.WebGLRenderer,private readonly scene:THREE.Scene,private meshes:readonly Mesh[],private readonly externalRevision?:()=>number,private readonly identify?:(mesh:Mesh)=>string,private readonly identifyLight?:(light:THREE.Light)=>string|undefined){for(const mesh of meshes)this.byId.set(this.identity(mesh),mesh);}
  private identity(mesh:Mesh):string{return this.identify?.(mesh)??String(mesh.userData.radiancePrimitiveId??mesh.uuid);}
  setMeshes(meshes:readonly Mesh[]):void{this.clearBindings();this.byId.clear();this.meshes=meshes;for(const mesh of meshes)this.byId.set(this.identity(mesh),mesh);this.cachedDependencyTokens=null;}
  createBackground(cube:HDRCube):THREE.DataTexture{return this.makeSource(direction=>sampleCube(cube,direction));}
  async buildVisibility(settings:VolumeSettings,signal?:AbortSignal):Promise<void>{const epoch=++this.visibilityEpoch;const next=await buildEnvironmentVisibility(this.radiance.scene,settings,async()=>{await new Promise<void>(resolve=>setTimeout(resolve,0));if(signal?.aborted||epoch!==this.visibilityEpoch)throw new Error('Visibility build cancelled');});if(signal?.aborted||epoch!==this.visibilityEpoch)throw new Error('Visibility build cancelled');this.visibility=next;this.visibilitySettings=structuredClone(settings);this.visibilityBuilds++;this.visibilityRevision++;}

  async exportVisibility():Promise<string>{
    const field=this.visibility,settings=this.visibilitySettings;
    if(!field||!settings||field.revision!==this.radiance.scene.getStaticRevision())throw new Error('No valid environmental visibility');
    const fingerprint=await staticLightingFingerprint(this.radiance.scene,this.radiance.lights);
    const data=JSON.stringify({schema:'century-environment-visibility/v1',fingerprint,settings,usable:field.usable,cells:field.cells,coefficients:Array.from(field.coefficients),surfaces:[...field.surfaces],rays:field.rays});
    if(this.visibility!==field||field.revision!==this.radiance.scene.getStaticRevision())throw new Error('Environmental visibility became stale');
    return JSON.stringify({data,checksum:await sha256Text(data)});
  }
  async importVisibility(text:string):Promise<void>{
    if(text.length>16*1024*1024)throw new Error('Environmental visibility archive too large');
    const revision=this.radiance.scene.getStaticRevision(),epoch=++this.visibilityEpoch;
    const envelope=JSON.parse(text);if(typeof envelope.data!=='string'||await sha256Text(envelope.data)!==envelope.checksum)throw new Error('Environmental visibility checksum mismatch');
    const record=JSON.parse(envelope.data),layout=planVolume(record.settings);
    if(record.schema!=='century-environment-visibility/v1'||record.fingerprint!==await staticLightingFingerprint(this.radiance.scene,this.radiance.lights))throw new Error('Environmental visibility scene mismatch');
    const mask=(value:unknown,length:number)=>Array.isArray(value)&&value.length===length&&value.every(v=>v===0||v===1);
    if(!mask(record.usable,layout.probes)||!mask(record.cells,layout.cells)||!mask(record.coefficients,layout.probes*6)||!Array.isArray(record.surfaces)||record.surfaces.length>4096||!Number.isSafeInteger(record.rays)||record.rays<0||record.rays>6*(layout.probes+4096))throw new Error('Invalid environmental visibility data');
    const surfaces=new Map<string,EnvironmentVisibility['surfaces'] extends ReadonlyMap<string,infer V>?V:never>();
    for(const pair of record.surfaces){if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||surfaces.has(pair[0])||!mask(pair[1],6)||!this.radiance.scene.getPrimitive(pair[0])||this.radiance.scene.getPrimitive(pair[0])?.mobility==='Movable')throw new Error('Invalid environmental surface visibility');surfaces.set(pair[0],pair[1]);}
    if(epoch!==this.visibilityEpoch||revision!==this.radiance.scene.getStaticRevision())throw new Error('Environmental visibility import stale');
    this.visibility={revision,layout,usable:record.usable,cells:record.cells,coefficients:new Float32Array(record.coefficients),surfaces,rays:record.rays};this.visibilitySettings=record.settings;this.visibilityBuilds++;this.visibilityRevision++;
  }
  private captureMeshes():Mesh[]{return this.meshes.filter(mesh=>{const p=this.radiance.scene.getPrimitive(this.identity(mesh));return !!p&&p.mobility!=='Movable';});}
  captureTextures():THREE.Texture[]{const textures=new Set<THREE.Texture>();for(const mesh of this.captureMeshes()){const binding=this.bindings.get(mesh),material=this.attached&&binding&&mesh.material===binding.material?binding.host:mesh.material;for(const slot of materialsOf(material))for(const [,texture] of captureTextureDependencies(slot,slot.envMap))textures.add(texture);}return [...textures];}
  private dependencyRecords(strict:boolean):unknown[]{return this.captureMeshes().sort((a,b)=>{const x=this.identity(a),y=this.identity(b);return x<y?-1:x>y?1:0;}).map(mesh=>{const host=mapSlots(this.hostMaterial(mesh),lightmapSourceMaterial);return captureDependencyRecord(mesh,strict,Array.isArray(host)?null:host.envMap,this.identity(mesh),host);});}
  discardCaptures():void{this.detach();this.clearBindings();for(const c of this.captures.values())this.disposeCapture(c);this.captures.clear();this.rawCaptures=[];this.rawDepths.clear();this.captureKey='';this.cachedDependencyTokens=null;this.selections=0;}
  discardVisibility():void{this.discardCaptures();if(this.visibility||this.visibilitySettings)this.visibilityRevision++;this.visibility=null;this.visibilitySettings=null;this.visibilityEpoch++;}

  private currentKey():string{
    const maps=this.radiance.lightmaps.diagnostics(),staticRevision=this.radiance.scene.getStaticRevision(),reflection=this.radiance.reflections.diagnostics(),tokens=[staticRevision,this.radiance.lights.getBakeRevision(),reflection.revision,this.radiance.lights.getSkyRevision(),maps.published,maps.valid,this.visibilityRevision,this.visibility?.revision===staticRevision,JSON.stringify(this.radiance.shadows.capturePlan())];
    const cached=this.externalRevision?[...tokens,this.externalRevision()]:null;
    if(cached&&this.cachedDependencyTokens&&cached.every((v,i)=>Object.is(v,this.cachedDependencyTokens![i])))return this.cachedDependencyKey;
    const key=this.runtime.measure('captureDependencies',()=>JSON.stringify([reflection.captures>0?this.dependencyRecords(false):[],...tokens]));this.cachedDependencyTokens=cached;this.cachedDependencyKey=key;return key;
  }
  private prepareSky(generation:number):void{
    if(generation!==this.generation){this.releaseGPU();this.generation=generation;this.skyRevision=-1;}
    const revision=this.radiance.lights.getSkyRevision();if(this.skyRevision===revision&&this.sky)return;
    if(this.renderer.getContext().isContextLost()||!this.radiance.getDiagnostics().capabilities?.colorBufferFloat)throw new Error('HDR environment target unavailable');
    const sky=this.radiance.lights.getSky(),source=this.makeSource(direction=>sampleSky(sky,direction));
    const generator=new THREE.PMREMGenerator(this.renderer);let next:THREE.WebGLRenderTarget;
    try{next=generator.fromEquirectangular(source);}catch(e){source.dispose();throw e;}finally{generator.dispose();}
    this.sky?.dispose();this.source?.dispose();this.sky=next;this.source=source;this.skyRevision=revision;
  }
  // Detach the overlay before the surface and volume adapters acquire or restore materials.
  detach():void{if(!this.attached)return;for(const b of this.bindings.values())if(b.mesh.material===b.material)b.mesh.material=b.host;this.attached=false;this.attachmentRevision++;}
  private clearBindings():void{this.detach();for(const b of this.bindings.values())this.releaseBinding(b);this.bindings.clear();this.selectionCache.clear();this.conflicts.clear();this.syncRevision=-1;this.syncResourceKey='';this.selections=0;}
  private releaseBinding(b:Binding):void{disposeSlots(b.material);}
  hostMaterial<M extends PBRSlots>(mesh:THREE.Mesh<THREE.BufferGeometry,M>):M{const binding=this.bindings.get(mesh);return (this.attached&&binding&&mesh.material===binding.material?binding.host:mesh.material) as M;}
  revisionTokens():readonly number[]{return [this.attachmentRevision,this.visibilityRevision,this.captureBuilds,this.captureImports,this.captureRestores];}
  sync(enabled:boolean,generation:number,baked:(mesh:Mesh)=>boolean):void{this.runtime.measure('environmentSync',()=>this.syncBindings(enabled,generation,baked));}
  private bindingSource(mesh:Mesh,host:PBRSlots){
    const slots=materialsOf(host);return {slots,hooks:slots.flatMap(m=>[m.onBeforeCompile,m.customProgramCacheKey,m.onBeforeRender]),sourceKey:JSON.stringify([captureDependencyRecord(mesh,false),slots.map(m=>[m.version,m.lightMap?.uuid,m.lightMapIntensity,m.customProgramCacheKey()])])};
  }
  private reuseBindings(resourceKey:string,generation:number,baked:(mesh:Mesh)=>boolean):boolean{
    if(this.syncRevision<0||this.syncResourceKey!==resourceKey||this.error||this.conflicts.size||generation!==this.generation)return false;
    const changes=this.radiance.scene.primitiveChangesSince(this.syncRevision);if(!changes.transformsOnly||changes.ids===null)return false;
    // Comprueba las dependencias nativas incluso sin revisión espacial: los parámetros del host pueden cambiar directamente.
    for(const mesh of this.meshes){const bounds=this.radiance.scene.getPrimitiveBounds(this.identity(mesh)),b=this.bindings.get(mesh);if(!bounds){if(b)return false;continue;}if(!b||b.host!==mesh.material)return false;const source=this.bindingSource(mesh,mesh.material);if(source.sourceKey!==b.sourceKey||source.hooks.length!==b.hooks.length||source.hooks.some((hook,i)=>hook!==b.hooks[i]))return false;}
    for(const b of this.bindings.values()){b.mesh.material=b.material;b.uniforms.centurySkyDiffuse.value=baked(b.mesh)?0:1;this.attached=true;}
    if(changes.ids.length&&!this.updateTransforms(changes.ids,true,generation)){this.detach();return false;}
    this.syncRevision=changes.revision;this.incrementalFrames++;return true;
  }
  private syncBindings(enabled:boolean,generation:number,baked:(mesh:Mesh)=>boolean):void{
    this.detach();this.bakedReceiver=baked;
    if(!enabled){this.clearBindings();return;}
    try{
      if(THREE.REVISION!=='186'||this.scene.environment)throw new Error('Unsupported environment consumer or existing Scene.environment');
      const key=this.currentKey();if(!this.radiance.lights.hasSky()&&(this.rawCaptures.length===0||this.captureKey!==key)){this.clearBindings();return;}
      this.runtime.measure('prepareSky',()=>this.prepareSky(generation));const map=this.sky!.texture,current=this.captureKey===key;if(current&&this.rawCaptures.length&&!this.captures.size){this.restoreCaptures();}
      if(this.preflightGeneration!==generation){patchEnvironment(THREE.ShaderLib.standard.fragmentShader,THREE.ShaderChunk.envmap_physical_pars_fragment,THREE.ShaderChunk.lights_physical_pars_fragment);this.preflightGeneration=generation;}
      const resourceKey=JSON.stringify([key,generation,map.uuid,this.captureBuilds,this.captureImports,this.captureRestores]);
      if(this.reuseBindings(resourceKey,generation,baked))return;
      this.selections=0;this.conflicts.clear();this.fullSyncs++;
      const live=new Set<Mesh>();const descriptors=current?[...this.captures.values()].map(c=>c.descriptor):[];
      for(const mesh of this.meshes){
        const id=this.identity(mesh),bounds=this.radiance.scene.getPrimitiveBounds(id);if(!bounds)continue;
        const host=mesh.material,slots=materialsOf(host);if(slots.some(m=>!['MeshStandardMaterial','MeshPhysicalMaterial'].includes(m.type)||m.envMap)){this.conflicts.set(mesh,slots.some(m=>m.envMap)?'external envMap authority':'unsupported material type');continue;}
        const {hooks,sourceKey}=this.bindingSource(mesh,host);
        const selectionKey=JSON.stringify([this.radiance.scene.getStaticRevision(),this.radiance.reflections.diagnostics().revision,this.visibilityRevision,current,bounds]),cached=this.selectionCache.get(id),state=cached?.key===selectionKey?cached:this.runtime.measure('spatialSelection',()=>({key:selectionKey,selection:current?reflectionCandidates(descriptors,bounds):[],visibility:sampleEnvironmentVisibility(this.visibility,this.radiance.scene,id)}));this.selectionCache.set(id,state);
        let b=this.bindings.get(mesh);if(b&&(b.host!==host||b.sourceKey!==sourceKey||b.hooks.some((hook,i)=>hook!==hooks[i])||b.hooks.length!==hooks.length)){this.releaseBinding(b);this.bindings.delete(mesh);b=undefined;}
        if(!b){const uniforms:Uniforms={centurySkyDiffuse:{value:1},centurySkyVisibilityPositive:{value:new THREE.Vector3()},centurySkyVisibilityNegative:{value:new THREE.Vector3()},centuryCaptureActive:{value:new THREE.Vector2()},centuryCaptureBlend:{value:new THREE.Vector2(1,1)},centuryCapturePriority:{value:new THREE.Vector2()},centuryCaptureAxesA:{value:new THREE.Matrix3()},centuryCaptureAxesB:{value:new THREE.Matrix3()},centuryDepthA:{value:map},centuryDepthB:{value:map},centuryReflectionA:{value:map},centuryReflectionB:{value:map},centuryCaptureA:{value:new THREE.Vector4()},centuryCaptureB:{value:new THREE.Vector4()},centuryExtentA:{value:new THREE.Vector3(1,1,1)},centuryExtentB:{value:new THREE.Vector3(1,1,1)}};
          const material=mapSlots(host,slot=>{const material=slot.clone();material.defines={...slot.defines};const compile=slot.onBeforeCompile,key=slot.customProgramCacheKey();
            material.onBeforeRender=slot.onBeforeRender;material.customProgramCacheKey=()=>key+'|century-environment';material.onBeforeCompile=(shader,renderer)=>{compile.call(material,shader,renderer);Object.assign(shader.uniforms,uniforms);shader.fragmentShader=patchEnvironment(shader.fragmentShader,THREE.ShaderChunk.envmap_physical_pars_fragment,THREE.ShaderChunk.lights_physical_pars_fragment);};material.needsUpdate=true;return material;});
          b={mesh,host,sourceKey,material,hooks,uniforms};this.bindings.set(mesh,b);
        }
        const material=b.material; b.uniforms.centurySkyDiffuse.value=baked(mesh)?0:1;mesh.material=material;this.attached=true;
        this.updateUniforms(b,map,state);
        for(const slot of materialsOf(material)){slot.envMap=map;slot.envMapIntensity=1;}live.add(mesh);
      }
      for(const [mesh,b] of this.bindings)if(!live.has(mesh)){this.releaseBinding(b);this.bindings.delete(mesh);}
      this.error=null;this.syncRevision=this.radiance.scene.getRevision();this.syncResourceKey=resourceKey;
    }catch(e){this.error=e instanceof Error?e.message:String(e);this.clearBindings();}
  }
  private updateUniforms(b:Binding,map:THREE.Texture,state:{selection:ReflectionCapture[];visibility:ReturnType<typeof sampleEnvironmentVisibility>}):void{
    const u=b.uniforms,selection=state.selection;
    const visibility=state.visibility;u.centurySkyVisibilityPositive.value.set(visibility[0],visibility[1],visibility[2]);u.centurySkyVisibilityNegative.value.set(visibility[3],visibility[4],visibility[5]);u.centuryCaptureActive.value.set(0,0);
        for(let i=0;i<2;i++){
          const entry=selection[i],c=entry?this.captures.get(entry.id):undefined,tex=i===0?u.centuryReflectionA:u.centuryReflectionB,pos=i===0?u.centuryCaptureA:u.centuryCaptureB,extent=i===0?u.centuryExtentA:u.centuryExtentB;
          tex.value=c?.target.texture??map;(i===0?u.centuryDepthA:u.centuryDepthB).value=c?.depth??map;
          if(c&&entry){const d=c.descriptor;pos.value.set(...d.center,d.shape==='Box'?1:0);extent.value.set(...(d.shape==='Box'?d.halfExtent:[d.radius,d.radius,d.radius] as Vec3));u.centuryCaptureActive.value.setComponent(i,1);u.centuryCaptureBlend.value.setComponent(i,d.blend);u.centuryCapturePriority.value.setComponent(i,d.priority);const axes=i===0?u.centuryCaptureAxesA:u.centuryCaptureAxesB;axes.value.fromArray(captureAxes(d).flat());this.selections++;}
        }
  }
  updateTransforms(ids:readonly string[],enabled:boolean,generation:number):boolean{
    if(!enabled)return true;
    if(generation!==this.generation||this.error)return false;
    if(!this.attached)return true;
    if(!this.sky)return false;
    const current=this.captureKey===this.currentKey(),descriptors=current?[...this.captures.values()].map(c=>c.descriptor):[];
    const pending:{id:string;binding:Binding;bounds:NonNullable<ReturnType<CenturyRadiance['scene']['getPrimitiveBounds']>>}[]=[];
    for(const id of ids){const mesh=this.byId.get(id);if(!mesh)continue;const binding=this.bindings.get(mesh),bounds=this.radiance.scene.getPrimitiveBounds(id);if(this.conflicts.has(mesh))continue;if(!binding||!bounds||mesh.material!==binding.material)return false;pending.push({id,binding,bounds});}
    for(const {id,binding,bounds} of pending){const key=JSON.stringify([this.radiance.scene.getStaticRevision(),this.radiance.reflections.diagnostics().revision,this.visibilityRevision,current,bounds]);const cached=this.selectionCache.get(id);const state=cached?.key===key?cached:this.runtime.measure('spatialSelection',()=>({key,selection:current?reflectionCandidates(descriptors,bounds):[],visibility:sampleEnvironmentVisibility(this.visibility,this.radiance.scene,id)}));this.selectionCache.set(id,state);this.selections-=binding.uniforms.centuryCaptureActive.value.x+binding.uniforms.centuryCaptureActive.value.y;binding.uniforms.centurySkyDiffuse.value=this.bakedReceiver(binding.mesh)?0:1;this.updateUniforms(binding,this.sky.texture,state);this.incrementalUpdates++;}
    return true;
  }
  buildCaptures(generation:number):void{
    this.detach();this.cachedDependencyTokens=null;const start=performance.now(),key=this.currentKey(),descriptors=this.radiance.reflections.list();if(!this.visibility||this.visibility.revision!==this.radiance.scene.getStaticRevision())throw new Error('Valid environmental visibility is required');validateCaptureBudget(descriptors.length);
    if(THREE.REVISION!=='186'||this.renderer.xr.isPresenting||this.renderer.getContext().isContextLost()||!this.radiance.lights.isEnabled()||!this.radiance.shadows.isEnabled())throw new Error('Capture unavailable in current renderer state');
    this.prepareSky(generation);const captureScene=new THREE.Scene();captureScene.background=this.source;captureScene.environment=this.sky!.texture;
    const captureMeshes:Mesh[]=[],materials:THREE.Material[]=[],lights:(THREE.DirectionalLight|THREE.PointLight|THREE.SpotLight)[]=[],next=new Map<string,Captured>(),raw:RawCapture[]=[];let captureMaps:ThreeLightmapAdapter|null=null;
    const previousTarget=this.renderer.getRenderTarget(),previousFace=this.renderer.getActiveCubeFace(),previousMip=this.renderer.getActiveMipmapLevel();
    const tone=this.renderer.toneMapping,auto=this.renderer.shadowMap.autoUpdate,needs=this.renderer.shadowMap.needsUpdate;
    try{
      this.populateAuxiliary(captureScene,captureMeshes,materials,lights);
      if(this.radiance.lightmaps.diagnostics().valid){captureMaps=new ThreeLightmapAdapter(this.radiance.lightmaps,captureMeshes,this.renderer.capabilities.maxTextureSize);captureMaps.sync('indirect',generation);if(captureMaps.diagnostics().lastError||captureMaps.diagnostics().boundMeshes===0)throw new Error('Capture lightmaps: '+captureMaps.diagnostics().lastError);}
      for(const mesh of captureMeshes)for(const m of materialsOf(mesh.material)){const v=sampleEnvironmentVisibility(this.visibility,this.radiance.scene,String(mesh.userData.radiancePrimitiveId));m.envMapIntensity=v.reduce((sum,n)=>sum+n,0)/6;if(m.lightMap&&this.radiance.lightmaps.hasBakedSky()){
          const compile=m.onBeforeCompile, key=m.customProgramCacheKey();
          m.onBeforeCompile=(shader,renderer)=>{
            compile.call(m,shader,renderer);
            shader.fragmentShader=patchCaptureDiffuse(shader.fragmentShader,THREE.ShaderChunk.lights_physical_pars_fragment);
          };
          m.customProgramCacheKey=()=>key+'|century-capture-baked-sky';
        }}
      this.renderer.toneMapping=THREE.NoToneMapping;
      const depths=buildReflectionDepths(this.radiance.scene,descriptors);
      for(const descriptor of descriptors){const cube=this.captureRaw(captureScene,descriptor.center,.05,100,descriptor.id),target=this.filterCube(cube);next.set(descriptor.id,{descriptor,target,depth:this.depthTexture(depths.get(descriptor.id)!)});raw.push({descriptor,cube});}
      if(key!==this.currentKey()||this.renderer.getContext().isContextLost())throw new Error('Reflection capture became stale');
      for(const c of this.captures.values())this.disposeCapture(c);this.captures=next;this.rawCaptures=raw;this.rawDepths=depths;this.captureKey=key;this.captureBuilds++;this.captureMs=performance.now()-start;this.error=null;
    }catch(e){for(const c of next.values())this.disposeCapture(c);this.error=e instanceof Error?e.message:String(e);throw e;}
    finally{this.renderer.setRenderTarget(previousTarget,previousFace,previousMip);this.renderer.toneMapping=tone;this.renderer.shadowMap.autoUpdate=auto;this.renderer.shadowMap.needsUpdate=needs;captureMaps?.dispose();for(const m of materials)m.dispose();for(const l of lights)l.shadow.dispose();}
  }
  status(){const targets=[...(this.sky?[this.sky]:[]),...Array.from(this.captures.values(),v=>v.target)];return {incrementalUpdates:this.incrementalUpdates,incrementalFrames:this.incrementalFrames,fullSyncs:this.fullSyncs,visibilityBuilds:this.visibilityBuilds,visibilityValid:!!this.visibility&&this.visibility.revision===this.radiance.scene.getStaticRevision(),visibilityRays:this.visibility?.rays??0,skyResident:!!this.sky,registeredCaptures:this.radiance.reflections.diagnostics().captures,publishedCaptures:this.rawCaptures.length,residentCaptures:this.captures.size,captureRestores:this.captureRestores,captureImports:this.captureImports,capturesValid:this.rawCaptures.length>0&&this.captureKey===this.currentKey(),captureBuilds:this.captureBuilds,captureMs:this.captureMs,boundMeshes:this.attached?this.bindings.size:0,receiverConflicts:[...this.conflicts].map(([mesh,reason])=>({id:this.identity(mesh),reason})),selectedCaptureSlots:this.selections,reflectionDepthRays:[...this.rawDepths.values()].reduce((n,d)=>n+d.distances.length,0),estimatedDepthBytes:[...this.rawDepths.values()].reduce((n,d)=>n+d.distances.byteLength,0),estimatedRawBytes:this.rawCaptures.reduce((sum,c)=>sum+c.cube.rgb.length*8,0),estimatedColorBytes:targets.reduce((sum,t)=>sum+t.width*t.height*8,0),lastError:this.error};}
  diagnostics(){const latest=this.captureHistory.latest();return {...this.status(),hdrReadback:'RGBA16F -> packed RGBA8 binary16',captureError:latest?.error??null,captureEvents:latest?.events.map(event=>({...event,capture:latest.capture}))??[],captureHistory:this.captureHistory.diagnostics(),runtime:this.runtime.diagnostics()};}
  private releaseGPU():void{this.attachmentRevision++;this.cachedDependencyTokens=null;this.clearBindings();this.sky?.dispose();this.source?.dispose();this.sky=null;this.source=null;for(const c of this.captures.values())this.disposeCapture(c);this.captures.clear();this.skyRevision=-1;this.preflightGeneration=-1;this.error=null;}
  contextLost():void{this.releaseGPU();this.visibilityEpoch++;}
  dispose():void{this.releaseGPU();this.rawCaptures=[];this.rawDepths.clear();this.captureKey='';this.visibility=null;this.visibilityEpoch++;}
  private copyLights(target:THREE.Scene,lights:(THREE.DirectionalLight|THREE.PointLight|THREE.SpotLight)[]):void{
    const assigned=new Map(this.radiance.shadows.capturePlan().map(p=>[p.id,p]));
    const baked=new Map(this.radiance.lights.listBakeLights().map(light=>[light.id,light]));
    this.scene.traverseVisible(object=>{
      if(!(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight))return;
      const id=this.identifyLight?.(object)??object.userData.radianceLightId;
      const descriptor=typeof id==='string'?baked.get(id):undefined;
      if(!descriptor?.enabled)return;
      const light=object.clone();
      light.intensity=descriptor.intensity;
      light.position.copy(object.getWorldPosition(new THREE.Vector3()));
      const plan=assigned.get(descriptor.id);
      applyShadowProjection(light,descriptor);
      light.castShadow=!!plan;
      light.shadow.autoUpdate=false;
      light.shadow.needsUpdate=!!plan;
      if(plan)light.shadow.mapSize.set(plan.resolution,plan.resolution);
      if(light instanceof THREE.DirectionalLight||light instanceof THREE.SpotLight){
        const original=object as THREE.DirectionalLight|THREE.SpotLight;
        light.target.position.copy(original.target.getWorldPosition(new THREE.Vector3()));
        target.add(light.target);
      }
      lights.push(light);
      target.add(light);
    });
  }
  private populateAuxiliary(target:THREE.Scene,meshes:Mesh[],materials:THREE.Material[],lights:(THREE.DirectionalLight|THREE.PointLight|THREE.SpotLight)[]):void{
    this.scene.updateMatrixWorld(true);
    for(const mesh of this.meshes){const id=this.identity(mesh),primitive=this.radiance.scene.getPrimitive(id);if(!primitive||primitive.mobility==='Movable'||!mesh.visible)continue;const host=mesh.material;
      if(materialsOf(host).some(m=>m.envMap))throw new Error(`External envMap authority prevents static capture: ${mesh.name||id}`);
      const material=mapSlots(host,host=>{const material=host.clone(), key=host.customProgramCacheKey();
      material.defines={...host.defines};
      material.onBeforeCompile=host.onBeforeCompile;
      material.onBeforeRender=host.onBeforeRender;
      material.customProgramCacheKey=()=>key;
      material.envMap=null;material.lightMap=null;material.envMapIntensity=1;materials.push(material);return material;});
      const copy=new THREE.Mesh(mesh.geometry,material);
      copy.name=mesh.name||id;copy.userData.radiancePrimitiveId=id;
      copy.matrix.copy(mesh.matrixWorld);copy.matrixAutoUpdate=false;copy.castShadow=mesh.castShadow;copy.receiveShadow=mesh.receiveShadow;
      copy.customDepthMaterial=mesh.customDepthMaterial;copy.customDistanceMaterial=mesh.customDistanceMaterial;
      target.add(copy);meshes.push(copy);}
    this.copyLights(target,lights);
  }
  private captureRaw(scene:THREE.Scene,center:Vec3,near:number,far:number,label:string):HDRCube{
    return this.captureHistory.run(label,this.radiance.getDiagnostics().generation,report=>captureHDR(this.renderer,scene,center,near,far,size,report,true));
  }
  captureSky(center:Vec3,threshold:number):HDRCube{
    if(!Number.isFinite(threshold)||threshold<.05||threshold>1000||!center.every(Number.isFinite)||this.renderer.xr.isPresenting)throw new Error('Invalid captured sky position or threshold');
    this.detach();const auxiliary=new THREE.Scene();auxiliary.background=this.scene.background;auxiliary.backgroundRotation.copy(this.scene.backgroundRotation);auxiliary.backgroundIntensity=this.scene.backgroundIntensity;const materials:THREE.Material[]=[],lights:(THREE.DirectionalLight|THREE.PointLight|THREE.SpotLight)[]=[],meshes:Mesh[]=[];
    try{this.populateAuxiliary(auxiliary,meshes,materials,lights);return this.captureRaw(auxiliary,center,threshold,Math.max(100,threshold*10),'Sky Light');}
    finally{for(const material of materials)material.dispose();for(const light of lights)light.shadow.dispose();}
  }
  private makeSource(sample:(direction:Vec3)=>Vec3):THREE.DataTexture{
    const w=size*4,h=size*2,data=new Uint16Array(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const phi=((x+.5)/w-.5)*2*Math.PI,lat=((y+.5)/h-.5)*Math.PI,c=sample([Math.cos(phi)*Math.cos(lat),Math.sin(lat),Math.sin(phi)*Math.cos(lat)]),i=(x+y*w)*4;for(let k=0;k<3;k++)data[i+k]=THREE.DataUtils.toHalfFloat(c[k]!);data[i+3]=THREE.DataUtils.toHalfFloat(1);}
    const source=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.HalfFloatType);source.mapping=THREE.EquirectangularReflectionMapping;source.colorSpace=THREE.LinearSRGBColorSpace;source.minFilter=source.magFilter=THREE.LinearFilter;source.needsUpdate=true;return source;
  }
  private filterCube(cube:HDRCube):THREE.WebGLRenderTarget{
    const source=this.makeSource(direction=>sampleCube(cube,direction));
    const generator=new THREE.PMREMGenerator(this.renderer);try{const target=generator.fromEquirectangular(source);if(target.width!==this.sky!.width||target.height!==this.sky!.height){target.dispose();throw new Error('PMREM layouts differ');}return target;}finally{source.dispose();generator.dispose();}
  }
  private depthTexture(field:ReflectionDepth):THREE.DataTexture{const texture=new THREE.DataTexture(field.distances,field.size,field.size*6,THREE.RedFormat,THREE.FloatType);texture.colorSpace=THREE.NoColorSpace;texture.minFilter=texture.magFilter=THREE.NearestFilter;texture.generateMipmaps=false;texture.needsUpdate=true;return texture;}
  private disposeCapture(c:Captured):void{c.target.dispose();c.depth.dispose();}
  private filterCaptures(raw:readonly RawCapture[],depths:ReadonlyMap<string,ReflectionDepth>):Map<string,Captured>{const next=new Map<string,Captured>();try{for(const c of raw){const depth=depths.get(c.descriptor.id);if(!depth)throw new Error('Missing reflection depth');next.set(c.descriptor.id,{descriptor:c.descriptor,target:this.filterCube(c.cube),depth:this.depthTexture(depth)});}return next;}catch(e){for(const c of next.values())this.disposeCapture(c);throw e;}}
  private restoreCaptures():void{this.captures=this.filterCaptures(this.rawCaptures,this.rawDepths);this.captureRestores++;}
  private async fingerprint():Promise<string>{const scene=await staticLightingFingerprint(this.radiance.scene,this.radiance.lights),map=this.radiance.lightmaps.diagnostics().valid?this.radiance.lightmaps.getResult():null;return sha256Text(JSON.stringify({schema:'capture-dependencies/v3',external:this.dependencyRecords(true),scene,sky:this.radiance.lights.getSky(),captures:this.radiance.reflections.list(),shadowPlan:this.radiance.shadows.capturePlan(),visibility:this.visibility?.revision===this.radiance.scene.getStaticRevision()?this.visibility.layout:null,lightmaps:map?{fingerprint:map.fingerprint,settings:map.settings,transport:map.transport,layout:map.layout,direct:map.direct,indirect:map.indirect}:null}));}
  async exportCaptures():Promise<string>{this.cachedDependencyTokens=null;const key=this.currentKey();if(!this.rawCaptures.length||key!==this.captureKey)throw new Error('No valid reflection captures');const text=await encodeCaptures(await this.fingerprint(),this.rawCaptures);if(key!==this.currentKey()||this.captureKey!==key)throw new Error('Reflection export stale');return text;}
  async importCaptures(text:string,generation:number):Promise<void>{this.cachedDependencyTokens=null;const key=this.currentKey(),raw=await decodeCaptures(text,await this.fingerprint(),this.radiance.reflections.list(),size);if(key!==this.currentKey()||generation!==this.radiance.getDiagnostics().generation)throw new Error('Reflection import stale');this.detach();this.prepareSky(generation);const depths=buildReflectionDepths(this.radiance.scene,raw.map(c=>c.descriptor));const next=this.filterCaptures(raw,depths);for(const c of this.captures.values())this.disposeCapture(c);this.captures=next;this.rawCaptures=raw;this.rawDepths=depths;this.captureKey=key;this.captureImports++;this.error=null;}
}
