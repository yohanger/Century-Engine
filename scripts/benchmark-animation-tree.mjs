// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Mide la mezcla de dos clips en múltiples esqueletos independientes.
import { performance } from 'node:perf_hooks'
import { AnimationClip, Group, Bone, VectorKeyframeTrack } from 'three'
import { BlendTreePlayer } from '../engine/runtime/anim/blend-tree-player.js'
import { newBlendNode,newBlendTree } from '../engine/runtime/anim/blend-tree.js'
const resource=newBlendTree();for(const [id,clip] of [['a','Idle'],['b','Walk']])resource.nodes.push({...newBlendNode('animation',resource.nodes),id,clip});resource.nodes.push({...newBlendNode('blendSpace1D',resource.nodes),id:'mix',inputs:['a','b']});resource.nodes[0].inputs[0]='mix';
const clips=[0,4].map((x,i)=>new AnimationClip(i?'Walk':'Idle',1,Array.from({length:32},(_,j)=>new VectorKeyframeTrack('Bone'+j+'.position',[0,1],[0,0,0,x,0,0]))));
const results=[];
for(const count of [1,16,64,128]){global.gc?.();const before=process.memoryUsage();const start=performance.now();const players=Array.from({length:count},()=>{const root=new Group();for(let j=0;j<32;j++){const b=new Bone();b.name='Bone'+j;root.add(b)}return new BlendTreePlayer(root,clips,resource,{mix:.5})});const initMs=performance.now()-start;for(let f=0;f<90;f++)for(const p of players)p.tick(1/60);const samples=[];for(let f=0;f<240;f++){const start=performance.now();for(const p of players){p.setValue('mix',(f%60)/60);p.tick(1/60)}samples.push(performance.now()-start)}global.gc?.();const live=process.memoryUsage();const t=performance.now();for(const p of players)p.dispose();const disposeMs=performance.now()-t;global.gc?.();const after=process.memoryUsage();samples.sort((a,b)=>a-b);results.push({instances:count,bonesPerInstance:32,frames:240,initMs,medianFrameMs:samples[120],p95FrameMs:samples[228],disposeMs,heapLiveDelta:live.heapUsed-before.heapUsed,heapAfterDelta:after.heapUsed-before.heapUsed,rssLiveDelta:live.rss-before.rss})}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,results},null,2))
