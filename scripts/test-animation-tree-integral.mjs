// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Comprueba poses reales de huesos y operaciones del grafo de animación.
import test from 'node:test'
import assert from 'node:assert/strict'
import { AnimationClip, Bone, Group, VectorKeyframeTrack } from 'three'
import { BLEND_NODES,newBlendTree,newBlendNode,normalizeBlendTree,blendSpace2DWeights } from '../engine/runtime/anim/blend-tree.js'
import { BlendTreePlayer } from '../engine/runtime/anim/blend-tree-player.js'
function graph(kind,config={}) {
 const g=newBlendTree(), m={...newBlendNode(kind,g.nodes),id:'mix',...config}
 m.inputs=m.inputs.map((_,i)=>'clip'+i)
 for(const [i,id] of m.inputs.entries()) g.nodes.push({...newBlendNode('animation',g.nodes),id,clip:'C'+i,loop:false})
 g.nodes.push(m);g.nodes[0].inputs[0]='mix';return g
}
function rig(g,values,parameter,fn) {
 const root=new Group(), bone=new Bone();bone.name='Hips';root.add(bone)
 const clips=values.map((v,i)=>new AnimationClip('C'+i,1,[new VectorKeyframeTrack('Hips.position',[0,1],[v[0],0,0,v[1],0,0])]))
 const p=new BlendTreePlayer(root,clips,g,{mix:parameter})
 try{fn(p,bone)}finally{p.dispose()}
 assert.equal(bone.position.x,0,'pose restaurada al liberar')
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
test('Catálogo de 14 operadores y validación de triángulos',()=>{assert.equal(Object.keys(BLEND_NODES).length,14);assert.throws(()=>normalizeBlendTree(graph('blendSpace2D',{triangles:[[0,0,1]]})),/degenerado/)})
test('Blend3 produce poses interpoladas a ambos lados',()=>rig(graph('blend3'),[[0,0],[4,4],[8,8]],-.5,(p,b)=>{p.tick(.1);near(b.position.x,2);p.setValue('mix',.5);p.tick(.1);near(b.position.x,6)}))
test('BlendSpace2D mezcla tres huesos y proyecta al borde exterior',()=>rig(graph('blendSpace2D'),[[0,0],[4,4],[8,8]],[.25,.25],(p,b)=>{p.tick(.1);near(b.position.x,3);p.setValue('mix',[2,2]);p.tick(.1);near(b.position.x,6);assert.equal(p.setValue('mix',2),false);assert.deepEqual(blendSpace2DWeights([[0,0],[1,0],[0,1]],[[0,1,2]],[.1,.9],true),[[2,1]])}))
test('TimeScale respeta continuidad y TimeSeek consume la solicitud',()=>{rig(graph('timeScale'),[[0,4]],2,(p,b)=>{p.tick(.25);near(b.position.x,2);p.setValue('mix',0);p.tick(.25);near(b.position.x,2)});rig(graph('timeSeek'),[[0,4]],.75,(p,b)=>{p.tick(0);near(b.position.x,3);assert.equal(p.getValue('mix'),-1);p.tick(.1);near(b.position.x,3.4)})})
test('Transition cambia estados con fundido continuo',()=>rig(graph('transition',{fade:1}),[[0,0],[4,4]],undefined,(p,b)=>{p.tick(.1);assert.equal(p.state('mix'),'State1');assert.ok(p.travel('mix','State2'));p.tick(.25);near(b.position.x,1);p.tick(.25);near(b.position.x,2);p.tick(.5);near(b.position.x,4)}))
test('StateMachine exige arista válida y respeta final de clip',()=>{const g=graph('stateMachine',{fade:0});const m=g.nodes.at(-1);m.transitions=[{from:m.states[0].id,to:m.states[1].id,mode:'atEnd',fade:0}];rig(g,[[0,2],[4,4]],undefined,(p,b)=>{p.tick(.25);assert.ok(p.travel('mix','State2'));p.tick(.25);assert.equal(p.state('mix'),'State1');near(b.position.x,1);p.tick(.5);assert.equal(p.state('mix'),'State2');near(b.position.x,4);assert.equal(p.travel('mix','State1'),false)})})
for(const [kind,values,parameter,expected] of [['add2',[[2,2],[0,4]],.5,3],['sub2',[[2,2],[0,4]],.5,1],['add3',[[0,4],[2,2],[0,8]],-.5,3],['add3',[[0,4],[2,2],[0,8]],.5,4]])test(`${kind} aplica delta real ${parameter}`,()=>rig(graph(kind),values,parameter,(p,b)=>{p.tick(.5);near(b.position.x,expected)}))
test('OneShot se puede abortar y mantiene la animación base',()=>rig(graph('oneShot',{fadeIn:0,fadeOut:0}),[[2,2],[4,4]],undefined,(p,b)=>{p.tick(.1);near(b.position.x,2);assert.ok(p.fire('mix'));p.tick(.2);near(b.position.x,4);assert.ok(p.abort('mix'));p.tick(.1);near(b.position.x,2)}))

test('Triangulación automática conserva IDs, puntos y pesos en el grafo',()=>{
 const g=graph('blendSpace2D',{autoTriangles:true,points:[[0,0],[1,0],[0,1]],triangles:[]});
 const m=normalizeBlendTree(g).nodes.at(-1);assert.deepEqual(m.points,[[0,0],[1,0],[0,1]]);assert.equal(m.id,'mix');assert.equal(m.triangles.length,1);assert.equal(m.autoTriangles,true);
 rig(g,[[0,0],[4,4],[8,8]],[.25,.25],(p,b)=>{p.tick(.1);near(b.position.x,3)})
})
test('Triangulación automática de cuadrado con punto interior y colineales',()=>{
 const g=graph('blendSpace2D',{autoTriangles:true});const n=g.nodes.at(-1);n.points=[[0,0],[2,0],[2,2],[0,2],[1,1]];n.inputs=[null,null,null,null,null];
 const result=normalizeBlendTree(g).nodes.at(-1);assert.equal(result.triangles.length,4);assert.deepEqual(new Set(result.triangles.flat()),new Set([0,1,2,3,4]));assert.deepEqual(result.triangles,normalizeBlendTree(g).nodes.at(-1).triangles);
 const w=blendSpace2DWeights(result.points,result.triangles,[1,1]);near(w.find(([i])=>i===4)[1],1);near(w.reduce((a,[,v])=>a+v,0),1);
 assert.deepEqual(blendSpace2DWeights([[0,0],[1,0],[2,0]],[],[1.5,1]),[[1,.5],[2,.5]])
})
test('StateMachine recorre transiciones intermedias respetando fundidos',()=>{
 const g=graph('stateMachine');const n=g.nodes.at(-1);n.states.push({id:'third',name:'State3'});n.inputs.push('clip2');g.nodes.splice(-1,0,{...newBlendNode('animation',g.nodes),id:'clip2',clip:'C2',loop:false});n.transitions=[{from:n.states[0].id,to:n.states[1].id,fade:.2},{from:n.states[1].id,to:'third',fade:.2}];
 rig(g,[[0,0],[4,4],[8,8]],undefined,(p,b)=>{p.tick(.1);assert.equal(p.travel('mix','State3'),true);assert.equal(p.state('mix'),'State2');p.tick(.1);near(b.position.x,2);p.tick(.1);near(b.position.x,4);p.tick(.1);assert.equal(p.state('mix'),'State3');near(b.position.x,6);p.tick(.1);near(b.position.x,8);assert.equal(p.travel('mix','State1'),false)})
})
