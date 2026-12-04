// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Traduce texturas y atributos nativos a descriptores ópticos de Century Radiance.
import * as THREE from 'three'
import { readTexturePixels } from './texture-identity.js'
const slots = Object.freeze({albedo:'map',emission:'emissiveMap',metalness:'metalnessMap',roughness:'roughnessMap',alpha:'alphaMap',normal:'normalMap'})
const wraps = new Map([[THREE.ClampToEdgeWrapping,'clamp'],[THREE.RepeatWrapping,'repeat'],[THREE.MirroredRepeatWrapping,'mirror']])
const uvName = channel => channel===0?'uv':`uv${channel}`
const version = a => a?.version??a?.data?.version??0
const colorValues = c => [c?.r??0,c?.g??0,c?.b??0]
function graphOverrides(material,limit){
  const graph=material.userData?.rt?.optical,uniforms=material.userData?.rt?.uniforms??{},values={},textures={};
  if(!graph){if(material.userData?.rt)limit('advanced-shader-transport-not-complete');return {values,textures};}
  for(const key of graph.unsupported)limit(`graph-output-not-represented:${key}`);
  for(const [key,source] of Object.entries(graph.outputs)){
    if(key==='albedo'&&(material.vertexColors||material.map)){limit('graph-albedo-vertex-color-interaction');continue;}
    if(source.texture&&uniforms[source.texture+'_set']?.value){textures[key]={texture:uniforms[source.texture].value,port:source.port,dimension:source.dimension};continue;}
    let v=source.texture?[1,1,1,1]:source.uniform?uniforms[source.uniform]?.value:source.value;
    v=typeof v==='number'||typeof v==='boolean'?[Number(v)]:v?.toArray?v.toArray():v;
    if(!Array.isArray(v)||!v.length||!v.every(Number.isFinite)){limit(`graph-output-not-represented:${key}`);continue;}
    const converted=source.dimension===1?[v[0]]:v.length===1?Array(source.dimension).fill(v[0]):Array.from({length:source.dimension},(_,i)=>v[i]??(i===3?1:0));
    if(key==='emissive'&&converted.some(x=>x<0)){limit('graph-negative-emission');continue;}
    values[key]=key==='emissive'?converted:converted.map(x=>Math.max(key==='roughness'?.04:0,Math.min(1,x)));
  }
  return {values,textures};
}
export function captureOpticalMaterial(material,availableBytes,limit) {
  const maps={},uvs=new Set(),graph=graphOverrides(material,limit);let bytes=0,alphaUnsupported=false;
  const graphKeys={albedo:'albedo',emission:'emissive',metalness:'metallic',roughness:'roughness'};
  const values={};
  for(const [slot,name] of Object.entries(slots)){
    const graphKey=graphKeys[slot],override=graph.textures[graphKey],constant=graph.values[graphKey];
    if(constant){values[graphKey]=constant;continue;}
    const t=override?.texture??material[name];if(!t)continue
    const image=t.source?.data
    try{
      if(t.format!==THREE.RGBAFormat||t.type!==THREE.UnsignedByteType||t.premultiplyAlpha||!wraps.has(t.wrapS)||!wraps.has(t.wrapT)||!override&&(!Number.isInteger(t.channel)||t.channel<0||t.channel>3)||![THREE.NoColorSpace,THREE.LinearSRGBColorSpace,THREE.SRGBColorSpace].includes(t.colorSpace))throw Error('Formato o UV no compatible')
      if(image.width*image.height*4>availableBytes-bytes)throw Error('Presupuesto de snapshot')
      let rgba=readTexturePixels(t,availableBytes-bytes);if(rgba.byteLength!==image.width*image.height*4)throw Error('Formato de píxeles no compatible')
      if(t.matrixAutoUpdate)t.updateMatrix();const m=t.matrix.elements;let srgb=t.colorSpace===THREE.SRGBColorSpace;
      if(override){
        if(slot==='albedo'&&(material.alphaTest>0||material.map))throw Error('Máscara nativa de alpha independiente');
        rgba=rgba.slice();const source=override.port==='a'?3:0;
        for(let i=0;i<rgba.length;i+=4){if(override.port==='a'){const a=rgba[i+3];rgba[i]=rgba[i+1]=rgba[i+2]=a;}if(slot==='metalness')rgba[i+2]=rgba[i+(source===3?2:source)];if(slot==='roughness')rgba[i+1]=rgba[i+(source===3?1:source)];if(slot==='albedo')rgba[i+3]=255;}
        if(override.port==='a')srgb=false;
        values[graphKey]=override.dimension===1?[1]:[1,1,1];
      }
      const channel=override?0:t.channel;
      maps[slot]={width:image.width,height:image.height,rgba:rgba.slice(),channel,transform:override?[1,0,0,1,0,0]:[m[0],m[1],m[3],m[4],m[6],m[7]],wrapS:wraps.get(t.wrapS),wrapT:wraps.get(t.wrapT),flipY:t.flipY,srgb,linear:t.magFilter!==THREE.NearestFilter}
      bytes+=rgba.byteLength;uvs.add(channel)
    }catch(error){limit(`optical-map-unsupported:${name}`);if(slot==='albedo'||slot==='alpha')alphaUnsupported=true}
  }
  const vertexColors=!!material.vertexColors
  if(material.bumpMap||material.displacementMap)limit('transport-bump-displacement-not-represented')
  if(material.lightMap||material.aoMap||material.envMap)limit('external-presentation-map-not-transported')
  if(material.isMeshPhysicalMaterial&&['clearcoat','transmission','sheen','iridescence','anisotropy'].some(k=>material[k]>0))limit('advanced-pbr-transport-not-complete')
  return {maps,uvs,vertexColors,bytes,alphaUnsupported,values,...(material.userData?.rt?.optical?{roughnessMinimum:.04}:{}),...(maps.normal?{normalScale:[material.normalScale.x,material.normalScale.y],normalSpace:material.normalMapType===THREE.ObjectSpaceNormalMap?'object':'tangent'}:{})}
}
export function captureOpticalAttributes(geometry,channels,colors,normals=false,tangents=false){
  const count=geometry.attributes.position.count,uvs=Array(4).fill(null)
  for(const channel of channels){const a=geometry.attributes[uvName(channel)],data=new Float32Array(count*2);for(let i=0;i<count;i++){data[i*2]=a.getX(i);data[i*2+1]=a.getY(i)}uvs[channel]=data}
  let colorData
  if(colors){const a=geometry.attributes.color;colorData=new Float32Array(count*4);for(let i=0;i<count;i++){colorData[i*4]=a.getX(i);colorData[i*4+1]=a.getY(i);colorData[i*4+2]=a.getZ(i);colorData[i*4+3]=a.itemSize===4?a.getW(i):1}}
  const vectorAttribute=(name,size)=>{const a=geometry.attributes[name];if(!a||a.count!==count||a.itemSize!==size)throw Error('Atributo normal/tangente incompatible');const data=new Float32Array(count*size);for(let i=0;i<count;i++){data[i*size]=a.getX(i);data[i*size+1]=a.getY(i);data[i*size+2]=a.getZ(i);if(size===4)data[i*size+3]=a.getW(i)}if(data.some(v=>!Number.isFinite(v)))throw Error('Atributo normal/tangente inválido');return data};
  const normalData=normals?vectorAttribute('normal',3):null,tangentData=tangents?vectorAttribute('tangent',4):null;
  if(uvs.some(a=>a?.some(v=>!Number.isFinite(v)))||colorData?.some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('Atributos ópticos inválidos')
  return {...(channels.size?{uvs}:{}),...(colorData?{colors:colorData}:{}),...(normalData?{normals:normalData}:{}),...(tangentData?{tangents:tangentData}:{})}
}
function graphDependency(material){const st=material.userData?.rt;if(!st)return null;const values=[];for(const [key,entry] of Object.entries(st.uniforms??{})){const v=entry.value;values.push(key,v?.isTexture?[v.uuid,v.version,v.source?.version,v.channel,v.wrapS,v.wrapT,v.flipY,v.colorSpace,v.magFilter,v.minFilter]:v?.toArray?v.toArray():v);}return JSON.stringify([st.key,values]);}
export function opticalDependencies(mesh){
  if(Array.isArray(mesh.material))return {slots:mesh.material.map(m=>({material:m,dependencies:opticalDependencies({material:m,geometry:mesh.geometry})})),groups:JSON.stringify(mesh.geometry.groups)}
  const m=mesh.material,g=mesh.geometry
  return {graph:graphDependency(m),values:[...colorValues(m.color),...colorValues(m.emissive),m.emissiveIntensity,m.opacity,m.roughness,m.metalness,m.alphaTest,m.transparent,m.vertexColors,m.normalScale?.x,m.normalScale?.y,m.normalMapType],attributes:['uv','uv1','uv2','uv3','color','normal','tangent'].map(name=>[name,g.attributes[name],version(g.attributes[name])]),textures:Object.values(slots).map(name=>{const t=m[name];return [name,t,t?.version,t?.source,t?.source?.version,t?.channel,t?.flipY,t?.wrapS,t?.wrapT,t?.colorSpace,t?.magFilter,t?.minFilter,t?.matrixAutoUpdate,t?.rotation,t?.format,t?.type,t?.premultiplyAlpha,...(t?.matrixAutoUpdate?[t.offset.x,t.offset.y,t.repeat.x,t.repeat.y,t.center.x,t.center.y]:t?.matrix?.elements??[])]})}
}
export function opticalDependenciesChanged(mesh,old){
  if(Array.isArray(mesh.material)||old.slots){return !Array.isArray(mesh.material)||!old.slots||mesh.material.length!==old.slots.length||JSON.stringify(mesh.geometry.groups)!==old.groups||old.slots.some((s,i)=>s.material!==mesh.material[i]||opticalDependenciesChanged({material:mesh.material[i],geometry:mesh.geometry},s.dependencies))}
  const m=mesh.material,g=mesh.geometry,v=old.values,c=m.color,e=m.emissive
  if(graphDependency(m)!==(old.graph??null))return true
  if((c?.r??0)!==v[0]||(c?.g??0)!==v[1]||(c?.b??0)!==v[2]||(e?.r??0)!==v[3]||(e?.g??0)!==v[4]||(e?.b??0)!==v[5]||m.emissiveIntensity!==v[6]||m.opacity!==v[7]||m.roughness!==v[8]||m.metalness!==v[9]||m.alphaTest!==v[10]||m.transparent!==v[11]||m.vertexColors!==v[12]||m.normalScale?.x!==v[13]||m.normalScale?.y!==v[14]||m.normalMapType!==v[15])return true
  for(const row of old.attributes){const a=g.attributes[row[0]];if(a!==row[1]||version(a)!==row[2])return true}
  for(const row of old.textures){const t=m[row[0]];if(t!==row[1])return true;if(!t)continue
    if(t.version!==row[2]||t.source!==row[3]||t.source?.version!==row[4]||t.channel!==row[5]||t.flipY!==row[6]||t.wrapS!==row[7]||t.wrapT!==row[8]||t.colorSpace!==row[9]||t.magFilter!==row[10]||t.minFilter!==row[11]||t.matrixAutoUpdate!==row[12]||t.rotation!==row[13]||t.format!==row[14]||t.type!==row[15]||t.premultiplyAlpha!==row[16])return true
    if(t.matrixAutoUpdate){if(t.offset.x!==row[17]||t.offset.y!==row[18]||t.repeat.x!==row[19]||t.repeat.y!==row[20]||t.center.x!==row[21]||t.center.y!==row[22])return true}
    else for(let i=0;i<t.matrix.elements.length;i++)if(t.matrix.elements[i]!==row[17+i])return true
  }
  return false
}
