/** Light ordering is part of the pinned WebGL renderer contract, not registry order. */
export type DirectKind = 'Point' | 'Spot' | 'Directional';
export interface CompositionLight {
  readonly id:string;
  readonly kind:DirectKind;
  readonly baked:boolean;
  readonly castsShadow:boolean;
  readonly textured:boolean;
  readonly stationaryChannel?:0|1|2|3;
}
type StationaryIndex={readonly index:number;readonly channel:0|1|2|3};
export type StaticDiffuseMask = Readonly<Record<DirectKind,readonly number[]>> & {readonly stationary?:Readonly<Record<DirectKind,readonly StationaryIndex[]>>};
export const emptyMask:StaticDiffuseMask={Point:[],Spot:[],Directional:[]};
const groups:Readonly<Record<DirectKind,string>>={Point:'NUM_POINT_LIGHTS',Spot:'NUM_SPOT_LIGHTS',Directional:'NUM_DIR_LIGHTS'};
export function staticDiffuseMask(lights:readonly CompositionLight[]):StaticDiffuseMask {
  if(new Set(lights.map(l=>l.id)).size!==lights.length)throw new Error('Duplicate native light identity');
  const priority=(l:CompositionLight)=>Number(l.castsShadow)*2+Number(l.textured);
  const ordered=[...lights].sort((a,b)=>priority(b)-priority(a));
  const result:Record<DirectKind,number[]>={Point:[],Spot:[],Directional:[]};
  const stationary:Record<DirectKind,StationaryIndex[]>={Point:[],Spot:[],Directional:[]};
  for(const kind of Object.keys(groups) as DirectKind[])ordered.filter(l=>l.kind===kind).forEach((l,i)=>{
    if(l.baked)result[kind].push(i);
    if(l.stationaryChannel!==undefined){if(l.baked||l.textured)throw new Error('Conflicting stationary composition');stationary[kind].push({index:i,channel:l.stationaryChannel});}
  });
  return Object.values(stationary).some(v=>v.length)?{...result,stationary}:result;
}
export function hasStaticDiffuse(mask:StaticDiffuseMask):boolean {return (Object.keys(groups) as DirectKind[]).some(kind=>mask[kind].length>0);}
export function hasStationaryVisibility(mask:StaticDiffuseMask):boolean {return !!mask.stationary&&Object.values(mask.stationary).some(ids=>ids.length>0);}
export function patchStaticDiffuse(fragment:string,begin:string,mask:StaticDiffuseMask):string {
  const anchor='#include <lights_fragment_begin>',end='#include <lights_fragment_end>';
  if(fragment.split(anchor).length!==2||fragment.split(end).length!==2||fragment.indexOf(anchor)>fragment.indexOf(end))throw new Error('Unsupported Three.js lighting shader anchors');
  if(!hasStaticDiffuse(mask)&&!hasStationaryVisibility(mask))throw new Error('Light composition requires a nonempty mask');
  let patched=begin;
  for(const kind of Object.keys(groups) as DirectKind[]){
    const ids=mask[kind],stationary=mask.stationary?.[kind]??[];if(!ids.length&&!stationary.length)continue;
    if(stationary.some(({index,channel},i)=>!Number.isSafeInteger(index)||index<0||ids.includes(index)||![0,1,2,3].includes(channel)||(i>0&&index<=stationary[i-1]!.index)))throw new Error('Invalid stationary light mask');
    if(ids.some((v,i)=>!Number.isSafeInteger(v)||v<0||(i>0&&v<=ids[i-1]!)))throw new Error('Invalid static light mask');
    const loop=new RegExp(`(#pragma unroll_loop_start\\s*for\\s*\\(\\s*int i = 0; i < ${groups[kind]}; i \\+\\+ \\)\\s*\\{)([\\s\\S]*?)(\\}\\s*#pragma unroll_loop_end)`,'g');
    const matches=[...patched.matchAll(loop)];if(matches.length!==1)throw new Error(`Unsupported ${kind} light loop`);
    const call=/RE_Direct\s*\(\s*directLight\s*,\s*geometryPosition\s*,\s*geometryNormal\s*,\s*geometryViewDir\s*,\s*geometryClearcoatNormal\s*,\s*material\s*,\s*reflectedLight\s*\)\s*;/g;
    const body=matches[0]![2]!;if([...body.matchAll(call)].length!==1)throw new Error(`Unsupported ${kind} direct lighting equation`);
    const condition=ids.map(i=>`UNROLLED_LOOP_INDEX == ${i}`).join(' || ');
    const stationaryCondition=stationary.map(({index})=>`UNROLLED_LOOP_INDEX == ${index}`).join(' || ');
    const info=new RegExp(`get${kind}LightInfo\\s*\\([^;]+\\)\\s*;`,'g');
    if(stationary.length&&[...body.matchAll(info)].length!==1)throw new Error(`Unsupported ${kind} light evaluation`);
    patched=patched.replace(loop,(_match,head:string,body:string,tail:string)=>{
      if(stationary.length)body=body.replace(info,native=>`${native}\n#if ${stationaryCondition}\nradianceUnshadowed = directLight.color;\n#endif\n`);
      return head+body.replace(call,native=>{
        const visibility=stationary.map(({index,channel})=>`\n#if UNROLLED_LOOP_INDEX == ${index}\nif(receiveShadow) directLight.color = min(directLight.color, radianceUnshadowed * texture2D(radianceStationaryAtlas,vLightMapUv)[${channel}]);\n#endif\n`).join('');
        // Una luz estática construida no ejecuta la ecuación directa de PBR, incluida su contribución especular.
        return visibility+(ids.length?`\n#if !(${condition})\n${native}\n#endif\n`:native);
      })+tail;
    });
  }
  // Native indirect diffuse response is reused for non-directional baked irradiance,
  // but accumulated in directDiffuse so ambient occlusion does not attenuate it again.
  const baked=`\nReflectedLight radianceBaked = ReflectedLight(vec3(0.0),vec3(0.0),vec3(0.0),vec3(0.0));\nRE_IndirectDiffuse(texture2D(radianceStaticAtlas,vLightMapUv).rgb, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, radianceBaked);\nreflectedLight.directDiffuse += radianceBaked.indirectDiffuse;\n`;
  const output=fragment.replace(anchor,()=>`${hasStationaryVisibility(mask)?'vec3 radianceUnshadowed;\n':''}${patched}`);
  return hasStaticDiffuse(mask)?output.replace(end,()=>`${end}\n${baked}`):output;
}
