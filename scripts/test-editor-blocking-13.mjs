import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import * as THREE from 'three'
import { makeObject } from '../engine/runtime/nodes/index.js'
import { isTransformTarget } from '../apps/authoring/editor/transform-target.js'
import { removedNodeMobility } from '../engine/integrations/radiance/removal-mobility.js'
import { mobilityResolver } from '../engine/runtime/nodes/mobility.js'
import { finiteTuple } from '../engine/runtime/numeric-integrity.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const body = path => read(path).replace(/^import[^\n]*\n/gm, '').replace(/^export\s+/gm, '')
function fixture(objects, selectedIds) {
  const store = { project: { objects }, selectedIds, selectedId: selectedIds.at(-1) }
  const tree = runInNewContext(body('apps/authoring/state/tree.js') + '\n;({getObject,selectionRoots})', { store, toRaw: v => v })
  const methods = runInNewContext(body('apps/authoring/editor/gizmo.js') + '\n;gizmoMethods', {
    ...tree, store, THREE, isTransformTarget, finiteTuple, DEG: Math.PI / 180,
  })
  const nodes = new Map(objects.map(obj => {
    const node = new THREE.Group(); node.userData = { id: obj.id, kind: 'object' }
    return [obj.id, node]
  }))
  const syncs = [], starts = [], control = { object: nodes.get(store.selectedId), mode: 'translate', dragging: true,
    pointerUp() {}, setTranslationSnap() {}, setRotationSnap() {}, setScaleSnap() {},
  }
  const editor = Object.assign({ nodes, _continuousGrab: { begin(...args) { starts.push(args) }, end() {} },
    _tcs: () => [control], lastClient: { x: 10, y: 10 },
    _lockedChain(id) { for (let obj = tree.getObject(id); obj; obj = tree.getObject(obj.parentId)) if (obj.locked) return true; return false },
    vp: { controls: {}, requestRender() {} }, _updateBoxes() {}, syncObject: id => syncs.push(id),
  }, methods)
  // El método real también enumera tcScl/tc/tcRot.
  editor.tc = control; editor.tcScl = {}; editor.tcRot = {}
  return { store, nodes, editor, control, starts, syncs, ...tree }
}

test('Node lógico no recibe Transform ni captura de gizmo aunque exista un control obsoleto', () => {
  const node = makeObject('node', 'node', { id: 'logic', props: { progress: 'keep' } })
  const before = JSON.stringify(node), f = fixture([node], ['logic'])
  assert.equal(isTransformTarget(node), false)
  assert.doesNotThrow(() => f.editor._continuousGizmoStart(f.control))
  assert.equal(f.starts.length, 0)
  assert.equal(f.editor._gizmoTarget(f.control).obj, null)
  assert.equal(JSON.stringify(node), before)
})

for (const key of ['position', 'rotation', 'scale']) test(`Gizmo ignora ${key} ausente sin inventar campos en la escena`, () => {
  const obj = makeObject('mesh', 'cube', { id: 'incomplete' }); delete obj[key]
  const f = fixture([obj], [obj.id]), before = JSON.stringify(obj)
  assert.doesNotThrow(() => f.editor._continuousGizmoStart(f.control))
  assert.equal(f.starts.length, 0)
  assert.equal(JSON.stringify(obj), before)
})

test('Selección mixta filtra Node antes de eliminar descendientes seleccionados', () => {
  const logic = makeObject('node', 'node', { id: 'logic' })
  const child = makeObject('mesh', 'cube', { id: 'child', parentId: logic.id })
  const other = makeObject('mesh', 'sphere', { id: 'other' })
  const f = fixture([logic, child, other], [logic.id, child.id, other.id])
  assert.deepEqual(Array.from(f.editor._multiTargets()), ['child', 'other'])
  assert.deepEqual(Array.from(f.selectionRoots()), ['logic', 'other'])
  logic.locked = true
  assert.deepEqual(Array.from(f.editor._multiTargets()), ['other'])
})

test('Gizmo conserva snapshot y cancelación de una malla con sus datos completos', () => {
  const obj = makeObject('mesh', 'cube', { id: 'mesh', position: [2, 3, 4] })
  const f = fixture([obj], [obj.id]), before = JSON.stringify(obj)
  f.editor._continuousGizmoStart(f.control)
  assert.equal(f.starts.length, 1)
  assert.deepEqual(Array.from(f.editor._continuousDrag.objects[0].position), [2, 3, 4])
  obj.position = [9, 8, 7]
  f.editor._continuousGizmoCancel(f.control)
  assert.equal(JSON.stringify(obj), before)
  assert.deepEqual(f.syncs, ['mesh'])
})

test('Clasificación de retirada usa los receptores anteriores y conserva los Movable', () => {
  const root = new THREE.Group(), mesh = new THREE.Mesh()
  root.add(mesh)
  assert.equal(removedNodeMobility(root, new Map([[mesh, { mobility: 'Movable' }]])), 'Movable')
  assert.equal(removedNodeMobility(root, new Map([[mesh, { mobility: 'Static' }]])), 'Static')
  assert.equal(removedNodeMobility(root, new Map()), 'Static')
  mesh.geometry.dispose(); mesh.material.dispose()
})

test('Una retirada mixta o desconocida invalida iluminación; un helper no cambia la movilidad', () => {
  const a = { isMesh: true, children: [] }, b = { isMesh: true, children: [] }
  const root = { children: [a, b] }, receivers = new Map([[a, { mobility: 'Movable' }], [b, { mobility: 'Static' }]])
  assert.equal(removedNodeMobility(root, receivers), 'Static')
  b.userData = { helper: true }
  assert.equal(removedNodeMobility(root, receivers), 'Movable')
})

test('La validación de padres ausentes sigue activa para nodos vivos', () => {
  const obj = makeObject('mesh', 'cube', { id: 'orphan', parentId: 'missing' })
  assert.throws(() => mobilityResolver([obj])(obj), /Padre de movilidad inexistente/)
})
