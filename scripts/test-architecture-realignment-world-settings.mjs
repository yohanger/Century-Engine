// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Verifica autoridad de World Settings, reglas compartidas y conservación de datos de autoría.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { normalizeGameManager, normalizeGameManagerResources, sceneGameConfig, scenePlayRules, normalizeLevelRules, LEVEL_RULE_PARAMS } from '../engine/runtime/game-manager.js'
import { normalizeSceneWorldSettings, worldGameManagerSelection, requireSceneGameManager } from '../engine/runtime/scene/world-settings.js'
import { normalizeScenePresentation, LEVEL_PARAMS } from '../engine/runtime/scene/level-settings.js'
import { normalizeSceneAuthoringSettings } from '../engine/runtime/scene/authoring-settings.js'
import { normalizeWaterCurrent } from '../engine/runtime/geometry/water-settings.js'
import { readPackageEntries } from '../engine/runtime/package/format.js'
import { defaultDockLayout, restoreDockPanel, findDockPanel } from '../apps/authoring/editor/docking.js'
import { revealDockPanel } from '../apps/authoring/editor/view-dock-session.js'
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const data = () => ({activeSceneId:'a', defaultGameManagerId:'m1', game:{player:'native',playerRules:{speedScale:1.5}},
  scenes:[{id:'a',name:'A',worldSettings:{gameManagerId:'m1'}},{id:'b',name:'B',worldSettings:{gameManagerId:'m2'}},{id:'c',name:'C',worldSettings:{gameManagerId:'m1'}}],
  gameManagers:[normalizeGameManager({id:'m1',player:'none',playerRules:{canRun:false}}),normalizeGameManager({id:'m2',player:'native',playerRules:{canJump:false,speedScale:2},camera:'cam',profile:'post'})],profiles:[{id:'post'}],folders:['Assets','Assets/GameManagers'],environment:{level:normalizeScenePresentation(),waterCurrent:0.8}})
test('Only explicit map assignment resolves, even when old project values exist',()=>{
  const p=data(); assert.equal(sceneGameConfig(p,'a').manager.id,'m1'); assert.equal(sceneGameConfig(p,'b').manager.id,'m2'); assert.equal(Object.hasOwn(sceneGameConfig(p,'c').config,'player'),false);
  assert.equal(sceneGameConfig(p,'b').rules.canJump,false);assert.equal(sceneGameConfig(p,'a').rules.canRun,false);
  p.scenes[0].worldSettings.gameManagerId='';const result=sceneGameConfig(p,'a');assert.equal(result.manager,null);assert.equal(result.selection.status,'unassigned');assert.deepEqual(result.rules,normalizeLevelRules());assert.equal(Object.hasOwn(result.config,'player'),false);assert.equal(requireSceneGameManager(p,'a'),null);
})
test('Missing references stay visible without creating a resource or using the wrong manager',()=>{
  const p=data();p.scenes[1].worldSettings.gameManagerId='missing';const before=structuredClone(p);const result=sceneGameConfig(p,'b');assert.equal(result.selection.status,'missing');assert.equal(result.selection.id,'missing');assert.equal(result.manager,null);assert.equal(Object.hasOwn(result.config,'player'),false);assert.equal(result.rules,null);assert.throws(()=>requireSceneGameManager(p,'b'),/missing/);assert.deepEqual(p,before)
})
test('Legacy map reference is transferred once to World Settings, without a parallel field',()=>{
  const s={id:'a',gameManagerId:'m1',name:'A',playerNodeId:'player'};assert.deepEqual(normalizeSceneWorldSettings(s),{gameManagerId:'m1'});assert.equal(Object.hasOwn(s,'gameManagerId'),false);assert.equal(s.playerNodeId,'player');assert.deepEqual(normalizeSceneWorldSettings(s),{gameManagerId:'m1'});
})
test('Legacy default rules need no new resource and map presentation is independent',()=>{
  const p=data();const c={objects:[{id:'node'}],environment:{level:{...normalizeLevelRules(),name:'Hospital',showName:true},wfOn:false}};normalizeSceneAuthoringSettings(p,'a',c);assert.equal(p.gameManagers.length,2);assert.equal(p.scenes[0].worldSettings.gameManagerId,'m1');assert.equal(c.environment.level.name,'Hospital');assert.equal(c.environment.level.showName,true);assert.equal(c.environment.wfOn,false);assert.deepEqual(c.objects,[{id:'node'}]);assert.equal(Object.hasOwn(c.environment.level,'canRun'),false)
})
test('Distinct authored gameplay values preserve the shared resource, and equivalent maps reuse the same new resource',()=>{
  const p=data(); const original=structuredClone(p.gameManagers);const content=()=>({environment:{level:{canRun:true,canJump:false,speedScale:.5,waterCurrent:2,name:'A'},wfOn:true}});
  const a=content(),c=content();normalizeSceneAuthoringSettings(p,'a',a);normalizeSceneAuthoringSettings(p,'c',c);assert.equal(p.gameManagers.length,3);assert.deepEqual(p.gameManagers.slice(0,2),original);assert.equal(p.scenes[0].worldSettings.gameManagerId,p.scenes[2].worldSettings.gameManagerId);assert.equal(sceneGameConfig(p,'a').rules.speedScale,.5);assert.equal(Object.hasOwn(sceneGameConfig(p,'a').config,'player'),false);assert.equal(a.environment.waterCurrent,2);assert.equal(Object.hasOwn(a.environment.level,'speedScale'),false);normalizeSceneAuthoringSettings(p,'a',a);assert.equal(p.gameManagers.length,3)
})
test('Map switch resets rules to the selected resource without writing runtime state into authored data',()=>{
 const p=data();const before=structuredClone(p);const r=scenePlayRules(p);r.canRun=true;assert.deepEqual(p,before);p.activeSceneId='b';assert.equal(scenePlayRules(p).canJump,false);assert.equal(scenePlayRules(p).speedScale,2);assert.equal(Object.hasOwn(scenePlayRules(p),'waterCurrent'),false);assert.equal(normalizeWaterCurrent(p.environment.waterCurrent),.8);assert.equal(sceneGameConfig(p).manager.camera,'cam')
})
test('Round trip of Runtime logical package keeps selection, rules, node references and presentation',async()=>{
 const p=data();p.scenes[1].playerNodeId='pawn';const raw=JSON.parse(JSON.stringify({format:'rt-package',packageFormat:1,runtimeFormat:1,...p}));const pkg=await readPackageEntries({game:async()=>JSON.stringify(raw),scene:async()=>JSON.stringify({objects:[{id:'pawn'}],environment:{level:{name:'B'}}})});const content=await pkg.scene('b');assert.equal(sceneGameConfig(pkg.game,'b').manager.id,'m2');assert.equal(sceneGameConfig(pkg.game,'b').rules.speedScale,2);assert.equal(pkg.game.scenes[1].playerNodeId,'pawn');assert.equal(content.environment.level.name,'B')
})
test('World Settings opens through the actual docking registry, not an extra workspace',()=>{
 const initial=defaultDockLayout(),layout=restoreDockPanel(initial,'worldSettings');assert.equal(findDockPanel(layout,'worldSettings').zone,'right');assert.match(read('apps/editor/ui/components/DockPanelBank.vue'),/WorldSettingsPanel v-else-if="id === 'worldSettings'"/);assert.doesNotMatch(read('apps/editor/ui/components/ScenePanel.vue'),/assignSceneGameManager|normalizeWaterFx|LEVEL_RULE_PARAMS/);assert.equal(LEVEL_PARAMS.some(p=>p.key==='canRun'),false);assert.ok(LEVEL_RULE_PARAMS.some(p=>p.key==='canRun'))
})
test('Actual state commands assign, edit and delete references without affecting other resources',()=>{
 const p=data(),store={project:p,prefs:{dockLayout:defaultDockLayout()},ui:{mode:'desktop'},play:{on:false}},commits=[];
 const code=read('apps/authoring/state/game-managers.js').replace(/^import .*\n/gm,'').replace(/\bexport (?=function)/g,'');
 const ops=runInNewContext(code+'\n;({assignSceneGameManager,dropGameManager,touchGameManager,openGameManagerEditor})',{store,normalizeGameManager,normalizeSceneWorldSettings,revealDockPanel,commit:x=>commits.push(x)});
 assert.equal(ops.assignSceneGameManager('m2','a'),true);assert.equal(sceneGameConfig(p,'a').manager.id,'m2');assert.equal(ops.assignSceneGameManager('bad','c'),false);ops.touchGameManager('m2',{rules:{speedScale:3}});assert.equal(sceneGameConfig(p,'a').rules.speedScale,3);assert.equal(sceneGameConfig(p,'b').rules.speedScale,3);assert.equal(sceneGameConfig(p,'c').rules.canRun,false);ops.openGameManagerEditor('m2');assert.equal(store.projSel.id,'m2');assert.equal(ops.dropGameManager('m2'),true);assert.equal(p.scenes[0].worldSettings.gameManagerId,'');assert.equal(p.scenes[1].worldSettings.gameManagerId,'');assert.equal(p.gameManagers[0].id,'m1');assert.equal(store.projSel,null);assert.equal(commits.length,2)

})

test('Undo and redo restore explicit assignment and resource rules together',async()=>{
 const {activePlayWorld}=await import('../apps/authoring/editor/play-world.js');const {strictJson}=await import('../engine/runtime/numeric-integrity.js');const {validateNodeTree}=await import('../engine/runtime/nodes/hierarchy.js');
 const treeSource=read('engine/runtime/scene/instance-tree.js').replace(/^import .*\n/gm,'').replace(/\bexport (?=(?:async )?(?:function|const))/g,'');
 const authoredSceneTree=runInNewContext(treeSource+'\n;authoredSceneTree');
 const p=data();p.objects=[];p.terrain={layers:[],enabled:false};const store={project:p,selectedIds:[],selectedId:null,pendingRevision:0,disk:{state:'none'},editor:{snapshotTerrain:()=>({layers:[],foliage:[]}),restoreTerrain(){},syncAll(){},syncEnvironment(){},setSelection(){},applyView(){}}};
 const source=read('apps/authoring/state/history.js').replace(/^import .*\n/gm,'').replace(/\bexport (?=(?:async )?(?:function|const))/g,'');
 const history=runInNewContext(source+'\n;({resetHistory,commit,undo,redo})',{store,toRaw:v=>v,debounce:()=>()=>{},strictJson,authoredSceneTree,validateNodeTree,activePlayWorld});
 history.resetHistory();p.scenes[0].worldSettings.gameManagerId='m2';p.gameManagers[1].rules=normalizeLevelRules({speedScale:3});history.commit('World Settings');history.undo();assert.equal(p.scenes[0].worldSettings.gameManagerId,'m1');assert.equal(p.gameManagers[1].rules.speedScale,2);history.redo();assert.equal(p.scenes[0].worldSettings.gameManagerId,'m2');assert.equal(p.gameManagers[1].rules.speedScale,3)
})

test('Una designación histórica de Player no invalida el GameMode explícito ni modifica el recurso',()=>{
 const p=data();p.gameManagers[0]={id:'m1',player:'external-legacy',playerRules:{canJump:false}};
 const before=structuredClone(p.gameManagers[0]);assert.equal(requireSceneGameManager(p,'a').id,'m1');
 const config=sceneGameConfig(p,'a');assert.equal(config.rules.canJump,false);assert.equal(config.manager.legacyGameplay.player,'external-legacy');
 assert.equal(Object.hasOwn(config.config,'player'),false);assert.deepEqual(p.gameManagers[0],before);
 p.scenes[0].worldSettings.gameManagerId='missing';assert.throws(()=>requireSceneGameManager(p,'a'),/GameMode válido/)
})
