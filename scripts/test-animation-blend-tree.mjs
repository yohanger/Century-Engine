// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Pruebas del grafo y reproducción de animación.
import assert from 'node:assert/strict'
import test from 'node:test'
import { AnimationClip, Group, NumberKeyframeTrack } from 'three'
import { makeObject, getDef } from '../engine/runtime/nodes/index.js'
import { buildLfproj, parseLfproj } from '../apps/authoring/lfproj.js'
import { createProjectData, fileKind, splitProject } from '../apps/authoring/project.js'
import { shiftANodeCatalog } from '../apps/authoring/add-menu-catalog.js'
import { animMethods } from '../engine/runtime/events/play-anim.js'
import { blendSpaceWeights, newBlendNode, newBlendTree, normalizeBlendTree, STATE_ANY, STATE_ENTRY, STATE_EXIT } from '../engine/runtime/anim/blend-tree.js'
import { modelsMethods } from '../engine/runtime/scene/models.js'
import { motionGraphTargets } from '../engine/runtime/events/graphic-motion.js'
import { BlendTreePlayer } from '../engine/runtime/anim/blend-tree-player.js'

function graph(kind, { shot = false } = {}) {
  const data = newBlendTree()
  const a = { ...newBlendNode('animation', data.nodes), id: 'a', name: 'A', clip: 'Reposo' }
  data.nodes.push(a)
  const b = { ...newBlendNode('animation', data.nodes), id: 'b', name: 'B', clip: 'Avance' }
  data.nodes.push(b)
  const mix = { ...newBlendNode(kind, data.nodes), id: 'mix', inputs: ['a', 'b'] }
  if (shot) Object.assign(mix, { fadeIn: 0, fadeOut: 0 })
  data.nodes.push(mix)
  data.nodes[0].inputs[0] = 'mix'
  return data
}

function clips() {
  return [
    new AnimationClip('Reposo', 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [0, 0])]),
    new AnimationClip('Avance', 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [4, 4])]),
  ]
}

test('Entry respeta el estado inicial y Exits y Any State ejecutan transiciones guardadas', () => {
  const data = graph('stateMachine')
  const machine = data.nodes.at(-1)
  const [idle, moving] = machine.states
  machine.initialState = moving.id
  machine.markers = { [STATE_ENTRY]: { x: -120, y: 10 } }
  machine.entryStyle = { fromSide: 'bottom', toSide: 'top' }
  data.parameters = [{ id: 'return', name: 'Volver', type: 'trigger' }]
  machine.transitions = [
    { from: STATE_ANY, to: idle.id, fade: 0, condition: 'return', style: { fromSide: 'left', toSide: 'top' } },
    { from: idle.id, to: STATE_EXIT, fade: 0, automatic: true, mode: 'atEnd', exitTime: .5 },
  ]
  const saved = normalizeBlendTree(data)
  assert.deepEqual(saved.nodes.at(-1).entryStyle, machine.entryStyle)
  assert.deepEqual(saved.nodes.at(-1).transitions[0].style, machine.transitions[0].style)
  const player = new BlendTreePlayer(new Group(), clips(), saved)
  assert.equal(player.state(), moving.name)
  player.setValue('return', true)
  player.tick(.1)
  assert.equal(player.state(), idle.name)
  assert.equal(player.getValue('return'), false)
  player.tick(.2)
  assert.equal(player.state(), idle.name)
  const pose = player.tick(.4)
  assert.equal(player.state(), 'Exit')
  assert.equal(pose.get('a').speed, 0)
  assert.equal(player.playState(moving.id), true)
  assert.equal(player.state(), moving.name)
  player.dispose()
})

test('AnimationTree hereda Mesh y comienza sin recurso asignado', () => {
  const definition = getDef('animationtree')
  const node = makeObject(definition.type)
  assert.equal(definition.base, 'mesh')
  const root = definition.build(node, {})
  definition.update(root, node)
  assert.ok(root.userData.meshBody.geometry.getAttribute('position').count > 0)
  assert.equal(definition.scalable, true)
  assert.equal(node.props.blendTreeId, null)
  const { rev: treeRevision, ...treeGeometry } = node.props.mesh
  const { rev: meshRevision, ...meshGeometry } = makeObject('mesh').props.mesh
  assert.notEqual(treeRevision, meshRevision)
  assert.deepEqual(treeGeometry, meshGeometry)
  assert.equal('position' in node, true)
  assert.ok(shiftANodeCatalog([definition]).some(item => item.label === 'AnimationTree'))
})

test('el recurso tiene salida reservada y rechaza ciclos y fuentes conectadas dos veces', () => {
  const data = graph('blend2')
  assert.deepEqual(JSON.parse(JSON.stringify(normalizeBlendTree(data))), data)
  data.nodes[0].inputs[0] = null
  data.nodes.at(-1).inputs[0] = 'mix'
  assert.throws(() => normalizeBlendTree(data), /circular/)
  data.nodes.at(-1).inputs = ['a', 'a']
  assert.throws(() => normalizeBlendTree(data), /Cada salida/)
})

test('BlendSpace1D admite posiciones sin ordenar, interpolación y selección discreta', () => {
  assert.deepEqual(blendSpaceWeights([10, 0, 4], 7), [[2, 0.5], [0, 0.5]])
  assert.deepEqual(blendSpaceWeights([10, 0, 4], 6, true), [[2, 1]])
  assert.deepEqual(blendSpaceWeights([10, 0, 4], -2), [[1, 1]])
})

test('cada AnimationTree mezcla la pose con parámetros de su propia instancia', () => {
  const a = new Group(), b = new Group(), resource = graph('blendSpace1D')
  const first = new BlendTreePlayer(a, clips(), resource, { mix: 0.25 })
  const second = new BlendTreePlayer(b, clips(), resource, { mix: 0.75 })
  first.tick(0.1)
  second.tick(0.1)
  assert.equal(a.position.x, 1)
  assert.equal(b.position.x, 3)
  assert.equal(first.setValue('mix', 1), true)
  first.tick(0.1)
  assert.equal(a.position.x, 4)
  assert.equal(b.position.x, 3)
  first.dispose()
  second.dispose()
  assert.equal(a.position.x, 0)
  assert.equal(b.position.x, 0)
})

test('OneShot dispara su rama una vez y devuelve el control a la base', () => {
  const model = new Group()
  const player = new BlendTreePlayer(model, clips(), graph('oneShot', { shot: true }))
  player.tick(0.1)
  assert.equal(model.position.x, 0)
  assert.equal(player.fire('mix'), true)
  player.tick(1)
  assert.equal(model.position.x, 4)
  player.tick(0.1)
  assert.equal(model.position.x, 0)
  player.dispose()
})

test('Play resuelve la fuente por ruta, evalúa el árbol y libera la pose al desactivarlo', () => {
  const model = makeObject('model', 'model', { id: 'mesh', modelId: 'asset' })
  const tree = makeObject('animationtree', 'animationtree', { id: 'tree', parentId: model.id })
  Object.assign(tree.props, { blendTreeIds: ['locomotion'], blendTreeId: 'locomotion', parameters: { mix: 0.5 } })
  const modelRoot = new Group()
  const runtime = {
    ...animMethods,
    project: { objects: [model, tree], blendTrees: [{ id: 'locomotion', graph: graph('blend2') }] },
    ed: { nodes: new Map([[model.id, { userData: { modelRoot } }]]), modelClips: new Map([['asset', clips()]]) },
    _nodeEnabled: object => object.active,
  }
  runtime._animInit()
  runtime._animTick(0.1)
  assert.equal(modelRoot.position.x, 2)
  tree.active = false
  runtime._animTick(0.1)
  assert.equal(modelRoot.position.x, 0)
  assert.equal(runtime._blendTrees.size, 0)
  runtime._animReset()
})

test('la escena .lfproj restaura el Tree Root y los valores del nodo', async () => {
  const project = createProjectData('Prueba', 'empty')
  const tree = makeObject('animationtree', 'animationtree', { id: 'tree' })
  Object.assign(tree.props, { blendTreeIds: ['shared'], blendTreeId: 'shared', parameters: { mix: 0.42 } })
  const other = makeObject('animationtree', 'animationtree', { id: 'second' })
  Object.assign(other.props, { blendTreeIds: ['shared'], blendTreeId: 'shared', parameters: { mix: .75 } })
  project.blendTrees.push({ id: 'shared', name: 'Locomoción.blendtree', folder: 'Assets', graph: graph('blendSpace1D') })
  project.objects.push(tree, other)
  const { meta, scene } = splitProject(project, project.terrain)
  const { blob, missing } = await buildLfproj({ meta, scenes: new Map([[meta.activeSceneId, scene]]), files: new Map() })
  assert.deepEqual(missing, [])
  const restored = await parseLfproj(await blob.arrayBuffer())
  const saved = restored.scenes.get(meta.activeSceneId).objects.find(node => node.id === tree.id)
  assert.deepEqual(saved.props, tree.props)
  const second = restored.scenes.get(meta.activeSceneId).objects.find(node => node.id === other.id)
  assert.deepEqual(second.props, other.props)
  assert.deepEqual(restored.meta.blendTrees, project.blendTrees)
})

test('el recurso de Mesh Filter es la fuente de Play y del destino de Events', () => {
  const tree = makeObject('animationtree', 'animationtree', { id: 'tree', modelId: 'rig' })
  Object.assign(tree.props, { meshFilter: 'resource', blendTreeIds: ['locomotion'], blendTreeId: 'locomotion', parameters: { mix: .5 } })
  const root = getDef(tree.type).build(tree, { getModelScene: id => id === 'rig' ? new Group() : null })
  const project = { objects: [tree], blendTrees: [{ id: 'locomotion', graph: graph('blend2') }] }
  const runtime = {
    ...animMethods, project, _nodeEnabled: object => object.active,
    ed: { nodes: new Map([[tree.id, root]]), modelClips: new Map([['rig', clips()]]) },
  }
  assert.equal(motionGraphTargets(tree, project)[0].id, 'mix')
  runtime._animInit()
  runtime._animTick(.1)
  assert.equal(root.userData.modelRoot.position.x, 2)
  runtime._animReset()
  assert.equal(root.userData.modelRoot.position.x, 0)
})

test('FBX de 200 centímetros y FBX de 2 metros producen la misma malla de 2 metros', async () => {
  const asset = (height, unit) => new TextEncoder().encode(`; FBX 7.4.0 project file
FBXHeaderExtension:  {
\tFBXVersion: 7400
}
GlobalSettings:  {
\tProperties70:  {
\t\tP: "UnitScaleFactor", "double", "Number", "",${unit}
\t}
}
Objects:  {
\tGeometry: 1, "Geometry::Triangle", "Mesh" {
\t\tVertices: *9 {
\t\t\ta: 0,0,0,1,0,0,0,${height},0
\t\t}
\t\tPolygonVertexIndex: *3 {
\t\t\ta: 0,1,-3
\t\t}
\t}
\tModel: 2, "Model::Triangle", "Mesh" {
\t}
}
Connections:  {
\tC: "OO",1,2
\tC: "OO",2,0
}
`)
  const scope = { models: new Map(), modelBaseClips: new Map(), modelClips: new Map(),
    captures: [], retainCached() {} }
  const owner = { host: { project: {} }, _mergeCaptureClips: modelsMethods._mergeCaptureClips }
  assert.equal(fileKind('rig.FBX'), 'model')
  const cm = await modelsMethods.registerModel.call(owner, 'cm', asset(200, 1), 'cm.fbx', { scope })
  const m = await modelsMethods.registerModel.call(owner, 'm', asset(2, 100), 'm.fbx', { scope })
  assert.equal(cm.size[1], 2)
  assert.equal(m.size[1], 2)
  for (const scene of scope.models.values()) scene.traverse(node => {
    node.geometry?.dispose()
    node.material?.dispose()
  })
})

test('Estados guardados, transición mayor/menor y velocidad de Events comparten el parámetro', () => {
  const data = graph('stateMachine')
  const machine = data.nodes.at(-1)
  machine.states = [{ id: 'idle', name: 'Idle', x: 30, y: 40 }, { id: 'walk', name: 'Walk', x: 250, y: 40 }]
  machine.initialState = 'walk'
  machine.transitions = [
    { from: 'walk', to: 'idle', condition: 'velocity', operator: '<', threshold: .1, fade: 0, mode: 'immediate' },
    { from: 'idle', to: 'walk', condition: 'velocity', threshold: .2, fade: 0, mode: 'immediate' },
  ]
  data.parameters = [{ id: 'velocity', name: 'Velocidad', default: .15 }]
  const saved = normalizeBlendTree(JSON.parse(JSON.stringify(data)))
  assert.deepEqual(saved, data)
  const object = makeObject('animationtree', 'animationtree', { id: 'tree' })
  object.props.blendTreeIds = ['shared']; object.props.blendTreeId = 'shared'
  const project = { blendTrees: [{ id: 'shared', graph: saved }] }
  const target = motionGraphTargets(object, project).find(p => p.id === 'velocity')
  assert.deepEqual([target.path, target.kind, target.type], ['Velocidad', 'parameter', 'number'])
  const root = new Group()
  const player = new BlendTreePlayer(root, clips(), saved, {})
  try {
    player.tick(.05)
    assert.equal(player.state(machine.id), 'Walk')
    assert.equal(player.setValue(target.id, .05), true)
    player.tick(.05)
    assert.equal(player.state(machine.id), 'Idle')
    assert.equal(root.position.x, 0)
    assert.equal(player.setValue('Velocidad', .15), true)
    player.tick(.05)
    assert.equal(player.state(machine.id), 'Idle')
    assert.equal(player.setValue(target.id, .3), true)
    player.tick(.05)
    assert.equal(player.state(machine.id), 'Walk')
    assert.equal(root.position.x, 4)
  } finally { player.dispose() }
})

test('una mezcla 1D usa el parámetro declarado y aísla los valores de instancia', () => {
  const data = graph('blendSpace1D')
  data.parameters = [{ id: 'speed', name: 'Velocidad', default: .25 }]
  data.nodes.at(-1).parameterId = 'speed'
  const a = new Group(), b = new Group()
  const left = new BlendTreePlayer(a, clips(), data, { mix: 1 })
  const right = new BlendTreePlayer(b, clips(), data, { speed: .75 })
  try {
    left.tick(.1)
    right.tick(.1)
    assert.equal(a.position.x, 1)
    assert.equal(b.position.x, 3)
    assert.throws(() => normalizeBlendTree({ ...data, parameters: [] }), /parámetro de mezcla/)
  } finally { left.dispose(); right.dispose() }
})


test('variables tipadas y metadatos visuales sobreviven la normalización del recurso', () => {
  const resource = graph('stateMachine')
  const machine = resource.nodes.find(node => node.id === 'mix')
  const [idle, walk] = machine.states
  machine.transitions = [{
    from: idle.id, to: walk.id, fade: 0, condition: 'grounded', operator: '==', threshold: true,
    style: { color: '#72acdf', type: 'elbow' },
  }]
  resource.parameters = [
    { id: 'grounded', name: 'En suelo', type: 'bool', default: false },
    { id: 'count', name: 'Contador', type: 'integer', default: 1.8 },
    { id: 'target', name: 'Posición objetivo', type: 'vec3', default: [1, 2, 3] },
  ]
  resource.editor = {
    annotations: [{ id: 'note', scope: 'mix', kind: 'comment', x: -240, y: -30, title: 'Suelo' }],
    cables: { a: { color: '#c08cd9', type: 'straight' } },
  }
  const normalized = normalizeBlendTree(resource)
  assert.deepEqual(normalizeBlendTree(JSON.parse(JSON.stringify(normalized))), normalized)
  assert.equal(normalized.editor.annotations[0].x, -240)
  assert.equal(normalized.editor.cables.a.type, 'straight')
  assert.deepEqual(normalized.nodes.find(node => node.id === 'mix').transitions[0].style,
    { color: '#72acdf', type: 'elbow' })
  const player = new BlendTreePlayer(new Group(), clips(), normalized, {})
  try {
    player.tick(.1)
    assert.equal(player.state('mix'), idle.name)
    assert.equal(player.getValue('count'), 1)
    assert.equal(player.setValue('grounded', 1), false)
    assert.equal(player.setValue('grounded', true), true)
    assert.equal(player.setValue('target', [1, 2]), false)
    assert.equal(player.setValue('target', [3, 2, 1]), true)
    player.tick(.1)
    assert.equal(player.state('mix'), walk.name)
  } finally { player.dispose() }
})

test('dos BlendTrees conservan principal y parámetros independientes al cambiar', () => {
  const model = makeObject('model','model',{id:'model',modelId:'asset'})
  const tree = makeObject('animationtree','animationtree',{id:'tree',parentId:model.id})
  Object.assign(tree.props,{blendTreeIds:['first','second'],blendTreeId:'first',parameters:{mix:.5}})
  const first = graph('blend2'), second = graph('blend2')
  second.parameters = [{id:'talk',name:'Talking',type:'bool',default:false}]
  const root = new Group()
  const runtime = {...animMethods,on:true,_referenceSession:1,project:{objects:[model,tree],blendTrees:[{id:'first',graph:first},{id:'second',graph:second}]},ed:{nodes:new Map([[model.id,{userData:{modelRoot:root}}]]),modelClips:new Map([['asset',clips()]])},_nodeEnabled:o=>o.active}
  runtime._animInit()
  try {
    runtime._animTick(.1)
    const entry = runtime._treeCandidates.get(tree.id), handle = runtime._animationTreeHandle(entry), original = entry.player
    assert.equal(handle.getMainBlendTree(),'first')
    assert.equal(handle.getActiveBlendTree(),'first')
    assert.equal(root.position.x,2)
    assert.equal(handle.setActiveBlendTree('second'),true)
    assert.equal(original.disposed,true)
    runtime._animTick(.1)
    assert.equal(handle.getBool('Talking'),false)
    assert.equal(handle.setBool('Talking',true),true)
    assert.equal(handle.setFloat('Talking',1),false)
    assert.equal(tree.props.blendTreeId,'first')
    assert.equal(runtime._blendTrees.size,1)
    assert.equal(handle.resetToMainBlendTree(),true)
    runtime._animTick(.1)
    assert.equal(handle.getBool('Talking'),undefined)
    assert.equal(handle.getActiveBlendTree(),'first')
    assert.equal(handle.setActiveBlendTree('unassigned'),false)
    assert.equal(runtime._blendTrees.size,1)
  } finally {runtime._animReset()}
})

test('Trigger no se consume hasta cumplir todas las condiciones', () => {
  const data=graph('stateMachine'), machine=data.nodes.at(-1)
  machine.states=[{id:'idle',name:'Idle',x:30,y:40},{id:'talk',name:'Walk & Talk',x:250,y:40}]
  machine.initialState='idle'
  data.parameters=[{id:'speed',name:'Speed',type:'number',default:0},{id:'talking',name:'Talking',type:'trigger',default:false}]
  machine.transitions=[{from:'idle',to:'talk',conditions:[{condition:'speed',operator:'>',threshold:0},{condition:'talking',operator:'==',threshold:true}],fade:0,mode:'immediate'}]
  const root=new Group(),player=new BlendTreePlayer(root,clips(),data,{})
  try {
    assert.equal(player.setValue('Talking',true),true)
    player.tick(.1)
    assert.equal(player.state(machine.id),'Idle')
    assert.equal(player.getValue('Talking'),true)
    assert.equal(player.setValue('Speed',1),true)
    player.tick(.1)
    assert.equal(player.state(machine.id),'Walk & Talk')
    assert.equal(player.getValue('Talking'),false)
    assert.equal(root.position.x,4)
  } finally {player.dispose()}
})

test('Prioridad de transiciones y consumo de triggers positivos con OR y negación',()=>{
 const data=graph('stateMachine'),m=data.nodes.at(-1)
 m.states=[{id:'idle',name:'Idle'},{id:'walk',name:'Walk'},{id:'talk',name:'Talk'}];m.initialState='idle';m.inputs=['a','b','c'];data.nodes.splice(-1,0,{...newBlendNode('animation',data.nodes),id:'c',name:'C',clip:'Avance'})
 data.parameters=[{id:'velocity',name:'Velocity',type:'vec3',default:[0,0,0]},{id:'talk',name:'Talking',type:'bool',default:false},{id:'first',name:'First',type:'trigger',default:false},{id:'second',name:'Second',type:'trigger',default:false}]
 m.transitions=[{from:'idle',to:'walk',fade:0,conditions:[{condition:'velocity',projection:'z',operator:'<',threshold:-.1},{logic:'OR',conditions:[{condition:'talk',operator:'==',threshold:true},{condition:'first',operator:'==',threshold:true}]}]},{from:'idle',to:'talk',fade:0,conditions:[{condition:'second',operator:'==',threshold:true}]}]
 const root=new Group(),player=new BlendTreePlayer(root,clips(),data,{})
 try{assert.ok(player.setValue('Velocity',[0,0,-1]));assert.ok(player.setValue('Talking',true));assert.ok(player.setValue('First',true));assert.ok(player.setValue('Second',true));player.tick(.1);assert.equal(player.state(m.id),'Walk');assert.equal(player.getValue('First'),true);assert.equal(player.getValue('Second'),true);assert.equal(root.position.x,4);assert.equal(player.traceConditions(m.id,0).root,true)}finally{player.dispose()}
})
