// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Compara el registro productivo de nodos con los tipos públicos declarados.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createTypeEngine } from '../apps/authoring/editor/types.js'
import { NODE_HANDLE_TYPES, NODE_OWNER_TYPES } from '../apps/authoring/events/node-handle-types.js'
test('Registro productivo: todos los tipos tienen declaraciones', async () => {
  const { allDefs } = await import('../engine/runtime/nodes/index.js')
  const native = allDefs().map(def => def.type).sort()
  assert.deepEqual(Object.keys(NODE_HANDLE_TYPES).sort(), native)
  assert.deepEqual(Object.keys(NODE_OWNER_TYPES).sort(), native)
})
test('Handles productivos: cámara, shake, sensor y ciclo de vida de instancias', async () => {
  const THREE = await import('three')
  const { makeObject } = await import('../engine/runtime/nodes/index.js')
  const { nodesMethods } = await import('../engine/runtime/events/play-nodes.js')
  const { bodyMethods } = await import('../engine/runtime/events/play-bodies.js')
  const { cameraMethods } = await import('../engine/runtime/events/play-camera.js')
  const { cameraShakeMethods } = await import('../engine/runtime/events/play-camera-shake.js')
  const { stepMethods } = await import('../engine/runtime/events/play-steps.js')
  const { animMethods } = await import('../engine/runtime/events/play-anim.js')
  const { NodeBodyRuntime } = await import('../engine/runtime/physics/node-bodies.js')
  const { JoltWorld, loadJolt } = await import('../engine/runtime/physics/jolt.js')
  const objects = [
    makeObject('camera','camera',{id:'cam'}), makeObject('cameraShake','cameraShake',{id:'shake'}),
    makeObject('rigidbody3d','Rigid',{id:'rigid',position:[4,0,0]}),
    makeObject('collisionshape3d','collisionshape3d',{id:'rigid-shape',parentId:'rigid',props:{shape:{type:'BoxShape3D',size:[1,1,1]}}}),
    makeObject('area3d','area3d',{id:'area'}),
    makeObject('collisionshape3d','collisionshape3d',{id:'shape',parentId:'area',props:{shape:{type:'BoxShape3D',size:[2,2,2]}}}),
  ]
  const nodes = new Map(objects.map(o => {const n = new THREE.Object3D(); n._lfNodeOwner=o; n.position.fromArray(o.position); return [o.id,n]}))
  for (const o of objects) if(o.parentId) nodes.get(o.parentId).add(nodes.get(o.id))
  const phys = new JoltWorld(await loadJolt())
  const play = { ...nodesMethods, ...bodyMethods, ...cameraMethods, ...cameraShakeMethods, ...stepMethods, ...animMethods,
    on:true, _referenceSession:{}, phys, ed:{nodes}, project:{objects,activeSceneId:'s',animations:[]},
    colliders:[], _bodies:[], _nodeEnabled:o=>objects.includes(o), rt:{}, cam:new THREE.PerspectiveCamera() }
  const bodies = new NodeBodyRuntime(play,1)
  try {
    bodies.start()
    const camera = play._nodeHandle('cam'), shake = play._nodeHandle('shake'), area = play._nodeHandle('area')
    const lease = camera.acquire(); assert.ok(lease); assert.equal(lease.release({to:'base'}),true)
    assert.equal(shake.playShake({intensity:.5}),true); assert.equal(shake.isShakePlaying(),true)
    assert.equal(shake.setShakeIntensity(.25),true); assert.equal(shake.stopShake(),true); assert.equal(shake.isShakePlaying(),false)
    assert.deepEqual(area.overlaps(),phys.nodeSpatial.overlaps('area'))
    assert.equal('acquire' in area,false); assert.equal('overlaps' in camera,false)
    const rigid = play._nodeHandle('rigid')
    assert.ok(rigid.mass > 0)
    rigid.friction=.73; rigid.restitution=.31; rigid.gravityScale=.45
    bodies.syncTimelinePhysics()
    const liveRigid=phys.rigidNodes.get(nodes.get('rigid'))
    assert.ok(Math.abs(phys.bi.GetFriction(liveRigid.id)-.73)<1e-5)
    assert.ok(Math.abs(phys.bi.GetRestitution(liveRigid.id)-.31)<1e-5)
    assert.ok(Math.abs(phys.bi.GetGravityFactor(liveRigid.id)-.45)<1e-5)
    assert.equal(objects.find(o=>o.id==='rigid').props.friction,.5)
    assert.throws(()=>{rigid.friction=2})
    rigid.velocity = [1,2,3]; assert.deepEqual(rigid.velocity,[1,2,3])
    rigid.push([rigid.mass,0,0]); assert.ok(Math.abs(rigid.velocity[0]-2)<1e-5)
    rigid.applyForce([0,10,0]); assert.throws(()=>{rigid.velocity=[NaN,0,0]},/vector finito/)
    assert.equal('push' in camera,false)
    const push=rigid.push
    play._referenceSession={}
    assert.equal(rigid.is_valid(),false)
    assert.throws(()=>push([1,0,0]),/Referencia de nodo inválida/)
    for(const handle of [camera,shake,area]) assert.equal(handle.is_valid(),false)
    assert.throws(()=>camera.acquire(),/Referencia de nodo inválida/)
    assert.throws(()=>shake.playShake(),/Referencia de nodo inválida/)
    assert.throws(()=>area.overlaps(),/Referencia de nodo inválida/)
  } finally { bodies.dispose(); phys.dispose() }
})

const apiTypes = () => createTypeEngine(readFileSync(new URL('../apps/authoring/events/game-api.d.ts',import.meta.url),'utf8'))
test('Mesh y AnimationTree resuelven capacidades heredadas sin duplicar declaraciones', () => {
 const engine=apiTypes()
 for(const type of ['mesh','animationtree']) {
  const handle=NODE_HANDLE_TYPES[type]
  for(const [name,expected] of Object.entries({color:'string',roughness:'number',metallic:'number',opacity:'number'})) {
   const entries=engine.memberEntries(handle,name)
   assert.equal(entries?.length,1,`${type}.${name}`)
   assert.equal(entries[0].type,expected,`${type}.${name}: tipo`)
  }
  assert.equal(engine.memberEntries(handle,'setMaterial')?.length,1,`${type}.setMaterial`)
  assert.equal(engine.memberEntries(handle,'material')?.length,1,`${type}.material`)
 }
 assert.equal(engine.memberEntries(NODE_HANDLE_TYPES.camera,'color'),null)
})

test('Capacidades publicadas reutilizan consumidores visuales y material ambiental', async () => {
 const THREE=await import('three'), {makeObject,getDef,allDefs}=await import('../engine/runtime/nodes/index.js')
 const {nodesMethods}=await import('../engine/runtime/events/play-nodes.js')
 const {animMethods}=await import('../engine/runtime/events/play-anim.js')
 const {stepMethods}=await import('../engine/runtime/events/play-steps.js')
 const {setPbrEnv}=await import('../engine/runtime/render/pbr.js')
 const {normalizeMaterial}=await import('../engine/runtime/render/material-resource.js')
 const {captureHostEnvironment}=await import('../engine/integrations/radiance/environment-snapshot.js')
 const engine=apiTypes()
 for(const def of allDefs()) for(const spec of Object.values(def.animation).filter(s=>s.scriptName)) {
  assert.ok(engine.memberEntries(NODE_HANDLE_TYPES[def.type],spec.scriptName)?.length,`${def.type}.${spec.scriptName}`)
 }
 const materials=[normalizeMaterial({id:'red',name:'Red.material',color:'#ff0000',mat:{shader:'builtin:standard'}}),normalizeMaterial({id:'env',name:'Sky.material',mat:{shader:'builtin:skybox',environment:{assetId:'hdr'}}})]
 const objects=[makeObject('primitive','box',{id:'cube'}),makeObject('mesh','cube',{id:'mesh'}),makeObject('animationtree','cube',{id:'tree'}),makeObject('skyMap','skyMap',{id:'sky'}),makeObject('skyLight','skyLight',{id:'light'}),makeObject('camera','camera',{id:'camera'})]
 const pbrEnvironment={materials,assets:[],shaders:[]}; setPbrEnv(pbrEnvironment)
 const nodes=new Map(objects.map(o=>{const d=getDef(o.type),root=d.build(o,{}); d.update(root,o); root._lfNodeOwner=o;return[o.id,root]}))
 const project={objects,materials,animations:[],blendTrees:[],assets:[{id:'hdr',name:'Sky.hdr'}]}, dirty=[]
 const play={...nodesMethods,...stepMethods,...animMethods,on:true,_referenceSession:{},project,ed:{nodes,pbrEnvironment,radiance:{markSpatialDirty:o=>dirty.push(o.id)}},vp:{requestRender(){}}}
 try {
 play._animInit()
 assert.ok(play._treeCandidates.has('tree'))
 const cube=play._nodeHandle('cube'),sky=play._nodeHandle('sky'),light=play._nodeHandle('light'),camera=play._nodeHandle('camera')
 cube.setMaterial('Red.material');assert.equal(cube.material,'red');assert.equal(nodes.get('cube').userData.mat.color.getHexString(),'ff0000')
 cube.color='#00ff00';assert.equal(nodes.get('cube').userData.mat.color.getHexString(),'00ff00');assert.equal(materials[0].color,'#ff0000');assert.throws(()=>{cube.opacity=2})
 const meshMaterial=nodes.get('mesh').userData.mat,treeMaterial=nodes.get('tree').userData.mat
 assert.notEqual(meshMaterial,treeMaterial)
 for(const id of ['mesh','tree']) {
  const handle=play._nodeHandle(id),material=nodes.get(id).userData.mat
  handle.setMaterial('Red.material');assert.equal(handle.material,'red');assert.equal(material.color.getHexString(),'ff0000')
  handle.color='#112233';assert.equal(material.color.getHexString(),'112233')
  handle.roughness=.37;assert.ok(Math.abs(material.roughness-.37)<1e-6)
  handle.metallic=.62;assert.ok(Math.abs(material.metalness-.62)<1e-6)
  handle.opacity=.5;assert.ok(Math.abs(material.opacity-.5)<1e-6)
  assert.throws(()=>{handle.opacity=2})
  assert.equal(materials[0].color,'#ff0000')
  assert.equal(nodes.get('cube').userData.mat.color.getHexString(),'00ff00')
 }
 play._nodeHandle('tree').color='#445566';assert.equal(meshMaterial.color.getHexString(),'112233');assert.equal(treeMaterial.color.getHexString(),'445566');assert.equal(materials[0].color,'#ff0000')
 sky.setMaterial('Sky.material');assert.equal(sky.material,'env');assert.throws(()=>sky.setMaterial('red'),/incompatible/)
 light.intensity=.25; const captured=captureHostEnvironment({nodes,host:{project}});assert.equal(captured.skyMap.assetId,'hdr');assert.equal(captured.sky.intensity,.25)
 camera.fov=95;assert.equal(nodes.get('camera').userData.timelineFov,95);assert.equal(camera.fov,95);assert.throws(()=>{camera.fov=200})
 assert.ok(dirty.includes('sky')); assert.ok(!('setMaterial' in camera));play._referenceSession={};assert.throws(()=>sky.setMaterial('env'),/Referencia de nodo inválida/)
 } finally {
  try { play._animReset(); assert.equal(play._treeCandidates.size,0) } finally {
   for(const root of nodes.values())root.traverse(n=>{n.geometry?.dispose();if(n.material&&!Array.isArray(n.material))n.material.dispose()})
  }
 }
})
