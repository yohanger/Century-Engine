import { validateSky, type SkyLight } from '../environment/Environment.js';
import { RadianceError } from '../core/RadianceError.js';
import type { Mobility, SceneRegistry } from '../scene/SceneRegistry.js';
import { finite, invalid, dot, sub, type Vec3, type Bounds } from '../spatial/Math.js';

export type LightKind = 'Directional' | 'Point' | 'Spot';
export interface LightDescriptor {
  readonly id: string;
  readonly kind: LightKind;
  readonly mobility: Mobility;
  readonly color: Vec3;
  readonly intensity: number;
  /** Stable source intensity for precomputed lighting while the live emitter animates. */
  readonly bakeIntensity?: number;
  readonly position: Vec3;
  readonly direction: Vec3;
  readonly range: number;
  readonly decay?: 1 | 2;
  readonly shadowNear?: number;
  readonly shadowFar?: number;
  readonly innerAngle: number;
  readonly outerAngle: number;
  readonly enabled: boolean;
  readonly castShadow: boolean;
  readonly shadowExtent: number;
  readonly shadowResolution?: number;
  readonly shadowBias: number;
  readonly shadowNormalBias: number;
  readonly priority: number;
  readonly rasterOnly?: boolean;
}
export interface LightPolicy {
  readonly direct: 'preview-dynamic' | 'dynamic' | 'none';
  readonly bakeDirectEligible: boolean;
  readonly bakeIndirectEligible: boolean;
}
function unit(v: Vec3): Vec3 {
  const len=Math.hypot(...v);
  if(v.length!==3 || !finite(v) || !Number.isFinite(len) || len===0) invalid('Invalid direction');
  return Math.abs(len-1)<1e-12?[...v]:[v[0]/len,v[1]/len,v[2]/len];
}
function vector(v: Vec3): Vec3 { if(v.length!==3 || !finite(v)) invalid('Invalid vector'); return [...v]; }
function normalize(d: LightDescriptor): LightDescriptor {
  if(typeof d.id!=='string'||!d.id.trim()||!['Directional','Point','Spot'].includes(d.kind)||!['Static','Stationary','Movable'].includes(d.mobility)) invalid('Invalid light identity, type or mobility');
  if(![d.enabled,d.castShadow].every(v=>typeof v==='boolean')||(d.rasterOnly!==undefined&&typeof d.rasterOnly!=='boolean')) invalid('Invalid light flags');
  if(![d.intensity,d.range,d.innerAngle,d.outerAngle,d.shadowExtent,d.shadowBias,d.shadowNormalBias,d.priority].every(Number.isFinite)||d.intensity<0||d.range<0||d.shadowExtent<=0||d.innerAngle<0||d.outerAngle<=0||d.innerAngle>d.outerAngle||d.outerAngle>=Math.PI/2||d.shadowNormalBias<0) invalid('Invalid light parameters');
  if(d.bakeIntensity!==undefined&&(!Number.isFinite(d.bakeIntensity)||d.bakeIntensity<0))invalid('Invalid bake intensity');
  if(d.shadowResolution!==undefined&&(!Number.isSafeInteger(d.shadowResolution)||d.shadowResolution<128||d.shadowResolution>4096||(d.shadowResolution&(d.shadowResolution-1))!==0))invalid('Invalid requested shadow resolution');
  if(d.decay!==undefined&&d.decay!==1&&d.decay!==2)invalid('Invalid attenuation exponent');
  if((d.shadowNear!==undefined&&!Number.isFinite(d.shadowNear))||(d.shadowFar!==undefined&&!Number.isFinite(d.shadowFar)))invalid('Invalid shadow clipping planes');
  if(d.range===0&&(d.kind==='Directional'||d.shadowFar===undefined))invalid('Unbounded local light requires explicit shadow far plane');
  const far=shadowFar(d),near=shadowNear(d,far);
  if(!Number.isFinite(near)||!Number.isFinite(far)||near<=0||far<=near)invalid('Invalid shadow clipping planes');
  const color=vector(d.color);if(color.some(v=>v<0))invalid('Invalid light color');
  return {...d,color,position:vector(d.position),direction:unit(d.direction)};
}
function bakeLightDescriptor({bakeIntensity,...light}:LightDescriptor):LightDescriptor {
  return {...light,intensity:bakeIntensity??light.intensity};
}
export function transportLightDescriptor(d:LightDescriptor):LightDescriptor {
  const {shadowResolution:_,...transport}=bakeLightDescriptor(d);
  return {...transport,priority:0};
}
/** Las propiedades mutables de un emisor se deciden por su movilidad, no por el consumidor. */
export function runtimeLightPropertyAllowed(mobility:Mobility,property:keyof LightDescriptor):boolean {
  if(property==='id'||property==='kind'||property==='mobility'||property==='bakeIntensity')return false;
  return mobility==='Movable'||mobility==='Stationary'&&(property==='color'||property==='intensity'||property==='enabled');
}
export function lightPolicy(d: LightDescriptor): LightPolicy {
  return {direct: !d.enabled||d.intensity===0?'none':d.mobility==='Static'?'preview-dynamic':'dynamic',bakeDirectEligible:!d.rasterOnly&&d.mobility==='Static',bakeIndirectEligible:!d.rasterOnly&&d.mobility!=='Movable'};
}
const shadowFar=(d:LightDescriptor):number=>d.shadowFar??(d.kind==='Directional'?d.shadowExtent*4:d.range);
const shadowNear=(d:LightDescriptor,far:number):number=>d.shadowNear??(d.kind==='Directional'?.01:Math.min(.05,far/100));
export function lightShadowClip(d:LightDescriptor):{near:number;far:number} {
  const far=shadowFar(d);return {near:shadowNear(d,far),far};
}
export function influenceBounds(d: LightDescriptor): Bounds | null {
  if(d.kind==='Directional'||d.range===0)return null;
  const [x,y,z]=d.position,r=d.range;return [x-r,y-r,z-r,x+r,y+r,z+r];
}
export function affectsBounds(d: LightDescriptor,b:Bounds):boolean {
  if(d.kind==='Directional'||d.range===0)return true;
  let squared=0;for(let k=0;k<3;k++){const v=d.position[k]!, delta=Math.max(b[k]!-v,0,v-b[k+3]!);squared+=delta*delta;}
  return squared<=d.range*d.range;
}
export interface StationaryShadowAssignment {readonly id:string;readonly channel:0|1|2|3;}
export interface StationaryShadowPlan {readonly assignments:readonly StationaryShadowAssignment[];readonly fallback:readonly string[];}
export function planStationaryShadows(lights:readonly LightDescriptor[]):StationaryShadowPlan {
  const candidates=lights.filter(l=>l.mobility==='Stationary'&&!l.rasterOnly&&l.castShadow).sort((a,b)=>Number(b.kind==='Directional')-Number(a.kind==='Directional')||(a.id<b.id?-1:a.id>b.id?1:0));
  const groups:LightDescriptor[][]=[[],[],[],[]],assignments:StationaryShadowAssignment[]=[],fallback:string[]=[];
  // Las esferas de influencia contienen también los conos Spot; una intersección conservadora evita compartir visibilidad entre emisores incompatibles.
  const overlaps=(a:LightDescriptor,b:LightDescriptor):boolean=>a.kind==='Directional'||b.kind==='Directional'||a.range===0||b.range===0||Math.hypot(...sub(a.position,b.position))<=a.range+b.range;
  for(const light of candidates){
    const channel=groups.findIndex(group=>group.every(other=>!overlaps(light,other)));
    if(channel<0){fallback.push(light.id);continue;}
    groups[channel]!.push(light);assignments.push({id:light.id,channel:channel as 0|1|2|3});
  }
  return {assignments,fallback};
}
export function sampleDirect(d: LightDescriptor, point: Vec3, normal: Vec3): Vec3 {
  const light=normalize(d), n=unit(normal);vector(point);
  if(lightPolicy(light).direct==='none')return [0,0,0];
  let incoming:Vec3, attenuation=1;
  if(light.kind==='Directional')incoming=[-light.direction[0],-light.direction[1],-light.direction[2]];
  else {
    const delta=sub(light.position,point), distance=Math.hypot(...delta);
    if(distance===0||(light.range>0&&distance>=light.range))return [0,0,0];
    incoming=[delta[0]/distance,delta[1]/distance,delta[2]/distance];
    const cutoff=light.range>0?Math.pow(Math.max(0,1-Math.pow(distance/light.range,4)),2):1;
    attenuation=cutoff/Math.max(light.decay===1?distance:distance*distance,0.01);
    if(light.kind==='Spot'){
      const c=-dot(incoming,light.direction), outer=Math.cos(light.outerAngle),inner=Math.cos(light.innerAngle);
      const t=inner===outer?(c>=outer?1:0):Math.max(0,Math.min(1,(c-outer)/(inner-outer)));
      attenuation*=t*t*(3-2*t);
    }
  }
  const factor=light.intensity*attenuation*Math.max(0,dot(n,incoming));
  return [light.color[0]*factor,light.color[1]*factor,light.color[2]*factor];
}
export class LightRegistry {
  private readonly entries=new Map<string,LightDescriptor>();
  private readonly bakedEntries=new Map<string,LightDescriptor>();
  private revision=0;
  private bakeRevision=0;
  private disposed=false;
  private enabled=true;
  private sky:SkyLight|null=null;
  private bakedSky:SkyLight|null=null;
  private skyRevision=0;
  hasSky():boolean {this.usable();return !!this.sky?.enabled&&this.sky.intensity>0;}
  getSkyRevision():number {this.usable();return this.skyRevision;}
  setSky(input:SkyLight|null,mode:'authoring'|'runtime'='authoring'):void {
    this.usable();const next=input?validateSky(input):null,old=this.sky;
    const liveChanged=JSON.stringify(next)!==JSON.stringify(old);
    if(mode==='runtime'){
      if(!liveChanged)return;
      if((!old&&next?.mobility!=='Movable')||(!next&&old?.mobility!=='Movable')||(old&&next&&((old.mobility??'Static')!==(next.mobility??'Static')||(old.mobility??'Static')==='Static')))invalid('Runtime sky edit not allowed');
      if(old?.mobility==='Stationary'&&next&&JSON.stringify({...old,intensity:next.intensity,enabled:next.enabled})!==JSON.stringify(next))invalid('Stationary sky cannot change its captured source at runtime');
    }else{
      if(!liveChanged&&(this.bakedSky===old||(old?.mobility==='Movable'&&this.bakedSky===null)))return;
      const nextBake=next?.mobility==='Movable'?null:next;
      if(JSON.stringify(this.bakedSky)!==JSON.stringify(nextBake))this.bakeRevision++;
      this.bakedSky=nextBake&&!liveChanged?old:nextBake;
    }
    if(liveChanged){this.sky=next;this.skyRevision++;this.revision++;}
  }
  getBakedSky():SkyLight|null {this.usable();return this.bakedSky?structuredClone(this.bakedSky):null;}
  hasBakedSky():boolean {this.usable();return !!this.bakedSky?.enabled&&this.bakedSky.intensity>0;}
  getSky():SkyLight|null {this.usable();return this.sky?structuredClone(this.sky):null;}
  private usable():void {if(this.disposed)throw new RadianceError('INVALID_STATE','Light registry disposed');}
  set(d:LightDescriptor, mode:'authoring'|'runtime'|'preview'='authoring'):void {
    this.usable();const next=normalize(d),old=this.entries.get(d.id);
    const liveChanged=!old||JSON.stringify(old)!==JSON.stringify(next);
    if(mode==='runtime'){
      if(!liveChanged)return;
      const source=old??this.bakedEntries.get(d.id);
      if(!source){if(next.mobility!=='Movable')invalid('Runtime light creation requires Movable mobility');}
      else{
        if(source.kind!==next.kind||source.mobility!==next.mobility||source.mobility==='Static')invalid('Runtime light edit not allowed');
        const keys=new Set([...Object.keys(source),...Object.keys(next)] as (keyof LightDescriptor)[]);
        for(const key of keys)if(JSON.stringify(source[key])!==JSON.stringify(next[key])&&!runtimeLightPropertyAllowed(source.mobility,key))invalid(`${source.mobility} light runtime edit cannot change ${key}`);
      }
    }else if(mode==='authoring'){
      const previous=this.bakedEntries.get(d.id);
      if(!liveChanged&&(previous===old||(!previous&&next.mobility==='Movable')||(previous&&JSON.stringify(previous)===JSON.stringify(next))))return;
      const previousBake=previous?transportLightDescriptor(previous):null;
      const nextBake=next.mobility!=='Movable'?transportLightDescriptor(next):null;
      if(JSON.stringify(previousBake)!==JSON.stringify(nextBake))this.bakeRevision++;
      if(nextBake)this.bakedEntries.set(d.id,!liveChanged&&old?old:next);else this.bakedEntries.delete(d.id);
    }
    if(liveChanged){this.entries.set(d.id,next);this.revision++;}
  }
  get(id:string):LightDescriptor|undefined {this.usable();const d=this.entries.get(id);return d?structuredClone(d):undefined;}
  list():LightDescriptor[]{this.usable();return [...this.entries.values()].map(d=>structuredClone(d));}
  listBakeLights():LightDescriptor[]{
    this.usable();
    const result:LightDescriptor[]=[];
    for(const light of this.bakedEntries.values())result.push(structuredClone(bakeLightDescriptor(light)));
    return result;
  }
  remove(id:string,mode:'authoring'|'runtime'|'preview'='authoring'):boolean {
    this.usable();const old=this.entries.get(id);
    if(mode==='runtime'&&old?.mobility==='Static')invalid('Runtime Static light removal not allowed');
    const live=this.entries.delete(id),baked=mode==='authoring'&&this.bakedEntries.delete(id);
    if(live)this.revision++;if(baked)this.bakeRevision++;
    return live||baked;
  }
  affectedPrimitives(id:string,scene:SceneRegistry):string[]{const d=this.get(id);if(!this.enabled||!d||lightPolicy(d).direct==='none')return [];const bounds=influenceBounds(d);return (bounds?scene.queryBounds(bounds):scene.listPrimitiveIds()).filter(id=>{const b=scene.getPrimitiveBounds(id);return b!==undefined&&affectsBounds(d,b);}).sort();}
  setEnabled(enabled:boolean):void {this.usable();if(this.enabled!==enabled){this.enabled=enabled;this.revision++;}}
  isEnabled():boolean {this.usable();return this.enabled;}
  isDirectVisible(id:string):boolean {
    this.usable();
    const light=this.entries.get(id);
    return this.enabled&&light!==undefined&&lightPolicy(light).direct!=='none';
  }
  getBakeRevision():number {this.usable();return this.bakeRevision;}
  getRevision():number {this.usable();return this.revision;}
  diagnostics(){this.usable();return {revision:this.revision,bakeRevision:this.bakeRevision,lights:this.entries.size,enabled:this.enabled,active:this.enabled?[...this.entries.values()].filter(d=>lightPolicy(d).direct!=='none').length:0};}
  reset():void {this.usable();this.entries.clear();this.bakedEntries.clear();this.sky=null;this.bakedSky=null;this.skyRevision++;this.enabled=true;this.revision++;this.bakeRevision++;}
  dispose():void {if(!this.disposed){this.reset();this.disposed=true;}}
}
