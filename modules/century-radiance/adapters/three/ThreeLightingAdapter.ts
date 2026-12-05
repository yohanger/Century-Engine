import * as THREE from 'three';
import { emptyMask, staticDiffuseMask, type CompositionLight, type StaticDiffuseMask } from './StaticDiffuseComposition.js';
import { fixPointShadowFilter } from './PointShadowFilter.js';
import type { StationaryShadowCoverage } from './ThreeLightmapAdapter.js';
import { lightPolicy, lightShadowClip, planStationaryShadows, type Bounds, type LightDescriptor, type LightRegistry, type ShadowManager, type ShadowPlanEntry, type SceneRegistry } from '../../src/index.js';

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
interface Entry { light:NativeLight; descriptor:LightDescriptor; token:number; resolution:number; borrowed?:BorrowedState; excludedCasters?:ReadonlySet<THREE.Mesh>; }
interface StationaryRasterScene {
  layerMask: number;
  spatialRevision: number;
  coverage: StationaryShadowCoverage;
  receivers: {primitiveId:string|null;covered:boolean}[];
  casters: Map<string,THREE.Mesh>;
}

function visibleInHierarchy(object:THREE.Object3D):boolean {
  for(let parent:THREE.Object3D|null=object;parent;parent=parent.parent)if(!parent.visible)return false;
  return true;
}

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
THREE.ShaderChunk.shadowmap_pars_fragment=fixPointShadowFilter(THREE.ShaderChunk.shadowmap_pars_fragment);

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
  private scopedLights:NativeLight[]|null=null;
  private scopedLods:THREE.LOD[]=[];
  private stationaryRasterScene:StationaryRasterScene|null=null;
  private observingCasters=false;
  private readonly nativeIds=new Map<NativeLight,string>();
  private pending:ShadowPlanEntry[]=[];
  private revision=-1;
  private generation=-1;
  private stationaryRevision=-1;
  private stationaryChannels=new Map<string,0|1|2|3>();
  private readonly previousAutoUpdate:boolean;
  private readonly previousEnabled:boolean;
  private readonly previousNeedsUpdate:boolean;
  private readonly previousFilter:THREE.WebGLRenderer['shadowMap']['type'];
  private disposed=false;
  private scoped=false;
  private readonly observers=new Map<THREE.WebGLRenderer,Map<NativeLight,{map:THREE.RenderTarget|null;mapPass:THREE.RenderTarget|null;token:number;resolution:number}>>();
  private releases=0;
  private skippedSubmissions=0;
  private stationaryPartitionSubmissions=0;
  private stationaryCombinedSubmissions=0;
  constructor(private readonly registry:LightRegistry,private readonly shadows:ShadowManager,private readonly scene:THREE.Scene,private readonly renderer:THREE.WebGLRenderer,private readonly resolveNativeLight?: (id:string)=>NativeLight|undefined){
    if(!resolveNativeLight)scene.traverse(object=>{if(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)throw new Error('Direct lights already owned by the consumer');});
    this.previousAutoUpdate=renderer.shadowMap.autoUpdate;this.previousEnabled=renderer.shadowMap.enabled;this.previousNeedsUpdate=renderer.shadowMap.needsUpdate;
    this.previousFilter=renderer.shadowMap.type;renderer.shadowMap.type=nativeShadowFilter;
    if(!resolveNativeLight)renderer.shadowMap.autoUpdate=false;
    this.shadows.setMaxTextureSize(renderer.capabilities.maxTextureSize);
  }
  object(id:string):NativeLight|undefined {return this.entries.get(id)?.light;}
  renderBorrowed<T>(ids:Iterable<string>, draw:()=>T,generation=0,partition?:{spatial:SceneRegistry;coverage:()=>StationaryShadowCoverage|null;identify:(mesh:THREE.Object3D)=>string|undefined;observeCasters?:boolean}):T {
    if(this.disposed||!this.resolveNativeLight)throw new Error('Native emitter binding is unavailable');
    this.scoped=true;
    const shadowMap=this.renderer.shadowMap;
    const previous={enabled:shadowMap.enabled,autoUpdate:shadowMap.autoUpdate,needsUpdate:shadowMap.needsUpdate};
    const states=new Map<NativeLight,{visible:boolean;castShadow:boolean;autoUpdate:boolean;needsUpdate:boolean}>();
    const refresh=partition?.observeCasters!==false||!this.scopedLights||generation!==this.generation;
    if(refresh){
      const lights:NativeLight[]=[];
      const lods:THREE.LOD[]=[];
      this.scene.traverse(object=>{
        if(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)lights.push(object);
        else if(object instanceof THREE.LOD)lods.push(object);
      });
      this.scopedLights=lights;
      this.scopedLods=lods;
      this.stationaryRasterScene=null;
    }
    for(const light of this.scopedLights??[])states.set(light,{visible:light.visible,castShadow:light.castShadow,autoUpdate:light.shadow.autoUpdate,needsUpdate:light.shadow.needsUpdate});
    const wanted=ids instanceof Set?ids:new Set(ids);
    try{
      const plan=this.shadows.plan();
      if(plan.length){
        if(refresh||!this.observingCasters)this.observeRasterCasters();
        this.observingCasters=true;
      }else{
        this.rasterCasters.clear();
        this.observingCasters=false;
      }
      this.sync(generation,refresh);
      for(const light of states.keys()){
        const id=this.nativeIds.get(light);
        if(id===undefined||!wanted.has(id)){light.castShadow=false;light.shadow.autoUpdate=false;light.shadow.needsUpdate=false;}
      }
      shadowMap.enabled=plan.length>0;shadowMap.autoUpdate=false;shadowMap.needsUpdate=this.pending.length>0;
      const result=partition?this.renderStationaryShadows(partition.spatial,partition.coverage,partition.identify,draw,partition.observeCasters!==undefined):draw();
      this.afterRender();
      return result;
    }finally{
      for(const [light,state] of states){light.visible=state.visible;light.castShadow=state.castShadow;light.shadow.autoUpdate=state.autoUpdate;light.shadow.needsUpdate=state.needsUpdate;}
      shadowMap.enabled=previous.enabled;shadowMap.autoUpdate=previous.autoUpdate;shadowMap.needsUpdate=previous.needsUpdate;
      this.pending=[];
    }
  }
  /** Se delimita el render nativo de sombras, sin modificar el mapa ni el material de los receptores no cubiertos. */
  renderStationaryShadows<T>(spatial:SceneRegistry,coverage:()=>StationaryShadowCoverage|null,identify:(mesh:THREE.Object3D)=>string|undefined,draw:()=>T,cacheScene=false):T {
    if(this.disposed)throw new Error('Lighting adapter disposed');
    if(![...this.entries.values()].some(e=>e.descriptor.mobility==='Stationary'||e.excludedCasters?.size))return draw();
    type ShadowRenderer={render:(lights:THREE.Light[],scene:THREE.Scene,camera:THREE.Camera)=>void};
    const shadowMap=this.renderer.shadowMap, native=shadowMap as unknown as ShadowRenderer, original=native.render;
    if(THREE.REVISION!=='186'||typeof original!=='function')throw new Error('Unsupported native shadow partition renderer');
    native.render=(lights,scene,camera)=>{
      if(scene!==this.scene||!shadowMap.enabled)return original.call(native,lights,scene,camera);
      const owned=lights.flatMap(light=>{const id=this.nativeIds.get(light as NativeLight),entry=id===undefined?undefined:this.entries.get(id);return entry?[entry]:[];});
      if(!owned.some(e=>e.descriptor.mobility==='Stationary'||e.excludedCasters?.size))return original.call(native,lights,scene,camera);
      const active=camera instanceof THREE.ArrayCamera||this.renderer.xr.isPresenting||shadowMap.type!==nativeShadowFilter?null:coverage();
      const cached=cacheScene?this.stationaryRasterScene:null;
      const spatialRevision=spatial.getRevision();
      const reuse=!!active&&!!cached&&cached.layerMask===camera.layers.mask&&cached.spatialRevision===spatialRevision&&
        cached.coverage.lightIds===active.lightIds&&cached.coverage.receivers.size===active.receivers.size&&
        [...active.receivers].every(receiver=>cached.coverage.receivers.has(receiver));
      const receivers=reuse?cached.receivers:[],casters=reuse?cached.casters:new Map<string,THREE.Mesh>();
      if(active&&!reuse){
        scene.traverseVisible(object=>{
          if(!object.layers.test(camera.layers)||(!object.castShadow&&!object.receiveShadow))return;
          const id=identify(object),p=id===undefined?undefined:spatial.getPrimitive(id);
          // Una pose no reconciliada o un caster no representable se conserva en el mapa nativo.
          const mesh=object instanceof THREE.Mesh?object:null;
          const rigid=!!mesh&&!(mesh instanceof THREE.SkinnedMesh||mesh instanceof THREE.InstancedMesh||mesh instanceof THREE.BatchedMesh)&&!mesh.morphTargetInfluences?.length;
          const matches=rigid&&!!p&&p.transform.every((v,i)=>v===object.matrixWorld.elements[i]);
          if(object.receiveShadow&&(mesh||object instanceof THREE.Line||object instanceof THREE.Points))receivers.push({primitiveId:matches?id!:null,covered:!!matches&&active.receivers.has(object)});
          if(!mesh||!mesh.castShadow||!matches||id===undefined||mesh.customDepthMaterial||mesh.customDistanceMaterial) return;
          const slots=Array.isArray(mesh.material)?mesh.material:[mesh.material];
          if(!slots.every(m=>m instanceof THREE.MeshStandardMaterial&&m.visible&&!m.transparent&&!m.alphaHash&&m.alphaTest===0&&m.opacity===1&&!m.wireframe&&!m.displacementMap&&!m.clippingPlanes?.length))return;
          const positions=mesh.geometry.getAttribute('position');
          if(!positions||mesh.geometry.drawRange.start!==0||mesh.geometry.drawRange.count<(mesh.geometry.index?.count??positions.count))return;
          casters.set(id,mesh);
        });
        if(cacheScene)this.stationaryRasterScene={layerMask:camera.layers.mask,spatialRevision,coverage:active,receivers,casters};
      }
      const scopes=new Map<NativeLight,ReadonlySet<THREE.Mesh>>();
      for(const entry of owned){
        const id=entry.descriptor.id;
        const exclusions=new Set(this.shadows.stationaryRasterExclusions(id,!!active?.lightIds.has(id),receivers,[...casters.keys()]).map(key=>casters.get(key)!));
        const old=entry.excludedCasters;
        if(exclusions.size!==(old?.size??0)||[...exclusions].some(mesh=>!old?.has(mesh))){entry.light.shadow.needsUpdate=true;shadowMap.needsUpdate=true;}
        scopes.set(entry.light,exclusions);
      }
      const needs=(light:NativeLight)=>light.shadow.autoUpdate||light.shadow.needsUpdate;
      const full=lights.filter(light=>!scopes.get(light as NativeLight)?.size);
      const fullPending=owned.filter(e=>!scopes.get(e.light)?.size&&needs(e.light));
      const commit=(entry:Entry,scope:ReadonlySet<THREE.Mesh>)=>{
        if(entry.light.shadow.map&&!entry.light.shadow.needsUpdate){entry.excludedCasters=scope;if(entry.descriptor.mobility==='Stationary'){if(scope.size)this.stationaryPartitionSubmissions++;else this.stationaryCombinedSubmissions++;}}
      };
      try{
        if(full.length){original.call(native,full,scene,camera);for(const entry of fullPending)commit(entry,scopes.get(entry.light)!);}
        for(const entry of owned){
          const scope=scopes.get(entry.light)!;if(!scope.size||!needs(entry.light))continue;
          const saved=[...scope].map(mesh=>[mesh,mesh.castShadow] as const);
          try{for(const [mesh] of saved)mesh.castShadow=false;shadowMap.needsUpdate=true;original.call(native,[entry.light],scene,camera);commit(entry,scope);}
          finally{for(const [mesh,castShadow] of saved)mesh.castShadow=castShadow;}
        }
        shadowMap.needsUpdate=lights.some(light=>(light as NativeLight).shadow?.needsUpdate===true);
      }catch(error){shadowMap.needsUpdate=true;throw error;}
    };
    try{return draw();}finally{native.render=original;}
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
    entry.token=0;entry.resolution=0;delete entry.excludedCasters;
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
  sync(generation:number,refreshBindings=true):void {
    if(this.disposed)throw new Error('Lighting adapter disposed');
    if(generation!==this.generation){this.shadows.setMaxTextureSize(this.renderer.capabilities.maxTextureSize);for(const entry of this.entries.values())this.release(entry);this.shadows.invalidate();this.generation=generation;}
    this.renderer.shadowMap.type=nativeShadowFilter;
    const revision=this.registry.getRevision();
    if(revision!==this.revision||(this.resolveNativeLight&&refreshBindings)){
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
    }else if(this.resolveNativeLight)for(const entry of this.entries.values())entry.light.visible=this.registry.isEnabled()&&lightPolicy(entry.descriptor).direct!=='none';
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
    const expected=new Set<string>();
    for(const {descriptor} of this.entries.values())if(this.registry.isDirectVisible(descriptor.id)&&lightPolicy(descriptor).bakeDirectEligible)expected.add(descriptor.id);
    const bakeRevision=this.registry.getBakeRevision();
    if(bakeRevision!==this.stationaryRevision){this.stationaryChannels=new Map(planStationaryShadows(this.registry.listBakeLights()).assignments.map(({id,channel})=>[id,channel]));this.stationaryRevision=bakeRevision;}
    if(!expected.size&&(!this.registry.isEnabled()||!this.stationaryChannels.size))return emptyMask;
    const visit=(object:THREE.Object3D)=>{
      if(object instanceof THREE.LOD)throw new Error('LOD visibility must be resolved before static composition');
      if(!(object instanceof THREE.DirectionalLight||object instanceof THREE.PointLight||object instanceof THREE.SpotLight)||!object.layers.test(camera.layers))return;
      const ownedId=this.nativeIds.get(object);
      if(!ownedId&&!this.resolveNativeLight)throw new Error('Unowned direct light in static composition');
      const baked=ownedId!==undefined&&expected.delete(ownedId);
      const id=ownedId??object.uuid;
      if(baked&&object instanceof THREE.SpotLight&&object.map)throw new Error('Static textured Spot Light is unsupported by Lightmass');
      const stationaryChannel=ownedId!==undefined?this.stationaryChannels.get(ownedId):undefined;
      visible.push({id,kind:nativeKind(object),baked,castsShadow:object.castShadow,textured:object instanceof THREE.SpotLight&&!!object.map,...(stationaryChannel!==undefined?{stationaryChannel}:{})});
    };
    if(this.scopedLights){
      if(this.scopedLods.some(visibleInHierarchy))throw new Error('LOD visibility must be resolved before static composition');
      for(const light of this.scopedLights)if(visibleInHierarchy(light))visit(light);
    }else this.scene.traverseVisible(visit);
    if(expected.size)throw new Error('Baked Static light excluded from native camera light list');
    return staticDiffuseMask(visible);
  }
  afterRender():void {
    for(const p of this.pending){const e=this.entries.get(p.id);if(!e)continue;const shadow=e.light.shadow;
      if(shadow.map&&!shadow.needsUpdate&&!this.renderer.shadowMap.needsUpdate){this.shadows.acknowledge(p.id,p.token);e.token=p.token;}
      else this.skippedSubmissions++;
    }this.pending=[];
  }
  diagnostics(){return {nativeLights:this.entries.size,shadowTargets:[...this.entries.values()].filter(e=>e.light.shadow.map!==null).length,releases:this.releases,skippedSubmissions:this.skippedSubmissions,stationaryPartitionedMaps:[...this.entries.values()].filter(e=>e.excludedCasters?.size).length,stationaryExcludedCasters:[...this.entries.values()].reduce((n,e)=>n+(e.excludedCasters?.size??0),0),stationaryPartitionSubmissions:this.stationaryPartitionSubmissions,stationaryCombinedSubmissions:this.stationaryCombinedSubmissions};}
  dispose():void {if(this.disposed)return;for(const id of this.entries.keys())this.remove(id);this.pending=[];this.rasterCasters.clear();this.scopedLights=null;this.scopedLods=[];this.stationaryRasterScene=null;for(const renderer of this.observers.keys())this.releaseObserver(renderer);if(!this.resolveNativeLight){this.renderer.shadowMap.autoUpdate=this.previousAutoUpdate;this.renderer.shadowMap.enabled=this.previousEnabled;this.renderer.shadowMap.needsUpdate=this.previousNeedsUpdate;}this.renderer.shadowMap.type=this.previousFilter;this.disposed=true;}
}
