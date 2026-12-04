export function patchIndirectSH(fragment:string):string{
  const anchor='#include <lights_fragment_end>';
  if(fragment.split(anchor).length!==2||!fragment.includes('#include <lights_fragment_begin>'))throw new Error('Unsupported Three.js indirect lighting shader anchors');
  const contribution=`
vec3 centurySHNormal = normalize(vec3(dot(geometryNormal,viewMatrix[0].xyz),dot(geometryNormal,viewMatrix[1].xyz),dot(geometryNormal,viewMatrix[2].xyz)));
vec3 centurySHIrradiance = max(vec3(0.0), 0.88622692545 * centuryVolumeSH[0] + 1.02332670795 * (centurySHNormal.x * centuryVolumeSH[1] + centurySHNormal.y * centuryVolumeSH[2] + centurySHNormal.z * centuryVolumeSH[3]));
#if defined(RE_IndirectDiffuse)
  irradiance += centurySHIrradiance;
#endif
`;
  return 'uniform vec3 centuryVolumeSH[4];\n'+fragment.replace(anchor,()=>contribution+anchor);
}
