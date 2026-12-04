import { validateCube, validateCapture, type HDRCube, type ReflectionCapture } from './Environment.js';
import { invalid } from '../spatial/Math.js';
export interface RawCapture {readonly descriptor:ReflectionCapture;readonly cube:HDRCube;}
export async function sha256Text(text:string):Promise<string>{return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,'0')).join('');}
export async function encodeCaptures(fingerprint:string,captures:readonly RawCapture[]):Promise<string>{
  if(!/^[a-f0-9]{64}$/.test(fingerprint)||captures.length<1||captures.length>4||new Set(captures.map(c=>c.descriptor.id)).size!==captures.length)invalid('Invalid reflection capture archive');
  const payload={schema:'century-reflection-captures/v1',fingerprint,captures:captures.map(c=>({descriptor:validateCapture(c.descriptor),cube:validateCube(c.cube)}))};return JSON.stringify({payload,checksum:await sha256Text(JSON.stringify(payload))});
}
export async function decodeCaptures(text:string,fingerprint:string,descriptors:readonly ReflectionCapture[],resolution:number):Promise<RawCapture[]>{
  if(text.length>16*1024*1024||!/^[a-f0-9]{64}$/.test(fingerprint))invalid('Reflection archive budget or fingerprint invalid');
  const parsed=JSON.parse(text) as {payload:{schema:string;fingerprint:string;captures:RawCapture[]};checksum:string},payload=parsed.payload;
  if(payload?.schema!=='century-reflection-captures/v1'||!Array.isArray(payload.captures)||payload.captures.length<1||payload.captures.length>4||payload.fingerprint!==fingerprint||parsed.checksum!==await sha256Text(JSON.stringify(payload)))invalid('Reflection capture integrity or dependency mismatch');
  if(descriptors.length!==payload.captures.length||new Set(payload.captures.map(c=>c.descriptor.id)).size!==descriptors.length)invalid('Reflection capture identities differ');
  return payload.captures.map(c=>{const descriptor=descriptors.find(d=>d.id===c.descriptor.id);if(!descriptor||JSON.stringify(descriptor)!==JSON.stringify(c.descriptor)||c.cube.size!==resolution)invalid('Reflection descriptor mismatch');return {descriptor:validateCapture(descriptor),cube:validateCube(c.cube)};});
}
