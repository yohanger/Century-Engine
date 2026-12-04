// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Mide creación de motor de tipos y consulta de miembros con declaraciones comparables.
import {performance} from 'node:perf_hooks';import {readFileSync} from 'node:fs';import {pathToFileURL} from 'node:url';
const root=process.argv[2],{createTypeEngine}=await import(pathToFileURL(root+'/src/core/editor/types.js'));
const dts=readFileSync(root+'/src/core/events/game-api.d.ts','utf8');let out=[];
function median(a){return a.sort((a,b)=>a-b)[Math.floor(a.length/2)]}
for (const n of [100,500,1000]){
 const extra=`\ndeclare namespace LF { interface Game { node(name: ${Array.from({length:n},(_,i)=>JSON.stringify('/N'+i)).join(' | ')}): LightNodeHandle | undefined } }\n`;
 const full=dts+extra, timings=[],calls=[],heaps=[];const code=`const lamp=game.node('/N${n-1}');\nlamp.`;
 for(let i=0;i<10;i++){
  global.gc();const mem=process.memoryUsage().heapUsed;const start=performance.now();let e=createTypeEngine(full);const creation=performance.now()-start;const callStart=performance.now();let result;
  for(let j=0;j<20;j++)result=e.membersAfter('lamp',e.contextAt(code,code.length,{game:'Game'}));
  const call=(performance.now()-callStart)/20; if(!result?.list?.length)throw Error('No hay miembros');global.gc();const heap=process.memoryUsage().heapUsed-mem;
  if(i>=3){timings.push(creation);calls.push(call);heaps.push(heap)}
  e=null;
 }
 out.push({n,bytes:Buffer.byteLength(full),createMs:median(timings),memberMs:median(calls),retainedHeapBytes:median(heaps)});
}
console.log(JSON.stringify({root,node:process.version,warmups:3,samples:7,queriesPerSample:20,results:out},null,2));
