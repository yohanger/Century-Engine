import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { validateNodeTree, validateNodeParent } from '../engine/runtime/nodes/hierarchy.js'
import { remapMeshSubtractSourceIds } from '../engine/runtime/mesh/mesh-subtract-source.js'
import { isTriMeshSource, remapTriMeshSourceIds } from '../engine/runtime/physics/trimesh-source.js'

const source = readFileSync(new URL('../apps/authoring/state/objects.js', import.meta.url), 'utf8')
const historySource = readFileSync(new URL('../apps/authoring/state/history.js', import.meta.url), 'utf8')
const body = (id = 'body') => ({ id, type: 'staticbody3d', parentId: null, name: id, scale: [1, 1, 1], props: { friction: 0.5, restitution: 0 } })
const mesh = (id = 'mesh', parentId = 'body') => ({ id, type: 'mesh', parentId, name: id, scale: [1, 1, 1], position: [0, 0, 0], rotation: [0, 0, 0], props: { mesh: { v: [[0, 0, 0]], f: [] } } })
const shape = (id = 'shape', sourceId = 'mesh', parentId = 'body') => ({ id, type: 'collisionshape3d', parentId, name: id, scale: [1, 1, 1], props: { disabled: false, shape: { type: 'TriMeshShape3D', sourceId } } })
const clone = (value) => JSON.parse(JSON.stringify(value))
let counter = 0

import { fixture as sceneFixture, histFixture } from './fixtures/editor/scene-operation-harness.mjs'
function fixture(objects = [body(), mesh(), shape()], selectedIds = ['mesh']) {
  const f=sceneFixture(objects,selectedIds)
  return {...f,log:f.logs}
}
function historyFixture(objects = [body(), mesh(), shape()]) {
  const f=histFixture(fixture(objects).store.project)
  f.hist.resetHistory()
  return {...f,history:f.hist}
}

test('eliminar la fuente de un TriMesh activo se bloquea sin alterar datos, selección ni historial', () => {
  const f = fixture()
  const before = clone(f.store.project)
  assert.equal(f.removeObject('mesh'), false)
  assert.deepEqual(f.store.project, before)
  assert.deepEqual(f.log.filter((x) => x[0] === 'commit'), [])
  assert.match(f.log.find((x) => x[0] === 'toast')[1], /utiliza una malla/)
})

test('eliminar el cuerpo físico completo elimina colisión y fuente conjuntamente', () => {
  const f = fixture(undefined, ['body'])
  assert.equal(f.removeSelected(), true)
  assert.equal(f.store.project.objects.length, 0)
  assert.equal(f.log.filter((x) => x[0] === 'commit').length, 1)
})

test('selección múltiple de malla y colisión se elimina atómicamente', () => {
  const f = fixture(undefined, ['mesh', 'shape'])
  assert.equal(f.removeSelected(), true)
  assert.deepEqual(f.store.project.objects.map((o) => o.id), ['body'])
  assert.equal(f.log.filter((x) => x[0] === 'commit').length, 1)
})

test('selección múltiple con malla referenciada externa se bloquea completa', () => {
  const f = fixture([body(), mesh(), shape(), mesh('other')], ['mesh', 'other'])
  const before = clone(f.store.project.objects)
  assert.equal(f.removeSelected(), false)
  assert.deepEqual(f.store.project.objects, before)
  assert.equal(f.log.some((x) => x[0] === 'remove'), false)
})

test('eliminar únicamente la colisión permite preservar la malla', () => {
  const f = fixture(undefined, ['shape'])
  assert.equal(f.removeObject('shape'), true)
  assert.deepEqual(f.store.project.objects.map((o) => o.id), ['body', 'mesh'])
})

test('duplicar un StaticBody3D redirige sourceId al nuevo mesh y conserva el original', () => {
  const f = fixture(undefined, ['body'])
  assert.equal(f.duplicateSelected(), true)
  const original = f.store.project.objects.slice(0, 3)
  const copied = f.store.project.objects.slice(3)
  const nextBody = copied.find((o) => o.type === 'staticbody3d')
  const nextMesh = copied.find((o) => o.type === 'mesh')
  const nextShape = copied.find((o) => o.type === 'collisionshape3d')
  assert.equal(nextMesh.parentId, nextBody.id)
  assert.equal(nextShape.props.shape.sourceId, nextMesh.id)
  assert.equal(original[2].props.shape.sourceId, 'mesh')
  assert.equal(validateNodeTree(f.store.project.objects).size, 6)
})

test('reparentado de fuente TriMesh fuera de su cuerpo se rechaza antes de mutar', () => {
  const nodes = [body(), mesh(), shape(), body('otherBody')]
  assert.throws(() => validateNodeParent(nodes, 'mesh', 'otherBody'), /origen fuera/)
  assert.equal(nodes[1].parentId, 'body')
})

test('Ctrl+Z y Ctrl+Y conservan los IDs y restauran la relación sourceId', () => {
  const f = historyFixture()
  f.store.project.objects = []
  f.history.commit('Eliminar StaticBody3D')
  f.history.undo()
  assert.deepEqual(f.store.project.objects.map((n) => n.id), ['body', 'mesh', 'shape'])
  assert.equal(f.store.project.objects[2].props.shape.sourceId, 'mesh')
  f.history.redo()
  assert.equal(f.store.project.objects.length, 0)
})

test('Undo/Redo rechaza snapshot físico inválido sin reemplazar objetos ni mover índice', () => {
  const f = historyFixture()
  f.store.project.objects = [body(), shape()]
  f.history.commit('Estado defectuoso')
  f.store.project.objects = [body(), mesh(), shape()]
  f.history.undo()
  const before = clone(f.store.project.objects)
  assert.throws(() => f.history.redo(), /origen fuera/)
  assert.deepEqual(f.store.project.objects, before)
  assert.equal(f.store.canRedo, true)
})

test('serializar escena restaurada mantiene fuente y jerarquía de TriMesh', () => {
  const nodes = clone([body(), mesh(), shape()])
  const restored = JSON.parse(JSON.stringify(nodes))
  assert.equal(restored[2].props.shape.sourceId, restored[1].id)
  assert.equal(validateNodeTree(restored).size, 3)
})

test('el remapeo por ID solo altera referencias de TriMesh incluidas en la copia', () => {
  const nodes = [shape('copy', 'mesh'), shape('other', 'untouched')]
  remapTriMeshSourceIds(nodes, new Map([['mesh', 'copyMesh']]))
  assert.equal(nodes[0].props.shape.sourceId, 'copyMesh')
  assert.equal(nodes[1].props.shape.sourceId, 'untouched')
})
