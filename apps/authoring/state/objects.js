// Objetos de la escena: altas, bajas, duplicados y sprites
import { isNodeType } from '../../../engine/runtime/nodes/registry.js'
import { finiteTuple } from '../../../engine/runtime/numeric-integrity.js'
import * as db from '../db.js'
import * as THREE from 'three'
import { uid } from '../../../engine/runtime/util.js'
import { analyzeScriptEditables, validEditableValue } from '../../../engine/runtime/scene/script-editables.js'
import { PRIMITIVES } from '../../../engine/runtime/geometry/primitives.js'
import { MESH_FILTERS, STAIR_FILTER_FIELDS, createMeshFilter, stairFilterMesh } from '../../../engine/runtime/mesh/mesh-filter.js'
import { makeObject, getDef } from '../../../engine/runtime/nodes/index.js'
import { mobilityOptions, normalizeNodeMobility } from '../../../engine/runtime/nodes/mobility.js'
import { validateNodeTree } from '../../../engine/runtime/nodes/hierarchy.js'
import { addFolderChain, uniqueFileName, extOf, sanitizeName, validateSignalConnections, remapSignalConnections } from '../project.js'
import { hooks } from './hooks.js'
import { store, setTreeNodeOpen, treeNodeOpen, toast } from './state.js'
import { markDirty, commit } from './history.js'
import { dropUrl } from './assets.js'
import { getObject, childrenOf, descendantsOf, selectionRoots, worldMatrix, setLocalFromWorld } from './tree.js'
import { MIME, urlCache } from './files.js'
import { makeCanvas } from '../../../engine/runtime/platform.js'
import { meshDataOf, linkMesh, unlinkMesh, writeMesh, meshConsumers } from '../../../engine/runtime/mesh/shared-mesh.js'
import { hasBoxFitGeometry, fitCollisionBoxFromScene } from '../../../engine/runtime/physics/box-fit-editor.js'
import { isTriMeshSource, remapTriMeshSourceIds } from '../../../engine/runtime/physics/trimesh-source.js'
import { remapMeshSubtractSourceIds, shouldAlignMeshSubtractToParent } from '../../../engine/runtime/mesh/mesh-subtract-source.js'

// Portapapeles interno del Editor. No interviene en el portapapeles del sistema operativo.
let sceneClipboard = null

// ---------- altas, bajas y duplicados ----------
export function uniqueName(base, names = new Set(store.project.objects.map((o) => o.name))) {
  if (!names.has(base)) return base
  let i = 2
  while (names.has(`${base} ${i}`)) i++
  return `${base} ${i}`
}

/** Padre de los nodos nuevos: dentro del grupo seleccionado; junto al seleccionado si no es grupo; o la raíz. */
export function addTargetParent() {
  const sel = getObject(store.selectedId)
  if (!sel) return null
  if (['group', 'node', 'node3d', 'sceneInstance'].includes(sel.type) || store.prefs.addAsChild) return sel.id
  return sel.parentId || null
}

export function addObject(partial, { select = true, label, parentId = null } = {}) {
  if (partial?.type === 'terrain') { toast('Usa Naturaleza → Terreno para crear la pieza física', 'error'); return null }
  if (parentId && ['sceneInstance'].includes(getObject(parentId)?.type) || getObject(parentId)?.sceneInstanceOwner) {
    toast('Edita la escena fuente para agregar hijos vinculados', 'warn'); return null
  }
  const obj = makeObject(partial.type, partial.kind, partial)
  obj.id = uid()
  if (parentId && getDef(obj.type)?.base !== 'Node' && !Object.hasOwn(partial, 'position')) obj.position = [0, 0, 0]
  if (["position", "rotation", "scale"].some(key => obj[key] != null && !finiteTuple(obj[key], 3))) { toast("Transformación inválida del nodo nuevo", "error"); return null }
  if (obj.type === 'sprite2d' || obj.type === 'sprite3d') parentId = prepareSprite(obj, parentId)
  obj.parentId = parentId
  if (shouldAlignMeshSubtractToParent(obj, store.project.objects, parentId)) obj.position = [0, 0, 0]
  // Solo las cajas NUEVAS con geometría propia del cuerpo inician el autoajuste.
  // Ausencia de autoFit en proyectos anteriores significa control manual.
  if (obj.type === 'collisionshape3d' && obj.props?.shape?.type === 'BoxShape3D' &&
      obj.props.shape.autoFit === undefined && hasBoxFitGeometry(store.project.objects, obj)) {
    obj.props.shape.autoFit = true
  }
  obj.name = uniqueName(partial.name || obj.name || getDef(obj.type)?.label || 'Nodo')
  try { validateNodeTree([...store.project.objects, obj]) }
  catch (e) { toast(e.message, 'error'); return null }
  store.project.objects.push(obj)
  if (parentId) { const p = getObject(parentId); if (p) setTreeNodeOpen(p, true) }
  store.editor.syncObject(obj.id)
  if (select) selectObject(obj.id)
  commit(label || `Añadir ${obj.name}`)
  return obj
}

// ---------- sprites ----------
/**
 * Al añadir un sprite: un «Lienzo de píxeles» recibe una imagen PNG en blanco (Assets/Textures) y un Sprite 2D vive dentro de un
 * Canvas (el elegido, el padre que ya tenga o, si no hay ninguno, uno nuevo: como Unity con una Image). Devuelve el padre.
 */
function prepareSprite(obj, parentId) {
  const p = obj.props || (obj.props = {})
  if (p.newCanvas && !p.image) {
    const w = Math.max(1, Math.min(2048, Math.round(+p.paintW || 64))), h = Math.max(1, Math.min(2048, Math.round(+p.paintH || 64)))
    p.image = newBlankImage(`${obj.name || 'Lienzo'}.png`, w, h)
  }
  delete p.newCanvas
  if (obj.type !== 'sprite2d') return parentId
  const isCanvas = (id) => getObject(id)?.type === 'canvas'
  if (parentId && isCanvas(parentId)) return parentId
  const sel = getObject(store.selectedId)
  let cv = sel?.type === 'canvas' ? sel : sel?.parentId && isCanvas(sel.parentId) ? getObject(sel.parentId) : null
  if (!cv) {
    cv = makeObject('canvas', 'ui')
    cv.id = uid(); cv.name = uniqueName('Canvas'); cv.parentId = parentId || null
    cv.position = obj.position ? [...obj.position] : [0, 0, 0]
    store.project.objects.push(cv)
    store.editor?.syncObject(cv.id)
  }
  // en el centro de la pantalla del Canvas (su origen está en el centro del borde inferior)
  const refH = +cv.props?.refH || 1080
  obj.position = [0, +(refH / 2 / 50).toFixed(3), 0.02]
  obj.rotation = [0, 0, 0]
  return cv.id
}

/** Crea una imagen PNG transparente de w×h en Assets/Textures y devuelve su id (se puede usar al momento). */
export function newBlankImage(name, w, h, folder = 'Assets/Textures') {
  const c = makeCanvas(); c.width = w; c.height = h
  const bytes = dataUrlBytes(c.toDataURL('image/png'))
  const p = store.project
  const id = uid('a')
  const fname = uniqueFileName(p, folder, sanitizeName(name, 'Lienzo.png'))
  p.assets.push({ id, name: fname, folder, kind: 'texture', ext: 'png', bytes: bytes.byteLength })
  addFolderChain(p, folder)
  urlCache.set(id, URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))) // disponible antes de que termine de guardarse
  void db.putAsset(p.id, id, fname, bytes)
  return id
}
const dataUrlBytes = (u) => { const b = atob(u.slice(u.indexOf(',') + 1)); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }

/** Sustituye los bytes de una imagen del proyecto (lo pintado en un sprite) y avisa a todo lo que la usa. */
export async function replaceImageBytes(id, bytes) {
  const a = store.project.assets.find((x) => x.id === id)
  if (!a) return false
  await db.putAsset(store.project.id, id, a.name, bytes)
  a.bytes = bytes.byteLength
  dropUrl(id)
  urlCache.set(id, URL.createObjectURL(new Blob([bytes], { type: MIME[extOf(a.name)] || 'image/png' })))
  store.assetRev = (store.assetRev || 0) + 1
  store.editor?.forgetSpriteTexture(id)
  store.editor?.forgetRoadTexture(id)
  markDirty()
  return true
}

export function enforceLink(obj, oldScale) {
  const link = obj.type === 'primitive' ? PRIMITIVES[obj.kind]?.link : null
  if (!link || !oldScale) return
  const s = obj.scale
  if (link === 'xz') {
    if (s[0] !== oldScale[0]) s[2] = s[0]
    else if (s[2] !== oldScale[2]) s[0] = s[2]
  } else if (link === 'xyz') {
    const changed = [0, 1, 2].find((i) => s[i] !== oldScale[i])
    if (changed !== undefined) s[0] = s[1] = s[2] = s[changed]
  }
}

/** Sustituye solo esta instancia y registra geometría + Transform como una operación. */
export function setMeshFilter(id, kind) {
  const obj = getObject(id)
  if (!obj || !['mesh', 'primitive'].includes(obj.type) || !Object.hasOwn(MESH_FILTERS, kind) ||
      store.locked || store.play?.on || store.playPreparing || store.edit?.on || obj.sceneInstanceOwner) return false
  for (let node = obj; node; node = getObject(node.parentId)) if (node.locked) return false
  const fresh = createMeshFilter(kind)
  return updateObject(id, {
    type: 'mesh', kind: fresh.kind, position: [0, 0, 0], rotation: [0, 0, 0], scale: fresh.scale,
    props: { ...fresh.props, meshRef: null, meshPaint: null,
      steps: fresh.props.steps ?? null, turn: fresh.props.turn ?? null,
      sides: fresh.props.sides ?? null, sideHeight: fresh.props.sideHeight ?? null,
      sideThickness: fresh.props.sideThickness ?? null },
  }, { label: 'Cambiar Mesh Filter' })
}

/** Orden único de autoría; scriptId antiguo solo se lee hasta que la escena migra. */
export function authoredNodeScriptIds(obj) {
  return Array.isArray(obj?.scriptIds) ? obj.scriptIds : obj?.scriptId ? [obj.scriptId] : []
}

/** Aplica una operación del Inspector/Jerarquía con un solo punto de historial. */
export function setNodeScriptIds(nodeId, ids, label = 'Editar Scripts de Nodo') {
  const obj = getObject(nodeId)
  if (!obj || obj.sceneInstanceOwner || !Array.isArray(ids) || ids.some((id) => typeof id !== 'string' || !id.trim() || id !== id.trim()) ||
      new Set(ids).size !== ids.length) return false
  if (JSON.stringify(authoredNodeScriptIds(obj)) === JSON.stringify(ids)) return false
  // Nunca dejar dos fuentes editoriales después de la primera modificación.
  delete obj.scriptId
  return updateObject(nodeId, { scriptIds: ids }, { label }) !== false
}

export function addNodeScript(nodeId, scriptId) {
  const obj = getObject(nodeId)
  const script = store.project?.scripts?.find((s) => s.id === scriptId)
  if (!obj || !script || script.execution !== 'node') { toast('Selecciona un Script de Nodo válido', 'error'); return false }
  const ids = authoredNodeScriptIds(obj)
  if (ids.includes(scriptId)) { toast('El script ya pertenece a este nodo', 'error'); return false }
  return setNodeScriptIds(nodeId, [...ids, scriptId], 'Agregar Script de Nodo')
}

export function removeNodeScript(nodeId, scriptId) {
  const obj = getObject(nodeId)
  const ids = authoredNodeScriptIds(obj)
  if (!ids.includes(scriptId)) return false
  return setNodeScriptIds(nodeId, ids.filter((id) => id !== scriptId), 'Quitar Script de Nodo')
}

export function setNodeScriptEditableField(nodeId, scriptId, name, value) {
  const node = getObject(nodeId)
  const script = store.project?.scripts?.find(item => item.id === scriptId && item.execution === 'node')
  if (!node || !script || node.sceneInstanceOwner || store.locked || store.play?.on || !authoredNodeScriptIds(node).includes(scriptId)) return false
  const analysis = analyzeScriptEditables(script.code)
  if (analysis.diagnostics.length) return false
  const field = analysis.fields.find(item => item.name === name)
  if (!field || !validEditableValue(value, field.type)) return false
  const existing = node.scriptProperties?.[scriptId]
  if ((existing && Object.hasOwn(existing, name) && Object.is(existing[name], value)) ||
      ((!existing || !Object.hasOwn(existing, name)) && Object.is(field.defaultValue, value))) return false
  const next = { ...(node.scriptProperties || {}), [scriptId]: { ...(existing || {}), [name]: value } }
  return updateObject(nodeId, { scriptProperties: next }, { label: `Editar ${name}` })
}

export function moveNodeScript(nodeId, from, to) {
  const ids = authoredNodeScriptIds(getObject(nodeId))
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= ids.length ||
      to < 0 || to >= ids.length || from === to) return false
  const next = [...ids]
  next.splice(to, 0, next.splice(from, 1)[0])
  return setNodeScriptIds(nodeId, next, 'Ordenar Scripts de Nodo')
}

/** Mezcla `patch` en el objeto. Los objetos anidados (light, props) se fusionan un nivel. */
export function updateObject(id, patch, { commit: doCommit = true, label } = {}) {
  const obj = getObject(id)
  if (!obj || obj.sceneInstanceOwner) return false
  if (Object.hasOwn(patch, 'mobility') && !mobilityOptions({ ...obj, light: { ...obj.light, ...patch.light } }).includes(patch.mobility)) {
    toast('Movilidad no disponible para este nodo', 'error'); return false
  }
  for (const key of ['position', 'rotation', 'scale']) if (key in patch && !finiteTuple(patch[key], 3)) {
    toast(`Transformación inválida: ${obj.name} (${id}).${key}`, 'error'); return false
  }
  if (getDef(obj.type)?.base === 'Node' && ['position', 'rotation', 'scale'].some((key) => key in patch)) {
    toast('Node no tiene Transform; utiliza Node3D', 'error')
    return false
  }
  if ((['collisionshape3d', 'staticbody3d', 'rigidbody3d', 'characterbody3d', 'area3d'].includes(obj.type) && ('scale' in patch || 'props' in patch)) ||
      (['node3d', 'sceneInstance'].includes(obj.type) && 'scale' in patch && descendantsOf(id).some((d) => ['collisionshape3d', 'staticbody3d', 'rigidbody3d', 'characterbody3d', 'area3d'].includes(d.type)))) {
    const next = { ...obj, ...patch, props: { ...obj.props, ...(patch.props || {}) } }
    try { validateNodeTree(store.project.objects.map((n) => n.id === id ? next : n)) }
    catch (e) { toast(e.message, 'error'); return false }
  }
  // Mover manualmente una forma ajustada deshabilita el seguimiento, sin perder la forma.
  if (obj.type === 'collisionshape3d' && obj.props?.shape?.type === 'BoxShape3D' &&
      obj.props.shape.autoFit === true && patch.props?.shape?.autoFit !== true && ('position' in patch ||
      (patch.props?.shape && patch.props.shape.size && JSON.stringify(patch.props.shape.size) !== JSON.stringify(obj.props.shape.size)))) {
    patch = { ...patch, props: { ...patch.props, shape: { ...obj.props.shape, ...(patch.props?.shape || {}), autoFit: false } } }
  }
  // Preparar y validar antes de modificar Transform, parámetros o recursos compartidos.
  let stairMesh = null, stairTargets = [], stairParams = null
  const next = { ...obj, ...patch, props: { ...obj.props, ...patch.props } }
  if (next.type === 'mesh' && next.props.meshFilter === 'stairs' && patch.props &&
      !Object.hasOwn(patch.props, 'mesh') && STAIR_FILTER_FIELDS.some(key => Object.hasOwn(patch.props, key))) {
    stairParams = Object.fromEntries(STAIR_FILTER_FIELDS.map(key => [key, next.props[key] ?? PRIMITIVES.stairs.defaults.props[key]]))
    stairMesh = stairFilterMesh(next.scale, stairParams)
    if (!stairMesh) { toast('No se puede regenerar la escalera con esta escala', 'error'); return false }
    if (next.props.meshRef && !meshDataOf(next, store.project.meshes)) {
      toast('El recurso de malla vinculado no está disponible', 'error'); return false
    }
    stairTargets = next.props.meshRef ? meshConsumers(store.project, next.props.meshRef).filter(node => node.id !== id) : []
  }
  const oldScale = obj.scale ? [...obj.scale] : null
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && obj[k] && typeof obj[k] === 'object') Object.assign(obj[k], v)
    else obj[k] = Array.isArray(v) ? [...v] : v
  }
  if (patch.scale) enforceLink(obj, oldScale)
  if (stairMesh) {
    writeMesh(store.project, obj, stairMesh)
    for (const target of [obj, ...stairTargets]) Object.assign(target.props, stairParams)
  }
  if (Object.hasOwn(patch, 'mobility') || patch.light?.type) normalizeNodeMobility(obj)
  if (Object.hasOwn(patch, 'mobility') && store.project.environment) store.project.environment.occlusionBake = null
  store.editor.syncObject(id)
  for (const target of stairTargets) store.editor.syncObject(target.id)
  if (doCommit) commit(label || `Editar ${obj.name}`)
  return true
}


/** Congela una selección para escalar desde el estado inicial, también durante la vista previa. */
export function beginUniformScale(ids = selectionRoots()) {
  const selected = new Set(ids)
  const roots = ids.filter((id) => {
    let parent = getObject(id)?.parentId
    while (parent) { if (selected.has(parent)) return false; parent = getObject(parent)?.parentId }
    return true
  })
  const entries = roots.map((id) => getObject(id))
  if (!entries.length || entries.some((obj) => {
    if (!obj || !getDef(obj.type)?.scalable || !Array.isArray(obj.scale) || obj.scale.length !== 3) return true
    let current = obj
    while (current) { if (current.locked) return true; current = getObject(current.parentId) }
    return false
  })) return null
  const points = entries.map((obj) => new THREE.Vector3().setFromMatrixPosition(worldMatrix(obj.id)))
  const center = new THREE.Vector3()
  for (const point of points) center.add(point)
  center.multiplyScalar(1 / points.length)
  return { entries: entries.map((obj, i) => ({ id: obj.id, parentId: obj.parentId, position: [...obj.position], scale: [...obj.scale], worldPosition: points[i].clone() })), center, factor: 1 }
}

/** Preview atómica; no altera el historial hasta que se confirme. */
export function applyUniformScale(draft, factor) {
  if (!draft?.entries?.length || !Number.isFinite(factor) || factor <= 0) return false
  if (factor === draft.factor) return true
  const patches = []
  try {
    for (const base of draft.entries) {
      const obj = getObject(base.id)
      if (!obj || obj.parentId !== base.parentId || obj.locked || !getDef(obj.type)?.scalable) return false
      const scale = base.scale.map((v) => v * factor)
      if (scale.some((v) => !Number.isFinite(v) || v < 0.01 || v > 1e6)) return false
      let position = base.position
      if (draft.entries.length > 1) {
        const world = base.worldPosition.clone().sub(draft.center).multiplyScalar(factor).add(draft.center)
        const parent = worldMatrix(base.parentId)
        if (Math.abs(parent.determinant()) < 1e-10) return false
        position = world.applyMatrix4(parent.invert()).toArray()
        if (position.some((v) => !Number.isFinite(v))) return false
      }
      const candidate = { ...obj, position, scale: [...scale] }
      enforceLink(candidate, base.scale)
      patches.push({ id: base.id, patch: { position: [...position], scale: [...candidate.scale] } })
    }
    // Comprobar toda la jerarquía antes de modificar el primer objeto.
    const byId = new Map(patches.map((p) => [p.id, p.patch]))
    validateNodeTree(store.project.objects.map((o) => byId.has(o.id) ? { ...o, ...byId.get(o.id) } : o))
  } catch (error) { toast(error.message, 'error'); return false }
  for (const { id, patch } of patches) updateObject(id, patch, { commit: false })
  draft.factor = factor
  return true
}

/** El historial guarda el resultado confirmado una sola vez. */
export function finishUniformScale(draft) {
  if (!draft?.entries?.length || draft.factor === 1) return false
  const changed = draft.entries.some((base) => {
    const obj = getObject(base.id)
    return obj && [...base.scale.map((v, i) => v - obj.scale[i]), ...base.position.map((v, i) => v - obj.position[i])].some((v) => Math.abs(v) > 1e-9)
  })
  if (changed) commit(draft.entries.length === 1 ? 'Escalar nodo uniformemente' : `Escalar ${draft.entries.length} nodos uniformemente`)
  return changed
}

/** Cancelar no registra historial ni deja una escala previa en la escena. */
export function cancelUniformScale(draft) {
  if (!draft?.entries) return
  for (const base of draft.entries) {
    if (getObject(base.id)) updateObject(base.id, { position: base.position, scale: base.scale }, { commit: false })
  }
}

/** Acción manual del Inspector. Se registra en un único punto de Undo/Redo.
 * No transforma ni reescala el nodo fuente y no habilita seguimiento por sí sola. */
export function fitBoxShapeNow(id) {
  const obj = getObject(id)
  if (!obj || obj.type !== 'collisionshape3d' || obj.props?.shape?.type !== 'BoxShape3D') return false
  try {
    const result = fitCollisionBoxFromScene(store.project.objects, store.editor?.nodes || new Map(), id)
    if (!result) { toast('BoxShape3D: no se encontró geometría válida en el cuerpo físico', 'error'); return false }
    updateObject(id, {position:result.position, props:{shape:{...obj.props.shape,size:result.size, autoFit:obj.props.shape.autoFit===true}}}, {label:'Ajustar BoxShape3D a geometría'})
    return true
  } catch (e) { toast('Autoajuste BoxShape3D: '+e.message, 'error'); return false }
}

export function renameObject(id, name) {
  const obj = getObject(id)
  const n = (name || '').trim()
  if (!obj || obj.sceneInstanceOwner || !n || n === obj.name) return
  obj.name = n
  commit(`Renombrar ${n}`)
}

export function toggleOpen(id) {
  const o = getObject(id)
  if (o) setTreeNodeOpen(o, !treeNodeOpen(o))
}

function planNodeRemoval(ids) {
  const doomed = new Set()
  for (const id of ids) {
    const obj = getObject(id)
    if (!obj || obj.sceneInstanceOwner || obj.type === 'terrain') continue
    doomed.add(id)
    for (const child of descendantsOf(id)) doomed.add(child.id)
  }
  if (!doomed.size) return null
  const remaining = store.project.objects.filter((obj) => !doomed.has(obj.id))
  const blocker = remaining.find((obj) => obj.type === 'collisionshape3d' &&
    obj.props?.shape?.type === 'TriMeshShape3D' && doomed.has(obj.props.shape.sourceId))
  if (blocker) {
    toast(`No se puede eliminar: «${blocker.name || 'TriMeshShape3D'}» utiliza una malla de esa selección. Cambia la referencia o elimina ambos nodos.`, 'error')
    return null
  }
  try { validateNodeTree(remaining) }
  catch (error) { toast(error.message, 'error'); return null }
  return { doomed, remaining }
}

export function canRemoveObjects(ids) {
  return !!planNodeRemoval(ids)
}

function removeObjects(ids, { commit: doCommit = true, label } = {}) {
  const plan = planNodeRemoval(ids)
  if (!plan) return false
  const { doomed, remaining } = plan
  store.project.objects = remaining
  store.project.signalConnections = (store.project.signalConnections || []).filter((c) => !doomed.has(c.emitterId) && !doomed.has(c.receiverId))
  for (const id of doomed) store.editor.removeObject(id)
  store.selectedIds = store.selectedIds.filter((id) => !doomed.has(id))
  if (doomed.has(store.selectedId)) store.selectedId = store.selectedIds.at(-1) ?? null
  store.editor.setSelection(store.selectedId, store.selectedIds)
  if (doCommit) commit(label || 'Eliminar nodos')
  return true
}

export function removeObject(id, { commit: doCommit = true } = {}) {
  const obj = getObject(id)
  if (!obj || obj.sceneInstanceOwner) return false
  if (obj.type === 'terrain') return hooks.removeTerrain()
  return removeObjects([id], { commit: doCommit, label: `Eliminar ${obj.name}` })
}

export function removeRoadPoint() {
  const o = getObject(store.selectedId)
  if (!o || !(o.type === 'road' || (o.type === 'water' && o.props.shape === 'river')) || store.roadPoint == null || o.props.points.length <= 2) return false
  const rm = store.roadPoint
  const pts = o.props.points.filter((_, i) => i !== rm)
  const patch = { points: pts }
  if (Array.isArray(o.props.pw)) patch.pw = o.props.pw.filter((_, i) => i !== rm)
  store.roadPoint = Math.min(rm, pts.length - 1)
  updateObject(o.id, { props: patch }, { label: 'Quitar punto de carretera' })
  return true
}

export function removeSelected() {
  if (store.terrainSel || getObject(store.selectedId)?.type === 'terrain') return hooks.removeTerrain()
  if (store.roadPoint != null && removeRoadPoint()) return true
  const roots = selectionRoots()
  if (!roots.length) return false
  const name = getObject(roots[0])?.name
  return removeObjects(roots, { label: roots.length > 1 ? `Eliminar ${roots.length} nodos` : `Eliminar ${name}` })
}

/** Resuelve el destino sin reutilizar el padre histórico ni escribir datos de escena. */
function operationParent() {
  if (!store.selectedIds.length) return null
  const id = store.selectedId
  if (!id || !store.selectedIds.includes(id)) throw new Error('Selección editorial inconsistente')
  const visited = new Set()
  for (let current = id; current;) {
    if (visited.has(current)) throw new Error('Ciclo en el destino jerárquico')
    visited.add(current)
    const node = getObject(current)
    if (!node) throw new Error('El destino jerárquico ya no existe')
    if (node.locked || node.sceneInstanceOwner || node.sceneRuntimeOnly || node.type === 'sceneInstance' || node.prefabId || node.type === 'terrain') {
      throw new Error(`Destino no editable: ${node.name || node.id}`)
    }
    current = node.parentId
  }
  const matrix = worldMatrix(id)
  if (!matrix.elements.every(Number.isFinite) || Math.abs(matrix.determinant()) < 1e-10) throw new Error('Transform del padre no invertible')
  return id
}

/** Captura una sola vez las relaciones de autoría; nunca visita las copias recién creadas. */
function operationSources(roots) {
  const byParent = new Map()
  for (const node of store.project.objects) {
    if (node.sceneInstanceOwner || node.sceneRuntimeOnly) continue
    const children = byParent.get(node.parentId) || []
    children.push(node); byParent.set(node.parentId, children)
  }
  const sources = [], seen = new Set()
  const pending = roots.map(getObject).reverse()
  while (pending.length) {
    const node = pending.pop()
    if (!node || seen.has(node.id)) throw new Error('Subárbol de origen inválido')
    if (node.type === 'terrain' || node.sceneInstanceOwner || node.sceneRuntimeOnly) throw new Error(`Nodo no duplicable: ${node.name || node.id}`)
    seen.add(node.id); sources.push(node)
    const children = byParent.get(node.id) || []
    for (let i = children.length - 1; i >= 0; i--) pending.push(children[i])
  }
  return sources
}

/** Captura los primeros nodos espaciales de cada rama, incluidos los que cuelgan de Node. */
function captureOperation(roots, sources, linked = false) {
  const rootSet = new Set(roots), spatial = new Set(), frames = [], objects = [], center = [0, 0, 0]
  for (const id of roots) {
    const matrix = worldMatrix(id), m = matrix.elements
    if (!m.every(Number.isFinite) || Math.abs(matrix.determinant()) < 1e-10) throw new Error('Transform mundial del origen no invertible')
    for (let i = 0; i < 3; i++) center[i] += m[12 + i] / roots.length
  }
  for (const src of sources) {
    const copy = JSON.parse(JSON.stringify(src))
    if (!linked && isNodeType(copy.type, 'mesh') && copy.props?.meshRef && !unlinkMesh(store.project, copy)) throw new Error('Geometría vinculada no disponible')
    objects.push(copy)
    const inherited = !rootSet.has(src.id) && spatial.has(src.parentId)
    if (inherited) spatial.add(src.id)
    else if (getDef(src.type)?.base !== 'Node') {
      spatial.add(src.id)
      const matrix = worldMatrix(src.id)
      if (!matrix.elements.every(Number.isFinite) || Math.abs(matrix.determinant()) < 1e-10) throw new Error('Transform mundial del origen no invertible')
      frames.push({ id: src.id, world: matrix.toArray(), parentWorld: worldMatrix(src.parentId).toArray() })
    }
  }
  const included = new Set(objects.map(o => o.id))
  const signalConnections = (store.project.signalConnections || []).filter(c => included.has(c.emitterId) && included.has(c.receiverId))
  return { projectId: store.project.id, objects, roots: [...roots], frames, center,
    bounds: store.editor.operationBounds(roots), signalConnections: JSON.parse(JSON.stringify(signalConnections)) }
}

/** Convierte la traslación común sin redondear los ejes cuando las bases coinciden. */
function translatedLocalPosition(world, parent) {
  const m = parent.clone().invert().elements
  const position = [0, 1, 2].map(i => m[i] * world[12] + m[i + 4] * world[13] + m[i + 8] * world[14] + m[i + 12])
  if (!position.every(Number.isFinite)) throw new Error('Transform local inválido')
  return position
}

/** Materialización común de clipboard y duplicación, validada antes de publicarse. */
function cloneSubtree(clip, parentId, delta, duplicate = false) {
  const ids = new Map(clip.objects.map(o => [o.id, uid()]))
  const roots = new Set(clip.roots), names = new Set(store.project.objects.map(o => o.name))
  const made = clip.objects.map(src => {
    const copy = JSON.parse(JSON.stringify(src))
    copy.id = ids.get(src.id)
    copy.parentId = roots.has(src.id) ? parentId : ids.get(src.parentId)
    if (copy.parentId === undefined) throw new Error('Padre interno ausente en la copia')
    copy.name = uniqueName(duplicate ? src.name.replace(/ \d+$/, '') : src.name, names)
    names.add(copy.name)
    if (copy.type === 'decal' && ids.has(copy.props?.targetId)) copy.props.targetId = ids.get(copy.props.targetId)
    return copy
  })
  const bySource = new Map(clip.objects.map((src, i) => [src.id, made[i]]))
  const parentWorld = worldMatrix(parentId)
  if (!parentWorld.elements.every(Number.isFinite) || Math.abs(parentWorld.determinant()) < 1e-10) throw new Error('Transform del padre no invertible')
  for (const frame of clip.frames) {
    const copy = bySource.get(frame.id)
    const world = [...frame.world]
    for (let i = 0; i < 3; i++) world[12 + i] += delta[i]
    if (!world.every(Number.isFinite)) throw new Error('Transform mundial inválido')
    const sameBasis = [0,1,2,4,5,6,8,9,10].every(i => Math.abs(parentWorld.elements[i] - frame.parentWorld[i]) <= 1e-10)
    if (sameBasis) copy.position = translatedLocalPosition(world, parentWorld)
    else setLocalFromWorld(copy, parentId, parentWorld.clone().fromArray(world))
  }
  remapTriMeshSourceIds(made, ids)
  remapMeshSubtractSourceIds(made, ids)
  const byId = validateNodeTree([...store.project.objects, ...made])
  for (const node of made) {
    if (node.type === 'collisionshape3d' && node.props?.shape?.type === 'TriMeshShape3D' && node.props.shape.sourceId &&
        !isTriMeshSource(byId, node, byId.get(node.props.shape.sourceId))) throw new Error('TriMeshShape3D: origen fuera de StaticBody3D o inexistente')
    if (node.type === 'meshSubtract' && shouldAlignMeshSubtractToParent(node, byId, node.parentId) &&
        node.position?.some(v => Math.abs(v) > 1e-5)) throw new Error('Mesh Subtract automático requiere el origen local de su fuente')
  }
  const selected = clip.roots.map(id => bySource.get(id))
  const connections = remapSignalConnections(clip.signalConnections, ids)
  validateSignalConnections([...(store.project.signalConnections || []), ...connections])
  return { made, selected, connections }
}

/** Guarda solo datos que la publicación o el autoajuste geométrico pueden modificar. */
function copyOperationState(eligible = []) {
  const project = store.project
  const changed = new Set([...eligible, ...project.objects.filter(o => o.type === 'collisionshape3d' && o.props?.shape?.autoFit === true)])
  return { objects: [...project.objects], meshes: project.meshes?.slice(), connections: project.signalConnections,
    selection: [...store.selectedIds], active: store.selectedId, treeOpen: store.treeState?.open,
    changed: [...changed].map(node => ({ node, value: JSON.parse(JSON.stringify(node)) })) }
}

/** Conserva la escena previa si la publicación o conversión geométrica falla. */
function publishCopies(clip, parentId, delta, label, before = null) {
  const project = store.project
  const previous = before || copyOperationState()
  let published = !!before
  try {
    const { made, selected, connections } = cloneSubtree(clip, parentId, delta, label !== 'Pegar')
    published = true
    project.objects = [...project.objects, ...made]
    project.signalConnections = [...(project.signalConnections || []), ...connections]
    store.editor.syncAll()
    store.selectedIds = selected.map(o => o.id); store.selectedId = store.selectedIds.at(-1) || null
    store.editor.setSelection(store.selectedId, store.selectedIds)
    if (parentId) setTreeNodeOpen(getObject(parentId), true)
    if (commit(`${label} ${selected.length === 1 ? selected[0].name : selected.length + ' nodos'}`) === false) throw new Error('No se pudo registrar el historial')
    return { made, selected }
  } catch (error) {
    if (published) restoreCopyOperation(previous, error)
    throw error
  }
}

function restoreCopyOperation(previous, originalError) {
  for (const { node, value } of previous.changed) {
    for (const key of Object.keys(node)) if (!Object.hasOwn(value, key)) delete node[key]
    Object.assign(node, value)
  }
  store.project.objects = previous.objects
  if (previous.meshes === undefined) delete store.project.meshes
  else store.project.meshes = previous.meshes
  if (previous.connections === undefined) delete store.project.signalConnections
  else store.project.signalConnections = previous.connections
  store.selectedIds = previous.selection; store.selectedId = previous.active
  if (store.treeState && previous.treeOpen) store.treeState.open = previous.treeOpen
  try {
    store.editor.syncAll()
    store.editor.setSelection(store.selectedId, store.selectedIds)
  } catch (cleanup) {
    throw new AggregateError([originalError, cleanup], `${originalError.message}; no se pudo restaurar el editor: ${cleanup.message}`)
  }
}

function duplicateOperation(linked) {
  if (!store.project || !store.editor || store.locked || store.play?.on || store.editor.edit) return false
  const roots = selectionRoots()
  if (!roots.length) return false
  let before = null
  try {
    const parentId = operationParent(), sources = operationSources(roots)
    if (linked) {
      const eligible = sources.filter(o => isNodeType(o.type, 'mesh') || o.type === 'primitive')
      if (!eligible.length) return false
      if (eligible.some(o => isNodeType(o.type, 'mesh') && !meshDataOf(o, store.project.meshes))) throw new Error('Geometría inválida')
      if (eligible.some(o => o.type === 'primitive') && !store.editor._convertToMesh) throw new Error('Conversión de primitiva no disponible')
      before = copyOperationState(eligible)
      for (const obj of eligible) {
        if (obj.type === 'primitive') store.editor._convertToMesh(obj)
        if (!linkMesh(store.project, obj, uid('mesh'))) throw new Error('Geometría inválida')
      }
    }
    const clip = captureOperation(roots, sources, linked)
    const delta = store.editor.lateralPlacement(clip.center, clip.bounds, clip.center, clip.bounds)
    const transaction = before; before = null
    const { selected } = publishCopies(clip, parentId, delta, linked ? 'Duplicar malla vinculada' : 'Duplicar', transaction)
    return linked ? selected : true
  } catch (error) {
    if (before) {
      try { restoreCopyOperation(before, error) } catch (cleanup) { toast(cleanup.message, 'error'); return false }
    }
    toast(error.message, 'error'); return false
  }
}

export function duplicateSelected() { return duplicateOperation(false) }
export const duplicateObject = (id) => { selectObject(id); return duplicateSelected() }

/** Alt+D comparte exclusivamente los datos geométricos. */
export function linkedDuplicateSelected() { return duplicateOperation(true) }

/** El objeto elegido deja de compartir la malla. No elimina el recurso de los demás. */
export function makeMeshIndependent() {
  if (store.play?.on || store.editor?.edit) return false
  const selected = store.selectedIds.map(getObject).filter((o) => isNodeType(o?.type, 'mesh') && o.props?.meshRef)
  if (!selected.length || selected.some((o) => !meshDataOf(o, store.project.meshes))) return false
  for (const o of selected) unlinkMesh(store.project, o)
  store.editor.syncAll()
  commit(selected.length === 1 ? 'Hacer malla independiente' : `Hacer ${selected.length} mallas independientes`)
  return true
}

/** Guarda una instantánea independiente sin alterar la escena ni su historial. */
export function copySelected() {
  if (!store.project || !store.editor || store.play?.on || store.editor.edit) return false
  const roots = selectionRoots().filter(id => getObject(id) && !getObject(id).sceneInstanceOwner)
  if (!roots.length) return false
  try { sceneClipboard = captureOperation(roots, operationSources(roots)); return true }
  catch (error) { toast(error.message, 'error'); return false }
}

/** Solo se pega dentro del proyecto que posee las referencias a los recursos. */
export function canPasteSelected() {
  return !!(sceneClipboard?.objects.length && store.project?.id === sceneClipboard.projectId && !store.play?.on && !store.locked && store.editor && !store.editor.edit)
}

export function pasteSelected() {
  if (!canPasteSelected()) return false
  const clip = sceneClipboard
  try {
    const parentId = operationParent()
    const referenceCenter = parentId ? worldMatrix(parentId).elements.slice(12, 15) : clip.center
    const referenceBounds = parentId ? store.editor.operationBounds([parentId]) : clip.bounds
    const delta = store.editor.lateralPlacement(clip.center, clip.bounds, referenceCenter, referenceBounds)
    return publishCopies(clip, parentId, delta, 'Pegar').made
  } catch (error) { toast(error.message, 'error'); return false }
}

/**
 * Selección. additive: añade al conjunto (Shift); toggle: alterna (Ctrl/Cmd).
 * range: lista de ids ya calculada (selección por rango en el árbol).
 */
export function selectObject(id, { additive = false, toggle = false, range = null } = {}) {
  if (id) id = getObject(id)?.sceneInstanceOwner || id
  if (range) range = [...new Set(range.map(key => getObject(key)?.sceneInstanceOwner || key))]
  store.chunkSelection = null
  const fromResource = !!(store.audioInspector || store.temporalSelection || store.projSel)
  store.audioInspector = null
  store.temporalSelection = null
  store.projSel = null
  if ((id || range?.length) && fromResource) store.prefs.rightTab = 'object'
  store.terrainSel = false
  store.sceneSel = false // solo selectScene() activa explícitamente el contexto de escena
  // Compatibilidad: preferencias antiguas usan una pestaña Terreno que ya no existe.
  if ((id || range?.length) && store.prefs.rightTab === 'terrain') store.prefs.rightTab = 'object'
  if (range) {
    store.selectedIds = [...range]
    store.selectedId = range.at(-1) ?? null
  } else if (!id) {
    store.selectedIds = []
    store.selectedId = null
  } else if (toggle) {
    if (store.selectedIds.includes(id)) {
      store.selectedIds = store.selectedIds.filter((s) => s !== id)
      store.selectedId = store.selectedIds.at(-1) ?? null
    } else {
      store.selectedIds = [...store.selectedIds, id]
      store.selectedId = id
    }
  } else if (additive) {
    if (!store.selectedIds.includes(id)) store.selectedIds = [...store.selectedIds, id]
    store.selectedId = id
  } else {
    store.selectedIds = [id]
    store.selectedId = id
  }
  const terrain = store.selectedIds.length === 1 && getObject(store.selectedId)?.type === 'terrain'
  store.terrainSel = !!terrain
  if (terrain) {
    store.activePieceId = store.selectedId
    store.editor?.setActivePiece(store.selectedId)
    // La pieza física utiliza su gizmo específico, no la transformación del nodo espejo.
    store.editor?.setSelection(null, [])
    store.editor?._syncTerrainGizmo?.()
  } else store.editor?.setSelection(store.selectedId, store.selectedIds)
}

/** Selecciona la escena abierta: quita la selección de nodos y el Inspector muestra los ajustes de la escena. */
export function selectScene() {
  selectObject(null)
  store.sceneSel = true
  store.prefs.rightTab = 'object'
  if (store.ui?.mode === 'desktop') store.prefs.rightOpen = true
}

export const isSelected = (id) => store.selectedIds.includes(id)


