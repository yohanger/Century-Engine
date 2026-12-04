import type { Vec3 } from '../spatial/Math.js';

export interface VisualSettings {
  exposure: number;
  autoExposure: number;
  adaptationSpeed: number;
  bloomStrength: number;
  bloomThreshold: number;
  saturation: number;
  contrast: number;
  aoStrength: number;
  aoRadius: number;
}
export interface VisualVolume {
  id: string;
  priority: number;
  weight: number;
  blendRadius: number;
  bounds: { min: Vec3; max: Vec3 } | null;
  overrides: Partial<VisualSettings>;
}
export const defaultVisualSettings: Readonly<VisualSettings> = Object.freeze({exposure:1.05,autoExposure:0,adaptationSpeed:2,bloomStrength:0,bloomThreshold:1,saturation:1,contrast:1,aoStrength:0,aoRadius:.75});
const limits = {exposure:[0.0625,16],autoExposure:[0,1],adaptationSpeed:[0.1,8],bloomStrength:[0,2],bloomThreshold:[0,16],saturation:[0,2],contrast:[0,2],aoStrength:[0,1],aoRadius:[.05,5]} as const;
const keys = Object.keys(limits) as (keyof VisualSettings)[];
function bounded(value:number,min:number,max:number,field:string):number {
  if(!Number.isFinite(value)||value<min||value>max)throw new RangeError(`${field}: expected finite value in [${min}, ${max}], received ${String(value)}`);
  return value;
}
function validateOverrides(overrides:Partial<VisualSettings>):Partial<VisualSettings>{
  const result:Partial<VisualSettings>={};
  for(const key of Object.keys(overrides)){
    if(!keys.includes(key as keyof VisualSettings))throw new RangeError('Unknown visual override');
    const k=key as keyof VisualSettings,[min,max]=limits[k];
    result[k]=bounded(overrides[k]!,min,max,k);
  }
  return result;
}
export function visualSettings(settings:Partial<VisualSettings>={}):VisualSettings{return {...defaultVisualSettings,...validateOverrides(settings)};}
function point(value:Vec3):Vec3 {
  if(value.length!==3||!value.every(Number.isFinite))throw new RangeError('Invalid visual position');
  return [value[0],value[1],value[2]];
}

/** La distancia a la superficie y el radio de transición deben estar en las mismas unidades. */
export function visualVolumeWeight(distance: number, radius: number, weight: number, smooth = false): number {
  if (distance <= 0) return weight;
  if (radius <= 0 || distance >= radius) return 0;
  const t = 1 - distance / radius;
  return weight * (smooth ? t * t * (3 - 2 * t) : t);
}
function validateVolume(volume:VisualVolume):VisualVolume{
  if(!volume.id.trim()||!Number.isSafeInteger(volume.priority))throw new RangeError('Invalid visual volume identity or priority');
  const bounds=volume.bounds?{min:point(volume.bounds.min),max:point(volume.bounds.max)}:null;
  if(bounds&&bounds.min.some((v,i)=>v>bounds.max[i]!))throw new RangeError('Invalid visual bounds');
  return {id:volume.id,priority:volume.priority,weight:bounded(volume.weight,0,1,'weight'),blendRadius:bounded(volume.blendRadius,0,1e6,'blendRadius'),bounds,overrides:validateOverrides(volume.overrides)};
}
export class VisualVolumeRegistry {
  private volumes=new Map<string,VisualVolume>();
  private ordered:VisualVolume[]=[];
  set(volume:VisualVolume):void {const valid=validateVolume(volume);this.volumes.set(valid.id,valid);this.sort();}
  remove(id:string):void{if(this.volumes.delete(id))this.sort();}
  reset():void{this.volumes.clear();this.ordered=[];}
  private sort():void{this.ordered=[...this.volumes.values()].sort((a,b)=>a.priority-b.priority||(a.id<b.id?-1:a.id>b.id?1:0));}
  resolve(base:VisualSettings,position:Vec3):VisualSettings{
    const result=visualSettings(base);point(position);
    for(const volume of this.ordered){
      let weight=volume.weight;
      if(volume.bounds){const {min,max}=volume.bounds;const distance=Math.hypot(...position.map((p,i)=>Math.max(min[i]!-p,0,p-max[i]!)));weight=visualVolumeWeight(distance,volume.blendRadius,weight);}
      if(weight===0)continue;
      for(const k of keys){const value=volume.overrides[k];if(value!==undefined)result[k]+=(value-result[k])*weight;}
    }
    return result;
  }
  get count():number{return this.volumes.size;}
}
