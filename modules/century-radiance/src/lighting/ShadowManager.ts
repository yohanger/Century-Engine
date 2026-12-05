import type { SceneRegistry } from '../scene/SceneRegistry.js';
import { invalid, validBounds, type Bounds } from '../spatial/Math.js';
import { affectsBounds, lightPolicy, lightShadowClip, type LightRegistry, type LightDescriptor } from './LightRegistry.js';

export type ShadowProfileName='Compatibility'|'Balanced'|'Quality';
export interface ShadowBudget { readonly resolution:number; readonly maxLights:number; readonly maxFaces:number; readonly maxTexels:number; }
export const shadowProfiles: Readonly<Record<ShadowProfileName,ShadowBudget>>=Object.freeze({
  Compatibility:Object.freeze({resolution:512,maxLights:2,maxFaces:7,maxTexels:9*512**2}),
  Balanced:Object.freeze({resolution:1024,maxLights:3,maxFaces:8,maxTexels:10*1024**2}),
  Quality:Object.freeze({resolution:2048,maxLights:4,maxFaces:10,maxTexels:12*2048**2}),
});
export interface ShadowPlanEntry {readonly id:string;readonly resolution:number;readonly faces:number;readonly reservedTexels:number;readonly token:number;readonly needsUpdate:boolean;readonly affectedPrimitives:number;}
export interface ShadowRasterReceiver {readonly primitiveId:string|null;readonly covered:boolean;}
interface ShadowState {signature:string;token:number;submitted:number;affected:Set<string>;}
function signature(d:LightDescriptor,resolution:number):string {
  return JSON.stringify([d.kind,d.position,d.direction,d.range,d.outerAngle,d.shadowExtent,d.shadowBias,d.shadowNormalBias,lightShadowClip(d),resolution]);
}
export class ShadowManager {
  private budget:ShadowBudget={...shadowProfiles.Compatibility};
  private readonly states=new Map<string,ShadowState>();
  private entries:ShadowPlanEntry[]=[];
  private readonly indices=new Map<string,number>();
  private maxTextureSize=16384;
  private spatialRevision=-1;
  private primitiveRevision=-1;private fullMembershipQueries=0;private incrementalMembershipChecks=0;
  private lightRevision=-1;
  private dirty=true;
  private rasterChanges:Bounds[]|null=[];
  private token=0;
  private enabled=true;
  private submitted=0;
  private invalidations=0;
  private planBuilds=0;
  private denied:string[]=[];
  private planningMs=0;
  constructor(private readonly lights:LightRegistry,private readonly scene:SceneRegistry){}
  setBudget(b:ShadowBudget):void {
    if(![b.resolution,b.maxLights,b.maxFaces,b.maxTexels].every(Number.isSafeInteger)||b.resolution<128||b.resolution>4096||(b.resolution&(b.resolution-1))!==0||b.maxLights<0||b.maxFaces<0||b.maxTexels<0)invalid('Invalid shadow budget');
    if(JSON.stringify(this.budget)===JSON.stringify(b))return;this.budget={...b};this.dirty=true;
  }
  setMaxTextureSize(size:number):void {if(!Number.isSafeInteger(size)||size<1)invalid('Invalid texture size limit');if(size!==this.maxTextureSize){this.maxTextureSize=size;this.dirty=true;}}
  setEnabled(enabled:boolean):void {if(this.enabled!==enabled){this.enabled=enabled;this.dirty=true;}}
  get submittedCount():number{return this.submitted;}
  isEnabled():boolean{return this.enabled;}
  configurationKey():string{return JSON.stringify([this.budget,this.maxTextureSize]);}
  invalidate():void {this.states.clear();this.rasterChanges=[];this.dirty=true;}
  /** Los casters rasterizados pueden cambiar sin modificar el BLAS de transporte. */
  invalidateRaster(bounds?:readonly Bounds[]):void {
    if(bounds===undefined){this.rasterChanges=null;this.dirty=true;return;}
    if(!bounds.length||this.rasterChanges===null)return;
    for(const bound of bounds)validBounds(bound);
    for(const bound of bounds)this.rasterChanges.push([...bound] as Bounds);this.dirty=true;
  }
  /** Solo se descartan casters representados en el atlas cuando ningún receptor afectado necesita el mapa completo. */
  stationaryRasterExclusions(id:string,channelValid:boolean,receivers:readonly ShadowRasterReceiver[],casters:readonly string[]):readonly string[] {
    const light=this.lights.get(id);
    if(!channelValid||!light||light.mobility!=='Stationary'||light.rasterOnly||!light.castShadow||!this.enabled||!this.lights.isEnabled()||lightPolicy(light).direct==='none')return [];
    let covered=false;
    for(const receiver of receivers){
      const bounds=receiver.primitiveId===null?undefined:this.scene.getPrimitiveBounds(receiver.primitiveId);
      if(bounds&&!affectsBounds(light,bounds))continue;
      if(!receiver.covered||!bounds)return [];
      covered=true;
    }
    if(!covered)return [];
    return casters.filter(id=>{const p=this.scene.getPrimitive(id);return !!p&&p.mobility!=='Movable'&&p.castShadow!==false;});
  }
  capturePlan():readonly ShadowPlanEntry[] {
    const candidates=this.lights.listBakeLights().filter(d=>d.castShadow&&lightPolicy(d).direct!=='none');
    return this.allocate(candidates).assigned.map(({light,resolution,faces,reservedTexels})=>({id:light.id,resolution,faces,reservedTexels,token:0,needsUpdate:true,affectedPrimitives:0}));
  }
  private allocate(candidates:LightDescriptor[]) {
    const assigned:{light:LightDescriptor;resolution:number;faces:number;reservedTexels:number}[]=[],denied:string[]=[];let faces=0,texels=0;
    for(const light of candidates.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id))){
      const count=light.kind==='Point'?6:1;let resolution=Math.min(this.budget.resolution,light.shadowResolution??this.budget.resolution);
      const widthMultiplier=light.kind==='Point'?4:1;while(resolution*widthMultiplier>this.maxTextureSize&&resolution>=128)resolution/=2;
      const reservedTexels=(light.kind==='Point'?8:1)*resolution**2;
      if(resolution<128||assigned.length>=this.budget.maxLights||faces+count>this.budget.maxFaces||texels+reservedTexels>this.budget.maxTexels){denied.push(light.id);continue;}
      assigned.push({light,resolution,faces:count,reservedTexels});faces+=count;texels+=reservedTexels;
    }
    return {assigned,denied};
  }
  plan():readonly ShadowPlanEntry[] {this.refresh();return this.entries.map(e=>({...e}));}
  private refresh():void {
    const spatial=this.scene.getSpatialRevision(),lights=this.lights.getRevision();
    if(!this.dirty&&spatial===this.spatialRevision&&lights===this.lightRevision)return;
    const start=performance.now();
    const changes=this.spatialRevision<0?null:this.scene.spatialChangesSince(this.spatialRevision).bounds;
    const delta=this.primitiveRevision<0?null:this.scene.primitiveChangesSince(this.primitiveRevision).ids;
    const next:ShadowPlanEntry[]=[];
    const candidates=this.enabled&&this.lights.isEnabled()?this.lights.list().filter(d=>d.castShadow&&lightPolicy(d).direct!=='none'):[];
    const {assigned,denied}=this.allocate(candidates);
    for(const {light,resolution,faces:count,reservedTexels} of assigned){
      const key=signature(light,resolution),old=this.states.get(light.id);
      const spatialChanged=!old||old.signature!==key||changes===null||changes.some(b=>affectsBounds(light,b));
      const rasterChanged=this.rasterChanges===null||this.rasterChanges.some(b=>affectsBounds(light,b));
      const changed=spatialChanged||rasterChanged;
      let state=old;
      if(changed||!state){
        let affected:Set<string>;
        if(old&&!spatialChanged){affected=old.affected;}
        else if(!old||old.signature!==key||delta===null||changes===null){affected=new Set(this.lights.affectedPrimitives(light.id,this.scene));this.fullMembershipQueries++;}
        else{affected=old.affected;for(const id of delta){const bounds=this.scene.getPrimitiveBounds(id);if(bounds&&affectsBounds(light,bounds))affected.add(id);else affected.delete(id);this.incrementalMembershipChecks++;}}
        state={signature:key,token:++this.token,submitted:0,affected};this.states.set(light.id,state);this.invalidations++;
      }
      next.push({id:light.id,resolution,faces:count,reservedTexels,token:state.token,needsUpdate:state.submitted!==state.token,affectedPrimitives:state.affected.size});
    }
    const retained=new Set(next.map(e=>e.id));for(const id of this.states.keys())if(!retained.has(id))this.states.delete(id);
    this.entries=next;this.indices.clear();next.forEach((e,i)=>this.indices.set(e.id,i));this.denied=denied;this.spatialRevision=spatial;this.primitiveRevision=this.scene.getRevision();this.lightRevision=lights;this.rasterChanges=[];this.dirty=false;this.planBuilds++;this.planningMs+=performance.now()-start;
  }
  acknowledge(id:string,token:number):boolean {
    // Recheck revisions so a stale submission cannot validate a newer shadow.
    this.refresh();const state=this.states.get(id);if(!state||state.token!==token||state.submitted===token)return false;
    state.submitted=token;this.submitted++;const index=this.indices.get(id)!;this.entries[index]={...this.entries[index]!,needsUpdate:false};return true;
  }
  diagnostics(){const entries=this.plan();return {enabled:this.enabled,budget:{...this.budget},maxTextureSize:this.maxTextureSize,assigned:entries.length,faces:entries.reduce((n,e)=>n+e.faces,0),reservedTexels:entries.reduce((n,e)=>n+e.reservedTexels,0),denied:[...this.denied],invalidations:this.invalidations,submitted:this.submitted,planBuilds:this.planBuilds,planningMs:this.planningMs,fullMembershipQueries:this.fullMembershipQueries,incrementalMembershipChecks:this.incrementalMembershipChecks,entries};}
  reset():void {this.invalidate();this.entries=[];this.indices.clear();this.denied=[];this.spatialRevision=-1;this.primitiveRevision=-1;this.lightRevision=-1;}
}
