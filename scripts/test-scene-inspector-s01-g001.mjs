// Gate LF-SCENE-INSPECTOR-S01-G001 — las herramientas de edición no son propiedades de Escena.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { snapEnabled, snapStep } from '../apps/authoring/editor/snap.js'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const scene = read('apps/editor/ui/components/ScenePanel.vue')
const toolbar = read('apps/editor/ui/components/Toolbar.vue')
const snap = read('apps/editor/ui/components/SnapControls.vue')
const view = read('apps/editor/ui/components/ViewBar.vue')
const project = read('apps/authoring/project.js')

test('SCENE-01 · Escena deja de mostrar el apartado Cuadrícula y snap', () => {
  assert.doesNotMatch(scene, /Cuadrícula y snap/)
  for (const key of ['moveSnapOn', 'rotateSnapOn', 'scaleSnapOn', 'gridSize', 'rotSnap', 'scaleSnap']) {
    assert.equal(scene.includes(key), false, `ScenePanel debe dejar ${key} a SnapControls`)
  }
})

test('SCENE-02 · mantiene presentación y referencias en sus autoridades efectivas', () => {
  for (const title of ['Nivel','Streaming de escenas','Transiciones de pantalla','Hornear Mapa']) assert.ok(scene.includes(title), title)
  const world = read('apps/editor/ui/components/WorldSettingsPanel.vue')
  assert.match(world, /assignSceneGameManager\(\$event\.target\.value\)/)
  assert.match(world, /Iluminación construida/)
  assert.doesNotMatch(scene, /assignSceneGameManager|Iluminación celestial|Clima y atmósfera|Nubes/)
  assert.match(scene, /changeTransition\(\{ \.\.\.SCENE_FADE_DEFAULTS \}\)/)
})

test('SCENE-03 · Toolbar conserva el SnapControls existente sin introducir un duplicado', () => {
  assert.match(toolbar, /import SnapControls from '\.\/SnapControls\.vue'/)
  assert.equal((toolbar.match(/<SnapControls\s*\/>/g) || []).length, 1)
  assert.equal((snap.match(/data-testid="snap-controls"/g) || []).length, 1)
})

test('SCENE-04 · SnapControls sigue administrando los tres modos y sus pasos', () => {
  for (const key of ['moveSnapOn', 'rotateSnapOn', 'scaleSnapOn', 'gridSize', 'rotSnap', 'scaleSnap']) {
    assert.match(snap, new RegExp(`'${key}'`), key)
  }
  assert.match(snap, /updateSettings\(\{ \[key\]: !on\(mode\) \}\)/)
  assert.match(snap, /updateSettings\(\{ \[key\]: n \}\)/)
})

test('SCENE-05 · cuadrícula sigue en ViewBar como ajuste editorial', () => {
  assert.match(view, /'view\.grid', 'Rejilla'/)
  assert.match(view, /store\.view/)
})

test('SCENE-06 · se mantiene el estado legado de snapping', () => {
  for (const mode of ['translate','rotate','scale']) {
    assert.equal(snapEnabled({snap: false}, mode), false)
    assert.equal(snapEnabled({snap: true}, mode), true)
  }
})

test('SCENE-07 · los tres pasos continúan funcionando sin necesidad de Escena', () => {
  const cfg = {snap:true, moveSnapOn:true, rotateSnapOn:true, scaleSnapOn:true, gridSize:0.25, rotSnap:45, scaleSnap:0.1}
  assert.equal(snapStep(cfg, 'translate'), 0.25)
  assert.equal(snapStep(cfg, 'rotate'), 45)
  assert.equal(snapStep(cfg, 'scale'), 0.1)
  assert.equal(snapEnabled({...cfg, rotateSnapOn: false},'rotate'), false)
})

test('SCENE-08 · se conserva la migración de valores antiguos en proyectos existentes', () => {
  for (const key of ['moveSnapOn','rotateSnapOn','scaleSnapOn']) {
    assert.ok(project.includes(`${key}: oldSnap.${key} ?? oldSnap.snap ?? true`), key)
  }
})

test('SCENE-09 · Editor y Mesh Edit siguen consumiendo un único snap', () => {
  const editor = read('apps/authoring/editor.js'), mesh = read('apps/authoring/mesh/session.js'), modal = read('apps/authoring/mesh/session-modal.js')
  for (const mode of ['translate','rotate','scale']) {
    assert.ok(editor.includes(`snapEnabled(s, '${mode}')`), mode)
    assert.ok(modal.includes(`useSnap('${mode}')`), mode)
    assert.ok(modal.includes(`snapStep(settings, '${mode}')`), mode)
  }
  assert.match(mesh,/snapEnabled\(settings, 'translate'\)/)
  assert.match(modal,/snapEnabled\(settings, mode\)/)
  assert.match(modal,/from '\.\.\/editor\/snap\.js'/)
})

test('SCENE-10 · la exportación conserva su ajuste sin un bloque obsoleto en Escena', () => {
  const modal=read('apps/editor/ui/components/ExportModal.vue'), exporter=read('apps/authoring/exporter.js')
  assert.doesNotMatch(scene,/exportPath/)
  assert.match(modal,/ref\(store\.project\.settings\.exportPath\)/)
  assert.match(modal,/updateSettings\(\{ exportPath: resPath\.value \}\)/)
  assert.match(exporter,/project\.settings\?\.exportPath/)
  assert.match(project,/exportPath: 'res:\/\/levels\/'/)
})

test('SCENE-11 · el retiro de controles no modifica el estado serializado de Escena', () => {
  assert.match(scene, /const env = \(\) => store\.project\.environment/)
  assert.match(scene, /:values=\"env\(\)\.level\" @commit=\"commit\('Presentación del nivel'\)\"/)
  assert.doesNotMatch(scene, /delete store\.project\.settings/)
})
