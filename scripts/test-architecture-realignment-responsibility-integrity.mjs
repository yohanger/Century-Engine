// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Verifica las autoridades de World Settings, GameManager y agua en autoría y ejecución.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { GameMode, normalizeGameManager, sceneGameConfig, scenePlayRules, normalizeLevelRules, LEVEL_RULE_KEYS, LEVEL_RULE_PARAMS } from '../engine/runtime/game-manager.js'
import { normalizeSceneWorldSettings } from '../engine/runtime/scene/world-settings.js'
import { normalizeScenePresentation, LEVEL_PARAMS } from '../engine/runtime/scene/level-settings.js'
import { normalizeWaterCurrent, normalizeWaterFx, WFX_DEFAULTS, WATER_CURRENT_DEFAULT } from '../engine/runtime/geometry/water-settings.js'
import { normalizeSceneAuthoringSettings } from '../engine/runtime/scene/authoring-settings.js'
import { sceneMethods } from '../engine/runtime/events/play-scene.js'
import { Game } from '../engine/runtime/events/interpreter.js'
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const data = () => ({ activeSceneId:'a', defaultGameManagerId:'m', game:{player:'native',playerRules:{canRun:false,speedScale:1.5}}, gameManagers:[normalizeGameManager({id:'m',player:'native',playerRules:{canRun:false,speedScale:1.5}})], scenes:[{id:'a',name:'A',worldSettings:{gameManagerId:'m'}},{id:'b',name:'B',worldSettings:{gameManagerId:''}}], profiles:[], folders:[], environment:{level:{name:'A'},waterCurrent:2,wfWetBand:1.1} })

test('World Settings keeps its single explicit map GameMode selector and Lightmass quality separate',()=>{
  const panel=read('apps/editor/ui/components/WorldSettingsPanel.vue')
  assert.match(panel,/assignSceneGameManager\(\$event\.target\.value\)/)
  assert.match(panel,/openGameManagerEditor\(selection\.id\)/)
  assert.doesNotMatch(panel,/PLAYER_RULE|playerRules|updateProjectPlayerRules|assignDefaultGameManager|defaultGameManagerId|normalizeWater|updateEnvironment|wfWet|waterCurrent|ParamForm/)
  const selectors=panel.match(/<select\b[^>]*>/g)||[]
  assert.equal(selectors.filter(select=>select.includes('assignSceneGameManager(')).length,1)
  assert.equal(selectors.filter(select=>select.includes('setLightingQuality(')).length,1)
  assert.equal(selectors.filter(select=>select.includes('setShadowProfile(')).length,1)
  assert.equal(selectors.length,3)
  const project=read('apps/editor/ui/components/GameSettingsModal.vue')
  assert.doesNotMatch(project,/assignDefaultGameManager|defaultGameManagerId|GameMode predeterminado/)
  assert.doesNotMatch(project,/updateProjectPlayerRules|LEVEL_RULE_PARAMS|Reglas base/)
  assert.doesNotMatch(read('apps/editor/ui/components/ScenePanel.vue'),/LEVEL_RULE_PARAMS|normalizeWaterFx|assignSceneGameManager/)
})
test('GameManager shows all persisted level rules directly and stores its own rules',()=>{
  const manager=read('apps/editor/ui/components/GameManagerEditor.vue')
  assert.match(manager,/<ParamForm :params="LEVEL_RULE_PARAMS" :values="rules" @commit="commitRules"/)
  assert.doesNotMatch(manager,/v-if="gm\.playerRules"|setRuleOverride|Sobrescribir reglas del jugador/)
  assert.deepEqual(LEVEL_RULE_PARAMS.map(p=>p.key),LEVEL_RULE_KEYS)
  assert.deepEqual(new Set(LEVEL_RULE_KEYS),new Set(['canRun','canCrouch','canJump','canSwim','canDive','speedScale','gravityScale']))
  const p=data();assert.equal(sceneGameConfig(p).rules.canRun,false);assert.equal(sceneGameConfig(p).rules.speedScale,1.5)
  assert.equal(Object.hasOwn(p.gameManagers[0],'rules'),true);assert.doesNotMatch(manager,/Heredar del proyecto|Reglas base heredadas/)
})
test('New GameManager stores explicit rules; editing an assigned resource affects that resource only',()=>{
  const p=data(),store={project:p},commits=[]
  const src=read('apps/authoring/state/game-managers.js').replace(/^import .*\n/gm,'').replace(/\bexport (?=function)/g,'')
  const ops=runInNewContext(src+'\n;({createGameManager,touchGameManager,assignSceneGameManager})',{store,normalizeGameManager,normalizeLevelRules,normalizeSceneWorldSettings,MANAGER_FOLDER:'Assets/GameManagers',MANAGER_EXT:'.gamemanager',uid:()=> 'new',normFolder:x=>x,uniqueFileName:(_p,_d,n)=>n,addFolderChain:()=>{},commit:x=>commits.push(x)})
  const created=ops.createGameManager();assert.deepEqual(created.rules,normalizeLevelRules());assert.equal(Object.hasOwn(created,'player'),false)
  const original=structuredClone(p.game.playerRules)
  ops.touchGameManager('m',{rules:{...sceneGameConfig(p).rules,canJump:false,speedScale:2.5}})
  assert.deepEqual(p.game.playerRules,original);assert.equal(sceneGameConfig(p).rules.canJump,false)
  ops.assignSceneGameManager('new','b');assert.equal(sceneGameConfig(p,'b').rules.canJump,true)
  p.game.playerRules.speedScale=3;assert.equal(sceneGameConfig(p,'b').rules.speedScale,1);assert.equal(sceneGameConfig(p,'a').rules.speedScale,2.5)
  assert.equal(commits.length,3)
})
test('Scene presentation, level permissions and water defaults have disjoint data contracts',()=>{
  const mixed={...normalizeLevelRules(),...normalizeScenePresentation(),...WFX_DEFAULTS,waterCurrent:2}
  const presentation=normalizeScenePresentation(mixed),player=normalizeLevelRules(mixed),water=normalizeWaterFx(mixed)
  assert.deepEqual(Object.keys(presentation),LEVEL_PARAMS.map(p=>p.key))
  for(const k of LEVEL_RULE_KEYS){assert.equal(Object.hasOwn(presentation,k),false);assert.equal(Object.hasOwn(water,k),false)}
  for(const k of [...Object.keys(WFX_DEFAULTS),'waterCurrent']){assert.equal(Object.hasOwn(player,k),false);assert.equal(Object.hasOwn(presentation,k),false)}
  assert.equal(normalizeWaterCurrent(0),0);assert.equal(normalizeWaterCurrent(5),3);assert.equal(normalizeWaterCurrent(undefined),WATER_CURRENT_DEFAULT)
})
test('Changing GameManager does not alter water and scene decoding preserves existing water data',()=>{
  const p=data(),old=structuredClone(p.environment)
  const content={environment:{...p.environment,level:{name:'A',canJump:false,waterCurrent:0.3}}}
  normalizeSceneAuthoringSettings(p,'a',content)
  assert.equal(content.environment.waterCurrent,2);assert.equal(content.environment.wfWetBand,1.1)
  assert.equal(sceneGameConfig(p,'a').rules.canJump,false)
  assert.deepEqual(p.environment,old)
  assert.equal(Object.hasOwn(scenePlayRules(p),'waterCurrent'),false)
  p.scenes[0].worldSettings.gameManagerId='m';assert.equal(normalizeWaterCurrent(p.environment.waterCurrent),2)
})
test('Native runtime water forces consume independent current; shared water controls keep map scope',()=>{
  const water=read('apps/editor/ui/components/WaterPanel.vue')
  assert.match(water,/data-testid="water-shared-settings"/)
  assert.match(water,/Ajustes compartidos por todos los cuerpos de agua del mapa/)
  for(const k of Object.keys(WFX_DEFAULTS))assert.match(water,new RegExp('\\b'+k+'\\b'))
  assert.match(water,/liveShared\(\{ waterCurrent: \$event \}\)/)
  assert.match(read('engine/runtime/events/play.js'),/this\.waterCurrent = normalizeWaterCurrent\(p\.environment\?\.waterCurrent\)/)
  for(const n of ['play-water','play-bodies']){
    const src=read('engine/runtime/events/'+n+'.js')
    assert.match(src,/this\.waterCurrent \?\? WATER_CURRENT_DEFAULT/)
    assert.doesNotMatch(src,/lv\.waterCurrent|this\.level.*waterCurrent/)
  }
})
test('Script rules update effective level state, not the resource or water; reset on scene entry',()=>{
  const p=data(),before=structuredClone(p),play={project:p,gameMode:new GameMode(p),waterCurrent:2}
  const api=sceneMethods._levelApi.call(play)
  const game=new Game({host:{level:api}})
  assert.equal(game.api.level.canRun,false);assert.equal(game.api.level.canSwim,true)
  game.api.level.canSwim=false;game.api.level.canDive=false;game.api.level.canRun=true;game.api.level.speedScale=3
  assert.equal(play.gameMode.rules.canSwim,false);assert.equal(play.gameMode.rules.canDive,false);assert.equal(play.gameMode.rules.canRun,true);assert.equal(play.gameMode.rules.speedScale,3)
  assert.equal(play.waterCurrent,2);assert.equal(Object.hasOwn(api,'waterCurrent'),false);assert.deepEqual(p,before)
  play.gameMode=new GameMode(p);assert.equal(api.canRun,false);assert.equal(api.canSwim,true)
})
