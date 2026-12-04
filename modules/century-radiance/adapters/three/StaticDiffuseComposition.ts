/** Light ordering is part of the pinned WebGL renderer contract, not registry order. */
export type DirectKind = 'Point' | 'Spot' | 'Directional';
export interface CompositionLight {
  readonly id:string;
  readonly kind:DirectKind;
  readonly baked:boolean;
  readonly castsShadow:boolean;
  readonly textured:boolean;
}
export type StaticDiffuseMask = Readonly<Record<DirectKind,readonly number[]>>;
export const emptyMask:StaticDiffuseMask={Point:[],Spot:[],Directional:[]};
const groups:Readonly<Record<DirectKind,string>>={Point:'NUM_POINT_LIGHTS',Spot:'NUM_SPOT_LIGHTS',Directional:'NUM_DIR_LIGHTS'};
export function staticDiffuseMask(lights:readonly CompositionLight[]):StaticDiffuseMask {
  if(new Set(lights.map(l=>l.id)).size!==lights.length)throw new Error('Duplicate native light identity');
  const priority=(l:CompositionLight)=>Number(l.castsShadow)*2+Number(l.textured);
  const ordered=[...lights].sort((a,b)=>priority(b)-priority(a));
  const result:Record<DirectKind,number[]>={Point:[],Spot:[],Directional:[]};
  for(const kind of Object.keys(groups) as DirectKind[])ordered.filter(l=>l.kind===kind).forEach((l,i)=>{if(l.baked)result[kind].push(i);});
  return result;
}
export function hasStaticDiffuse(mask:StaticDiffuseMask):boolean {return Object.values(mask).some(ids=>ids.length>0);}
export function patchStaticDiffuse(fragment:string,begin:string,mask:StaticDiffuseMask):string {
  const anchor='#include <lights_fragment_begin>',end='#include <lights_fragment_end>';
  if(fragment.split(anchor).length!==2||fragment.split(end).length!==2||fragment.indexOf(anchor)>fragment.indexOf(end))throw new Error('Unsupported Three.js lighting shader anchors');
  if(!hasStaticDiffuse(mask))throw new Error('Static diffuse composition requires a nonempty mask');
  let patched=begin;
  for(const kind of Object.keys(groups) as DirectKind[]){
    const ids=mask[kind];if(!ids.length)continue;
    if(ids.some((v,i)=>!Number.isSafeInteger(v)||v<0||(i>0&&v<=ids[i-1]!)))throw new Error('Invalid static light mask');
    const loop=new RegExp(`(#pragma unroll_loop_start\\s*for\\s*\\(\\s*int i = 0; i < ${groups[kind]}; i \\+\\+ \\)\\s*\\{)([\\s\\S]*?)(\\}\\s*#pragma unroll_loop_end)`,'g');
    const matches=[...patched.matchAll(loop)];if(matches.length!==1)throw new Error(`Unsupported ${kind} light loop`);
    const call=/RE_Direct\s*\(\s*directLight\s*,\s*geometryPosition\s*,\s*geometryNormal\s*,\s*geometryViewDir\s*,\s*geometryClearcoatNormal\s*,\s*material\s*,\s*reflectedLight\s*\)\s*;/g;
    const body=matches[0]![2]!;if([...body.matchAll(call)].length!==1)throw new Error(`Unsupported ${kind} direct lighting equation`);
    const condition=ids.map(i=>`UNROLLED_LOOP_INDEX == ${i}`).join(' || ');
    patched=patched.replace(loop,(_match,head:string,body:string,tail:string)=>head+body.replace(call,native=>`\n#if ${condition}\nradianceSavedDiffuse = reflectedLight.directDiffuse;\n#endif\n${native}\n#if ${condition}\nreflectedLight.directDiffuse = radianceSavedDiffuse;\n#endif\n`)+tail);
  }
  // Native indirect diffuse response is reused for non-directional baked irradiance,
  // but accumulated in directDiffuse so ambient occlusion does not attenuate it again.
  const baked=`\nReflectedLight radianceBaked = ReflectedLight(vec3(0.0),vec3(0.0),vec3(0.0),vec3(0.0));\nRE_IndirectDiffuse(texture2D(radianceStaticAtlas,vLightMapUv).rgb, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, radianceBaked);\nreflectedLight.directDiffuse += radianceBaked.indirectDiffuse;\n`;
  return fragment.replace(anchor,()=>`vec3 radianceSavedDiffuse;\n${patched}`).replace(end,()=>`${end}\n${baked}`);
}
