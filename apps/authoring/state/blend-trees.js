// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Autoría de recursos Blend Tree y sesión del editor.
import { shallowRef } from 'vue'
import { uid } from '../../../engine/runtime/util.js'
import { newBlendTree, normalizeBlendTree, blendTreeIds, mainBlendTreeId } from '../../../engine/runtime/anim/blend-tree.js'
import { addFolderChain, normFolder, uniqueFileName } from '../project.js'
import { findDockPanel, focusDockPanel } from '../editor/docking.js'
import { focusNativeTool } from '../editor/native-tool-registry.js'
import { commit } from './history.js'
import { updateObject } from './objects.js'
import { selectProjectResource, store } from './state.js'

export const blendTreeEditor = shallowRef(null)
export const canEditBlendTrees = () => !!store.project && !store.locked && !store.play.on && !store.playPreparing

export function createBlendTree(folder, name = 'Blend Tree.blendtree', graph = newBlendTree()) {
  if (!canEditBlendTrees()) return null
  const project = store.project
  folder = normFolder(folder)
  const resource = { id: uid('blendtree'), name: uniqueFileName(project, folder, name), folder, graph: normalizeBlendTree(graph) }
  addFolderChain(project, folder)
  ;(project.blendTrees ||= []).push(resource)
  commit('Crear AnimationNodeBlendTree')
  selectProjectResource('blendtree', resource)
  return resource
}

export function editBlendTree(session, graph, label) {
  if (!canEditBlendTrees() || session !== blendTreeEditor.value || session.project !== store.project) return
  const entries = store.project.blendTrees
  const index = entries.findIndex(entry => entry.id === session.id)
  if (index < 0) return
  entries[index] = { ...entries[index], graph: normalizeBlendTree(graph) }
  commit(label)
}

export function assignSelectedBlendTree(id) {
  return assignBlendTreeToNode(store.selectedId, id)
}

export function setNodeBlendTrees(nodeId, ids, main) {
  const node = store.project?.objects.find(object => object.id === nodeId)
  if (!canEditBlendTrees() || node?.type !== 'animationtree' || node.locked || node.sceneInstanceOwner ||
      !Array.isArray(ids) || new Set(ids).size !== ids.length ||
      ids.some(id => !store.project.blendTrees?.some(entry => entry.id === id)) ||
      (main !== null && !ids.includes(main))) return false
  const changedMain = main !== mainBlendTreeId(node)
  return updateObject(node.id, { props: { blendTreeIds: [...ids], blendTreeId: main, treeRoot: null,
    ...(changedMain ? { parameters: {} } : {}) } }, { label: 'Editar Blend Trees' })
}

export function assignBlendTreeToNode(nodeId, id) {
  const node = store.project?.objects.find(object => object.id === nodeId)
  if (!node) return false
  const ids = blendTreeIds(node)
  if (!id) return setNodeBlendTrees(nodeId, ids, null)
  return setNodeBlendTrees(nodeId, ids.includes(id) ? ids : [...ids, id], mainBlendTreeId(node))
}

export function removeSelectedBlendTree(id) {
  const node = store.project?.objects.find(object => object.id === store.selectedId)
  if (!node) return false
  return setNodeBlendTrees(node.id, blendTreeIds(node).filter(item => item !== id), mainBlendTreeId(node) === id ? null : mainBlendTreeId(node))
}

export function openBlendTree(id, nodeId = null, { preview = false } = {}) {
  nodeId ||= store.project?.objects.find(object => object.id === store.selectedId &&
    object.type === 'animationtree' && blendTreeIds(object).includes(id))?.id ?? null
  if (!canEditBlendTrees() || !store.project.blendTrees?.some(entry => entry.id === id)) return
  blendTreeEditor.value = { project: store.project, sceneId: store.project.activeSceneId, id, nodeId, preview }
  const at = findDockPanel(store.prefs.dockLayout, 'animationTree')
  if (at?.kind === 'dock') {
    store.prefs.dockLayout = focusDockPanel(store.prefs.dockLayout, 'animationTree')
    store.prefs[at.zone + 'Open'] = true
  } else {
    focusNativeTool('animationTree')
  }
}
