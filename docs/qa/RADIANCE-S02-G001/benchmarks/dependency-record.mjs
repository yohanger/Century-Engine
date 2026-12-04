// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Mide registros ópticos equivalentes antes y después.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {performance} from 'node:perf_hooks';
const [before,after,three]=process.argv.slice(2);
const T=await import(pathToFileURL(resolve(three,'build/three.module.js')));
const apis=await Promise.all([before,after].map(x=>import(pathToFileURL(resolve(x)))));
const make=()=>{const m=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x997755}));return m};
const a=make(),b=make(),samples=[[],[]],n=10000;
for(let j=-2;j<7;j++)for(const k of (j%2===0?[0,1]:[1,0])){const f=apis[k].captureDependencyRecord;const t=performance.now();let size=0;for(let i=0;i<n;i++)size+=JSON.stringify(f(a,true,null,'surface:stable')).length;const ms=performance.now()-t;if(j>=0)samples[k].push({ms,size})}
const summarize=(k)=>({samples:samples[k],medianMs:samples[k].map(x=>x.ms).sort((a,b)=>a-b)[3],stable:JSON.stringify(apis[k].captureDependencyRecord(a,true,null,'surface:stable'))===JSON.stringify(apis[k].captureDependencyRecord(b,true,null,'surface:stable'))});
console.log(JSON.stringify({node:process.version,platform:process.platform,iterations:n,measurement:'record creation + serialization, same native Three, 2 warmups, 7 alternating samples; not frame time',before:summarize(0),after:summarize(1)},null,2));
a.geometry.dispose();a.material.dispose();b.geometry.dispose();b.material.dispose();
