// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Evalúa materiales ópticos texturizados sobre atributos baricéntricos de la geometría.
import { invalid, cross, dot, sub, type Vec3 } from '../spatial/Math.js';
import { vertex, type GeometryData } from '../spatial/Geometry.js';
import { bakeWorkLimits } from '../lightmass/WorkPolicy.js';
export const opticalMapSlots = ['albedo','emission','metalness','roughness','alpha','normal'] as const;
export type OpticalMapSlot = typeof opticalMapSlots[number];
type Wrap = 'clamp'|'repeat'|'mirror';
export interface OpticalTexture {
  readonly width:number; readonly height:number; readonly rgba:Uint8Array;
  readonly channel:number; readonly transform:readonly number[];
  readonly wrapS:Wrap; readonly wrapT:Wrap; readonly flipY:boolean; readonly srgb:boolean; readonly linear:boolean;
}
export interface MaterialDescriptor {
  readonly color:Vec3; readonly roughness:number; readonly metalness:number; readonly emissive?:Vec3; readonly opacity?:number;
  readonly maps?:Partial<Record<OpticalMapSlot,OpticalTexture>>; readonly vertexColors?:boolean; readonly alphaTest?:number; readonly roughnessMinimum?:number; readonly normalScale?:readonly [number,number]; readonly normalSpace?:'tangent'|'object';
}
export interface OpticalSample {readonly color:Vec3;readonly emissive:Vec3;readonly roughness:number;readonly metalness:number;readonly opacity:number;readonly normal?:Vec3;}
export function opticalMaterialBytes(m:MaterialDescriptor):number {return Object.values(m.maps??{}).reduce((n,t)=>n+(t?.rgba.byteLength??0),0);}
export function copyOpticalMaterial(m:MaterialDescriptor):MaterialDescriptor {
  const colors=[m.color,m.emissive??[0,0,0]];
  if(colors.some(c=>c.length!==3||c.some(v=>!Number.isFinite(v)||v<0))||![m.roughness,m.metalness,m.opacity??1,m.alphaTest??0,m.roughnessMinimum??0].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||m.vertexColors!==undefined&&typeof m.vertexColors!=='boolean')invalid('Invalid optical material');
  if(m.normalScale&& (m.normalScale.length!==2||!m.normalScale.every(Number.isFinite))||m.normalSpace&&!['tangent','object'].includes(m.normalSpace))invalid('Invalid optical normal map');
  const maps:Partial<Record<OpticalMapSlot,OpticalTexture>>={};let bytes=0;
  if(Object.keys(m.maps??{}).some(key=>!opticalMapSlots.includes(key as OpticalMapSlot)))invalid('Invalid optical map slot');
  for(const key of opticalMapSlots){
    const t=m.maps?.[key];if(!t)continue;
    if(!Number.isSafeInteger(t.width)||!Number.isSafeInteger(t.height)||t.width<1||t.height<1||!Number.isSafeInteger(t.width*t.height*4)||!(t.rgba instanceof Uint8Array)||t.rgba.length!==t.width*t.height*4||!Number.isInteger(t.channel)||t.channel<0||t.channel>3||t.transform.length!==6||!t.transform.every(Number.isFinite)||![t.wrapS,t.wrapT].every(w=>['clamp','repeat','mirror'].includes(w))||![t.flipY,t.srgb,t.linear].every(v=>typeof v==='boolean'))invalid('Invalid optical texture');
    bytes+=t.rgba.byteLength;if(bytes>bakeWorkLimits.snapshotBytes)invalid('Optical texture byte budget exceeded');
    maps[key as OpticalMapSlot]={...t,transform:[...t.transform],rgba:t.rgba.slice()};
  }
  return {color:[...m.color],roughness:m.roughness,metalness:m.metalness,emissive:[...(m.emissive??[0,0,0])],opacity:m.opacity??1,...(Object.keys(maps).length?{maps}:{}),...(m.vertexColors?{vertexColors:true}:{}),...(m.alphaTest?{alphaTest:m.alphaTest}:{}),...(m.roughnessMinimum?{roughnessMinimum:m.roughnessMinimum}:{}),...(maps.normal?{normalScale:[...(m.normalScale??[1,1])] as [number,number],normalSpace:m.normalSpace??'tangent'}:{})};
}
export function equalOpticalMaterial(a:MaterialDescriptor,b:MaterialDescriptor):boolean {
  if(a.roughnessMinimum!==b.roughnessMinimum||a.normalSpace!==b.normalSpace||JSON.stringify(a.normalScale)!==JSON.stringify(b.normalScale)||a.roughness!==b.roughness||a.metalness!==b.metalness||a.opacity!==b.opacity||a.vertexColors!==b.vertexColors||a.alphaTest!==b.alphaTest||a.color.some((v,i)=>v!==b.color[i])||a.emissive?.some((v,i)=>v!==b.emissive?.[i]))return false;
  return opticalMapSlots.every(slot=>{const x=a.maps?.[slot],y=b.maps?.[slot];if(!x||!y)return x===y;return x.width===y.width&&x.height===y.height&&x.channel===y.channel&&x.wrapS===y.wrapS&&x.wrapT===y.wrapT&&x.flipY===y.flipY&&x.srgb===y.srgb&&x.linear===y.linear&&x.transform.every((v,i)=>v===y.transform[i])&&x.rgba.length===y.rgba.length&&x.rgba.every((v,i)=>v===y.rgba[i]);});
}
function wrappedIndex(n:number,size:number,wrap:Wrap):number {
  if(wrap==='clamp')return Math.max(0,Math.min(size-1,n));
  if(wrap==='repeat')return (n%size+size)%size;
  const index=(n%(size*2)+size*2)%(size*2);return index<size?index:size*2-1-index;
}
const srgbToLinear=Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
function component(t:OpticalTexture,x:number,y:number,c:number):number {
  x=wrappedIndex(x,t.width,t.wrapS);y=wrappedIndex(y,t.height,t.wrapT);if(t.flipY)y=t.height-1-y;
  const byte=t.rgba[(y*t.width+x)*4+c]!;return t.srgb&&c!==3?srgbToLinear[byte]!:byte/255;
}
function sampleTexture(t:OpticalTexture,u:number,v:number):readonly number[] {
  const m=t.transform,x=(m[0]!*u+m[2]!*v+m[4]!)*t.width,y=(m[1]!*u+m[3]!*v+m[5]!)*t.height;
  if(!t.linear)return [0,1,2,3].map(c=>component(t,Math.floor(x),Math.floor(y),c));
  const px=x-.5,py=y-.5,i=Math.floor(px),j=Math.floor(py),s=px-i,q=py-j;
  return [0,1,2,3].map(c=>(component(t,i,j,c)*(1-s)+component(t,i+1,j,c)*s)*(1-q)+(component(t,i,j+1,c)*(1-s)+component(t,i+1,j+1,c)*s)*q);
}
function interpolate(a:Float32Array,i:number,j:number,k:number,stride:number,component:number,b:Vec3):number {return a[i*stride+component]!*b[0]+a[j*stride+component]!*b[1]+a[k*stride+component]!*b[2];}
const scaled=(v:Vec3,k:number):Vec3=>[v[0]*k,v[1]*k,v[2]*k];
const plus=(a:Vec3,b:Vec3):Vec3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const normalized=(v:Vec3):Vec3|null=>{const length=Math.hypot(...v);return length>1e-12?scaled(v,1/length):null;};
function mappedNormal(m:MaterialDescriptor,g:GeometryData,t:number,b:Vec3,texel:readonly number[],map:OpticalTexture):Vec3|undefined{
  const a=vertex(g,t,0),ab=sub(vertex(g,t,1),a),ac=sub(vertex(g,t,2),a),face=normalized(cross(ab,ac));if(!face)return;
  const i=g.indices[t*3]!,j=g.indices[t*3+1]!,k=g.indices[t*3+2]!;
  const value:Vec3=[2*texel[0]!-1,2*texel[1]!-1,2*texel[2]!-1];
  if(m.normalSpace==='object')return normalized(value)??face;
  const attr=g.normals,n=attr?normalized([0,1,2].map(c=>interpolate(attr,i,j,k,3,c,b)) as unknown as Vec3)??face:face;
  let tangent:Vec3,hand=1;
  if(g.tangents){const attr=g.tangents;tangent=[0,1,2].map(c=>interpolate(attr,i,j,k,4,c,b)) as unknown as Vec3;hand=interpolate(attr,i,j,k,4,3,b)<0?-1:1;}
  else{
    const uv=g.uvs?.[map.channel];if(!uv)return n;const a=map.transform,du=(j:number,k:number)=>{const u=uv[j*2]!-uv[k*2]!,v=uv[j*2+1]!-uv[k*2+1]!;return [a[0]!*u+a[2]!*v,a[1]!*u+a[3]!*v] as const;};const u=du(j,i),v=du(k,i),det=u[0]*v[1]-u[1]*v[0];if(Math.abs(det)<1e-12)return n;
    tangent=scaled(sub(scaled(ab,v[1]),scaled(ac,u[1])),1/det);const bitangent=scaled(sub(scaled(ac,u[0]),scaled(ab,v[0])),1/det);hand=dot(cross(n,tangent),bitangent)<0?-1:1;
  }
  const unitT=normalized(sub(tangent,scaled(n,dot(tangent,n))));if(!unitT)return n;
  const bitangent=scaled(cross(n,unitT),hand),scale=m.normalScale??[1,1];return normalized(plus(plus(scaled(unitT,value[0]*scale[0]),scaled(bitangent,value[1]*scale[1])),scaled(n,value[2])))??n;
}
export function sampleOpticalMaterial(m:MaterialDescriptor,g:GeometryData,triangle:number,b:Vec3):OpticalSample {
  const i=g.indices[triangle*3]!,j=g.indices[triangle*3+1]!,k=g.indices[triangle*3+2]!;
  const color:[number,number,number]=[...m.color],emissive:[number,number,number]=[...(m.emissive??[0,0,0])];let opacity=m.opacity??1,roughness=m.roughness,metalness=m.metalness,normal:Vec3|undefined;
  if(m.vertexColors&&!g.colors)invalid('Missing optical vertex colors');
  if(m.vertexColors&&g.colors){for(let c=0;c<3;c++)color[c]=color[c]!*interpolate(g.colors,i,j,k,4,c,b);opacity*=interpolate(g.colors,i,j,k,4,3,b);}
  for(const slot of opticalMapSlots){const t=m.maps?.[slot];if(!t)continue;const uv=g.uvs?.[t.channel];if(!uv)invalid('Missing optical texture UV channel');
    const texel=sampleTexture(t,interpolate(uv,i,j,k,2,0,b),interpolate(uv,i,j,k,2,1,b));
    if(slot==='albedo'){for(let c=0;c<3;c++)color[c]=color[c]!*texel[c]!;opacity*=texel[3]!;}
    else if(slot==='emission')for(let c=0;c<3;c++)emissive[c]=emissive[c]!*texel[c]!;
    else if(slot==='metalness')metalness*=texel[2]!;
    else if(slot==='roughness')roughness*=texel[1]!;
    else if(slot==='alpha')opacity*=texel[1]!;
    else if(slot==='normal')normal=mappedNormal(m,g,triangle,b,texel,t);
  }
  return {color,emissive,roughness:Math.max(m.roughnessMinimum??0,roughness),metalness,opacity,...(normal?{normal}:{})};
}
