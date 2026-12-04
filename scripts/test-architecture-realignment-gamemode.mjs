// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Verifica las autoridades de gameplay, posesión, movimiento y cambio de escena.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { GameMode } from '../engine/runtime/game-manager.js'
import { requireSceneGameManager } from '../engine/runtime/scene/world-settings.js'
import { saveMethods } from '../engine/runtime/events/play-saves.js'
import { sceneMethods } from '../engine/runtime/events/play-scene.js'
import { cameraMethods } from '../engine/runtime/events/play-camera.js'
import { createFirstPersonResources } from '../apps/authoring/templates/fps-player.js'
import { analyzeScriptEditables } from '../engine/runtime/scene/script-editables.js'
import { compileScript } from '../engine/runtime/host.js'
import { normalizeSceneTransitions, sceneFadeSeconds, sceneFadeState } from '../engine/runtime/events/scene-transitions.js'
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const project=()=>({activeSceneId:'a',game:{physicsRate:90},scenes:[{id:'a',name:'A',worldSettings:{gameManagerId:'m'},playerNodeId:'body'},{id:'b',name:'B',worldSettings:{gameManagerId:'m'}},{id:'c',name:'C',worldSettings:{gameManagerId:''}}],gameManagers:[{id:'m',player:'native',camera:'cam',profile:'post',playerRules:{canRun:false,speedScale:2}}],profiles:[{id:'post'}],objects:[{id:'body',type:'characterbody3d',active:true}]})
test('GM3-01: resource shared by maps, private runtime rules and explicit selection',()=>{
 const p=project(),a=new GameMode(p),b=new GameMode(p,'b');assert.equal(a.resource.camera,'cam');assert.equal(a.resource.profile,'post');a.setRule('speedScale',3);assert.equal(b.rules.speedScale,2);assert.equal(p.gameManagers[0].playerRules.speedScale,2);const c=new GameMode(p,'c');assert.equal(c.resource,null);assert.equal(c.rules.speedScale,1)
})
test('GM3-02: no actor is selected even when historical designations exist',()=>{
 const p=project()
 for (const objects of [p.objects, [], [...p.objects,...p.objects]]) {
  p.objects=objects
  const mode=new GameMode(p)
  assert.equal(mode.resource.camera,'cam')
  assert.equal(mode.rules.canRun,false)
  assert.equal(mode.config.player,undefined)
  assert.equal(mode.decidePlayer,undefined)
 }
})
test('GM3-04: live scripting rules modify only current GameMode and reject missing authority',()=>{
 const p=project(),ctx={project:p,gameMode:new GameMode(p)},api=sceneMethods._levelApi.call(ctx)
 api.canRun=true;api.gravityScale=2
 assert.equal(ctx.gameMode.rules.canRun,true);assert.equal(ctx.gameMode.rules.gravityScale,2)
 assert.equal(p.gameManagers[0].playerRules.canRun,false)
 ctx.gameMode=new GameMode(p,'b');assert.equal(api.canRun,false);assert.equal(api.gravityScale,1)
 ctx.gameMode=null;assert.throws(()=>api.canRun,/GameMode no disponible/)
})
test('GM3-05: authored FPS locomotion consumes run, jump and speed rules',()=>{
 let i=0;const {scripts}=createFirstPersonResources({uid:()=>String(++i),makeObject:(type,kind,o)=>({type,kind,...o})});const p=project(),ctx={project:p,gameMode:new GameMode(p)},level=sceneMethods._levelApi.call(ctx);
 const camera={id:'cam',type:'camera',is_valid:()=>true,position:[0,1.65,0]},node={id:'body',rotation:[0,0,0],velocity:[0,0,0],onFloor:true,ground:'stable',get_node:()=>camera,configureMotion(){},resizeCapsule:()=>true};
 let jump=false;const game={level,camera:{active:{kind:'camera3d',id:'cam'}},input:{controlMode:'free',vector:()=>({x:0,y:1}),pressed:key=>key==='run',justPressed:key=>key==='jump'&&jump}};
 const parsed=analyzeScriptEditables(scripts[0].code);assert.deepEqual(parsed.diagnostics,[]);const script=compileScript(['game','node','__centuryEditableValues'],parsed.source+'\nreturn {_ready,_process,_physics_process}')(console)(game,node,{walk:3,run:6});
 script._ready();const step=()=>{for(let k=0;k<180;k++)script._physics_process(1/60)};step();assert.ok(Math.abs(node.velocity[2]+6)<1e-6);level.canRun=true;step();assert.ok(Math.abs(node.velocity[2]+12)<1e-6);level.canJump=false;jump=true;script._process(0);script._physics_process(1/60);assert.equal(node.velocity[1],0);level.canJump=true;script._process(0);script._physics_process(1/60);assert.ok(node.velocity[1]>0)
})
const nodes=read('engine/runtime/events/play-nodes.js'),start=nodes.indexOf('  async _gotoScene('),end=nodes.indexOf('\n  },',start)+4
const {_gotoScene}=new Function('requireSceneGameManager','normalizeSceneTransitions','sceneFadeSeconds','sceneFadeState','loadNavCache',`return ({${nodes.slice(start,end)}})`)(requireSceneGameManager,normalizeSceneTransitions,sceneFadeSeconds,sceneFadeState,async()=>{})
test('GM3-07: scene exit precedes physical teardown and new scripts start after setup',async()=>{
 const p=project(),trace=[],ctx={project:p,gameMode:new GameMode(p),on:true,state:{},_referenceSession:1,film:null,_nativePlayerId:null,ed:{nodeLifecycle:{stop(){trace.push('exit:'+ctx.gameMode.sceneId)},start(){assert.equal(ctx._sceneSignalReady,true);trace.push('ready:'+ctx.gameMode.sceneId)}}},vp:{},cam:{},rt:{async switchScene(id){trace.push('switch');p.activeSceneId=id;ctx.gameMode=new GameMode(p);return true}},game:{db:{},saves:{},async emit(){trace.push('scene')}},_clearInput(){trace.push('clear-input')},_rememberEventPhysics(){},_gpCapture(){},_sceneClearRuntime(){},_prefabClearRuntime(){},_persistBeforeScene(){},_teardownScene(){trace.push('teardown')},_persistAfterScene(){},_cameraReset(){},showPlayView(){},_setupScene(){trace.push('physics:'+this.gameMode.sceneId)},async _startWorldStreaming(){}};await _gotoScene.call(ctx,{scene:'b',fadeOut:0,fadeIn:0});assert.deepEqual(trace,['clear-input','exit:a','teardown','switch','physics:b','ready:b','scene']);assert.equal(ctx._sceneTransitioning,false);await _gotoScene.call(ctx,{scene:'c',fadeOut:0,fadeIn:0});assert.equal(ctx.gameMode.resource,null);assert.equal(p.activeSceneId,'c');p.scenes[0].worldSettings.gameManagerId='missing';await assert.rejects(()=>_gotoScene.call(ctx,{scene:'a'}),/GameMode válido/);assert.equal(p.activeSceneId,'c')
})
test('GM3-08: assigned Camera3D is selected independently of physical characters',()=>{
 const p=project(),main={id:'cam',type:'camera',props:{}},other={id:'other',type:'camera',props:{main:true}}
 p.objects.push(main,other)
 const ctx={...cameraMethods,project:p,gameMode:new GameMode(p),ed:{nodes:new Map([[main.id,{}],[other.id,{}]])},_nodeEnabled:()=>true}
 assert.equal(ctx._mainCameraNode().obj,main)
 ctx.gameMode=new GameMode(p,'c')
 assert.equal(ctx._mainCameraNode().obj,other)
})
test('GM3-09: una autoridad física y ninguna fábrica de jugador',()=>{
 const path=new URL('../engine/runtime/player',import.meta.url)
 assert.equal(existsSync(path),false)
 const play=read('engine/runtime/events/play.js')
 assert.match(play,/new GameMode\(/)
 assert.doesNotMatch(play,/PlayerController|createPlayer\(|NoPlayer/)
 assert.doesNotMatch(read('engine/runtime/physics/node-spatial.js'),/_nativePlayerId|this\.play\.level/)
})
test('GM3-10: rechaza formatos retirados antes de restaurar una partida',()=>{
 const p=project(),ctx={...saveMethods,project:p}
 assert.doesNotThrow(()=>ctx._validateWorldRestore({scene:'a',interactions:[],nodes:[]}))
 assert.throws(()=>ctx._validateWorldRestore({scene:'a',player:{mode:'native',nodeId:'body'}}),/formato especializado anterior/)
 assert.throws(()=>ctx._validateWorldRestore({scene:'a',interactions:[{options:{actor:'other',view:'other',slots:[]},held:[],stashed:[]}]}),/referencia|no disponible/i)
})
