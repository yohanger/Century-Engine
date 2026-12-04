// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica la resolución, los límites y la identidad de materiales de contacto.
import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizePhysicsMaterial, normalizePhysicsMaterials, resolvePhysicsContact, validatePhysicsMaterialReferences } from '../engine/runtime/physics/physics-material.js'
import { writeAssetDrag, resolveAssetDrop } from '../apps/authoring/editor/asset-drop.js'
const resource = () => ({ id: 'pm_a', name: 'Ice.physmaterial', folder: 'Assets/PhysicsMaterials', friction: .05, restitution: .8 })
const body = (type = 'rigidbody3d', physicsMaterialId = 'pm_a') => ({ type, props: { mass: 8, gravityScale: 2, friction: .5, restitution: .1, physicsMaterialId } })
test('Un recurso físico compartido conserva valores locales y las demás propiedades', () => {
  const m = resource(), a = body(), b = body('staticbody3d')
  assert.equal(resolvePhysicsContact(a, [m]).friction, .05)
  assert.equal(resolvePhysicsContact(b, [m]).restitution, .8)
  m.friction = .7
  assert.equal(resolvePhysicsContact(a, [m]).friction, .7)
  assert.equal(resolvePhysicsContact(b, [m]).friction, .7)
  assert.equal(a.props.friction, .5)
  assert.equal(resolvePhysicsContact(a, [m]).mass, 8)
  assert.equal(resolvePhysicsContact(a, [m]).gravityScale, 2)
  a.props.physicsMaterialId = ''
  assert.strictEqual(resolvePhysicsContact(a, [m]), a.props)
})
test('La colección valida límites, rutas e identidad sin mutar el recurso', () => {
  const m = resource(); assert.deepEqual(normalizePhysicsMaterial(m), m)
  assert.deepEqual(normalizePhysicsMaterials(undefined), [])
  for (const patch of [{friction: -1},{friction: NaN},{restitution: 2},{restitution: '1'},{name:'../a.physmaterial'},{folder:'Assets/../bad'},{id:''}])
    assert.throws(() => normalizePhysicsMaterial({...m,...patch}), /Physics Material/)
  assert.throws(() => normalizePhysicsMaterials([m,m]), /duplicado/)
})
test('Una referencia incompatible o ausente nunca se convierte silenciosamente en contacto local', () => {
  assert.throws(() => resolvePhysicsContact(body(), []), /inexistente/)
  assert.throws(() => resolvePhysicsContact(body('characterbody3d'), [resource()]), /consumidor/)
  assert.throws(() => validatePhysicsMaterialReferences([body('rigidbody3d',null)], [resource()]), /consumidor/)
  assert.doesNotThrow(() => validatePhysicsMaterialReferences([body()], [resource()]))
})
test('Drag and drop conserva el tipo del recurso y valida la identidad frente al catálogo', () => {
  const values = new Map(), transfer = {setData:(k,v)=>values.set(k,v),getData:k=>values.get(k)||''}
  const entry = { kind:'physicsmaterial', id:'pm_a', ref:resource() }
  assert.equal(writeAssetDrag(transfer,[entry]),true)
  assert.strictEqual(resolveAssetDrop(transfer,[entry],{kinds:['physicsmaterial']}),entry)
  assert.equal(resolveAssetDrop(transfer,[entry],{kinds:['material']}),null)
  assert.equal(resolveAssetDrop(transfer,[],{kinds:['physicsmaterial']}),null)
})
