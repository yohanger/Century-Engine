import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { getDef, makeObject } from '../engine/runtime/nodes/index.js'
import * as filters from '../engine/runtime/mesh/mesh-filter.js'
import { PRIMITIVES } from '../engine/runtime/geometry/primitives.js'
import { writeMesh, meshConsumers, meshDataOf } from '../engine/runtime/mesh/shared-mesh.js'
import { PBR_ENV } from '../engine/runtime/render/pbr.js'
import { finiteTuple, strictJson } from '../engine/runtime/numeric-integrity.js'

// Ejecuta el método de estado real; solo disco, notificaciones e historial son colaboradores.
const source = readFileSync(new URL('../apps/authoring/state/objects.js', import.meta.url), 'utf8')
  .replace(/^import[^\n]*\n/gm, '').replace(/^export\s+/gm, '')

function fixture() {
  const a = makeObject('mesh', 'stairs', { id: 'a' })
  const b = makeObject('mesh', 'stairs', { id: 'b', position: [7, 0, 0], scale: [2, 3, 4] })
  const store = { project: { objects: [a, b], meshes: [{ id: 'shared', mesh: a.props.mesh }] } }
  for (const obj of [a, b]) { obj.props.meshRef = 'shared'; delete obj.props.mesh }
  const previous = PBR_ENV.meshes
  PBR_ENV.meshes = store.project.meshes
  const nodes = new Map(), syncs = [], commits = [], notifications = []
  store.editor = { syncObject(id) {
    getDef('mesh').update(nodes.get(id), store.project.objects.find(obj => obj.id === id))
    syncs.push(id)
  } }
  for (const obj of [a, b]) { nodes.set(obj.id, getDef('mesh').build(obj)); store.editor.syncObject(obj.id) }
  syncs.length = 0
  const updateObject = runInNewContext(source + '\n;updateObject', {
    store, getObject: id => store.project.objects.find(obj => obj.id === id), getDef,
    ...filters, PRIMITIVES, writeMesh, meshConsumers, meshDataOf, finiteTuple,
    commit: label => commits.push(label), toast: message => notifications.push(message),
  })
  return { a, b, store, nodes, syncs, commits, notifications, updateObject,
    indices: id => nodes.get(id).userData.meshBody.geometry.index.count,
    close() {
      for (const root of nodes.values()) { root.userData.meshBody.geometry.dispose(); root.userData.mat.dispose() }
      PBR_ENV.meshes = previous
    },
  }
}

test('Regenerar escalera vinculada sincroniza todos los buffers y parámetros en un commit', () => {
  const f = fixture()
  try {
    const before = f.indices('b'), transform = JSON.stringify([f.b.position, f.b.rotation, f.b.scale])
    assert.equal(f.updateObject('a', { props: { steps: 12, sides: 'both', sideHeight: 2 } }), true)
    assert.notEqual(f.indices('b'), before)
    assert.equal(f.indices('a'), f.indices('b'))
    assert.equal(f.b.props.steps, 12)
    assert.equal(f.b.props.sides, 'both')
    assert.equal(f.b.props.sideHeight, 2)
    assert.equal(f.b.props.meshRef, 'shared')
    assert.equal(JSON.stringify([f.b.position, f.b.rotation, f.b.scale]), transform)
    assert.deepEqual([...f.syncs].sort(), ['a', 'b'])
    assert.equal(f.commits.length, 1)
  } finally { f.close() }
})

for (const axis of [0, 1, 2]) test(`Escala cero en eje ${axis} rechaza el cambio completo sin contaminar el estado`, () => {
  const f = fixture()
  try {
    f.a.scale[axis] = 0
    const before = strictJson(f.store.project)
    assert.equal(f.updateObject('a', { position: [9, 8, 7], props: { steps: 12 } }), false)
    assert.equal(strictJson(f.store.project), before)
    assert.equal(f.syncs.length, 0)
    assert.equal(f.commits.length, 0)
    assert.equal(f.notifications.length, 1)
  } finally { f.close() }
})

test('Recurso compartido ausente rechaza parámetros y Transform antes de mutar', () => {
  const f = fixture()
  try {
    f.store.project.meshes.length = 0
    const before = strictJson(f.store.project)
    assert.equal(f.updateObject('a', { scale: [2, 3, 4], props: { steps: 12 } }), false)
    assert.equal(strictJson(f.store.project), before)
    assert.equal(f.commits.length, 0)
  } finally { f.close() }
})
