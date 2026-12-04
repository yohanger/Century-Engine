// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verificación de tipos de nodos y referencias autoradas mediante el analizador productivo.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NODE_HANDLE_TYPES, NODE_OWNER_TYPES } from '../apps/authoring/events/node-handle-types.js'
import { createTypeEngine, parseDts } from '../apps/authoring/editor/types.js'
import { createAnalysis, scriptRoots } from '../apps/authoring/editor/analysis.js'
import { projectDts, projectNodeReferences, scriptOwnerTypes } from '../apps/authoring/vscode/files.js'
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const api = read('apps/authoring/events/game-api.d.ts')
const meta = { scenes: [{ id: 's' }], scripts: [{ id: 'script', name: 'owner.js', folder: 'Assets/Scripts', execution: 'node' }], prefabs: [{ id: 'prefab', name: 'ActorPrefab', objects: [{ id: 'p', name: 'PrefabRoot', type: 'characterbody3d' }] }] }
const objects = [{ id: 'root', name: 'Root', type: 'group' }, { id: 'n', name: 'Jugador', type: 'characterbody3d', parentId: 'root', scriptIds: ['script'] }, { id: 'l', name: 'Luz', type: 'light' }]
const scenes = new Map([['s', { objects }]])
const engine = createTypeEngine(api + '\n' + projectDts(meta, scenes))
const roots = scriptRoots('nodeScript', 'characterbody3d')
const type = (expr, source = '') => engine.evaluate(expr, engine.contextAt(source, source.length, roots)).type
const members = (expr, source = '') => engine.membersAfter(expr, engine.contextAt(source, source.length, roots))?.list.map(m => m.name) || []
const parsed = parseDts(api)
const inventory = read('docs/qa/SCRIPTING-S01-G001/NATIVE_TYPES_STATIC_INVENTORY.csv').trim().split(/\r?\n/).slice(1).map(row => row.split(',')[0])
inventory.push('animationtree')
for (const native of inventory) test(`Declaración y propietario de ${native}`, () => {
  const handle = NODE_HANDLE_TYPES[native], owner = NODE_OWNER_TYPES[native]
  assert.ok(handle && owner)
  assert.ok(parsed.interfaces.get(handle).members.some(m => m.name === 'type' && m.type.replace(/["']/g, '') === native))
  assert.ok(parsed.interfaces.get(owner).extends.includes(handle))
  assert.equal(scriptRoots('nodeScript', native).node, owner)
})
test('Inventario de declaraciones y copia de extensión', () => {
  assert.equal(inventory.length, 42)
  assert.deepEqual(Object.keys(NODE_HANDLE_TYPES).sort(), inventory.sort())
  assert.equal(api, read('platforms/vscode-extension/media/game-api.d.ts'))
})
test('Referencias literales ID, nombre y ruta absoluta', () => {
  for (const ref of ['n', 'Jugador', '/Root/Jugador', '/root/n']) assert.match(type(`game.node(${JSON.stringify(ref)})`), /^CharacterBody3DHandle/)
  assert.match(type('node.get_node("/Root/Jugador")'), /^CharacterBody3DHandle/)
  assert.match(type('game.node("Luz")'), /^LightNodeHandle/)
  assert.ok(members('game.node("Jugador")').includes('velocity'))
  assert.ok(!members('game.node("Luz")').includes('velocity'))
  assert.ok(!members('game.node("Jugador")').includes('expose'))
  assert.ok(members('node').includes('expose'))
})
test('Referencias desconocidas y expresiones dinámicas no se especializan', () => {
  for (const expr of ['game.node("Ausente")', 'game.node("Jugador" + sufijo)', 'game.node(variable)', 'node.get_node("../Luz")']) assert.match(type(expr), /^NodeHandle/)
})
test('Colisiones y escenas incompletas no producen especializaciones', () => {
  const duplicate = new Map([['s', { objects: [...objects, { id: 'other', name: 'jugador', type: 'light' }] }]])
  assert.equal(projectNodeReferences(meta, duplicate).has('Jugador'), false)
  assert.equal(projectNodeReferences({ ...meta, scenes: [{ id: 's' }, { id: 'missing' }] }, scenes).size, 0)
  assert.equal(projectNodeReferences(meta, new Map([['s', undefined]])).size, 0)
})
test('Prefab raíz y propietario único', () => {
  assert.match(type('game.prefabs.instantiate("ActorPrefab")'), /^CharacterBody3DHandle/)
  assert.equal(JSON.parse(scriptOwnerTypes(meta, scenes)).handles['Assets/Scripts/owner.js'], NODE_OWNER_TYPES.characterbody3d)
  const incompatible = { ...meta, prefabs: [{ objects: [{ type: 'light', scriptIds: ['script'] }] }] }
  assert.deepEqual(JSON.parse(scriptOwnerTypes(incompatible, scenes)).handles, {})
})
test('Firma contextual', () => {
  const analysis = createAnalysis(api + '\n' + projectDts(meta, scenes))
  const src = 'game.node("Jugador")'
  const sig = analysis.signatureAt(src, src.length - 1, roots)
  assert.match(sig.entries[sig.active].ret, /^CharacterBody3DHandle/)
})
test('Diagnóstico con el parser real de Code', async () => {
  const { javascriptLanguage } = await import('@codemirror/lang-javascript')
  const analysis = createAnalysis(api + '\n' + projectDts(meta, scenes))
  const source = 'game.node("Luz").velocity;'
  const diagnostics = analysis.diagnose(source, { context: 'nodeScript', ownerType: 'light', tree: javascriptLanguage.parser.parse(source) })
  assert.ok(diagnostics.some(d => d.message.includes('velocity')))
})
