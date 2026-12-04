import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const ui=src('apps/editor/ui/components/ScenePanel.vue')
const project=src('apps/authoring/project.js')
const checks=[
 ['S02-01: grupos de escena y nivel únicos',()=>{
  for(const g of ['scene','world'])assert.equal((ui.match(new RegExp('data-owner-group="'+g+'"','g'))||[]).length,1)
 }],
 ['S02-02: orden de grupos',()=>assert.ok(ui.indexOf('data-owner-group="scene"')<ui.indexOf('data-owner-group="world"'))],
 ['S02-03: GameManager y transiciones son escena',()=>{
  const i=ui.indexOf('data-owner-group="world"');assert.ok(ui.indexOf('<h4>GameManager</h4>')<i);assert.ok(ui.indexOf('Transiciones de pantalla')<i)
 }],
 ['S02-04: nivel permanece en configuración de escena',()=>{
  assert.ok(ui.indexOf(' />Nivel</summary>')>ui.indexOf('data-owner-group="world"'));assert.match(ui,/env\(\)\.level/)
 }],
 ['S02-16: modelo de escena persiste environment sin schema nuevo',()=>{assert.match(project,/SCENE_KEYS = \['objects', 'environment', 'terrain', 'signalConnections'\]/);assert.match(project,/environment: toRaw\(project\.environment\)/)}],
 ['S02-18: estilo usa tokens existentes',()=>{assert.match(ui,/background: var\(--g-800\)/);assert.match(ui,/border: 1px solid var\(--hair\)/)}],
 ['S02-20: panel estrecho usa minmax y min-width',()=>{assert.match(ui,/grid-template-columns: minmax\(0, 96px\) minmax\(0, 1fr\)/);assert.match(ui,/\.ownership-group \{[^}]*min-width: 0/)}],
 ['S02-21: elementos de transición no desaparecen',()=>{for (const t of ['Fade In al entrar','Fade Out al salir','Duración de salida','Duración de entrada','Espera inicial'])assert.ok(ui.includes(t))}],
 ['S02-22: persistencia del GameManager conservada',()=>{assert.match(ui,/@change="assignSceneGameManager\(/);assert.match(ui,/@click="newManagerHere"/)}],
 ['S02-23: no campos de clima en script ni eventos',()=>{assert.doesNotMatch(ui,/emit\('event'/);assert.doesNotMatch(ui,/addEventListener\(/)}],
]
for(const [name,fn] of checks)test(name,fn)
