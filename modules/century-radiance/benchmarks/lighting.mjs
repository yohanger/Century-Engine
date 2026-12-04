import { LightRegistry, SceneRegistry, ShadowManager } from '../dist/index.js';
import os from 'node:os';
const scene=new SceneRegistry(),lights=new LightRegistry(),shadows=new ShadowManager(lights,scene);
const matrix=(x,y,z=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
scene.setGeometry('g',{positions:[-.5,-.5,0,.5,-.5,0,0,.5,0]});scene.setMaterial('m',{color:[1,1,1],roughness:.5,metalness:0});
for(let i=0;i<10000;i++)scene.setPrimitive({id:String(i),geometryId:'g',materialId:'m',transform:matrix(i%100*3,Math.floor(i/100)*3),mobility:'Movable'});
for(let i=0;i<64;i++)lights.set({id:`l${i}`,kind:'Spot',mobility:'Movable',position:[i%8*36,Math.floor(i/8)*36,2],direction:[0,0,-1],color:[1,1,1],intensity:20,range:8,innerAngle:.2,outerAngle:.5,enabled:true,castShadow:true,shadowExtent:8,shadowBias:0,shadowNormalBias:0,priority:64-i});
shadows.setBudget({resolution:512,maxLights:64,maxFaces:64,maxTexels:64*512**2});
function submit(){const p=shadows.plan();for(const e of p)if(e.needsUpdate)shadows.acknowledge(e.id,e.token);return p.filter(e=>e.needsUpdate).length;}
submit();const results=[];for(const mode of ['stable','moving-near','moving-far']){
  const values=[],counts=[];for(let i=0;i<300;i++){if(mode!=='stable')scene.updateTransform(mode==='moving-near'?'0':'9999',mode==='moving-near'?matrix(0,0,i%2*.05):matrix(297,297,i%2*.05));const t=performance.now();counts.push(submit());values.push(performance.now()-t);}
  const sorted=[...values].sort((a,b)=>a-b);results.push({mode,samples:values.length,p50Ms:sorted[Math.ceil(sorted.length*.5)-1],p95Ms:sorted[Math.ceil(sorted.length*.95)-1],plannedUpdates:counts.reduce((a,b)=>a+b,0)});
}
console.log(JSON.stringify({scope:'CPU planning and acknowledgement only; synthetic 10000 primitives / 64 spot lights; acknowledgement simulated, no GPU rendering',environment:{node:process.version,platform:process.platform,cpu:os.cpus()[0]?.model},results},null,2));
