// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Comprueba la persistencia de materiales físicos y sus dependencias en los formatos del motor.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createProjectData, allEntries, splitProject } from '../apps/authoring/project.js'
import { makeObject } from '../engine/runtime/nodes/index.js'
import { buildLfproj, parseLfproj } from '../apps/authoring/lfproj.js'
import { buildLevelPackage } from '../apps/authoring/levelpackage.js'
import { readLevelPackage, planLevelPackageImport } from '../apps/authoring/levelpackage-import.js'
import { writePackage, readPackage } from '../engine/runtime/package/format.js'
import { resolvePhysicsContact } from '../engine/runtime/physics/physics-material.js'
function fixture() {
  const project=createProjectData('QA Contact'), resource={id:'pm_shared',name:'Contact.physmaterial',folder:'Assets/PhysicsMaterials',friction:.9,restitution:.6}
  project.physicsMaterials.push(resource)
  const object=makeObject('staticbody3d','staticbody3d',{id:'o_contact',props:{physicsMaterialId:resource.id}})
  project.objects=[object];project.signalConnections=[]
  const {meta,scene}=splitProject(project,project.terrain)
  return {project,resource,object,meta,scene,scenes:new Map([[meta.activeSceneId,scene]])}
}
test('El proyecto conserva identidad, referencia y contacto compartido en .lfproj',async()=>{
 const f=fixture(), output=await buildLfproj({meta:f.meta,scenes:f.scenes,files:new Map()})
 assert.deepEqual(output.missing,[])
 const reopened=await parseLfproj(await output.blob.arrayBuffer())
 assert.deepEqual(reopened.meta.physicsMaterials,[f.resource])
 assert.equal(allEntries(reopened.meta).find(e=>e.id===f.resource.id).kind,'physicsmaterial')
 assert.equal(resolvePhysicsContact(reopened.scenes.get(f.meta.activeSceneId).objects[0],reopened.meta.physicsMaterials).friction,.9)
})
test('LevelPackage incluye la dependencia y remapea la referencia a una colección propia',async()=>{
 const f=fixture(),output=await buildLevelPackage({meta:f.meta,scenes:f.scenes,files:new Map(),selection:[{kind:'scene',id:f.meta.activeSceneId}]})
 const read=await readLevelPackage(new File([output.blob],'contact.levelpackage'))
 const project=createProjectData('QA Destino'), sceneId=f.meta.activeSceneId
 const destinationBefore=structuredClone(project), sourceBefore=structuredClone(read)
 const entry=read.manifest.entries.find(e=>e.id===sceneId)
 assert.ok(entry.dependencies.includes(f.resource.id))
 assert.ok(allEntries(project).some(e=>`${e.folder}/${e.file}`===entry.path))
 let serial=0
 const args={...read,project,selectedIds:[sceneId],makeId:(prefix='o')=>`${prefix}_qa${++serial}`}
 assert.throws(()=>planLevelPackageImport(args),{message:`Resuelve el conflicto de ${entry.path}`})
 assert.deepEqual(project,destinationBefore)
 assert.deepEqual(read,sourceBefore)
 const plan=planLevelPackageImport({...args,decisions:{[sceneId]:'rename'}})
 const contact=plan.records.find(r=>r.collection==='physicsMaterials').ref
 const scene=plan.records.find(r=>r.collection==='scenes').ref
 assert.notEqual(scene.id,sceneId)
 assert.equal(scene.name,`${entry.name} 2`)
 assert.equal(plan.scenes[0].id,scene.id)
 assert.notEqual(contact.id,f.resource.id)
 assert.equal(plan.scenes[0].data.objects[0].props.physicsMaterialId,contact.id)
 assert.equal(contact.friction,.9)
 assert.equal(contact.restitution,.6)
 assert.deepEqual(project,destinationBefore)
 assert.deepEqual(read,sourceBefore)
})
test('El paquete Runtime conserva propiedades efectivas y rechaza una referencia ausente',async()=>{
 const f=fixture(),scenes=[{id:f.meta.activeSceneId,name:f.meta.scenes[0].name,data:f.scene}]
 const pack=await readPackage(await writePackage({data:f.meta,scenes,files:new Map()}))
 assert.deepEqual(pack.game.physicsMaterials,[f.resource])
 assert.equal(resolvePhysicsContact((await pack.scene(scenes[0].id)).objects[0],pack.game.physicsMaterials).restitution,.6)
 await assert.rejects(writePackage({data:{...f.meta,physicsMaterials:[]},scenes,files:new Map()}),/Physics Material inexistente/)
})
