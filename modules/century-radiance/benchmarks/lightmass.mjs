import { SceneRegistry, LightRegistry, RadianceWorkerClient, LightmassController, bakeSettings } from '../dist/index.js';
import { Worker } from 'node:worker_threads';
import os from 'node:os';
class NodeEndpoint extends EventTarget {
  constructor(){super();this.worker=new Worker(new URL('../dist/workers/RadianceNodeWorker.js',import.meta.url));this.worker.on('message',data=>this.dispatchEvent(new MessageEvent('message',{data})));this.worker.on('error',error=>{const e=new Event('error');Object.defineProperty(e,'message',{value:error.message});this.dispatchEvent(e);});}
  postMessage(message,transfer=[]){this.worker.postMessage(message,transfer);}
  terminate(){void this.worker.terminate();}
}
const scene=new SceneRegistry(),lights=new LightRegistry(),client=new RadianceWorkerClient(new NodeEndpoint()),controller=new LightmassController(scene,lights,(r,o)=>client.bakeLighting(r,o));
const plane=[-1,-1,0,1,-1,0,1,1,0,-1,1,0];scene.setGeometry('plane',{positions:plane,indices:[0,1,2,0,2,3]});scene.setGeometry('ceiling',{positions:plane,indices:[2,1,0,3,2,0]});
scene.setMaterial('white',{color:[.8,.8,.8],roughness:1,metalness:0});scene.setMaterial('red',{color:[.7,.1,.1],emissive:[.5,0,0],roughness:1,metalness:0});
const matrix=(z)=>[2,0,0,0,0,2,0,0,0,0,1,0,0,0,z,1];
for(const [id,z,geometryId,materialId] of [['floor',0,'plane','white'],['ceiling',1,'ceiling','red']])scene.setPrimitive({id,geometryId,materialId,mobility:'Static',transform:matrix(z)});
lights.set({id:'point',kind:'Point',mobility:'Stationary',color:[1,1,1],intensity:8,position:[0,0,.5],direction:[0,0,-1],range:8,innerAngle:.2,outerAngle:.5,enabled:true,castShadow:true,shadowExtent:8,shadowBias:0,shadowNormalBias:0,priority:1});
try {
 await controller.build(bakeSettings('Preview',{samples:16}));
 const records=[];for(const [quality,samples] of [['Preview',64],['Preview',256],['Medium',256],['High',256],['Production',256]]){
  const result=await controller.build(bakeSettings(quality,{samples}));const d=controller.diagnostics();
  records.push({quality,samples,raysPerSample:result.settings.rays,bounces:result.settings.bounces,...result.stats,snapshotMs:d.snapshotMs,snapshotBytes:d.snapshotBytes,workerWallMs:d.workerWallMs,publicationMs:d.publicationMs,totalMs:d.totalMs,resultEncodedBytes:d.result.encodedBytes});
 }
 console.log(JSON.stringify({environment:{node:process.version,platform:process.platform,cpu:os.cpus()[0]?.model},scope:'Real Node Worker, two planes (4 triangles), one stationary point source; one warmup, one measured build per case; wall times include cooperative yields, not GPU or target PC measurements',records},null,2));
}finally{controller.dispose();client.dispose();scene.dispose();lights.dispose();}
