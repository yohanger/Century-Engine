// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica el movimiento y la modificación de cápsulas de instancias CharacterBody3D independientes con Jolt.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { NodeBodyRuntime } from '../engine/runtime/physics/node-bodies.js'
import { JoltWorld, loadJolt } from '../engine/runtime/physics/jolt.js'
import { makeObject } from '../engine/runtime/nodes/index.js'

test('Jolt aplica gravedad y dimensiones por instancia sin jugador ni Database',async()=>{
 const phys=new JoltWorld(await loadJolt())
 const objects=['a','b'].flatMap((id,index)=>[
  makeObject('characterbody3d','characterbody3d',{id,position:[index*5,10,0]}),
  makeObject('collisionshape3d','collisionshape3d',{id:`${id}-capsule`,parentId:id,props:{shape:{type:'CapsuleShape3D',radius:.32,height:1.8}}}),
 ])
 const nodes=new Map(objects.map(obj=>{const node=new THREE.Object3D();node.position.fromArray(obj.position);return [obj.id,node]}))
 for(const obj of objects)if(obj.parentId)nodes.get(obj.parentId).add(nodes.get(obj.id))
 const play={phys,ed:{nodes},project:{objects},colliders:[],_bodies:[],_nodeEnabled:()=>true}
 const bodies=new NodeBodyRuntime(play,1)
 try{
  bodies.start();const spatial=bodies.spatial
  const a=spatial.characters.get('a'),b=spatial.characters.get('b'),native=a.character
  spatial.configureCharacterMotion('a',{gravity:2,fallGravity:1,terminalSpeed:1,maxSlopeAngle:35})
  spatial.configureCharacterMotion('b',{gravity:8,fallGravity:1,terminalSpeed:10,maxSlopeAngle:55})
  spatial.setVelocity('a',[1,0,0]);spatial.setVelocity('b',[0,0,0])
  for(let i=0;i<60;i++)spatial.tick(1/60)
  const sa=spatial.characterState('a'),sb=spatial.characterState('b')
  assert.ok(Math.abs(sa.velocity[1]+1)<.1);assert.ok(sb.velocity[1]<-6)
  assert.ok(sa.position[0]>.8);assert.ok(sa.position[1]>sb.position[1]+1)
  assert.ok(Math.abs(a.character.GetCosMaxSlopeAngle()-Math.cos(35*Math.PI/180))<1e-5)
  assert.ok(Math.abs(b.character.GetCosMaxSlopeAngle()-Math.cos(55*Math.PI/180))<1e-5)
  assert.equal(spatial.resizeCharacterCapsule('a',{radius:.32,height:1.2}),true)
  assert.equal(a.character,native);assert.equal(a.capsule.height,1.2);assert.equal(b.capsule.height,1.8)
  assert.equal(objects[1].props.shape.height,1.8)
 }finally{bodies.dispose();phys.dispose()}
})
