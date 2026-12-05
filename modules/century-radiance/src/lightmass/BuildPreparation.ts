import { prepareVolumeSettings, type VolumeSettings } from '../indirect/Volume.js';
import { lightPolicy, type LightRegistry } from '../lighting/LightRegistry.js';
import { prepareAtlasSettings, type LightmapSettings, type TriangleUV } from '../lightmaps/Atlas.js';
import type { SceneRegistry } from '../scene/SceneRegistry.js';
import { invalid, type Bounds } from '../spatial/Math.js';
import type { BakeSettings } from './Types.js';
import { bakeWorkLimits, lightingRequestLimits } from './WorkPolicy.js';

export interface LightingBuildRequest {
  readonly transport: BakeSettings;
  readonly atlas?: {
    readonly maxTextureSize: number;
    readonly sourceUV: Readonly<Record<string, readonly TriangleUV[]>>;
  };
  readonly indirect?: { readonly importance?: Bounds | null };
}
export interface LightingBuildPlan {
  readonly lightmaps: { readonly settings: LightmapSettings; readonly transport: BakeSettings } | null;
  readonly indirect: { readonly settings: VolumeSettings; readonly transport: BakeSettings } | null;
}

/** Prepare bounded work using the optical scene and the same light policy as the worker. */
export function prepareLightingBuild(scene:SceneRegistry, lights:LightRegistry, request:LightingBuildRequest):LightingBuildPlan {
  const input=request.transport;
  const emitters=lights.listBakeLights().filter(light=>light.enabled&&light.intensity>0&&lightPolicy(light).bakeIndirectEligible);
  const direct=emitters.filter(light=>lightPolicy(light).bakeDirectEligible);
  const shadowLights=emitters.filter(light=>light.castShadow).length;
  const directShadows=direct.filter(light=>light.castShadow).length;
  const rayCount=(samples:number,withDirect:boolean)=>Math.min(input.rays,
    Math.floor((Math.floor(input.maxRays/samples)-(withDirect?directShadows:0))/(input.bounces*(1+shadowLights))),
    emitters.length?Math.floor((Math.floor(input.maxLightTests/samples)-(withDirect?direct.length:0))/(input.bounces*emitters.length)):Infinity);
  const sampleLimit=(rays:number,withDirect:boolean)=>Math.min(bakeWorkLimits.resultSamples,
    Math.floor(input.maxRays/(rays*input.bounces*(1+shadowLights)+(withDirect?directShadows:0))),
    Math.floor(input.maxLightTests/(rays*input.bounces*emitters.length+(withDirect?direct.length:0))));
  const forSamples=(samples:number,withDirect:boolean)=>{
    const rays=input.bounces?rayCount(samples,withDirect):input.rays;
    if(rays<1)invalid('Lighting transport cannot fit the supported work capacity');
    return {...input,rays};
  };

  let lightmaps:LightingBuildPlan['lightmaps']=null;
  if(request.atlas){
    const {sourceUV,maxTextureSize}=request.atlas;
    if(!Number.isSafeInteger(maxTextureSize)||maxTextureSize<1)invalid('Invalid device texture size');
    const atlas=prepareAtlasSettings(scene,sourceUV,maxTextureSize,sampleLimit(input.rays,true),sampleLimit(1,true));
    if(atlas)lightmaps={settings:atlas.settings,transport:forSamples(atlas.samples,true)};
  }
  let indirect:LightingBuildPlan['indirect']=null;
  if(request.indirect){
    const minProbes=lightingRequestLimits.maxProbes[0];
    const rays=forSamples(minProbes,false).rays;
    const settings=prepareSceneVolume(scene,request.indirect.importance,sampleLimit(rays,false));
    indirect={settings,transport:{...input,rays}};
  }
  return {lightmaps,indirect};
}

/** Environment visibility uses the same spatial planning without a diffuse transport request. */
export function prepareSceneVolume(scene:SceneRegistry, importance?:Bounds|null, probeLimit=lightingRequestLimits.maxProbes[1] as number):VolumeSettings {
  const bounds:Bounds[]=[];
  if(!importance)for(const id of scene.listPrimitiveIds()){
    const box=scene.getPrimitiveBounds(id);
    if(box)bounds.push(box);
  }
  return prepareVolumeSettings(bounds,importance,probeLimit);
}
