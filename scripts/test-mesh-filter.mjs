import test from 'node:test'
import assert from 'node:assert/strict'
import { allDefs, makeObject, getDef } from '../engine/runtime/nodes/index.js'
import { MESH_FILTERS, createMeshFilter, meshFilterKind, stairFilterMesh } from '../engine/runtime/mesh/mesh-filter.js'
import { finiteMeshRecord } from '../engine/runtime/numeric-integrity.js'
import { shiftANodeCatalog } from '../apps/authoring/add-menu-catalog.js'
import { PolyMesh } from '../engine/runtime/mesh/polymesh.js'

test('El catálogo ofrece un solo Mesh y conserva la fábrica de escenas antiguas', () => {
  const items = shiftANodeCatalog(allDefs())
  assert.equal(items.filter(item => item.type === 'mesh').length, 1)
  assert.equal(items.find(item => item.type === 'mesh').label, 'Mesh')
  assert.ok(!items.some(item => item.type === 'primitive'))
  const mesh = makeObject('mesh', 'mesh')
  assert.equal(mesh.props.meshFilter, 'cube')
  assert.ok(mesh.props.mesh.f.length)
  assert.equal(makeObject('primitive', 'box').type, 'primitive')
  assert.ok(getDef('primitive').build)
})

for (const kind of Object.keys(MESH_FILTERS)) test(`Mesh Filter fabrica ${kind} editable y serializable`, () => {
  const result = createMeshFilter(kind)
  assert.equal(result.kind, kind)
  assert.equal(result.props.meshFilter, kind)
  assert.ok(result.props.mesh.v.length >= 3)
  assert.ok(result.props.mesh.v.every(Number.isFinite))
  const restored = PolyMesh.fromJSON(JSON.parse(JSON.stringify(result.props.mesh)))
  assert.equal(restored.v.length * 3, result.props.mesh.v.length)
  assert.deepEqual(restored.f, result.props.mesh.f)
})

test('El filtro de mallas anteriores se obtiene sin regenerar ni cambiar sus datos', () => {
  const legacy = { type: 'mesh', kind: 'torus', props: { mesh: { v: [9, 8, 7] } } }
  const before = JSON.stringify(legacy)
  assert.equal(meshFilterKind(legacy), 'torus')
  assert.equal(meshFilterKind({ type: 'primitive', kind: 'box' }), 'cube')
  assert.equal(JSON.stringify(legacy), before)
})

test('Restablecer la misma forma invalida la geometría aunque rev se haya reutilizado', () => {
  const obj = makeObject('mesh', 'cube', { id: 'same-revision' })
  const def = getDef('mesh'), root = def.build(obj)
  def.update(root, obj)
  const before = root.userData.meshBody.geometry
  const rev = obj.props.mesh.rev
  obj.props.mesh = createMeshFilter('sphere').props.mesh
  obj.props.mesh.rev = rev
  def.update(root, obj)
  assert.notEqual(root.userData.meshBody.geometry, before)
  assert.ok(root.userData.meshBody.geometry.getAttribute('position').count > 24)
  root.userData.meshBody.geometry.dispose()
  root.userData.mat.dispose()
})

for (const scale of [[0, 3, 6], [3, 0, 6], [3, 3, 0], [NaN, 3, 6], [3, Infinity, 6]]) {
  test(`Escalera rechaza escala no regenerable ${scale}`, () => {
    assert.equal(stairFilterMesh(scale, { steps: 12 }), null)
  })
}

test('Escalera regenerada con escala no uniforme o reflejada conserva datos finitos', () => {
  for (const scale of [[3, 3, 6], [2, 4, 7], [-3, 3, 6]]) {
    assert.ok(finiteMeshRecord(stairFilterMesh(scale, { steps: 12 })))
  }
})
