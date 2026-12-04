import type { SceneRegistry } from '../scene/SceneRegistry.js';
import { transportLightDescriptor, type LightRegistry } from '../lighting/LightRegistry.js';
async function digest(data:ArrayBuffer):Promise<string>{return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('');}
export async function staticLightingFingerprint(scene:SceneRegistry,lights:LightRegistry):Promise<string>{
  const snap=scene.createStaticSnapshot();
  const geometries=await Promise.all(snap.geometries.map(async g=>({id:g.id,geometry:await digest(g.geometry),...(g.uvs?{uvs:await Promise.all(g.uvs.map(uv=>uv?digest(uv.buffer as ArrayBuffer):null))}:{}),...(g.colors?{colors:await digest(g.colors.buffer as ArrayBuffer)}:{}),...(g.normals?{normals:await digest(g.normals.buffer as ArrayBuffer)}:{}),...(g.tangents?{tangents:await digest(g.tangents.buffer as ArrayBuffer)}:{})})));
  const materials=await Promise.all(snap.materials.map(async m=>{const {maps,...base}=m.descriptor;return {id:m.id,descriptor:{...base,...(maps?{maps:Object.fromEntries(await Promise.all(Object.entries(maps).map(async ([slot,t])=>{const {rgba,...metadata}=t;return [slot,{...metadata,sha256:await digest(rgba.buffer as ArrayBuffer)}];})))}:{})}};}));
  const byId=<T extends {id:string}>(v:T[])=>v.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const sky=lights.getBakedSky();
  const descriptor={...(sky?{sky}:{}),geometries:byId(geometries),materials:byId(materials),primitives:byId([...snap.primitives]),lights:byId(lights.list().filter(l=>l.mobility!=='Movable').map(transportLightDescriptor))};
  return digest(new TextEncoder().encode(JSON.stringify(descriptor)).buffer as ArrayBuffer);
}
