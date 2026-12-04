// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Verifica la asignación explícita de GameMode y las precondiciones de ejecución, transición y persistencia.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GameMode, normalizeGameManager, normalizeGameManagerResources, sceneGameConfig } from '../engine/runtime/game-manager.js'
import { requireSceneGameManager, worldGameManagerSelection } from '../engine/runtime/scene/world-settings.js'
import { normalizeSceneAuthoringSettings } from '../engine/runtime/scene/authoring-settings.js'
import { readPackageEntries, writePackage } from '../engine/runtime/package/format.js'
import { sceneMethods } from '../engine/runtime/events/play-scene.js'
import { Game } from '../engine/runtime/events/interpreter.js'
import { GAME_DEFAULTS } from '../engine/runtime/templates/gameParams.js'
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
const data = () => ({activeSceneId:'a',game:{title:'QA',physicsRate:90,player:'native',playerRules:{speedScale:3}},defaultGameManagerId:'m',scenes:[{id:'a',name:'A',worldSettings:{gameManagerId:'m'}},{id:'b',name:'B',worldSettings:{gameManagerId:''}},{id:'c',name:'C',worldSettings:{gameManagerId:'other'}}],gameManagers:[normalizeGameManager({id:'m',player:'none',playerRules:{canRun:false,speedScale:2}}),normalizeGameManager({id:'other',player:'native',playerRules:{canJump:false}})]})
function method(file, start, end, deps) {
  const s=read(file), a=s.indexOf(start), b=s.indexOf(end,a+start.length)
  assert.ok(a>=0 && b>a)
  return new Function(...Object.keys(deps),`return ({${s.slice(a,b).trim().replace(/,\s*$/,'')}})`)(...Object.values(deps))
}
test('Unassigned uses native rules without a resource; missing and duplicate references remain invalid',()=>{
  const p=data(),before=structuredClone(p)
  const unassigned=sceneGameConfig(p,'b');assert.equal(unassigned.selection.status,'unassigned');assert.equal(unassigned.manager,null);assert.equal(unassigned.playerRules.speedScale,1);assert.equal(unassigned.config.player,'none');assert.equal(requireSceneGameManager(p,'b'),null)
  for(const [id,status] of [['absent','missing-scene']]) {
    const c=sceneGameConfig(p,id);assert.equal(c.selection.status,status);assert.equal(c.manager,null);assert.equal(c.playerRules,null);assert.equal(Object.hasOwn(c.config,'player'),false);assert.throws(()=>requireSceneGameManager(p,id),/GameMode válido/)
  }
  assert.deepEqual(p,before)
  p.scenes[1].worldSettings.gameManagerId='lost';assert.equal(worldGameManagerSelection(p,'b').status,'missing')
  p.gameManagers.push({...p.gameManagers[0]});assert.equal(worldGameManagerSelection(p,'a').status,'ambiguous');assert.throws(()=>requireSceneGameManager(p,'a'),/ambiguous/)
})
test('Resource decoding preserves identity and concretizes inherited data only once; never assigns a scene',()=>{
  const p=data();p.gameManagers.push({id:'legacy',name:'Legacy.gamemanager',folder:'Assets/GameManagers',player:'inherit',camera:'cam',profile:'post'})
  const scenes=structuredClone(p.scenes);normalizeGameManagerResources(p)
  const legacy=p.gameManagers.at(-1);assert.equal(legacy.id,'legacy');assert.equal(legacy.player,'native');assert.equal(legacy.playerRules.speedScale,3);assert.equal(legacy.camera,'cam');assert.equal(legacy.profile,'post');assert.equal(p.gameManagers[0].playerRules.speedScale,2)
  assert.deepEqual(p.scenes,scenes);assert.equal(Object.hasOwn(p,'defaultGameManagerId'),false);assert.deepEqual(p.game,{title:'QA',physicsRate:90});assert.equal(sceneGameConfig(p,'b').manager,null)
  const after=structuredClone(p);normalizeGameManagerResources(p);assert.deepEqual(p,after)
})
test('Unassigned legacy level data cannot create a GameMode or assign an existing one',()=>{
  const p=data(),before=structuredClone(p.gameManagers),content={environment:{level:{name:'B',canRun:false,speedScale:2,waterCurrent:.4}}}
  normalizeSceneAuthoringSettings(p,'b',content);assert.deepEqual(p.gameManagers,before);assert.equal(p.scenes[1].worldSettings.gameManagerId,'');assert.equal(content.environment.level.name,'B');assert.equal(content.environment.waterCurrent,.4)
})
test('Actual PlayMode start denies invalid maps before session, on flag or progress changes',async()=>{
  const {start}=method('engine/runtime/events/play.js','  start(options','\n  async _start(', {})
  const {_start}=method('engine/runtime/events/play.js','  async _start(','\n  _closeWorldStreaming()', {requireSceneGameManager})
  for(const id of ['b','absent']) {
    const p=data();p.scenes[1].worldSettings.gameManagerId='lost';p.activeSceneId=id;let effects=0;const messages=[]
    const ctx={_start,project:p,ed:{},rt:{locked:false,toast:m=>messages.push(m),log(){}},on:false,starting:false,state:{on:false},session:{begin(){effects++}}}
    assert.equal(await start.call(ctx,{onProgress(){effects++}}),false);assert.equal(effects,0);assert.equal(ctx.on,false);assert.equal(ctx.starting,false);assert.equal(ctx.state.on,false);assert.match(messages[0],/GameMode válido/)
  }
})
test('Actual scene transition rejects invalid explicit target before fade or teardown',async()=>{
  const source=read('engine/runtime/events/play-nodes.js'),a=source.indexOf('  async _gotoScene('),b=source.indexOf('\n  },',a)+4
  const {_gotoScene}=new Function('requireSceneGameManager',`return ({${source.slice(a,b)}})`)(requireSceneGameManager)
  const p=data(),state={fade:null};p.scenes[1].worldSettings.gameManagerId='lost';let effects=0
  await assert.rejects(()=>_gotoScene.call({project:p,state,on:true,_teardownScene(){effects++},rt:{switchScene(){effects++}}},{scene:'b'}),/GameMode válido/)
  assert.equal(p.activeSceneId,'a');assert.equal(state.fade,null);assert.equal(effects,0)
})
test('Actual manager initialization publishes a private rules copy and resets on valid scene change',()=>{
  const {_managerScene}=method('engine/runtime/events/play.js','  _managerScene()','  /** Sprites 2D',{GameMode,GAME_DEFAULTS})
  const p=data(),ctx={project:p};_managerScene.call(ctx);assert.equal(ctx.gameMode.resource.id,'m');assert.equal(ctx.gameMode.resource.player,'none');assert.equal(ctx.g.physicsRate,90);assert.equal(Object.hasOwn(ctx.g,'player'),false);ctx.gameMode.setPlayerRule('speedScale',4);assert.equal(p.gameManagers[0].playerRules.speedScale,2)
  p.activeSceneId='c';_managerScene.call(ctx);assert.equal(ctx.gameMode.resource.id,'other');assert.equal(ctx.gameMode.resource.player,'native');assert.equal(ctx.gameMode.playerRules.canJump,false);assert.equal(ctx.gameMode.sceneId,'c')
  assert.match(read('apps/authoring/editor.js'),/_sceneLoading\(\) \{ if \(this\.isPlaying\) this\.player\._managerScene/);assert.match(read('engine/runtime/package/game.js'),/_sceneLoading\(\) \{ if \(this\.isPlaying\) this\.player\._managerScene/)
})
test('Save restoration validates target before changing gameplay and package refuses invalid explicit entry',async()=>{
  const p=data(),s=read('engine/runtime/events/play-saves.js'),a=s.indexOf('  _validateWorldRestore('),b=s.indexOf('\n  },',a)+4
  const {_validateWorldRestore}=new Function('requireSceneGameManager','sceneGameConfig',`return ({${s.slice(a,b)}})`)(requireSceneGameManager,sceneGameConfig)
  assert.equal(_validateWorldRestore.call({project:p},{scene:'b'}),null)
  p.scenes[1].worldSettings.gameManagerId='lost'
  assert.throws(()=>_validateWorldRestore.call({project:p},{scene:'b'}),/GameMode válido/)
  await assert.rejects(()=>writePackage({data:p,scenes:[{id:'b',name:'B',data:{environment:{}}}],files:new Map()}),/GameMode válido/)
  const pkg=await readPackageEntries({game:async()=>JSON.stringify({format:'rt-package',runtimeFormat:1,...p}),scene:async()=>JSON.stringify({environment:{}})})
  assert.equal(sceneGameConfig(pkg.game,'a').manager.id,'m');assert.equal(sceneGameConfig(pkg.game,'b').manager,null);assert.equal(Object.hasOwn(pkg.game,'defaultGameManagerId'),false);assert.equal(Object.hasOwn(pkg.game.game,'playerRules'),false)
})
test('Script API cannot fabricate rules without a selected GameMode',()=>{
  const p=data(),ctx={project:p,gameMode:null};const api=sceneMethods._levelApi.call(ctx)
  assert.throws(()=>api.canRun,/GameMode no disponible/);assert.throws(()=>{api.canRun=false},/GameMode no disponible/);assert.equal(ctx.gameMode,null)
  assert.equal(new Game().api.level,undefined)
})
test('No editor controls or stored history reintroduce project GameMode inheritance',()=>{
  for(const file of ['apps/editor/ui/components/WorldSettingsPanel.vue','apps/editor/ui/components/GameManagerEditor.vue','apps/editor/ui/components/GameSettingsModal.vue','apps/authoring/state/game-managers.js','apps/authoring/state/history.js','apps/authoring/editor/keys.js'])assert.doesNotMatch(read(file),/Heredar del proyecto|GameMode Override|GameMode predeterminado|defaultGameManagerId|assignDefaultGameManager|updateProjectPlayerRules/,file)
  assert.equal(Object.hasOwn(GAME_DEFAULTS,'player'),false);assert.match(read('apps/editor/ui/components/WorldSettingsPanel.vue'),/Sin asignar/)
})


test('Optional GameMode uses native identity and API without creating authored resources',()=>{
  const p=data(),s=p.scenes[1];p.activeSceneId='b';p.objects=[{id:'body',type:'characterbody3d',active:true}]
  const before=structuredClone(p.gameManagers)
  assert.equal(new GameMode(p).decidePlayer(p).kind,'none')
  s.playerNodeId='body';assert.equal(sceneGameConfig(p).config.player,'native');assert.deepEqual(new GameMode(p).decidePlayer(p),{kind:'native',id:'body'})
  delete s.playerNodeId;s.playerSpawnMode='api';assert.equal(new GameMode(p).decidePlayer(p).kind,'deferred')
  assert.deepEqual(p.gameManagers,before);assert.equal(s.worldSettings.gameManagerId,'')
})

test('Optional map enters the actual startup path; initial and cleanup errors remain observable',async()=>{
  const {_start}=method('engine/runtime/events/play.js','  async _start(','\n  _closeWorldStreaming()', {requireSceneGameManager})
  const p=data();p.activeSceneId='b';const initial=Error('initial failure'),cleanup=Error('cleanup failure');let entered=0;const logs=[]
  const ctx={project:p,ed:{},rt:{locked:false,toast(){},log:(...args)=>logs.push(args)},starting:false,on:false,session:{async begin(){entered++;throw initial}},async _stopInternal(){throw cleanup}}
  const old=console.error;const observed=[];console.error=err=>observed.push(err)
  try{assert.equal(await _start.call(ctx),false)}finally{console.error=old}
  assert.equal(entered,1);assert.equal(ctx.starting,false);assert.equal(observed[0],initial);assert.deepEqual(observed[1].errors,[initial,cleanup]);assert.equal(observed[1].cause,initial);assert.equal(logs.length,1)
})

test('Stop cancela la preparación pendiente antes de esperar el arranque',async()=>{
  const {stop}=method('engine/runtime/events/play.js','  stop()','\n  async _stopInternal()',{})
  const controller=new AbortController();let teardown=0,observed=null
  const ctx={_framePreparation:controller,async _stopInternal(){teardown++}}
  ctx._startTask=new Promise(resolve=>controller.signal.addEventListener('abort',()=>{observed=controller.signal.reason;resolve(false)},{once:true}))
  const task=stop.call(ctx);assert.equal(ctx._stopRequested,true);assert.equal(controller.signal.aborted,true)
  await Promise.all([task,stop.call(ctx)]);assert.equal(observed.name,'AbortError');assert.equal(teardown,1);assert.equal(ctx._stopTask,null)
})
