import * as THREE from 'three';
import { emptyMask, staticDiffuseMask, type CompositionLight, type StaticDiffuseMask } from './StaticDiffuseComposition.js';
import { lightPolicy, lightShadowClip, type Bounds, type LightDescriptor, type LightRegistry, type ShadowManager, type ShadowPlanEntry } from '../../src/index.js';

type NativeLight = THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
interface BorrowedState {
  visible: boolean;
  castShadow: boolean;
  autoUpdate: boolean;
  needsUpdate: boolean;
  size: THREE.Vector2;
  map: THREE.RenderTarget | null;
  mapPass: THREE.RenderTarget | null;
  projection: ShadowProjectionState;
}
interface RasterCaster { signature:string; bounds:Bounds|null; }
interface Entry { light:NativeLight; descriptor:LightDescriptor; token:number; resolution:number; borrowed?:BorrowedState; }

function nativeKind(light:NativeLight):LightDescriptor['kind'] {
  return light instanceof THREE.DirectionalLight?'Directional':light instanceof THREE.PointLight?'Point':'Spot';
}

type ShadowProjectionState = {bias:number;normalBias:number;radius:number;near:number;far:number;extent?:readonly [number,number,number,number]};
function snapshotShadowProjection(light:NativeLight):ShadowProjectionState {
  const camera=light.shadow.camera;
  return {bias:light.shadow.bias,normalBias:light.shadow.normalBias,radius:light.shadow.radius,near:camera.near,far:camera.far,...(camera instanceof THREE.OrthographicCamera?{extent:[camera.left,camera.right,camera.top,camera.bottom] as const}:{})};
}
function restoreShadowProjection(light:NativeLight,state:ShadowProjectionState):void {
  const shadow=light.shadow,camera=shadow.camera;
  shadow.bias=state.bias;shadow.normalBias=state.normalBias;shadow.radius=state.radius;camera.near=state.near;camera.far=state.far;
  if(camera instanceof THREE.OrthographicCamera&&state.extent){[camera.left,camera.right,camera.top,camera.bottom]=state.extent;}
  camera.updateProjectionMatrix();
}
/** Aplica la misma proyección a emisores propios, prestados y de captura, sin alterar su pose. */
export function applyShadowProjection(light:NativeLight,d:LightDescriptor):void {
  const shadow=light.shadow,camera=shadow.camera,{near,far}=lightShadowClip(d);
  const changed=camera.near!==near||camera.far!==far;
  shadow.bias=d.shadowBias;shadow.normalBias=d.shadowNormalBias;shadow.radius=d.kind==='Directional'?2.5:1;
  camera.near=near;camera.far=far;
  if(camera instanceof THREE.OrthographicCamera){
    const extentChanged=camera.left!==-d.shadowExtent||camera.right!==d.shadowExtent||camera.bottom!==-d.shadowExtent||camera.top!==d.shadowExtent;
    if(extentChanged){camera.left=camera.bottom=-d.shadowExtent;camera.right=camera.top=d.shadowExtent;}
    if(changed||extentChanged)camera.updateProjectionMatrix();
  }else if(changed)camera.updateProjectionMatrix();
}
/** Three r186 usa PCF suave en WebGL2; PCFSoftShadowMap está deprecated. */
export const nativeShadowFilter=THREE.PCFShadowMap;

// Las coordenadas de la luz direccional ya están en el volumen ortográfico [0, 1].
// El borde del mapa pierde cobertura gradualmente aunque una pared cruce el límite.
if(!THREE.ShaderChunk.shadowmap_pars_fragment.includes('centuryDirectionalCoverage')){
  THREE.ShaderChunk.shadowmap_pars_fragment+=`
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      float centuryDirectionalCoverage( vec4 shadowCoord ) {
        vec3 uvz = shadowCoord.xyz / shadowCoord.w;
        vec3 edge = min( uvz, 1.0 - uvz );
        return smoothstep( 0.0, 0.06, min( edge.x, edge.y ) ) * smoothstep( 0.0, 0.03, edge.z );
      }
    #endif
  `;
  THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replace(
    'directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias',
    'directionalLightShadow.shadowIntensity * centuryDirectionalCoverage( vDirectionalShadowCoord[ i ] ), directionalLightShadow.shadowBias',
  );
}

/** Exclusive owner of direct lights and shadow scheduling for the supplied scene and renderer. */
export class ThreeLightingAdapter {
  private readonly entries=new Map<string,Entry>();
  private rasterCasters=new Map<THREE.Mesh,RasterCaster>();
  private readonly nativeIds=new Map<NativeLight,string>();
  private pending:ShadowPlanEntry[]=[];
  private revision=-1;
  private generation=-1;
  private readonly previousAutoUpdate:boolean;
  private readonly previousEnabled:boolean;
  private readonly previousNeedsUpdate:boolean;
  private readonly previousFilter:THREE.WebGLRenderer['shadowMap']['type'];
  private disposed=false;
  private scoped=false;
  private readonly observers=new Map<THREE.WebGLRenderer,Map<NativeLight,{map:THREE.RenderTarget|null;mapPass:THREE.RenderTarget|null;token:number;resolution:number}>>();
  private releases=0;
  private skippedSubmissions=0;
  constructor(private readonly registry:LightRegistry,private readonly shadows:ShadowManager,private readonly scene:THREE.Scene,private readonly renderer:THREE.WebGLRenderer,private readonly resolveNativeLight?: (id:string)=>NativeLight|undefined){
    if(!resolveNativeLight)scene.traverse(object=>{if(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)throw new Error('Direct lights already owned by the consumer');});
    this.previousAutoUpdate=renderer.shadowMap.autoUpdate;this.previousEnabled=renderer.shadowMap.enabled;this.previousNeedsUpdate=renderer.shadowMap.needsUpdate;
    this.previousFilter=renderer.shadowMap.type;renderer.shadowMap.type=nativeShadowFilter;
    if(!resolveNativeLight)renderer.shadowMap.autoUpdate=false;
    this.shadows.setMaxTextureSize(renderer.capabilities.maxTextureSize);
  }
  object(id:string):NativeLight|undefined {return this.entries.get(id)?.light;}
  renderBorrowed<T>(ids:Iterable<string>, draw:()=>T,generation=0):T {
    if(this.disposed||!this.resolveNativeLight)throw new Error('Native emitter binding is unavailable');
    this.scoped=true;
    const shadowMap=this.renderer.shadowMap;
    const previous={enabled:shadowMap.enabled,autoUpdate:shadowMap.autoUpdate,needsUpdate:shadowMap.needsUpdate};
    const states=new Map<NativeLight,{visible:boolean;castShadow:boolean;autoUpdate:boolean;needsUpdate:boolean}>();
    const save=(light:NativeLight)=>states.set(light,{visible:light.visible,castShadow:light.castShadow,autoUpdate:light.shadow.autoUpdate,needsUpdate:light.shadow.needsUpdate});
    this.scene.traverse(object=>{if(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)save(object);});
    const wanted=new Set(ids);
    try{
      if(this.registry.isEnabled()&&this.shadows.isEnabled()&&this.registry.list().some(d=>d.castShadow&&lightPolicy(d).direct!=='none'))this.observeRasterCasters();else this.rasterCasters.clear();
      this.sync(generation);
      const plan=this.shadows.plan();
      for(const light of states.keys()){
        const id=this.nativeIds.get(light);
        if(id===undefined||!wanted.has(id)){light.castShadow=false;light.shadow.autoUpdate=false;light.shadow.needsUpdate=false;}
      }
      shadowMap.enabled=plan.length>0;shadowMap.autoUpdate=false;shadowMap.needsUpdate=this.pending.length>0;
      const result=draw();
      this.afterRender();
      return result;
    }finally{
      for(const [light,state] of states){light.visible=state.visible;light.castShadow=state.castShadow;light.shadow.autoUpdate=state.autoUpdate;light.shadow.needsUpdate=state.needsUpdate;}
      shadowMap.enabled=previous.enabled;shadowMap.autoUpdate=previous.autoUpdate;shadowMap.needsUpdate=previous.needsUpdate;
      this.pending=[];
    }
  }
  /** Observa únicamente el estado rasterizado; no vuelve a construir geometrías de transporte. */
  private observeRasterCasters():void {
    this.scene.updateMatrixWorld(true);
    const next=new Map<THREE.Mesh,RasterCaster>(),changes:Bounds[]=[];
    let uncertain=false;
    const changed=(bound:Bounds|null)=>{if(bound)changes.push(bound);else uncertain=true;};
    this.scene.traverseVisible(object=>{
      if(!(object instanceof THREE.Mesh)||!object.castShadow)return;
      const geometry=object.geometry,materials=Array.isArray(object.material)?object.material:[object.material];
      const customMaterials=[object.customDepthMaterial,object.customDistanceMaterial];
      const deform=object instanceof THREE.SkinnedMesh||object instanceof THREE.InstancedMesh||object instanceof THREE.BatchedMesh||!!object.morphTargetInfluences?.length||customMaterials.some(m=>m&&!m.userData.centuryStaticCoverage)||materials.some(m=>!!(m as THREE.MeshStandardMaterial).displacementMap);
      const signature=JSON.stringify([object.matrixWorld.elements,geometry.uuid,geometry.attributes.position instanceof THREE.InterleavedBufferAttribute?geometry.attributes.position.data.version:geometry.attributes.position?.version,geometry.index?.version,geometry.drawRange,geometry.groups,object.layers.mask,customMaterials.map(m=>m?.uuid),materials.map(m=>[m.uuid,m.version,m.visible,m.side,m.shadowSide,m.wireframe,m.alphaTest,m.alphaHash,m.opacity,m.transparent,(m as THREE.MeshPhysicalMaterial).transmission,(m as THREE.MeshStandardMaterial).map?.uuid,(m as THREE.MeshStandardMaterial).map?.version,(m as THREE.MeshStandardMaterial).alphaMap?.uuid,(m as THREE.MeshStandardMaterial).alphaMap?.version])]);
      const old=this.rasterCasters.get(object);
      if(!deform&&old?.signature===signature){next.set(object,old);return;}
      let bounds:Bounds|null=null;
      if(!deform&&geometry.attributes.position){geometry.computeBoundingBox();const box=geometry.boundingBox?.clone().applyMatrix4(object.matrixWorld);if(box&&!box.isEmpty()){const values:Bounds=[box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z];if(values.every(Number.isFinite))bounds=values;}}
      if(old)changed(old.bounds);changed(bounds);next.set(object,{signature,bounds});
    });
    for(const [mesh,old] of this.rasterCasters)if(!next.has(mesh))changed(old.bounds);
    this.rasterCasters=next;
    this.shadows.invalidateRaster(uncertain?undefined:changes);
  }
  releaseObserver(renderer:THREE.WebGLRenderer):void {
    const entries=this.observers.get(renderer);if(!entries)return;
    for(const e of entries.values()){e.map?.dispose();e.mapPass?.dispose();}this.observers.delete(renderer);
  }
  renderObserver<T>(renderer:THREE.WebGLRenderer,draw:()=>T):T {
    if(this.disposed||!this.resolveNativeLight||renderer===this.renderer)throw new Error('Invalid observation context');
    const shadowMap=renderer.shadowMap,previous={enabled:shadowMap.enabled,autoUpdate:shadowMap.autoUpdate,needsUpdate:shadowMap.needsUpdate,type:shadowMap.type};
    shadowMap.type=nativeShadowFilter;
    let entries=this.observers.get(renderer);if(!entries){entries=new Map();this.observers.set(renderer,entries);}
    const plan=new Map(this.shadows.plan().map(p=>[this.resolveNativeLight!(p.id),p]));
    const saved=new Map<NativeLight,BorrowedState>();
    for(const [light,e] of entries)if(!plan.has(light)){e.map?.dispose();e.mapPass?.dispose();entries.delete(light);}
    this.scene.traverse(o=>{if(!(o instanceof THREE.DirectionalLight||o instanceof THREE.PointLight||o instanceof THREE.SpotLight))return;const sh=o.shadow;saved.set(o,{visible:o.visible,castShadow:o.castShadow,autoUpdate:sh.autoUpdate,needsUpdate:sh.needsUpdate,size:sh.mapSize.clone(),map:sh.map,mapPass:sh.mapPass,projection:snapshotShadowProjection(o)});});
    let pending=false;
    try{
      for(const [light] of saved){const sh=light.shadow,p=plan.get(light);light.castShadow=!!p;sh.autoUpdate=false;sh.needsUpdate=false;if(!p)continue;
        let e=entries.get(light);if(e&&e.resolution!==p.resolution){e.map?.dispose();e.mapPass?.dispose();entries.delete(light);e=undefined;}
        if(!e){e={map:null,mapPass:null,token:0,resolution:p.resolution};entries.set(light,e);}
        const d=this.registry.get(p.id);if(!d)throw new Error(`Missing shadow descriptor ${p.id}`);applyShadowProjection(light,d);
        sh.map=e.map;sh.mapPass=e.mapPass;sh.mapSize.set(p.resolution,p.resolution);sh.needsUpdate=e.token!==p.token||!e.map;pending ||=sh.needsUpdate;
      }
      shadowMap.enabled=plan.size>0;shadowMap.autoUpdate=false;shadowMap.needsUpdate=pending;
      const result=draw();
      for(const [light,e] of entries){const p=plan.get(light);if(p&&light.shadow.map&&!light.shadow.needsUpdate&&!shadowMap.needsUpdate)e.token=p.token;}
      return result;
    }finally{
      for(const [light,state] of saved){const sh=light.shadow,e=entries.get(light);if(e&&plan.has(light)){e.map=sh.map;e.mapPass=sh.mapPass;}
        light.visible=state.visible;light.castShadow=state.castShadow;sh.autoUpdate=state.autoUpdate;sh.needsUpdate=state.needsUpdate;sh.mapSize.copy(state.size);sh.map=state.map;sh.mapPass=state.mapPass;restoreShadowProjection(light,state.projection);}
      shadowMap.enabled=previous.enabled;shadowMap.autoUpdate=previous.autoUpdate;shadowMap.needsUpdate=previous.needsUpdate;shadowMap.type=previous.type;
    }
  }
  private release(entry:Entry):void {
    const shadow=entry.light.shadow;
    const pass=shadow as typeof shadow & {mapPass?: THREE.WebGLRenderTarget|null};
    if(shadow.map||pass.mapPass){shadow.dispose();shadow.map=null;if('mapPass' in pass)pass.mapPass=null;this.releases++;}
    entry.token=0;entry.resolution=0;
  }
  private remove(id:string):void {
    const entry=this.entries.get(id);if(!entry)return;
    this.release(entry);
    const {light,borrowed}=entry;
    if(borrowed){
      if(!this.scoped){light.visible=borrowed.visible;light.castShadow=borrowed.castShadow;}
      const shadow=light.shadow;
      if(!this.scoped){shadow.autoUpdate=borrowed.autoUpdate;shadow.needsUpdate=borrowed.needsUpdate||!!borrowed.map;}
      shadow.mapSize.copy(borrowed.size);
      shadow.map=borrowed.map;
      shadow.mapPass=borrowed.mapPass;
      restoreShadowProjection(light,borrowed.projection);
    }else{
      this.scene.remove(light);
      if(light instanceof THREE.DirectionalLight||light instanceof THREE.SpotLight)this.scene.remove(light.target);
    }
    this.entries.delete(id);
    this.nativeIds.delete(light);
  }
  private create(d:LightDescriptor,native?:NativeLight):Entry {
    if(native){
      const light=native;
      const shadow=light.shadow;
      const borrowed={visible:light.visible,castShadow:light.castShadow,autoUpdate:shadow.autoUpdate,needsUpdate:shadow.needsUpdate,size:shadow.mapSize.clone(),map:shadow.map,mapPass:shadow.mapPass,projection:snapshotShadowProjection(light)};
      shadow.map=null;
      shadow.mapPass=null;
      shadow.autoUpdate=false;
      const entry={light,descriptor:d,token:0,resolution:0,borrowed};this.entries.set(d.id,entry);this.nativeIds.set(light,d.id);return entry;
    }
    const light=d.kind==='Directional'?new THREE.DirectionalLight():d.kind==='Point'?new THREE.PointLight():new THREE.SpotLight();
    light.name=`${d.kind} Light`;light.userData.radianceLightId=d.id;light.shadow.autoUpdate=false;light.shadow.needsUpdate=false;
    this.scene.add(light);
    if(light instanceof THREE.DirectionalLight||light instanceof THREE.SpotLight)this.scene.add(light.target);
    const entry={light,descriptor:d,token:0,resolution:0};this.entries.set(d.id,entry);this.nativeIds.set(light,d.id);return entry;
  }
  private apply(entry:Entry,d:LightDescriptor):void {
    const light=entry.light;entry.descriptor=d;
    light.visible=this.registry.isEnabled()&&lightPolicy(d).direct!=='none';
    applyShadowProjection(light,d);
    if(entry.borrowed)return;
    light.color.setRGB(...d.color);light.intensity=d.intensity;
    light.position.set(...d.position);
    if(light instanceof THREE.DirectionalLight){
      light.target.position.copy(light.position).addScaledVector(new THREE.Vector3(...d.direction),d.shadowExtent);
    } else {
      light.distance=d.range;light.decay=d.decay??2;
      if(light instanceof THREE.SpotLight){light.angle=d.outerAngle;light.penumbra=1-d.innerAngle/d.outerAngle;light.target.position.copy(light.position).add(new THREE.Vector3(...d.direction));}
    }
  }
  sync(generation:number):void {
    if(this.disposed)throw new Error('Lighting adapter disposed');
    if(generation!==this.generation){this.shadows.setMaxTextureSize(this.renderer.capabilities.maxTextureSize);for(const entry of this.entries.values())this.release(entry);this.shadows.invalidate();this.generation=generation;}
    this.renderer.shadowMap.type=nativeShadowFilter;
    const revision=this.registry.getRevision();
    if(revision!==this.revision||this.resolveNativeLight){
      const descriptors=this.registry.list();
      const desired=new Map(descriptors.map(d=>[d.id,d]));
      const adopted=new Map<string,NativeLight>();
      if(this.resolveNativeLight){
        const unique=new Set<NativeLight>();
        for(const d of descriptors){
          const light=this.resolveNativeLight(d.id);
          if(!light||nativeKind(light)!==d.kind||unique.has(light))throw new Error(`Invalid native emitter for ${d.id}`);
          unique.add(light);adopted.set(d.id,light);
        }
      }
      for(const [id,entry] of this.entries){
        if(desired.get(id)?.kind!==entry.descriptor.kind||(entry.borrowed&&adopted.get(id)!==entry.light))this.remove(id);
      }
      for(const d of descriptors)this.apply(this.entries.get(d.id)??this.create(d,adopted.get(d.id)),d);
      this.revision=revision;
    }
    const plan=this.shadows.plan(),assigned=new Map(plan.map(e=>[e.id,e]));this.pending=[];
    for(const [id,entry] of this.entries){
      const light=entry.light,shadow=light.shadow,p=assigned.get(id);
      if(!p){light.castShadow=false;shadow.needsUpdate=false;if(entry.resolution)this.release(entry);continue;}
      light.castShadow=true;shadow.autoUpdate=false;
      if(entry.resolution!==p.resolution||shadow.mapSize.x!==p.resolution||shadow.mapSize.y!==p.resolution){this.release(entry);shadow.mapSize.set(p.resolution,p.resolution);entry.resolution=p.resolution;}
      const update=p.needsUpdate||entry.token!==p.token||!shadow.map;
      shadow.needsUpdate=update;
      if(update)this.pending.push(p);
    }
    if(this.resolveNativeLight){
      if(this.pending.length)this.renderer.shadowMap.needsUpdate=true;
    }else{
      this.renderer.shadowMap.enabled=plan.length>0;
      this.renderer.shadowMap.needsUpdate=this.pending.length>0;
    }
  }
  staticDiffusePlan(camera:THREE.Camera):StaticDiffuseMask {
    if(this.disposed||this.revision!==this.registry.getRevision())throw new Error('Native lighting must be synchronized before static composition');
    if(THREE.REVISION!=='186')throw new Error('Static diffuse composition requires Three.js r186');
    if(camera instanceof THREE.ArrayCamera||this.renderer.xr.isPresenting)throw new Error('Static diffuse composition requires a single camera');
    const visible:CompositionLight[]=[];
    const expected=new Set(this.registry.list().filter(d=>this.registry.isDirectVisible(d.id)&&lightPolicy(d).bakeDirectEligible).map(d=>d.id));
    if(!expected.size)return emptyMask;
    this.scene.traverseVisible(object=>{
      if(object instanceof THREE.LOD)throw new Error('LOD visibility must be resolved before static composition');
      if(!(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)||!object.layers.test(camera.layers))return;
      const ownedId=this.nativeIds.get(object);
      if(!ownedId&&!this.resolveNativeLight)throw new Error('Unowned direct light in static composition');
      const baked=ownedId!==undefined&&expected.delete(ownedId);
      const id=ownedId??object.uuid;
      if(baked&&object instanceof THREE.SpotLight&&object.map)throw new Error('Static textured Spot Light is unsupported by Lightmass');
      visible.push({id,kind:nativeKind(object),baked,castsShadow:object.castShadow,textured:object instanceof THREE.SpotLight&&!!object.map});
    });
    if(expected.size)throw new Error('Baked Static light excluded from native camera light list');
    return staticDiffuseMask(visible);
  }
  afterRender():void {
    for(const p of this.pending){const e=this.entries.get(p.id);if(!e)continue;const shadow=e.light.shadow;
      if(shadow.map&&!shadow.needsUpdate&&!this.renderer.shadowMap.needsUpdate){this.shadows.acknowledge(p.id,p.token);e.token=p.token;}
      else this.skippedSubmissions++;
    }this.pending=[];
  }
  diagnostics(){return {nativeLights:this.entries.size,shadowTargets:[...this.entries.values()].filter(e=>e.light.shadow.map!==null).length,releases:this.releases,skippedSubmissions:this.skippedSubmissions};}
  dispose():void {if(this.disposed)return;for(const id of this.entries.keys())this.remove(id);this.pending=[];this.rasterCasters.clear();for(const renderer of this.observers.keys())this.releaseObserver(renderer);if(!this.resolveNativeLight){this.renderer.shadowMap.autoUpdate=this.previousAutoUpdate;this.renderer.shadowMap.enabled=this.previousEnabled;this.renderer.shadowMap.needsUpdate=this.previousNeedsUpdate;}this.renderer.shadowMap.type=this.previousFilter;this.disposed=true;}
}
