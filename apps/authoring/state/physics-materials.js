// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Gestiona la autoría y las referencias a materiales de contacto en Project.
import { assertAuthoringWritable } from '../editor/play-world.js'
import { addFolderChain, normFolder, uniqueFileName } from '../project.js'
import { uid } from '../../../engine/runtime/util.js'
import { PHYSICS_MATERIAL_FOLDER, normalizePhysicsMaterial, acceptsPhysicsMaterial } from '../../../engine/runtime/physics/physics-material.js'
import { store } from './state.js'
import { commit } from './history.js'
import { updateObject } from './objects.js'

export function createPhysicsMaterial(folder = PHYSICS_MATERIAL_FOLDER) {
  assertAuthoringWritable()
  if (store.locked || store.play?.on) return null
  const project = store.project, dest = normFolder(folder)
  const resource = normalizePhysicsMaterial({ id: uid('pm'), folder: dest,
    name: uniqueFileName(project, dest, 'Physics Material.physmaterial'), friction: .5, restitution: 0 })
  ;(project.physicsMaterials ||= []).push(resource)
  addFolderChain(project, dest)
  commit('Crear Physics Material')
  return resource
}
export function updatePhysicsMaterial(id, patch, save = true) {
  assertAuthoringWritable()
  const resource = store.project?.physicsMaterials?.find(m => m.id === id)
  if (!resource || store.locked || store.play?.on) return false
  const next = normalizePhysicsMaterial({ ...resource, friction: patch.friction ?? resource.friction,
    restitution: patch.restitution ?? resource.restitution })
  Object.assign(resource, next)
  if (save) commit('Editar Physics Material')
  return true
}
export function assignPhysicsMaterial(id, materialId = '') {
  assertAuthoringWritable()
  if (store.locked || store.play?.on) return false
  const object = store.project?.objects.find(o => o.id === id)
  if (!object || !acceptsPhysicsMaterial(object.type) || typeof materialId !== 'string' ||
      (materialId && !store.project.physicsMaterials?.some(m => m.id === materialId))) return false
  return updateObject(id, { props: { physicsMaterialId: materialId } }, { label: 'Asignar Physics Material' })
}
