// Shaders GLSL y grafos de shader (Assets/Shaders).
import { uid } from '../../../engine/runtime/util.js'
import { addFolderChain, uniqueFileName, normFolder } from '../project.js'
import { store } from './state.js'
import { markDirty, commit } from './history.js'
import { SHADER_TEMPLATE } from '../../../engine/runtime/render/shaderlib.js'
import { newGraph, sampleGraph, compileGraph } from '../../../engine/shared/shader-graph/compile.js'
import { floatDockPanel } from '../editor/docking.js'
import { focusNativeTool } from '../editor/native-tool-registry.js'
import { revealDockPanel } from '../editor/view-dock-session.js'

// Solo contexto e historial de edición; el documento sigue en project.shaders.
const graphSessions = new WeakMap()
export function shaderGraphSessions(project = store.project) {
  if (!graphSessions.has(project)) graphSessions.set(project, new Map())
  return graphSessions.get(project)
}

// ---------- shaders GLSL (Assets/Shaders) ----------

export function dropShader(id) {
  const p = store.project
  p.shaders = p.shaders.filter((c) => c.id !== id)
  if (p.render?.shader === id) p.render.shader = ''
  for (const profile of p.profiles || []) if (profile.fx?.shader?.postShader === id) profile.fx.shader.postShader = ''
  if (store.shaderEditId === id) closeShaderEditor()
  store.editor?.refreshMaterials?.()
  store.editor?.vp?.pipeline?.setShaderGraphDocs?.(p.shaders)
}
export function createShader(folder = 'Assets/Shaders', name = 'material.glsl', code = SHADER_TEMPLATE, graph = null) {
  const p = store.project
  const dest = normFolder(folder)
  const file = uniqueFileName(p, dest, name)
  const d = { id: uid('sh'), name: file, folder: dest, code, ...(graph ? { graph } : {}) }
  p.shaders.push(d)
  addFolderChain(p, dest)
  commit('Nuevo shader')
  return d
}
export function createShaderGraph(folder = 'Assets/Shaders', name = 'graph.glsl', sample = false, target = 'material') {
  const g = sample && target === 'material' ? sampleGraph() : newGraph(target)
  const r = compileGraph(g, name.replace(/\.glsl$/, ''))
  return createShader(folder, name, r.code, g)
}
/** Guarda el grafo de un shader y regenera su GLSL. Devuelve los errores del compilador. */
export function setShaderGraph(id, graph) {
  const c = store.project.shaders.find((x) => x.id === id)
  if (!c) return []
  const r = compileGraph(graph, c.name.replace(/\.glsl$/, ''))
  c.graph = r.graph
  c.code = r.code
  markDirty()
  store.editor?.refreshMaterials?.()
  store.editor?.vp?.pipeline?.setShaderGraphDocs?.(store.project.shaders)
  return r.errors
}
export function openShaderEditor(id) {
  if (!store.project.shaders.some((c) => c.id === id)) return
  if (store.shaderEditId === id && store.ui.shaderWorkspace) {
    const panel = store.project.shaders.find(c => c.id === id)?.graph ? 'shaderGraph' : 'shaderEditor'
    if (focusNativeTool(panel)) return
    if (panel === 'shaderGraph' || store.modal === 'shader') { revealDockPanel(store, panel); return }
  }
  store.shaderEditId = id
  store.ui.shaderWorkspace = true
  const graph = store.project.shaders.find((c) => c.id === id)?.graph
  if (graph) {
    // Shader Graph opens as a real Electron tool window. Docking is still an
    // explicit user action, but opening/closing never silently changes mode.
    store.prefs.shaderGraphDocked = false
    if (!globalThis.window?.lf?.isElectron) store.prefs.dockLayout = floatDockPanel(store.prefs.dockLayout, 'shaderGraph', { w: 1180, h: 760 })
  }
  store.modal = 'shader'
}
export function closeShaderEditor() { store.shaderEditId = null; store.ui.shaderWorkspace = false; if (store.modal === 'shader') store.modal = null }
export function toggleShaderGraphDock() {
  store.prefs.shaderGraphDocked = !store.prefs.shaderGraphDocked
  store.ui.shaderWorkspace = true
  store.modal = store.prefs.shaderGraphDocked ? null : 'shader'
}
export function setShaderCode(id, code) {
  const c = store.project.shaders.find((x) => x.id === id)
  if (!c || c.graph || c.code === code) return
  c.code = code
  markDirty()
  store.editor?.refreshMaterials?.()
}

