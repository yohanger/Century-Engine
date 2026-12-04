// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verifica vínculos de movimiento de Events con rutas y mezcla de poses productivas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { NavGrid } from '../engine/runtime/nav/grid.js'
import { NavWorld } from '../engine/runtime/nav/world.js'
import { Group, Bone, AnimationClip, VectorKeyframeTrack } from 'three'
import { routeMethods } from '../engine/runtime/events/play-route.js'
import { dialogMethods } from '../engine/runtime/events/play-dialog.js'
import { animMethods } from '../engine/runtime/events/play-anim.js'
import { nodesMethods } from '../engine/runtime/events/play-nodes.js'
import { newBlendTree, newBlendNode } from '../engine/runtime/anim/blend-tree.js'
import { motionGraphTargets, normalizeMotionBinding, graphicAnimationTrees } from '../engine/runtime/events/graphic-motion.js'
import { newPage, normalizeEvent } from '../engine/runtime/events/model.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
const clip=(name,value)=>new AnimationClip(name,1,[new VectorKeyframeTrack('Hips.position',[0,1],[value,0,0,value,0,0])])
function graph(kind='blendSpace1D') {
 const g=newBlendTree(), n={...newBlendNode(kind,g.nodes),id:'mix',name:'Locomotion'}
 if(kind==='blendSpace1D') n.points=[0,6.5]
 if(kind==='blendSpace2D') {n.points=[[0,0],[1,0],[0,1]];n.triangles=[[0,1,2]]}
 if(kind==='oneShot') Object.assign(n,{fadeIn:0,fadeOut:0})
 n.inputs=n.inputs.map((_,i)=>'clip'+i)
 for(const [i,id] of n.inputs.entries())g.nodes.push({...newBlendNode('animation',g.nodes),id,name:'C'+i,clip:'C'+i})
 g.nodes.push(n);g.nodes[0].inputs[0]=n.id;return g
}
const binding=(source='speed',target='mix',tree='tree',kind='parameter',extra={})=>({tree,source,target,kind,scale:1,...extra})
function fixture(configs=[{id:'e1',bindings:[binding()]}]) {
 const variables=new Map(), errors=[]
 const h={...routeMethods,...dialogMethods,...animMethods,on:true,_referenceSession:1,actors:new Map(),timers:[],frameWait:[],tweens:[],events:[],project:{objects:[]},ed:{nodes:new Map(),modelClips:new Map([['model',[clip('C0',0),clip('C1',4),clip('C2',8)]]])},game:{getVar:i=>variables.get(i)??0},_find(id){return this.project.objects.find(o=>o.id===id)},_nodeEnabled(){return true},rt:{log(message){errors.push(message)}},_raycast(){return null}}
 h._teleport=nodesMethods._teleport;h._nodeMove=nodesMethods._nodeMove;h._animInit()
 const results=[]
 for(const c of configs){
  const id=c.id,node=new Group(),obj={id,name:id,type:'event'},gfx=new Group(),model={id:'model',type:'model',modelId:'model',name:'Model'},tree={id:'tree',type:'animationtree',name:'Tree',parentId:'model',props:{treeRoot:c.graph||graph(c.kind),modelPath:'..',parameters:{},playing:true}},root=new Group(),bone=new Bone(),n=new Group();bone.name='Hips';root.add(bone);n.userData.modelRoot=root;gfx.add(n);n.add(root);node.add(gfx)
  for (const b of c.bindings || []) {
    const declared = tree.props.treeRoot.parameters?.find(p => p.id === b.target)
    const target = declared || tree.props.treeRoot.nodes.find(n => n.id === b.target)
    assert.ok(target, 'La fuente de locomoción se autoriza en el recurso')
    target.motionBinding = { source:b.source, component:b.component || '', scale:b.scale ?? 1, min:b.min ?? null, max:b.max ?? null }
  }
  const pg=newPage();pg.graphic={kind:'prefab',...(c.legacyMotion ? {animationMotion:c.legacyMotion} : {})};pg.options.through=false
  const inst={id,obj,node,gfx,pageIdx:0,props:{pages:[pg]}}
  h.events.push(inst);h.project.objects.push(obj);h.ed.nodes.set(id,node)
  const entry=h._registerAnimationTree(id+':tree',tree,[model,tree],new Map([['model',n]]),gfx,inst);h._graphicTrees.set(gfx,[entry.id]);results.push({inst,entry,bone,tree,handle:h._animationTreeHandle(entry)})
 }
 const step=dt=>{h._timers(dt);h._animTick(dt)}
 const run=(id,list)=>h.routeRun({target:'this',eventId:id,route:{list,skip:true}})
 return {h,results,step,run,variables,errors}
}
test('Ruta real publica velocidad y pose; detenido vuelve al origen sin reiniciar el clip',async()=>{const {results:[{handle,bone,entry}],step,run}=fixture();step(.1);near(handle.getParameter('mix'),0);const p=run('e1',[['forward',1]]);step(.1);near(handle.getMotion().speed,2);near(bone.position.x,8/6.5);const action=entry.player.actions.get('clip1'),t=action.time;step(.1);assert.ok(action.time>t);step(.3);await p;step(.1);near(handle.getParameter('mix'),0);near(bone.position.x,0)})
test('Dos instancias con distintas velocidades y escalas preservan sus poses',async()=>{const {results:[a,b],h,step,run}=fixture([{id:'e1',bindings:[binding()]},{id:'e2',bindings:[binding('speed','mix','tree','parameter',{scale:.5})]}]);h._actorState(h._routeActor('this',null,'e1')).speed=1;h._actorState(h._routeActor('this',null,'e2')).speed=6;const p=run('e1',[['forward',1]]),q=run('e2',[['back',1]]);step(.1);near(a.handle.getMotion().speed,.7);near(b.handle.getMotion().speed,6.5);near(a.bone.position.x,4*.7/6.5);near(b.bone.position.x,2);near(b.handle.getMotion().localVelocity[1],-6.5);h.routeStop('this',null,'e1');h.routeStop('this',null,'e2');step(.1);await Promise.all([p,q]);near(a.handle.getMotion().speed,0)})
test('BlendSpace2D responde a lateral, adelante y diagonal mediante velocidad local',async()=>{const {results:[a],h,step,run}=fixture([{id:'e1',kind:'blendSpace2D',bindings:[binding('localDirection')]}]);const right=run('e1',[['right',1]]);step(.5);await right;near(a.handle.getParameter('mix')[0],1);near(a.bone.position.x,4);const forward=run('e1',[['forward',1]]);step(.5);await forward;near(a.handle.getParameter('mix')[1],1);near(a.bone.position.x,8);const diagonal=run('e1',[{c:'moveTo',p:{pos:[1,0,-1],rel:true}}]);step(.1);near(a.handle.getMotion().localDirection[0],Math.SQRT1_2);near(a.handle.getMotion().localDirection[1],Math.SQRT1_2);near(a.bone.position.x,6);h.routeStop('this',null,'e1');step(.1);await diagonal})
test('Retroceso y giro firmado; teletransporte no genera velocidad ni giro',async()=>{const {results:[a],h,step,run}=fixture();const turn=run('e1',[['turnBy',90]]);step(.06);near(a.handle.getMotion().angularVelocity,Math.PI/.24);near(a.handle.getMotion().speed,0);step(.06);await turn;const back=run('e1',[['back',1]]);step(.5);await back;near(a.handle.getMotion().localVelocity[1],-2);h._teleport({target:'e1',mode:'pos',pos:[100,20,100],yaw:0});step(.1);near(a.handle.getMotion().speed,0);near(a.handle.getMotion().angularVelocity,0)})
test('Una ruta bloqueada no publica intención de movimiento como velocidad',async()=>{const {results:[a],h,step,run}=fixture();h._raycast=()=>({node:{id:'wall'}});await run('e1',[['forward',1]]);step(.1);near(a.handle.getMotion().speed,0);near(a.bone.position.x,0);assert.deepEqual(a.inst.node.position.toArray(),[0,0,0])})
test('Inicio y fin de salto de ruta activan OneShot una vez; no confundir con contacto físico',async()=>{const {results:[a],step,run}=fixture([{id:'e1',kind:'oneShot',bindings:[binding('jumpStarted','mix','tree','oneShot')]}]);const p=run('e1',[{c:'jump',p:{height:1,seconds:.5}}]);step(.1);assert.equal(a.handle.getMotion().jumpStarted,1);assert.equal(a.handle.getMotion().jumping,1);assert.ok(a.handle.getMotion().verticalVelocity>0);near(a.bone.position.x,4);const shot=a.entry.player.shots.get('mix');step(.1);assert.equal(a.entry.player.shots.get('mix'),shot);assert.equal(a.handle.getMotion().jumpStarted,0);step(.3);await p;assert.equal(a.handle.getMotion().landed,1);assert.equal(a.handle.getMotion().jumping,0);step(.1);assert.equal(a.handle.getMotion().landed,0)})
test('Salto cancelado por rutaStop no declara aterrizaje',async()=>{const {results:[a],h,step,run}=fixture();const p=run('e1',[{c:'jump',p:{height:1,seconds:.5}}]);step(.1);h.routeStop('this',null,'e1');step(.1);await p;assert.equal(a.handle.getMotion().landed,0);assert.equal(a.handle.getMotion().jumping,0)})
test('Propiedad explícita: escritura rechazada, sustitución, variable y reactivación',async()=>{const {results:[a],variables,step,run}=fixture();const p=run('e1',[['forward',1]]);step(.1);assert.equal(a.handle.setParameter('mix',5),false);variables.set(1,3);assert.equal(a.handle.bindParameter('mix',1),false);assert.ok(a.handle.setParameter('mix',5,true));step(.1);near(a.handle.getParameter('mix'),5);assert.ok(a.handle.bindParameter('mix',1));step(.1);near(a.handle.getParameter('mix'),3);assert.equal(a.handle.setMotionBindingActive('mix',true),false);assert.ok(a.handle.setMotionBindingActive('mix',true,true));step(.2);await p;near(a.handle.getParameter('mix'),2);assert.equal(a.handle.listMotionBindings()[0].active,true);assert.equal(a.handle.unbindParameter('mix'),false)})
test('Validación de tipos, proyecciones explícitas, escala y límites',()=>{const {results:[a],step}=fixture();const spec=motionGraphTargets(a.tree)[0];assert.equal(normalizeMotionBinding(binding('localVelocity'),spec),null);assert.equal(normalizeMotionBinding(binding('speed','mix','tree','parameter',{min:3,max:1}),spec),null);assert.equal(a.handle.setMotionBinding(binding('localVelocity')),false);assert.ok(a.handle.setMotionBinding(binding('localVelocity','mix','tree','parameter',{component:'y',scale:-1,min:-2,max:2})));step(.1);near(a.handle.getParameter('mix'),0);assert.equal(a.handle.listMotionBindings()[0].component,'y')})
test('Movimientos interpolados genéricos se observan; reubicaciones instantáneas no',async()=>{const {h,results:[a],step}=fixture();const p=h._nodeMove('e1',{rel:true,pos:[1,0,0],seconds:1});step(.5);near(a.handle.getMotion().speed,1);step(.5);await p;await h._nodeMove('e1',{rel:true,pos:[100,0,0],seconds:0});step(.1);near(a.handle.getMotion().speed,0)})
test('Cambio de gráfico retira vínculos, muestra y handle; Prefab sin árbol no se contamina',()=>{const {h,results:[a],step}=fixture();assert.equal(h._eventMotionSamples.size,1);h._releaseGraphicAnimationTrees(a.inst.gfx);assert.equal(h._eventMotionSamples.size,0);assert.equal(a.handle.is_valid(),false);step(.1);assert.equal(graphicAnimationTrees({kind:'prefab',prefabId:'p'},{prefabs:[{id:'p',objects:[{type:'model'}]}]}).length,0)})
test('Datos previos de página se preservan pero no gobiernan la animación',async()=>{const pg=newPage(), cfg={enabled:true,bindings:[binding()]};pg.graphic.animationMotion=cfg;const props={pages:[pg,newPage()]};const restored=normalizeEvent(JSON.parse(JSON.stringify(props)));assert.deepEqual(restored.pages[0].graphic.animationMotion,cfg);assert.equal(restored.pages[1].graphic.animationMotion,undefined);const {results:[a],step,run}=fixture([{id:'e1',legacyMotion:cfg}]);const move=run('e1',[['forward',1]]);step(.1);assert.ok(a.handle.getMotion().speed>0);near(a.handle.getParameter('mix'),0);assert.deepEqual(a.handle.listMotionBindings(),[]);step(.4);await move})
test('Teletransporte durante una trayectoria cancela la interpolación anterior sin velocidad ficticia',async()=>{const {h,results:[a],step,run}=fixture();const p=run('e1',[['forward',4],['forward',1]]);step(.1);h._teleport({target:'e1',mode:'pos',pos:[100,0,100]});await p;step(.1);assert.deepEqual(a.inst.node.position.toArray(),[100,0,100]);near(a.handle.getMotion().speed,0)})
test('StateMachine consume una condición de locomoción del mismo grafo',async()=>{const g=graph('stateMachine'),m=g.nodes.at(-1);g.nodes.push({...newBlendNode('animation',g.nodes),id:'idleCopy',name:'IdleCopy',clip:'C0'},{...newBlendNode('blendSpace1D',g.nodes),id:'speed',name:'Speed',inputs:['clip0','idleCopy']});m.inputs[0]='speed';m.transitions=[{from:m.states[0].id,to:m.states[1].id,condition:'speed',threshold:1,fade:0}];const {results:[a],step,run}=fixture([{id:'e1',graph:g,bindings:[binding('speed','speed')]}]);step(.1);assert.equal(a.handle.getState('mix'),'State1');const p=run('e1',[['forward',1]]);step(.1);assert.equal(a.handle.getState('mix'),'State2');near(a.bone.position.x,4);step(.4);await p})
test('NavWorld y NavGrid productivos alimentan la locomoción durante una ruta A*',async()=>{const {h,results:[a],step,run}=fixture();const grid=new NavGrid({cell:1,x0:-.5,z0:-4.5,nx:5,nz:5,L:1,h:new Float32Array(25),ok:new Uint8Array(25).fill(1)});h.nav=new NavWorld([{id:'nav',name:'Nav',grid}]);assert.ok(h.nav.path([0,0,0],[0,0,-4])?.points.length>1);let done=false;const p=run('e1',[{c:'goto',p:{pos:[0,0,-4],straight:false}}]).then(()=>done=true);let moving=false;for(let i=0;i<180&&!done;i++){step(1/60);if(a.handle.getMotion().speed>1){moving=true;assert.ok(a.bone.position.x>0)}await Promise.resolve()}assert.ok(done);await p;assert.ok(moving);near(a.inst.node.position.z,-4);step(.1);near(a.handle.getMotion().speed,0);h.nav.dispose()})

test('Una ruta de Events mueve Idle y Walk con un parámetro declarado y dos umbrales', async () => {
 const g=graph('stateMachine'), m=g.nodes.at(-1)
 const [idle,walk]=m.states
 idle.name='Idle'; walk.name='Walk'
 g.parameters=[{id:'velocity',name:'Velocidad',default:0}]
 m.transitions=[
  {from:idle.id,to:walk.id,condition:'velocity',threshold:.2,fade:0},
  {from:walk.id,to:idle.id,condition:'velocity',operator:'<',threshold:.1,fade:0},
 ]
 const {results:[actor],step,run,errors}=fixture([{id:'e1',graph:g,bindings:[binding('speed','velocity')]}])
 step(.1)
 assert.equal(actor.handle.getState('mix'),'Idle')
 const route=run('e1',[['forward',1]])
 step(.1)
 assert.equal(actor.handle.getState('mix'),'Walk')
 near(actor.bone.position.x,4)
 step(.4); await route; step(.1)
 assert.equal(actor.handle.getState('mix'),'Idle')
 near(actor.bone.position.x,0)
 assert.deepEqual(errors,[])
})


test('Events publica movimiento y el grafo exige caminar Y hablar sin configuración en la página', async () => {
 const g = graph('stateMachine'), machine = g.nodes.at(-1)
 const [idle, talkWhileWalking] = machine.states
 talkWhileWalking.name = 'Hablar y caminar'
 g.parameters = [{ id:'walking', name:'Caminando', default:0 }, { id:'talking', name:'Hablando', type:'bool', default:false }]
 const conditions = [{ condition:'walking', operator:'!=', threshold:0 }, { condition:'talking', operator:'==', threshold:true }]
 machine.transitions = [{ from:idle.id, to:talkWhileWalking.id, conditions, fade:0 }]
 const { results:[actor], step, run, errors } = fixture([{ id:'e1', graph:g }])
 assert.equal(actor.inst.props.pages[0].graphic.animationMotion, undefined)
 step(.1)
 assert.equal(actor.handle.getState(), idle.name)
 assert.ok(actor.handle.setParameter('Hablando', true))
 step(.1)
 assert.equal(actor.handle.getState(), idle.name)
 assert.ok(actor.handle.setParameter('Hablando', false))
 const route = run('e1', [['forward', 4]])
 step(.1)
 near(actor.handle.getParameter('Caminando'), 1)
 assert.equal(actor.handle.getState(), idle.name)
 assert.ok(actor.handle.setParameter('Hablando', true))
 step(.1)
 assert.equal(actor.handle.getState(), talkWhileWalking.name)
 near(actor.bone.position.x, 4)
 step(2)
 await route
 assert.deepEqual(errors, [])
})

test('Reproducción directa y fundido sin cable entre estados', () => {
 const g = graph('stateMachine'), machine = g.nodes.at(-1)
 const [idle, talking] = machine.states
 talking.name = 'Hablando'
 const { results:[actor], step } = fixture([{ id:'e1', graph:g }])
 step(.1)
 assert.equal(actor.handle.travel(machine.id, talking.name), false)
 assert.equal(actor.handle.playState('Ausente'), false)
 assert.ok(actor.handle.crossFadeState(talking.name, .4))
 step(.2)
 near(actor.bone.position.x, 2)
 step(.2)
 near(actor.bone.position.x, 4)
 assert.ok(actor.handle.playState(idle.id))
 step(.01)
 near(actor.bone.position.x, 0)
})

test('Velocidad Vector3 efectiva y expresión anidada controlan la pose al caminar y hablar',async()=>{
 const g=graph('stateMachine'),m=g.nodes.at(-1),[idle,walk]=m.states
 idle.name='Idle';walk.name='Walk & Talk'
 g.parameters=[{id:'world',name:'WorldVelocity',type:'vec3',default:[0,0,0]},{id:'talk',name:'Talking',type:'bool',default:false},{id:'radio',name:'Radio',type:'bool',default:false}]
 m.transitions=[{from:idle.id,to:walk.id,conditions:[{condition:'world',projection:'length',operator:'>',threshold:.1},{logic:'OR',conditions:[{condition:'talk',operator:'==',threshold:true},{condition:'radio',operator:'==',threshold:true}]}],fade:0},{from:walk.id,to:idle.id,conditions:[{condition:'world',projection:'lengthSquared',operator:'<=',threshold:.01}],fade:0}]
 const {h,results:[a],step,run,errors}=fixture([{id:'e1',graph:g,bindings:[binding('worldVelocity','world')]}])
 try{
  step(.1);assert.equal(a.handle.getState('mix'),'Idle');assert.ok(a.handle.setParameter('Talking',true));step(.1);assert.equal(a.handle.getState('mix'),'Idle')
  const route=run('e1',[['forward',1]]);step(.1);const motion=a.handle.getMotion(),v=a.handle.getParameter('world')
  assert.equal(v.length,3);assert.deepEqual(v,motion.worldVelocity);assert.ok(v[2]<-.1);near(v[0],0);near(v[1],0);near(motion.worldDirection[2],-1);near(motion.worldDisplacement[2],v[2]*.1)
  assert.equal(a.handle.getState('mix'),'Walk & Talk');near(a.bone.position.x,4)
  step(.4);await route;step(.1);assert.deepEqual(a.handle.getParameter('world'),[0,0,0]);assert.equal(a.handle.getState('mix'),'Idle');near(a.bone.position.x,0);assert.deepEqual(errors,[])
 }finally{h._animReset()}
})
test('Salto efectivo publica Y de velocidad mundial y permite proyectar Z explícitamente',async()=>{
 const g=graph();g.parameters=[{id:'vertical',name:'Vertical',type:'number',default:0},{id:'depth',name:'Depth',type:'number',default:0}]
 const {h,results:[a],step,run}=fixture([{id:'e1',graph:g,bindings:[binding('worldVelocity','vertical','tree','parameter',{component:'y'}),binding('worldVelocity','depth','tree','parameter',{component:'z'})]}])
 try{const route=run('e1',[{c:'jump',p:{height:1,seconds:.5}}]);step(.1);const motion=a.handle.getMotion();assert.ok(motion.worldVelocity[1]>0);near(a.handle.getParameter('vertical'),motion.verticalVelocity);near(a.handle.getParameter('depth'),0);step(.4);await route;step(.1);near(a.handle.getParameter('vertical'),0)}finally{h._animReset()}
})
