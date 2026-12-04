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
  if(d.shadowResolution!==undefined&&(!Number.isSafeInteger(d.shadowResolution)||d.shadowResolution<128||d.shadowResolution>4096||(d.shadowResolution&(d.shadowResolution-1))!==0))invalid('Invalid requested shadow resolution');
  if(d.decay!==undefined&&d.decay!==1&&d.decay!==2)invalid('Invalid attenuation exponent');
  if((d.shadowNear!==undefined&&!Number.isFinite(d.shadowNear))||(d.shadowFar!==undefined&&!Number.isFinite(d.shadowFar)))invalid('Invalid shadow clipping planes');
  if(d.range===0&&(d.kind==='Directional'||d.shadowFar===undefined))invalid('Unbounded local light requires explicit shadow far plane');
  const far=shadowFar(d),near=shadowNear(d,far);
  if(!Number.isFinite(near)||!Number.isFinite(far)||near<=0||far<=near)invalid('Invalid shadow clipping planes');
  const color=vector(d.color);if(color.some(v=>v<0))invalid('Invalid light color');
  return {...d,color,position:vector(d.position),direction:unit(d.direction)};
}
export function transportLightDescriptor(d:LightDescriptor):LightDescriptor {
  const {shadowResolution:_,...transport}=d;
  return {...transport,priority:0};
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
  private revision=0;
  private bakeRevision=0;
  private disposed=false;
  private enabled=true;
  private sky:SkyLight|null=null;
  private skyRevision=0;
  hasSky():boolean {this.usable();return !!this.sky?.enabled&&this.sky.intensity>0;}
  getSkyRevision():number {this.usable();return this.skyRevision;}
  setSky(input:SkyLight|null):void {this.usable();const next=input?validateSky(input):null;if(JSON.stringify(next)!==JSON.stringify(this.sky)){const oldBake=this.sky?.mobility==='Movable'?null:this.sky;const nextBake=next?.mobility==='Movable'?null:next;this.sky=next;this.skyRevision++;this.revision++;if(JSON.stringify(oldBake)!==JSON.stringify(nextBake))this.bakeRevision++;}}
  getBakedSky():SkyLight|null {this.usable();return this.sky?.mobility==='Movable'?null:this.getSky();}
  hasBakedSky():boolean {this.usable();return this.sky?.mobility!=='Movable'&&this.hasSky();}
  getSky():SkyLight|null {this.usable();return this.sky?structuredClone(this.sky):null;}
  private usable():void {if(this.disposed)throw new RadianceError('INVALID_STATE','Light registry disposed');}
  set(d:LightDescriptor, mode:'authoring'|'runtime'='authoring'):void {
    this.usable();const next=normalize(d),old=this.entries.get(d.id);
    if(old && JSON.stringify(old)===JSON.stringify(next))return;
    if(mode==='runtime'){
      if(!old||old.kind!==next.kind||old.mobility!==next.mobility||old.mobility==='Static')invalid('Runtime light edit not allowed');
      if(old.mobility==='Stationary' && (old.position.some((v,i)=>v!==next.position[i])||old.direction.some((v,i)=>v!==next.direction[i])||old.range!==next.range||old.shadowNear!==next.shadowNear||old.shadowFar!==next.shadowFar||old.innerAngle!==next.innerAngle||old.outerAngle!==next.outerAngle))invalid('Stationary light cannot change spatial influence at runtime');
    }
    this.entries.set(d.id,next);this.revision++;
    const previousBake=old&&old.mobility!=='Movable'?transportLightDescriptor(old):null;
    const nextBake=next.mobility!=='Movable'?transportLightDescriptor(next):null;
    if(JSON.stringify(previousBake)!==JSON.stringify(nextBake))this.bakeRevision++;
  }
  get(id:string):LightDescriptor|undefined {this.usable();const d=this.entries.get(id);return d?structuredClone(d):undefined;}
  list():LightDescriptor[]{this.usable();return [...this.entries.values()].map(d=>structuredClone(d));}
  remove(id:string):boolean {this.usable();const old=this.entries.get(id);if(!old)return false;this.entries.delete(id);this.revision++;if(old.mobility!=='Movable')this.bakeRevision++;return true;}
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
  reset():void {this.usable();this.entries.clear();this.sky=null;this.skyRevision++;this.enabled=true;this.revision++;this.bakeRevision++;}
  dispose():void {if(!this.disposed){this.reset();this.disposed=true;}}
}
