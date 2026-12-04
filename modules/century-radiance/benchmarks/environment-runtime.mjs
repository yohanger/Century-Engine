import { performance } from 'node:perf_hooks';
import { cpus } from 'node:os';
import { RevisionWork, reflectionCandidates, captureAxes } from '../dist/index.js';
const records=[];
for(const count of [8,128,1024,4096])for(const captureCount of [1,4]){
  const captures=Array.from({length:captureCount},(_,i)=>({id:'c'+i,shape:i%2?'Box':'Sphere',center:[i*4,0,0],...(i%2?{halfExtent:[5,4,5],rotation:[0,.3,0]}:{radius:6}),priority:i%2,blend:1}));
  const meshes=Array.from({length:count},(_,i)=>{const x=(i%64)/4;return {bounds:[x,0,0,x+.5,1,1],material:i%Math.min(count,64)};});let queries=0,checksum=0;
  const update=()=>{for(const m of meshes){const list=reflectionCandidates(captures,m.bounds);queries++;for(const c of list)checksum+=captureAxes(c)[0][0]+m.material;}};
  for(let i=0;i<4;i++)update();queries=0;const frames=120,start=performance.now();for(let i=0;i<frames;i++)update();const unconditionalMs=performance.now()-start,unconditionalQueries=queries;
  queries=0;const gate=new RevisionWork();let revision=0;const read=()=>[revision,count,captureCount];const cold=performance.now();gate.run(read,update);const coldMs=performance.now()-cold;const steady=performance.now();for(let i=0;i<frames;i++)gate.run(read,update);const stableMs=performance.now()-steady,stableQueries=queries-count;
  const changed=performance.now();revision++;gate.run(read,update);const changedMs=performance.now()-changed;
  records.push({meshes:count,distinctMaterialIds:Math.min(count,64),captures:captureCount,frames,unconditionalMs,unconditionalQueries,coldMs,stableMs,stableQueries,changedMs,revisionWork:gate.diagnostics(),checksum});
}
console.log(JSON.stringify({scope:'Synthetic CPU candidate selection and capture-axis evaluation only; no Three.js material work, renderer, GPU, real level, or iGPU claim. Unconditional selection is a comparison workload, not measured CORR-002.',node:process.version,cpu:cpus()[0]?.model,records},null,2));
