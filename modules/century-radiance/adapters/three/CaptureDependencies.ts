import * as THREE from 'three';

import type { PBRMesh as Mesh } from './MaterialSlots.js';
const opticalProperties=['color','emissive','emissiveIntensity','roughness','metalness','opacity','transparent','alphaTest','alphaHash','side','visible','depthWrite','depthTest','wireframe','flatShading','normalScale','normalMapType','bumpScale','displacementScale','displacementBias','aoMapIntensity','clearcoat','clearcoatRoughness','clearcoatNormalScale','ior','reflectivity','iridescence','iridescenceIOR','iridescenceThicknessRange','sheen','sheenColor','sheenRoughness','transmission','thickness','attenuationDistance','attenuationColor','specularIntensity','specularColor','anisotropy','anisotropyRotation','vertexColors','toneMapped','fog','blending','premultipliedAlpha','alphaToCoverage'] as const;
function opticalValue(value:unknown):unknown{
  if(value instanceof THREE.Color)return value.toArray();if(value instanceof THREE.Vector2)return value.toArray();if(typeof value==='number'&&!Number.isFinite(value))return String(value);return value??null;
}
export function captureTextureDependencies(material:THREE.Material,externalEnvMap:THREE.Texture|null){const entries=Object.entries(material).filter(([key,value])=>key!=='envMap'&&key!=='lightMap'&&value instanceof THREE.Texture) as [string,THREE.Texture][];if(externalEnvMap)entries.push(['externalEnvMap',externalEnvMap]);return entries.sort(([a],[b])=>a.localeCompare(b));}
/** Content identity is supplied by the resource owner, not inferred from a URL or UUID. */
export function captureDependencyRecord(mesh:Mesh,strict:boolean,externalEnvMap:THREE.Texture|null=null,identity=String(mesh.userData.radiancePrimitiveId??mesh.uuid),material=mesh.material):unknown{
  if(Array.isArray(material))return {id:identity,groups:mesh.geometry.groups.map(g=>[g.start,g.count,g.materialIndex]),slots:material.map((m,i)=>captureDependencyRecord(mesh,strict,m.envMap,`${identity}:slot:${i}`,m))};
  const properties=material as unknown as Record<string,unknown>;
  const maps=captureTextureDependencies(material,externalEnvMap).map(([slot,texture])=>{
    const hash=texture.userData.radianceContentSHA256;if(strict&&(typeof hash!=='string'||!/^[a-f0-9]{64}$/i.test(hash)))throw new Error(`Capture archive requires content SHA-256 for ${slot} on ${mesh.name||mesh.uuid}`);
    return {slot,hash:typeof hash==='string'?hash.toLowerCase():null,...(strict?{}:{uuid:texture.uuid,version:texture.version,sourceVersion:texture.source.version}),channel:texture.channel,colorSpace:texture.colorSpace,wrapS:texture.wrapS,wrapT:texture.wrapT,magFilter:texture.magFilter,minFilter:texture.minFilter,anisotropy:texture.anisotropy,flipY:texture.flipY,premultiplyAlpha:texture.premultiplyAlpha,format:texture.format,type:texture.type,offset:texture.offset.toArray(),repeat:texture.repeat.toArray(),center:texture.center.toArray(),rotation:texture.rotation,matrixAutoUpdate:texture.matrixAutoUpdate,matrix:texture.matrixAutoUpdate?null:texture.matrix.toArray()};
  });
  const external=mesh.userData.radianceCaptureDependencySHA256;if(strict&&external!==undefined&&(typeof external!=='string'||!/^[a-f0-9]{64}$/i.test(external)))throw new Error('Invalid external capture dependency SHA-256');
  const defines=Object.entries(material.defines??{})
    .filter(([key,value])=>value!==''||(key!=='STANDARD'&&key!=='PHYSICAL'))
    .sort(([a],[b])=>a.localeCompare(b));
  const customProgram=defines.length||material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||
    material.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey;
  return {id:identity,visible:mesh.visible,castShadow:mesh.castShadow,receiveShadow:mesh.receiveShadow,type:material.type,properties:opticalProperties.map(key=>[key,opticalValue(properties[key])]),maps,external:mesh.userData.radianceCaptureDependencySHA256??null,
    ...(customProgram?{program:{key:material.customProgramCacheKey(),defines}}:{})};
}
