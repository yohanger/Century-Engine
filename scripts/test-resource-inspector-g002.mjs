// LF-RESOURCE-INSPECTOR-G002: rutas de edición de Material y GameManager sin ventanas duplicadas.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeMaterial, effectiveMaterialObject } from '../engine/runtime/render/material-resource.js'
import { normalizeGameManager, sceneGameConfig } from '../engine/runtime/game-manager.js'
const source = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const dock = source('apps/editor/ui/components/InspectorDock.vue')
const mat = source('apps/editor/ui/components/MaterialResourceEditor.vue')
const gm = source('apps/editor/ui/components/GameManagerEditor.vue')
const ms = source('apps/editor/ui/components/MaterialSection.vue')
const assets = source('apps/editor/ui/components/ProjectPanel.vue')
const app = source('apps/editor/ui/App.vue')
const state = source('apps/authoring/state/state.js')
const materialOps = source('apps/authoring/state/materials.js')
const managerOps = source('apps/authoring/state/game-managers.js')
const profileOps = source('apps/authoring/state/profiles.js')
const objects = source('apps/authoring/state/objects.js')
const scenes = source('apps/editor/ui/components/WorldSettingsPanel.vue')
const historical = source('scripts/test-resource-inspector-g001.mjs')

test('RI2-01 · Inspector reutiliza el editor real de materiales por ID', () => {
  assert.match(dock, /import MaterialResourceEditor from '\.\/MaterialResourceEditor\.vue'/)
  assert.match(dock, /inspectedSelection\?\.kind === 'material'/)
  assert.match(dock, /store\.project\?\.materials\?\.some/)
  assert.match(dock, /:material-id="inspectedSelection\.id"/)
})
test('RI2-02 · Inspector reutiliza el editor real de GameManager por ID', () => {
  assert.match(dock, /import GameManagerEditor from '\.\/GameManagerEditor\.vue'/)
  assert.match(dock, /inspectedSelection\?\.kind === 'gamemanager'/)
  assert.match(dock, /store\.project\?\.gameManagers\?\.some/)
  assert.match(dock, /:manager-id="inspectedSelection\.id"/)
})
test('RI2-03 · ambos usan formularios embebidos, sin AppWindow ni ventanas en App', () => {
  for (const s of [mat,gm]) assert.doesNotMatch(s, /AppWindow|#footer|persist="/)
  assert.doesNotMatch(app, /<MaterialResourceEditor|<GameManagerEditor/)
  assert.doesNotMatch(app, /import MaterialResourceEditor|import GameManagerEditor/)
})
test('RI2-04 · no se crean IDs alternativos ni estado modal de recursos', () => {
  assert.doesNotMatch(state, /materialEditId:|gameManagerEditId:/)
  assert.doesNotMatch(materialOps, /store\.modal\s*=\s*'material'/)
  assert.doesNotMatch(managerOps, /store\.modal\s*=\s*'gamemanager'/)
  assert.match(state, /projSel: null/)
})
test('RI2-05 · entrar desde material compartido lleva al Inspector y conserva el ID', () => {
  assert.match(materialOps, /store\.projSel = \{ kind: 'material', id \}/)
  assert.match(materialOps, /store\.prefs\.rightTab = 'object'/)
  assert.match(ms, /openMaterialEditor\(resource\.value\.id\)/)
  assert.match(mat, /m\.id === props\.materialId/)
})
test('RI2-06 · abrir GameManager desde jerarquía conserva la referencia al recurso', () => {
  assert.match(scenes, /openGameManagerEditor\(selection\.id\)/)
  assert.match(scenes, /assignSceneGameManager\(g\.id\); selectProjectResource\('gamemanager', g\)/)
  assert.match(managerOps, /store\.projSel = \{ kind: 'gamemanager', id \}/)
  assert.match(gm, /g\.id === props\.managerId/)
})
test('RI2-07 · selección de Assets abre los tres recursos con un clic', () => {
  assert.match(assets, /if \(target\) selectProjectResource\(target\.kind, target\)/)
  assert.match(assets, /selectProjectResource\(target.kind, target\)/); assert.match(state, /store\.prefs\.rightTab = 'object'/)
  assert.match(state, /store\.prefs\.rightOpen = true/)
  assert.match(state, /store\.ui\.drawer = 'inspector'/)
})
test('RI2-08 · doble clic de material abre y crear selecciona', () => {
  assert.match(assets, /it\.kind === 'material'\) openMaterialEditor\(it\.id\)/)
  assert.match(assets, /function newMaterial\([\s\S]*?setSel\(\[\{ kind: 'material', id: d\.id \}\]\)/)
})
test('RI2-09 · doble clic de GameManager abre y crear selecciona', () => {
  assert.match(assets, /it\.kind === 'gamemanager'\) openGameManagerEditor\(it\.id\)/)
  assert.match(assets, /function newGameManager\([\s\S]*?setSel\(\[\{ kind: 'gamemanager', id: d\.id \}\]\)/)
})
test('RI2-10 · nombre del material utiliza el renombrado original', () => {
  assert.match(mat, /renameEntry\('material', material\.value\.id/)
  assert.match(mat, /<MaterialSection :resource-id="material\.id"/)
  assert.match(ms, /Propiedades del material/)
})
test('RI2-11 · material compartido mantiene PBR, shader y sincronización de usuarios', () => {
  assert.match(ms, /Advanced Options/)
  assert.match(ms, /<MaterialShader/)
  assert.match(source('apps/editor/ui/components/MaterialShader.vue'), /openShaderEditor\(projectDoc\.id\)/)
  assert.match(materialOps, /store\.editor\?\.syncObject\?\.\(obj\.id\)/)
  assert.match(materialOps, /commit\(`Editar material/)
})
test('RI2-12 · el modelo de material compartido continúa dominando los valores locales', () => {
  const m = normalizeMaterial({ id:'m1', name:'M.material', color:'#8090ab', roughness:0.37 })
  assert.equal(effectiveMaterialObject({id:'obj1', materialId:'m1', roughness:0.1},[m]).roughness, 0.37)
  assert.equal(effectiveMaterialObject({id:'obj2', materialId:'m1', roughness:0.99},[m]).roughness, 0.37)
})
test('RI2-13 · GameManager mantiene reglas de escena, cámara y perfil sin Player', () => {
  for (const s of ['Reglas de escena','Cámara inicial','Perfil de post-proceso predeterminado']) assert.ok(gm.includes(s))
  assert.match(gm, /normalizeLevelRules\(gm\.value\?\.rules\)/); assert.match(gm, /<ParamForm :params=\"LEVEL_RULE_PARAMS\" :values=\"rules\" @commit=\"commitRules\"/); assert.doesNotMatch(gm, /Tipo de Player|playerTypes\(/)
  assert.match(gm, /store\.project\?\.objects[\s\S]*?o\.type === 'camera'/)
  assert.match(gm, /touchGameManager\(gm\.value\.id/)
})
test('RI2-14 · navegar al perfil .post desde GameManager reutiliza el Inspector', () => {
  assert.match(gm, /openProfileEditor\(gm\.value\.profile\)/)
  assert.match(gm, /const pr = createProfile\(\); patch\('profile', pr\.id\); selectProjectResource\('profile', pr\)/)
  assert.match(profileOps, /store\.projSel = \{ kind: 'profile', id \}/)
  assert.doesNotMatch(profileOps, /store\.modal === 'gamemanager'/)
})
test('RI2-15 · GameManager conserva la semántica de datos en escenas guardadas', () => {
  const p={ game:{player:'fps'},activeSceneId:'s1',scenes:[{id:'s1',worldSettings:{gameManagerId:'gm1'}}],gameManagers:[normalizeGameManager({id:'gm1',player:'none',playerRules:{canJump:false,speedScale:2},camera:'c1',profile:'p1'})],profiles:[{id:'p1'}] }
  const restored=sceneGameConfig(JSON.parse(JSON.stringify(p)))
  assert.equal(Object.hasOwn(restored.config,'player'),false)
  assert.equal(restored.manager.legacyGameplay.player,'none')
  assert.equal(restored.rules.canJump,false)
  assert.equal(restored.rules.speedScale,2)
  assert.equal(restored.manager.camera,'c1')
  assert.equal(restored.manager.profile,'p1')
})
test('RI2-16 · selección de un objeto desmonta el inspector de recursos', () => {
  assert.match(objects, /export function selectObject\([\s\S]*?store\.projSel = null/)
  assert.match(dock, /<Inspector v-else v-show="tab === 'object'"/)
  assert.match(assets, /if \(!v\) \{ if \(sel\.value\.length\) sel\.value = \[\]; return \}/)
})
test('RI2-17 · cambio de pestaña no deja un recurso abierto en segundo plano', () => {
  assert.match(dock, /tab === 'object' && inspectedSelection\?\.kind === 'material'/)
  assert.match(dock, /tab === 'object' && inspectedSelection\?\.kind === 'gamemanager'/)
  assert.match(dock, /:key="inspectedSelection\.id"/)
})
test('RI2-18 · eliminación del recurso limpia únicamente su selección activa', () => {
  assert.match(materialOps, /store\.projSel\?\.kind === 'material' && store\.projSel\.id === id/)
  assert.match(managerOps, /store\.projSel\?\.kind === 'gamemanager' && store\.projSel\.id === id/)
  assert.match(managerOps, /for \(const scene of p\.scenes\)/)
})
test('RI2-19 · interfaces de ancho reducido conservan formularios verticales', () => {
  assert.match(mat, /min-width:0/)
  assert.match(gm, /flex-direction:column/)
  assert.match(gm, /flex-wrap:wrap/)
  assert.match(materialOps, /store\.ui\.drawer = 'inspector'/)
  assert.match(managerOps, /store\.ui\.drawer = 'inspector'/)
})
test('RI2-20 · selección de .post conserva preview y la prueba del Gate anterior', () => {
  assert.match(dock, /<ProfileEditor v-else-if=\"tab === 'object' && inspectedSelection\?\.kind === 'profile'/)
  assert.match(historical, /onBeforeUnmount/)
  assert.match(profileOps, /store\.editor\?\.previewProfile\?\.\(null\)/)
})
