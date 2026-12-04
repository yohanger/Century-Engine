import { SceneRegistry } from '../dist/index.js';
import { performance } from 'node:perf_hooks';
import os from 'node:os';
const mat={color:[1,1,1],roughness:.5,metalness:0};
const matrix=(x,y,z=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
const primitive=(id,x,y)=>({id,geometryId:'g',materialId:'m',transform:matrix(x,y),mobility:'Movable'});
const quantile=(values,f)=>[...values].sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*f))];
const summarize=values=>({samples:values.length,p50Ms:quantile(values,.5),p95Ms:quantile(values,.95)});
function instanceCase(n){
  const scene=new SceneRegistry();scene.setGeometry('g',{positions:[-.4,-.4,0,.4,-.4,0,0,.4,0]});scene.setMaterial('m',mat);
  const side=Math.ceil(Math.sqrt(n));let start=performance.now();for(let i=0;i<n;i++)scene.setPrimitive(primitive(String(i),i%side*2,Math.floor(i/side)*2));const registerMs=performance.now()-start;
  start=performance.now();const initial=scene.diagnostics();const tlasWallMs=performance.now()-start;
  const refits=[],rays=[];for(let i=0;i<300;i++){const idx=(i*73)%n,x=idx%side*2,y=Math.floor(idx/side)*2;const t=performance.now();scene.updateTransform(String(idx),matrix(x,y,.1+i*.001));refits.push(performance.now()-t);const r=performance.now();const hit=scene.raycast([x,y,5],[0,0,-1]);rays.push(performance.now()-r);if(hit?.primitiveId!==String(idx))throw new Error('Ray correctness failure');}
  const final=scene.diagnostics();scene.dispose();return {instances:n,trianglesUnique:initial.uniqueTriangles,tlasNodes:initial.tlasNodes,registerMs,tlasWallMs,refit:summarize(refits),ray:summarize(rays),refits:final.refits,refitNodes:final.refitNodes,buildsBefore:{blas:initial.blasBuilds,tlas:initial.tlasBuilds},buildsAfter:{blas:final.blasBuilds,tlas:final.tlasBuilds}};
}
function geometryCase(n){const positions=new Float64Array(n*9);for(let i=0;i<n;i++)positions.set([i*2,0,0,i*2+1,0,0,i*2,1,0],i*9);const scene=new SceneRegistry();const t=performance.now();scene.setGeometry('g',{positions});const ms=performance.now()-t;scene.setMaterial('m',mat);scene.setPrimitive(primitive('mesh',0,0));const rays=[];for(let i=0;i<300;i++){const idx=(i*73)%n,start=performance.now();const hit=scene.raycast([idx*2+.2,.2,5],[0,0,-1]);rays.push(performance.now()-start);if(hit?.triangle!==idx)throw new Error('Triangle correctness failure');}const d=scene.diagnostics();scene.dispose();return{triangles:n,blasNodes:d.blasNodes,buildMs:ms,ray:summarize(rays)};}
// Warm up the JIT using the same operations as the measured cases.
instanceCase(100);geometryCase(1000);
console.log(JSON.stringify({environment:{node:process.version,platform:process.platform,cpu:os.cpus()[0]?.model},scope:'CPU only, synthetic disjoint triangles/instances; no GPU or target hardware claim',instances:[100,1000,10000].map(instanceCase),geometry:[1000,10000,100000].map(geometryCase)},null,2));
