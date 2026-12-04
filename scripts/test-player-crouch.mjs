import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createFirstPersonResources } from '../apps/authoring/templates/fps-player.js'
import { NodeBodyRuntime } from '../engine/runtime/physics/node-bodies.js'
import { JoltWorld, loadJolt } from '../engine/runtime/physics/jolt.js'
import { makeObject } from '../engine/runtime/nodes/index.js'
import { normalizeLevelRules } from '../engine/runtime/game-manager.js'
import { InputState } from '../engine/runtime/input/inputmap.js'
import { inputMethods } from '../engine/runtime/events/play-input.js'
import { Game } from '../engine/runtime/events/interpreter.js'
import { analyzeScriptEditables, editableValuesForNode } from '../engine/runtime/scene/script-editables.js'
import { compileScript } from '../engine/runtime/host.js'

const dt = 1 / 60

async function fixture() {
  const phys = new JoltWorld(await loadJolt())
  let serial = 0
  const { scripts, prefabs } = createFirstPersonResources({ uid: () => `qa-${++serial}`, makeObject })
  const objects = prefabs[0].objects
  objects[0].position = [3, 4, 0]
  const bodyObject = objects.find(o => o.type === 'characterbody3d')
  const cameraObject = objects.find(o => o.type === 'camera')
  objects.push(
    makeObject('staticbody3d', 'staticbody3d', { id: 'floor', position: [0, -.5, 0] }),
    makeObject('collisionshape3d', 'collisionshape3d', { id: 'floor-shape', parentId: 'floor', props: { shape: { type: 'BoxShape3D', size: [40, 1, 40] } } }),
    makeObject('staticbody3d', 'staticbody3d', { id: 'ceiling', position: [0, 1.6, 0] }),
    makeObject('collisionshape3d', 'collisionshape3d', { id: 'roof', parentId: 'ceiling', props: { shape: { type: 'BoxShape3D', size: [1.8, .4, 1.8] } } }),
  )
  const nodes = new Map(objects.map(obj => {
    const node = new THREE.Object3D()
    node.position.fromArray(obj.position)
    return [obj.id, node]
  }))
  for (const obj of objects) if (obj.parentId) nodes.get(obj.parentId).add(nodes.get(obj.id))
  const play = { phys, ed: { nodes }, project: { objects }, colliders: [], _bodies: [], _nodeEnabled: () => true,
    input: new InputState(), on: true, _referenceSession: 1, _controlMode: () => 'free' }
  const bodies = new NodeBodyRuntime(play, 1)
  try {
    bodies.start()
    phys.finalize()
    const spatial = bodies.spatial, id = bodyObject.id
    const actual = () => spatial.characterState(id)
    const camera = { id: cameraObject.id, type: 'camera', is_valid: () => true,
      get position() { return nodes.get(cameraObject.id).position.toArray() },
      set position(v) { nodes.get(cameraObject.id).position.fromArray(v) } }
    // Solo se sustituye el transporte del handle; la cápsula, los contactos y velocidades son de Jolt real.
    const node = { id, get_node: name => name === 'VistaFPS' ? camera : null, rotation: [0, 0, 0],
      get velocity() { return actual().velocity }, set velocity(v) { spatial.setVelocity(id, v) },
      get ground() { return actual().ground }, get onFloor() { return actual().onFloor },
      configureMotion: patch => spatial.configureCharacterMotion(id, patch),
      resizeCapsule: (radius, height) => spatial.resizeCharacterCapsule(id, { radius, height }, { allowBlocked: true }) }
    const signals = [], pending = [], interpreter = new Game()
    interpreter.api.on('crouch', value => signals.push(value))
    const level = normalizeLevelRules()
    const game = { level, input: inputMethods._inputApi.call(play), camera: { active: { kind: 'camera3d', id: camera.id } },
      emit: (name, value) => { const promise = interpreter.api.emit(name, value); pending.push(promise); return promise } }
    const resource = scripts[0], parsed = analyzeScriptEditables(resource.code)
    assert.deepEqual(parsed.diagnostics, [])
    const script = compileScript(['game','node','__centuryEditableValues'], parsed.source + '\nreturn {_ready,_process,_physics_process}')(console)(game,node,editableValuesForNode(bodyObject,resource.id,parsed.fields))
    script._ready()
    const body = spatial.characters.get(id)
    const trace = []
    const frame = (steps = 1) => {
      play.input.step()
      script._process(dt * steps)
      for (let i = 0; i < steps; i++) {
        const before = actual()
        script._physics_process(dt)
        const requested = node.velocity
        phys.step(dt)
        trace.push({ before, requested, after: actual(), edge: play.input.justPressed('jump'), capsule: { ...body.capsule } })
        if (trace.length > 300) trace.shift()
      }
    }
    const wait = (predicate, message, frames = 300) => {
      for (let i = 0; i < frames && !predicate(); i++) frame()
      assert.ok(predicate(), `${message}: ${JSON.stringify({ state: actual(), capsule: body.capsule, trace: trace.slice(-12) })}`)
    }
    wait(() => node.onFloor, 'No aterrizó en Jolt')
    return { phys, bodies, body, actual, camera, level, signals, pending, trace, frame, wait, input: play.input, id,
      dispose: () => { try { bodies.dispose() } finally { phys.dispose() } } }
  } catch (error) { try { bodies.dispose() } finally { phys.dispose() }; throw error }
}

test('La escena permite agacharse salvo que se desactive el permiso', () => {
  assert.equal(normalizeLevelRules().canCrouch, true)
  assert.equal(normalizeLevelRules({ canCrouch: false }).canCrouch, false)
})

test('El Prefab encoge la cápsula real, baja la cámara y permanece agachado bajo un techo', async () => {
  const f = await fixture()
  try {
    const native = f.body.character
    f.input.set('ControlLeft', 1)
    f.wait(() => f.body.capsule.height < 1.8 && f.camera.position[1] < 1.25, 'No se agachó')
    assert.equal(f.body.capsule.height, 1.8 * .6)
    f.input.set('KeyA', 1)
    f.wait(() => Math.abs(f.actual().position[0]) < .15, 'No llegó bajo el techo')
    assert.ok(Math.hypot(f.actual().velocity[0], f.actual().velocity[2]) <= 4.3 * .45 + 1e-6)
    f.input.set('KeyA', 0); f.input.set('ControlLeft', 0)
    for (let i = 0; i < 30; i++) f.frame()
    assert.equal(f.body.capsule.height, 1.8 * .6, 'La cápsula penetró el techo')
    f.input.set('KeyD', 1)
    f.wait(() => f.actual().position[0] > 2 && f.body.capsule.height === 1.8, 'No recuperó altura fuera del techo')
    f.input.set('KeyD', 0)
    f.wait(() => f.camera.position[1] > 1.55, 'No recuperó altura de cámara')
    assert.equal(f.body.character, native)
    await Promise.all(f.pending)
    assert.deepEqual(f.signals, [{on:true,nodeId:f.id},{on:false,nodeId:f.id}])
    f.level.canCrouch = false; f.input.set('ControlLeft', 1)
    for (let i = 0; i < 20; i++) f.frame()
    assert.equal(f.body.capsule.height,1.8)
  } finally { f.dispose() }
})

for (const afterCrouch of [false, true]) test(`Salto físico del Prefab ${afterCrouch ? 'tras recuperar postura' : 'desde reposo'} conserva el flanco entre frames`, async () => {
  const f = await fixture()
  try {
    if (afterCrouch) {
      f.input.set('ControlLeft',1);f.wait(()=>f.camera.position[1]<1.25,'No se agachó')
      f.input.set('ControlLeft',0);f.wait(()=>f.camera.position[1]>1.55&&f.actual().onFloor,'No recuperó postura')
    }
    f.trace.length = 0
    f.input.set('Space',1);f.frame(0)
    f.input.set('Space',0);f.frame(2)
    f.wait(()=>f.actual().velocity[1]>1&&!f.actual().onFloor,'Salto físico no despegó')
    assert.ok(f.trace.some(s=>s.requested[1]>1), 'El script no solicitó velocidad vertical')
    assert.ok(f.trace.some(s=>s.after.velocity[1]>1&&!s.after.onFloor), 'Jolt no produjo despegue')
    await Promise.all(f.pending)
  } finally { f.dispose() }
})
