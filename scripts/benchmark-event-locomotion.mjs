// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Mide avance de rutas y evaluación de poses de Events en instancias equivalentes.
import { Group, Bone, AnimationClip, VectorKeyframeTrack } from 'three'
import { routeMethods } from '../engine/runtime/events/play-route.js'
import { dialogMethods } from '../engine/runtime/events/play-dialog.js'
import { animMethods } from '../engine/runtime/events/play-anim.js'
import { newBlendTree, newBlendNode } from '../engine/runtime/anim/blend-tree.js'
const graph=newBlendTree()
graph.nodes.push({...newBlendNode('animation',graph.nodes),id:'a',name:'A',clip:'A'},{...newBlendNode('animation',graph.nodes),id:'b',name:'B',clip:'B'},{...newBlendNode('blendSpace1D',graph.nodes),id:'mix',name:'Locomotion',inputs:['a','b'],points:[0,6.5]});graph.nodes[0].inputs[0]='mix';graph.nodes.find(n=>n.id==='mix').motionBinding={source:'speed',scale:1}
const clip=(name,value)=>new AnimationClip(name,1,[new VectorKeyframeTrack('Hips.position',[0,1],[value,0,0,value,0,0])])
function host(count) {
 const h={...routeMethods,...dialogMethods,...animMethods,on:true,_referenceSession:1,actors:new Map(),timers:[],frameWait:[],tweens:[],events:[],project:{objects:[]},ed:{nodes:new Map(),modelClips:new Map([['model',[clip('A',0),clip('B',4)]]])},_find(id){return this.project.objects.find(o=>o.id===id)},_nodeEnabled(){return true},rt:{log(message){throw Error(message)}},_raycast(){return null}}
 h._animInit()
 for(let i=0;i<count;i++) {
  const id=`e${i}`,node=new Group(),obj={id,name:id,type:'event'},gfx=new Group(),model={id:'model',type:'model',modelId:'model',name:'Model'},tree={id:'tree',type:'animationtree',name:'Tree',parentId:'model',props:{treeRoot:graph,modelPath:'..',parameters:{mix:2},playing:true}},root=new Group(),bone=new Bone(),n=new Group();bone.name='Hips';root.add(bone);n.userData.modelRoot=root;gfx.add(n);n.add(root);node.add(gfx)
  const inst={id,obj,node,gfx,pageIdx:0,props:{pages:[{graphic:{kind:'prefab'},options:{through:true}}]}}
  h.events.push(inst);h.project.objects.push(obj);h.ed.nodes.set(id,node)
  const entry=h._registerAnimationTree(id+':tree',tree,[model,tree],new Map([['model',n]]),gfx,inst);h._graphicTrees.set(gfx,[entry.id]);
  void h.routeRun({target:'this',eventId:id,route:{list:[{c:'forward',p:{dist:100}}],skip:true}})
 }
 return h
}
const result=[]
for(const count of [1,16,64,128]) {
 const h=host(count),dt=1/60, times=[]
 for(let i=0;i<300;i++){const t=performance.now();h._timers(dt);h._animTick(dt);if(i>=60)times.push(performance.now()-t)}
 times.sort((a,b)=>a-b);global.gc?.();result.push({instances:count,medianMs:times[120],p95Ms:times[228],heapBytes:process.memoryUsage().heapUsed,rssBytes:process.memoryUsage().rss,firstPosition:h.events[0].node.position.toArray()});h._animReset();h.tweens=[]
}
console.log(JSON.stringify({node:process.version,platform:process.platform,steps:300,warmup:60,dt:1/60,results:result},null,2))
