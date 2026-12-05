import type { SkyLight } from '../environment/Environment.js';
import type { LightDescriptor } from '../lighting/LightRegistry.js';
import type { StaticSceneSnapshot } from '../scene/SceneRegistry.js';
import { invalid, validBounds, type Bounds, type Vec3 } from '../spatial/Math.js';

export type BakeQuality = 'Preview' | 'Medium' | 'High' | 'Production';
import { bakePresets, bakeWorkLimits } from './WorkPolicy.js';
export { bakePresets } from './WorkPolicy.js';
export interface BakeSettings {
  readonly samples: number;
  readonly rays: number;
  readonly bounces: number;
  readonly seed: number;
  readonly maxRays: number;
  readonly maxLightTests: number;
  readonly importance: Bounds | null;
  readonly importanceWeight: number;
}
function validatedSettings(quality: BakeQuality, overrides: Partial<BakeSettings>, sampleLimit=bakeWorkLimits.samplesPerBatch as number): BakeSettings {
  if (!Object.hasOwn(bakePresets,quality)) invalid('Unknown bake quality');
  const s: BakeSettings = {samples:256,...bakePresets[quality],seed:1,maxRays:bakeWorkLimits.maxRays,maxLightTests:bakeWorkLimits.maxLightTests,importance:null,importanceWeight:4,...overrides};
  for (const [v,min,max] of [[s.samples,1,sampleLimit],[s.rays,1,bakeWorkLimits.raysPerSample],[s.bounces,0,bakeWorkLimits.bounces],[s.seed,0,4294967295],[s.maxRays,1,bakeWorkLimits.maxRays],[s.maxLightTests,1,bakeWorkLimits.maxLightTests]] as const)
    if (!Number.isSafeInteger(v)||v<min||v>max) invalid('Invalid bake work budget');
  if (!Number.isFinite(s.importanceWeight)||s.importanceWeight<1||s.importanceWeight>16) invalid('Invalid importance weight');
  if (s.importance) validBounds(s.importance);
  return {...s,importance:s.importance?[...s.importance]:null};
}
export function bakeSettings(quality: BakeQuality = 'Preview', overrides: Partial<BakeSettings> = {}): BakeSettings {
  const s=validatedSettings(quality,overrides);
  if(s.samples*s.rays*s.bounces>s.maxRays) invalid('Primary trajectory upper bound exceeds ray budget');
  return s;
}
export interface BakeWorkPlan {
  readonly settings:BakeSettings;
  readonly samplesPerBatch:number;
  readonly batches:readonly {readonly start:number;readonly end:number}[];
  readonly primaryUpperBound:number;
  readonly minimumPrimaryRays:number;
}
/** Conserva el presupuesto total real y valida la cota primaria por intervalo. */
export function planBakeWork(input:BakeSettings, samples:number, activeSamples:number=samples):BakeWorkPlan {
  const settings=validatedSettings('Preview',{...input,samples},bakeWorkLimits.resultSamples);
  if(!Number.isSafeInteger(activeSamples)||activeSamples<0||activeSamples>samples)invalid('Invalid active sample count');
  const min=activeSamples*settings.rays*Number(settings.bounces>0);
  const perSample=settings.rays*settings.bounces;
  if(min>settings.maxRays)invalid(`Lightmass work budget: ${activeSamples} muestras activas requieren al menos ${min} rayos; presupuesto total ${settings.maxRays}. Reduce la densidad de texels/sondas o elige otra calidad.`);
  const samplesPerBatch=perSample?Math.min(samples,bakeWorkLimits.samplesPerBatch,Math.floor(settings.maxRays/perSample)):Math.min(samples,bakeWorkLimits.samplesPerBatch);
  if(samplesPerBatch<1)invalid(`Lightmass: una muestra requiere una cota de ${perSample} rayos; presupuesto ${settings.maxRays}.`);
  const batches=[];
  for(let start=0;start<samples;start+=samplesPerBatch){
    const end=Math.min(samples,start+samplesPerBatch);
    bakeSettings('Preview',{...settings,samples:end-start});
    batches.push({start,end});
  }
  return {settings,samplesPerBatch,batches,primaryUpperBound:samples*perSample,minimumPrimaryRays:min};
}
export interface BakeTarget {readonly primitiveId:string; readonly triangle:number; readonly barycentric:Vec3}
export interface BakeRequest { readonly sky?:SkyLight; readonly targets?: readonly BakeTarget[]; readonly scene: StaticSceneSnapshot; readonly lights: readonly LightDescriptor[]; readonly lightRevision: number; readonly settings: BakeSettings }
export interface SurfaceSample {
  readonly primitiveId: string; readonly triangle: number; readonly barycentric: Vec3;
  readonly point: Vec3; readonly normal: Vec3; readonly direct: Vec3; readonly indirect: Vec3; readonly emission: Vec3;
  readonly stationaryVisibility?:readonly [number,number,number,number];
}
export interface BakeStats {
  readonly rays: number; readonly hits: number; readonly occluded: number; readonly lightTests: number;
  readonly trajectories: number; readonly surfaceTriangles: number; readonly importanceSamples: number;
  readonly prepareMs: number; readonly transportMs: number;
}
export interface BakeResult {
  readonly schema: 'century-lightmass/v1'; readonly sceneRevision: number; readonly lightRevision: number;
  readonly settings: BakeSettings; readonly samples: readonly SurfaceSample[]; readonly stats: BakeStats;
}
