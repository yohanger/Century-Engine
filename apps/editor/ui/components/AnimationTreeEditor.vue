<!-- @author: ArielByx
Fecha: 02/12/2026
Descripcion del archivo: Editor visual de grafos de animación. -->
<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { store, toast, undo, redo } from '../../../authoring/store.js'
import { findDockPanel, moveDockPanel } from '../../../authoring/editor/docking.js'
import { BLEND_CABLE_TYPES, BLEND_CABLE_SIDES, BLEND_NODES, blendParameter, blendParameters, blendPorts, graphParameterValue, hasBlendVariableInput, isBlendParameterValue, isNumericBlendParameter, newBlendNode, normalizeBlendTree } from '../../../../engine/runtime/anim/blend-tree.js'
import { useBlendTreePreview } from '../../../authoring/anim/blend-tree-preview.js'
import { acquirePointer } from '../../../../engine/runtime/input/pointer-capture.js'
import { uid } from '../../../../engine/runtime/util.js'
import { downloadBlob, pickFile } from '../../../../engine/runtime/platform.js'
import { createBlendTree, openBlendTree } from '../../../authoring/state/blend-trees.js'
import AppWindow from './AppWindow.vue'
import AnimationStateEditor from './AnimationStateEditor.vue'
import Icon from './Icon.vue'
import AnimationGraphAnnotations from './AnimationGraphAnnotations.vue'
import AnimationParameters from './AnimationParameters.vue'
import AnimationMotionInput from './AnimationMotionInput.vue'
import AnimationTreePreview from './AnimationTreePreview.vue'
import { graphCablePath, graphMenuPosition, useGraphCanvas, useGraphSelection } from '../../../authoring/anim/graph-canvas.js'
import { addCablePoint, graphAnchor, nearestGraphSide, translatedCableStyle } from '../../../authoring/anim/graph-geometry.js'
import { graphDropHit, applyGraphPositions, arrangeGraphBoxes, graphBounds, graphClipboard, graphNodeGroup, graphShortcut, reconnectGraphWire, duplicateGraphSelection, deleteGraphSelection as deleteGraphElements, pasteGraphClipboard, selectedGraphBoxes, isGraphTextInput } from '../../../authoring/anim/graph-authoring.js'
import AnimationGraphMenu from './AnimationGraphMenu.vue'
import AnimationGraphCable from './AnimationGraphCable.vue'
import AnimationGraphMinimap from './AnimationGraphMinimap.vue'
import AnimationGroupMembers from './AnimationGroupMembers.vue'
import { addGraphAnnotation, patchGraphAnnotation, removeGraphAnnotation } from '../../../authoring/anim/graph-annotations.js'
import './animation-graph.css'

const props = defineProps({
  resourceRecord: { type: Object, required: true },
  obj: { type: Object, default: null }, model: { type: Object, default: null },
  writable: Boolean, instanceWritable: Boolean, previewRequest: Object,
})
const emit = defineEmits(['change', 'close'])
const filesMenu = ref(null)
function exportGraph() {
  downloadBlob(new Blob([JSON.stringify(resource.value, null, 2)], { type: 'application/json' }), props.resourceRecord.name)
  if (filesMenu.value) filesMenu.value.open = false
}
async function importGraph() {
  const project = store.project
  const owner = filesMenu.value?.ownerDocument
  if (filesMenu.value) filesMenu.value.open = false
  const [file] = await pickFile('.json,.blendtree', false, owner)
  if (!file || project !== store.project) return
  try {
    const saved = JSON.parse(await file.text())
    if (project !== store.project) return
    const name = file.name.replace(/\.(json|blendtree)$/i, '') + '.blendtree'
    const imported = createBlendTree(props.resourceRecord.folder, name, saved?.graph || saved)
    if (imported) openBlendTree(imported.id)
  } catch (error) {
    toast(error.message, 'warn')
  }
}
const resource = computed(() => props.resourceRecord.graph)
const workspaceDock = computed(() => findDockPanel(store.prefs.dockLayout, 'animationTree'))
const canExpand = computed(() => workspaceDock.value?.kind === 'dock' && workspaceDock.value.zone !== 'center')
const previewValues = ref({})
const values = computed(() => ({ ...(props.obj?.props.blendTreeId === props.resourceRecord.id ? props.obj?.props.parameters : {}), ...previewValues.value }))
const nodes = computed(() => resource.value.nodes)
const nodeKinds = Object.entries(BLEND_NODES).filter(([kind]) => kind !== 'output')
const byId = computed(() => new Map(nodes.value.map(node => [node.id, node])))
const selectedLink = ref(null), inspector = ref(false), tray = ref('')
const rootMachine = computed(() => {
  const node = byId.value.get(byId.value.get('output')?.inputs[0])
  return node?.kind === 'stateMachine' ? node : null
})
const machineId = ref(null)
const stateMachine = computed(() => byId.value.get(machineId.value) ?? rootMachine.value)
const view = ref(rootMachine.value || !byId.value.get('output')?.inputs[0] ? 'states' : 'graph')
const trail = ref([])
const branch = ref(null)
const stateEditor = ref(null), parameterEditor = ref(null)
const stateParameters = computed(() => blendParameters(byId.value, resource.value.parameters))
const declared = computed(() => resource.value.parameters || [])
const currentId = ref(null), kind = ref('animation'), wire = ref(null)
const clipboard = ref(null), reconnectPick = ref(null), propertySearch = ref(''), clipSearch = ref('')
const propertyMatches = label => !propertySearch.value.trim() || String(label).toLowerCase().includes(propertySearch.value.trim().toLowerCase())
const selected = computed(() => byId.value.get(currentId.value))
const parameter = computed(() => selected.value && BLEND_NODES[selected.value.kind].parameter)
const boundParameter = computed(() => stateParameters.value.find(item => item.id === selected.value?.parameterId))
const compatibleParameters = computed(() => declared.value.filter(item => selected.value?.kind === 'blendSpace2D' ?
  item.type === 'vec2' : isNumericBlendParameter(item.type)))
const graphScope = computed(() => branch.value ? 'branch:' + branch.value.id : 'graph')
const annotations = computed(() => (resource.value.editor?.annotations || []).filter(item => item.scope === graphScope.value))
const shownNodes = computed(() => {
  if (!branch.value || !byId.value.has(branch.value.id)) return nodes.value
  const visible = new Set()
  function visit(id) {
    if (!id || visible.has(id)) return
    visible.add(id)
    for (const input of byId.value.get(id)?.inputs || []) visit(input)
  }
  visit(branch.value.id)
  for (const id of branch.value.added) visit(id)
  return nodes.value.filter(node => visible.has(node.id))
})
const parameterRange = computed(() => selected.value?.kind === 'blendSpace1D' && selected.value.points.length > 1
  ? [Math.min(...selected.value.points), Math.max(...selected.value.points)]
  : parameter.value?.slice(2) || [])
const sources = computed(() => shownNodes.value.filter(node => node.kind !== 'output' && node.id !== currentId.value))
const previewModelChoice = ref('')
const modelOptions = computed(() => (store.project.models || []).filter(model => model.clips?.length || model.id === props.model?.modelId))
const defaultPreviewModel = computed(() => props.model?.modelId || modelOptions.value[0]?.id || '')
const previewModelId = computed(() => previewModelChoice.value || defaultPreviewModel.value)
const modelRecord = computed(() => store.project.models?.find(model => model.id === previewModelId.value))
const clips = computed(() => modelRecord.value?.clips || [])
const visibleClips = computed(() => clips.value.filter(clip => clip.name.toLowerCase().includes(clipSearch.value.trim().toLowerCase())))
const NODE_WIDTH = 164, HEADER_HEIGHT = 34, PORT_HEIGHT = 25
const viewport = ref(null)
const canvas = ref(null)
const { camera, transform, grid, svgFrame, panning, point, zoomAt, beginPan, movePan, endPan, cancelPan, frame, restoreCamera, visibleBounds, focusAt } = useGraphCanvas(viewport)
const quickAdd = ref(null)
const cursor = ref(null)
const wireDrag = ref(null)
const menuItems = computed(() => quickAdd.value?.kind === 'wire' ? [
  { key: 'properties', label: 'Propiedades' }, { key: 'from', label: 'Reconectar origen' }, { key: 'to', label: 'Reconectar destino' },
  { key: 'addPoint', label: 'Añadir punto de control' }, { key: 'removePoint', label: 'Eliminar punto de control', disabled: !quickAdd.value.geometry.points.length },
  ...Object.entries(BLEND_CABLE_TYPES).map(([type, label]) => ({ key: 'style:' + type, label, group: 'Tipo de cable' })),
  { key: 'color', label: 'Color', group: 'Apariencia' }, { key: 'reset', label: 'Restablecer recorrido', group: 'Apariencia' },
  { key: 'delete', label: 'Eliminar conexión', group: 'Edición' },
] : quickAdd.value?.kind === 'selection' ? [
  { key: 'fitGroup', label: 'Ajustar grupo al contenido', disabled: !selectedGroup.value }, { key: 'ungroup', label: 'Desagrupar', disabled: !selectedGroup.value }, { key: 'deleteGroup', label: 'Eliminar grupo y contenido', disabled: !selectedGroup.value },
  { key: 'group', label: 'Agrupar selección',  }, { key: 'horizontal', label: 'Alinear horizontalmente' }, { key: 'vertical', label: 'Alinear verticalmente' },
  { key: 'distributeX', label: 'Distribuir horizontalmente' }, { key: 'distributeY', label: 'Distribuir verticalmente' },
  { key: 'copy', label: 'Copiar selección' }, { key: 'duplicate', label: 'Duplicar selección' }, { key: 'frame', label: 'Encuadrar selección' }, { key: 'delete', label: 'Eliminar selección' },
] : [
  ...nodeKinds.filter(([key]) => !quickAdd.value?.wire || quickAdd.value.wire.direction === 'input' || key !== 'animation').map(([key, info]) => ({ key, label: info.label, group: graphNodeGroup(key) })).sort((a,b) => a.group.localeCompare(b.group)),
  ...(!quickAdd.value?.wire ? [{ key: 'comment', label: 'Comentario', group: 'Organización' }, { key: 'group', label: 'Grupo', group: 'Organización' }] : []),
])
function openQuickAdd(event, clientPoint = cursor.value, pendingWire = null) {
  if (!props.writable || (!pendingWire && event && isGraphTextInput(event))) return
  event?.preventDefault?.()
  const el = viewport.value
  if (!el) return
  quickAdd.value = { ...graphMenuPosition(el, point, clientPoint), kind: 'create', wire: pendingWire }
}
function openCreate(event) {
  if (view.value === 'states') stateEditor.value?.openCreateMenu(event)
  else openQuickAdd(event)
}
function openWireMenu(event, link, geometry) {
  selectCable(link)
  quickAdd.value = { ...graphMenuPosition(viewport.value, point, event), kind: 'wire', geometry, link }
}
function openSelectionMenu(event, id) {
  if (!selectedIds.value.has(id)) selection.select(id)
  quickAdd.value = { ...graphMenuPosition(viewport.value, point, event), kind: 'selection' }
}
function closeMenu() { quickAdd.value = null; viewport.value?.focus({ preventScroll: true }) }
function insertQuickAdd(key) {
  const request = quickAdd.value
  if (!request || !key) return
  closeMenu()
  if (request.kind === 'wire') {
    if (key === 'properties' || key === 'color') { inspector.value = true; if (key === 'color') nextTick(() => viewport.value?.parentElement?.parentElement?.querySelector('.blend-properties input[type=color]')?.focus()); return }
    if (key === 'from' || key === 'to') { reconnectPick.value = { original: request.link, endpoint: key }; return }
    if (key === 'delete') return removeGraphSelection()
    if (key === 'addPoint') return setCableStyle({ points: addCablePoint(request.geometry, request.at) })
    if (key === 'removePoint') {
      const points = request.geometry.points
      const nearest = points.reduce((best, p, i) => (p.x-request.at.x)**2+(p.y-request.at.y)**2 < best.distance ? { index:i, distance:(p.x-request.at.x)**2+(p.y-request.at.y)**2 } : best, { index:-1, distance:Infinity })
      return setCableStyle({ points: points.filter((_,i) => i !== nearest.index) })
    }
    if (key === 'reset') return setCableStyle({ points: [] })
    if (key.startsWith('style:')) return setCableStyle({ type: key.slice(6) })
    return
  }
  if (request.kind === 'selection') {
    if (['fitGroup', 'ungroup', 'deleteGroup'].includes(key)) return groupOperation(key)
    if (key === 'group') return groupSelection()
    if (key === 'copy') return copySelection()
    if (key === 'duplicate') return duplicateSelection()
    if (key === 'frame') return frameSelection()
    if (key === 'delete') return removeGraphSelection()
    return arrange(key)
  }
  if (key === 'group' || key === 'comment') return addAnnotation(key, request.at)
  kind.value = key
  addNode(request.at, request.wire)
}
function resolvePick(id, port) {
  const pick = reconnectPick.value
  if (!pick || (pick.endpoint === 'from') !== (port === null)) return false
  reconnectPick.value = null
  const next = pick.endpoint === 'from' ? { ...pick.original, source: id } : { ...pick.original, target: id, port }
  if (changeGraph((_, graph) => reconnectGraphWire(graph, pick.original, next), 'Reconectar cable')) selectedLink.value = next
  return true
}
function startWire(event, id, port = null) {
  if (port === null && branch.value?.id === id) return
  if (!props.writable || event.button !== 0 || event.altKey || wireDrag.value) return
  event.preventDefault(); event.stopPropagation()
  if (resolvePick(id, port)) return
  if (reconnectPick.value) return
  const original = port === null ? links.value.find(link => link.source === id) : links.value.find(link => link.target === id && link.port === port)
  viewport.value.focus({ preventScroll: true }); if (!acquirePointer(viewport.value, event, 'AnimationTreeEditor')) return
  selection.clear(); selectedLink.value = original || null
  wire.value = port === null ? id : null
  wireDrag.value = { id, port, direction: port === null ? 'output' : 'input', original, pointerId: event.pointerId, ...point(event) }
}
function startReconnect(event, link, endpoint) {
  if (!props.writable || event.button !== 0 || event.altKey || wireDrag.value) return
  viewport.value.focus({ preventScroll: true })
  if (!acquirePointer(viewport.value, event, 'AnimationTreeEditor')) return
  selectCable(link)
  wireDrag.value = { id: endpoint === 'from' ? link.target : link.source, port: endpoint === 'from' ? link.port : null, direction: endpoint === 'from' ? 'input' : 'output', original: link, pointerId: event.pointerId, ...point(event) }
}
function moveWire(event) {
  cursor.value = { x: event.clientX, y: event.clientY }
  if (wireDrag.value?.pointerId === event.pointerId) Object.assign(wireDrag.value, point(event))
}
function clearWire() {
  const pending = wireDrag.value
  wireDrag.value = null; wire.value = null
  if (pending && viewport.value?.hasPointerCapture(pending.pointerId)) viewport.value.releasePointerCapture(pending.pointerId)
}
function finishWire(event) {
  const pending = wireDrag.value
  if (pending?.pointerId !== event.pointerId) return
  if (event.type === 'lostpointercapture') return
  if (event.type !== 'pointerup') { clearWire(); return }
  const { target: port, empty } = graphDropHit(viewport.value, canvas.value, event, pending.direction === 'output' ? '[data-blend-input]' : '[data-blend-output]')
  const input = pending.direction === 'output' ? port : null
  const output = pending.direction === 'input' ? port : null
  const target = pending.direction === 'output' ? input?.dataset.blendInput : pending.id
  const source = pending.direction === 'output' ? pending.id : output?.dataset.blendOutput
  if (target && source && target !== source) {
    const next = { target, port: pending.direction === 'output' ? Number(input.dataset.blendPort) : pending.port, source }
    if (pending.original) {
      if (changeGraph((_, graph) => reconnectGraphWire(graph, pending.original, next), 'Reconectar cable')) selectedLink.value = next
    } else connect(next.target, next.port, next.source)
  } else if (pending.original && !port && !empty) {
    const hit = graphDropHit(viewport.value, canvas.value, event, '[data-blend-node]').target
    const endpoint = pending.direction === 'output' ? 'to' : 'from'
    const id = endpoint === 'to' ? pending.original.target : pending.original.source
    if (hit?.dataset.blendNode === id) {
      const box = graphBoxes().find(item => item.id === id)
      if (box) setCableStyle({ [endpoint + 'Side']: nearestGraphSide(box, point(event)) })
    }
  } else if (empty) openQuickAdd(event, event, pending)
  clearWire()
}
const wirePath = computed(() => {
  const pending = wireDrag.value
  const node = byId.value.get(pending?.id)
  if (!node) return ''
  return pending.direction === 'output'
    ? graphCablePath(position(node).x + NODE_WIDTH, position(node).y + HEADER_HEIGHT / 2, pending.x, pending.y)
    : graphCablePath(pending.x, pending.y, position(node).x, position(node).y + HEADER_HEIGHT + PORT_HEIGHT * (pending.port + .5))
})
const position = node => selection.positions.value.get(node.id) || node
const graphBoxes = () => shownNodes.value.map(node => ({ id: node.id, ...position(node), width: NODE_WIDTH,
  height: HEADER_HEIGHT + Math.max(1, node.inputs.length) * PORT_HEIGHT }))
const displayedAnnotations = computed(() => annotations.value.map(item => ({ ...item, ...selection.positions.value.get(item.id) })))
const boxes = () => [...graphBoxes(), ...displayedAnnotations.value]
const selection = useGraphSelection(viewport, point, boxes, ids => {
  currentId.value = ids.size === 1 && byId.value.has([...ids][0]) ? [...ids][0] : null
  selectedLink.value = null; inspector.value = ids.size > 0
}, positions => changeGraph((_, graph) => applyGraphPositions(graph, graphScope.value, positions), 'Mover selección'))
const { ids: selectedIds, rectangle } = selection
function frameGraph() { frame(boxes) }
function frameSelection() { const items = selectedGraphBoxes(boxes(), selectedIds.value, false); frame(items.length ? items : boxes()) }
const selectedGroup = computed(() => selectedIds.value.size === 1 ? annotations.value.find(item => item.kind === 'group' && selectedIds.value.has(item.id)) : null)
function groupOperation(action) {
  const group = selectedGroup.value
  if (!group) return
  const members = selectedGraphBoxes(boxes(), [group.id]).filter(item => item.id !== group.id)
  const bounds = graphBounds(members)
  const operation = graph => {
    if (action === 'ungroup') removeGraphAnnotation(graph, group.id)
    else if (action === 'deleteGroup') deleteGraphElements(graph, [group.id, ...members.map(item => item.id)], graphScope.value, branch.value ? [branch.value.id] : [])
    else if (bounds && bounds.width + 40 <= 2400 && bounds.height + 70 <= 1600) patchGraphAnnotation(graph, group.id, { x: bounds.x - 20, y: bounds.y - 50, width: bounds.width + 40, height: bounds.height + 70 })
  }
  changeGraph((_, graph) => operation(graph), 'Editar grupo')
}
function groupSelection() {
  const bounds = graphBounds(selectedGraphBoxes(boxes(), selectedIds.value, false))
  if (!bounds || !props.writable) return
  if (bounds.width + 40 > 2400 || bounds.height + 70 > 1600) return toast('La selección supera el tamaño admitido de un grupo', 'warn')
  addAnnotation('group', { x: bounds.x - 20, y: bounds.y - 50, width: bounds.width + 40, height: bounds.height + 70,
    members: shownNodes.value.filter(node => selectedIds.value.has(node.id)).map(node => node.id) })
}
function arrange(mode) {
  const positions = arrangeGraphBoxes(graphBoxes().filter(box => selectedIds.value.has(box.id)), mode)
  if (positions.size) changeGraph((_, graph) => applyGraphPositions(graph, graphScope.value, positions), 'Organizar selección')
}
function copySelection() { if (selectedIds.value.size) clipboard.value = graphClipboard(resource.value, selectedGraphBoxes(boxes(), selectedIds.value).map(b => b.id), graphScope.value) }
function duplicateSelection(paste = false) {
  if (!props.writable || (!paste && !selectedIds.value.size) || (paste && !clipboard.value)) return
  let created = []
  if (changeGraph((_, graph) => { created = paste ? pasteGraphClipboard(graph, clipboard.value, graphScope.value) : duplicateGraphSelection(graph, selectedGraphBoxes(boxes(), selectedIds.value).map(b => b.id), graphScope.value) }, paste ? 'Pegar selección' : 'Duplicar selección')) {
    if (branch.value) branch.value.added.push(...created)
    nextTick(() => selection.update(new Set(created)))
  }
}
function cancelGestures() { selection.cancel(); cancelPan(); quickAdd.value = null; reconnectPick.value = null; clearWire() }
function undoGraph() {
  if (!props.writable) return
  cancelGestures()
  stateEditor.value?.cancelGestures()
  undo()
}
function redoGraph() {
  if (!props.writable) return
  cancelGestures()
  stateEditor.value?.cancelGestures()
  redo()
}
function handleWindowHistory(event) {
  if (!(event.ctrlKey || event.metaKey) || !['z', 'y'].includes(event.key.toLowerCase())) return
  graphShortcut(event, { undo: undoGraph, redo: redoGraph })
}
function startCanvasPan(event) {
  if (beginPan(event)) return
  if (event.target !== viewport.value && event.target !== canvas.value) return
  if (event.button === 0 && !event.altKey) { quickAdd.value = null; reconnectPick.value = null; clearWire(); selection.beginBox(event) }
}
function moveCanvas(event) { movePan(event); moveWire(event); selection.move(event) }
function endCanvas(event) { endPan(event); selection.end(event); finishWire(event) }
function handleKeys(event) {
  graphShortcut(event, { create: e => openQuickAdd(e), cancel: cancelGestures, selectAll: selection.selectAll, copy: copySelection,
    paste: () => duplicateSelection(true), duplicate: () => duplicateSelection(), remove: removeGraphSelection,
    undo: undoGraph, redo: redoGraph, frameSelection, frameAll: frameGraph })
}
let ownerWindow
onMounted(() => {
  if (view.value === 'graph') frameGraph()
  ownerWindow = viewport.value?.ownerDocument.defaultView
  ownerWindow?.addEventListener('blur', cancelGestures)
  ownerWindow?.addEventListener('pointerup', endCanvas, true)
  ownerWindow?.addEventListener('pointercancel', endCanvas, true)
})
onBeforeUnmount(() => {
  ownerWindow?.removeEventListener('blur', cancelGestures)
  ownerWindow?.removeEventListener('pointerup', endCanvas, true)
  ownerWindow?.removeEventListener('pointercancel', endCanvas, true)
  cancelGestures()
})
const cableStyle = source => resource.value.editor?.cables?.[source] || {}
const links = computed(() => shownNodes.value.flatMap(node => node.inputs.flatMap((id, index) => {
  if (!id || !byId.value.has(id)) return []
  const source = byId.value.get(id), from = position(source), to = position(node)
  const style = translatedCableStyle(cableStyle(id), from, to, source, node)
  const bounds = (record, pos) => ({ ...pos, width: NODE_WIDTH, height: HEADER_HEIGHT + Math.max(1, record.inputs.length) * PORT_HEIGHT })
  return [{ key: node.id + ':' + index, target: node.id, port: index, source: id, style,
    start: style.fromSide ? graphAnchor(bounds(source, from), style.fromSide) : { x: from.x + NODE_WIDTH, y: from.y + HEADER_HEIGHT / 2 },
    end: style.toSide ? graphAnchor(bounds(node, to), style.toSide) : { x: to.x, y: to.y + HEADER_HEIGHT + PORT_HEIGHT * (index + .5) } }]
})))
function changeGraph(edit, label) {
  if (!props.writable) return false
  const before = JSON.stringify(resource.value), next = JSON.parse(before)
  try {
    edit(next.nodes, next)
    const normalized = normalizeBlendTree(next)
    if (JSON.stringify(normalized) === before) return false
    emit('change', { patch: { treeRoot: normalized }, label })
    return true
  } catch (error) { toast(error.message, 'warn'); return false }
}
function editStateGraph(edit, label) {
  return changeGraph((_, graph) => edit(graph), label)
}
function startStateMachine() {
  return changeGraph(list => {
    const output = list.find(node => node.kind === 'output')
    const root = list.find(node => node.id === output.inputs[0])
    const machine = newBlendNode('stateMachine', list)
    machine.states = [{ id: uid('state'), name: root?.clip || root?.name || 'Estado inicial', x: 30, y: 36 }]
    machine.inputs = [root?.id ?? null]
    list.push(machine)
    output.inputs[0] = machine.id
  }, 'Crear máquina de estados')
}
function setDeclaredValue(id, value) {
  const spec = stateParameters.value.find(item => item.id === id)
  if (!spec || !isBlendParameterValue(spec.type, value)) return
  if (spec.type === 'trigger') { if (preview.value) previewSession.setValue(id, value); return }
  const normalized = graphParameterValue(spec, { [id]: value })
  if (preview.value) previewValues.value = { ...previewValues.value, [id]: normalized }
  else if (props.instanceWritable) emit('change', { patch: { parameters: { ...props.obj?.props.parameters, [id]: normalized } }, label: 'Cambiar parámetro de instancia' })
}
async function openParameterCreator() { tray.value = 'parameters'; await nextTick(); parameterEditor.value?.create() }
function createVariable(item) {
  changeGraph((_, graph) => (graph.parameters ??= []).push({ ...item, id: uid('parameter') }), 'Crear variable')
}
function editVariable(id, patch) {
  changeGraph((_, graph) => Object.assign(graph.parameters.find(item => item.id === id), patch), 'Editar variable')
}
function removeVariable(id) {
  changeGraph((list, graph) => {
    graph.parameters = graph.parameters.filter(item => item.id !== id)
    for (const node of list) {
      if (node.parameterId === id) delete node.parameterId
      for (const transition of node.transitions || []) {
        if (transition.condition === id) {
          delete transition.condition
          delete transition.operator
          delete transition.threshold
        }
      }
    }
  }, 'Quitar variable')
}
function addAnnotation(kind, at = null) {
  if (view.value === 'states') return stateEditor.value?.addAnnotation(kind, at)
  const bounds = viewport.value.getBoundingClientRect()
  at ||= point({ clientX: bounds.left + bounds.width * .32, clientY: bounds.top + bounds.height * .33 })
  changeGraph((_, graph) => addGraphAnnotation(graph, graphScope.value, kind, at), kind === 'group' ? 'Crear grupo' : 'Crear comentario')
}
function setCableStyle(patch) {
  const source = selectedLink.value?.source
  if (!source) return
  changeGraph((_, graph) => {
    const layout = graph.editor ??= { annotations: [], cables: {} }
    layout.cables = { ...layout.cables, [source]: { ...cableStyle(source), ...patch } }
  }, 'Cambiar estilo del cable')
}
async function expandWorkspace() {
  const layout = store.prefs.dockLayout
  const viewportDock = findDockPanel(layout, 'sceneView')
  store.prefs.dockLayout = moveDockPanel(layout, 'animationTree', 'center', viewportDock?.groupId)
  await nextTick()
  requestAnimationFrame(frameCurrent)
}
function frameCurrent() {
  if (view.value === 'states') stateEditor.value?.frameStates()
  else frameGraph()
}
function resetSelection() { selection.clear(); selectedLink.value = null; inspector.value = false }
function navigate(next, { machine = null, blendBranch = null, remember = false, fromCamera = null } = {}) {
  if (remember) trail.value.push({
    view: view.value, machine: machineId.value, blendBranch: branch.value,
    fromCamera: view.value === 'states' ? stateEditor.value?.cameraSnapshot() : { ...camera },
  })
  cancelGestures(); stateEditor.value?.cancelGestures()
  machineId.value = machine
  branch.value = blendBranch
  view.value = next
  resetSelection()
  quickAdd.value = null
  tray.value = ''
  clearWire()
  nextTick(() => {
    if (!fromCamera) frameCurrent()
    else if (next === 'states') stateEditor.value?.restoreCamera(fromCamera)
    else restoreCamera(fromCamera)
  })
}
function back() {
  const previous = trail.value.pop()
  if (previous) navigate(previous.view, previous)
  else navigate(view.value === 'graph' && rootMachine.value ? 'states' : 'graph')
}
function openBlendBranch(id, name) {
  navigate('graph', { blendBranch: { id, name, added: [] }, remember: true })
  currentId.value = id
}
function openMachine(id) { navigate('states', { machine: id, remember: true }) }
function toggleTray(id) {
  quickAdd.value = null
  tray.value = tray.value === id ? '' : id
}
function changeNode(id, patch, label = 'Editar nodo de mezcla') {
  return changeGraph(list => Object.assign(list.find(node => node.id === id), patch), label)
}
function addNode(at = null, pendingWire = null, clip = null) {
  const node = newBlendNode(kind.value, nodes.value)
  const el = viewport.value
  if (!at && el) {
    const bounds = el.getBoundingClientRect()
    at = point({ clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2 })
    at.x -= NODE_WIDTH / 2
    at.y -= HEADER_HEIGHT / 2
    while (shownNodes.value.some(item => Math.abs(item.x - at.x) < NODE_WIDTH && Math.abs(item.y - at.y) < 70)) at.y += 85
  }
  if (at) { node.x = Math.round(at.x); node.y = Math.round(at.y) }
  if (node.kind === 'blendSpace2D') node.autoTriangles = true
  if (node.kind === 'animation' && clip !== null) node.clip = clip
  const applied = changeGraph((list, graph) => {
    list.push(node)
    if (!pendingWire) return
    const other = list.find(item => item.id === pendingWire.id)
    if (!other) throw new Error('El puerto de origen ya no existe')
    const next = pendingWire.direction === 'output' ? { target: node.id, port: 0, source: other.id } : { target: other.id, port: pendingWire.port, source: node.id }
    if (pendingWire.original) reconnectGraphWire(graph, pendingWire.original, next)
    else assignWire(list, next.target, next.port, next.source)
  }, pendingWire ? 'Crear nodo conectado' : 'Añadir nodo al Blend Tree')
  if (applied) {
    branch.value?.added.push(node.id)
    selectNode(node.id, true)
  }
  return applied
}
function duplicateNode() { duplicateSelection() }
function removeNode() { removeGraphSelection() }
function assignWire(list, id, port, source) {
  const target = list.find(node => node.id === id)
  if (!target || !Number.isInteger(port) || port < 0 || port >= target.inputs.length) throw new Error('Puerto inválido')
  if (source) for (const node of list) node.inputs = node.inputs.map(input => input === source ? null : input)
  target.inputs[port] = source || null
}
function connect(id, port, source) {
  if (byId.value.get(id)?.inputs[port] === (source || null)) return
  if (changeGraph(list => assignWire(list, id, port, source), source
    ? 'Conectar puerto del Blend Tree' : 'Desconectar puerto del Blend Tree')) {
    wire.value = null
    selectedLink.value = null
  }
}
function selectNode(id, show = false, event = null) {
  selection.select(id, event)
  if (show) inspector.value = true
}
function selectCable(link) {
  selection.clear(); selectedLink.value = link; inspector.value = true
  viewport.value?.focus({ preventScroll: true })
}
function removeGraphSelection() {
  if (!props.writable) return
  const cable = selectedLink.value
  if (cable) {
    if (byId.value.get(cable.target)?.inputs[cable.port] === cable.source) connect(cable.target, cable.port, null)
    else selectedLink.value = null
  } else if (selectedIds.value.size) {
    if (changeGraph((_, graph) => deleteGraphElements(graph, selectedIds.value, graphScope.value, branch.value ? [branch.value.id] : []), 'Quitar selección')) resetSelection()
  }
}
function setParameter(id, event) {
  const value = event.target.valueAsNumber
  if (!Number.isFinite(value)) return
  if (boundParameter.value) return setDeclaredValue(boundParameter.value.id, value)
  const parameter = blendParameter(byId.value.get(id), { [id]: value })
  setDeclaredValue(id, parameter)
  event.target.value = parameter
}
function setVectorParameter(id, axis, event) {
  const value = event.target.valueAsNumber
  if (!Number.isFinite(value)) return
  if (boundParameter.value) {
    const next = [...parameterValue.value]
    next[axis] = value
    return setDeclaredValue(boundParameter.value.id, next)
  }
  const next = blendParameter(byId.value.get(id), values.value)
  next[axis] = value
  const normalized = blendParameter(byId.value.get(id), { [id]: next })
  setDeclaredValue(id, normalized)
}
function setPoint2D(node, index, axis, event) {
  if (!Number.isFinite(event.target.valueAsNumber)) return
  const points = node.points.map(p => [...p]); points[index][axis] = event.target.valueAsNumber
  changeNode(node.id, { points }, 'Mover punto de mezcla')
}
function setTriangles(node, value) {
  try { changeNode(node.id, { triangles: JSON.parse(value) }, 'Editar triángulos de mezcla') }
  catch (error) { toast(error.message, 'warn') }
}
function addPoint2D(node) {
  let x = 0; while (node.points.some(p => p[0] === x && p[1] === 0)) x++
  changeNode(node.id, { points: [...node.points,[x,0]], inputs: [...node.inputs,null] }, 'Añadir punto de mezcla')
}
function removePoint2D(node,index) {
  const triangles = node.triangles.filter(t => !t.includes(index)).map(t => t.map(i => i > index ? i-1 : i))
  changeNode(node.id, { points: node.points.filter((_,i)=>i!==index), inputs: node.inputs.filter((_,i)=>i!==index), triangles }, 'Quitar punto de mezcla')
}
function addState(node) {
  let n = node.states.length+1; while(node.states.some(s => s.name === `State${n}`)) n++
  changeNode(node.id,{states:[...node.states,{id:uid('state'),name:`State${n}`}],inputs:[...node.inputs,null]},'Añadir estado')
}
function removeState(node,index) {
  const id=node.states[index].id
  changeNode(node.id,{states:node.states.filter((_,i)=>i!==index),inputs:node.inputs.filter((_,i)=>i!==index),transitions:node.transitions.filter(t=>t.from!==id&&t.to!==id)},'Quitar estado')
}
function renameState(node,index,name) { changeNode(node.id,{states:node.states.map((s,i)=>i===index?{...s,name}:s)},'Renombrar estado') }
function addPoint(node) {
  const at = node.points.length ? Math.floor(Math.max(...node.points)) + 1 : 0
  changeNode(node.id, { points: [...node.points, at], inputs: [...node.inputs, null] }, 'Añadir punto de mezcla')
}
function removePoint(node, index) {
  changeNode(node.id, { points: node.points.filter((_, i) => i !== index), inputs: node.inputs.filter((_, i) => i !== index) }, 'Quitar punto de mezcla')
}
function setPoint(node, index, event) {
  if (!Number.isFinite(event.target.valueAsNumber)) return
  const points = [...node.points]
  points[index] = event.target.valueAsNumber
  if (!changeNode(node.id, { points }, 'Mover punto de mezcla')) event.target.value = node.points[index]
}

function beginDrag(event, node) {
  if (event.button !== 0 || event.altKey || event.target.closest('.port')) return
  selection.beginMove(event, node.id, props.writable)
}
const clipMime = 'application/x-century-animation-clip'
function beginClipDrag(event, clip) { event.dataTransfer.setData(clipMime, clip) }
function addClip(clip, at = null) {
  if (!props.writable || !clips.value.some(item => item.name === clip)) return
  if (view.value === 'states') stateEditor.value?.newState(clip, at)
  else { kind.value = 'animation'; addNode(at, null, clip) }
}
function dropClip(event) { addClip(event.dataTransfer.getData(clipMime), point(event)) }

const previewSession = useBlendTreePreview({
  getModelId: () => previewModelId.value, getInstance: () => props.model, getResource: () => resource.value,
  getValues: () => values.value, canPreview: () => props.writable && !store.play.on && !store.playPreparing,
})
const { preview, weights, model: previewModel, paused, message: previewMessage, togglePreview } = previewSession
const parameterValue = computed(() => boundParameter.value
  ? graphParameterValue(boundParameter.value, values.value) : selected.value ? blendParameter(selected.value, values.value) : undefined)
watch(() => props.previewRequest, request => { if (request?.preview && !preview.value) togglePreview() }, { immediate:true })
watch(preview, active => { if (!active) previewValues.value = {} })
watch(byId, index => {
  if (currentId.value && !index.has(currentId.value)) resetSelection()
  const cable = selectedLink.value
  if (cable && index.get(cable.target)?.inputs[cable.port] !== cable.source) resetSelection()
  if (!index.has(wire.value)) wire.value = null
})
watch(() => props.resourceRecord.id, () => { cancelGestures(); stateEditor.value?.cancelGestures(); resetSelection(); clipboard.value = null; tray.value = ''; previewValues.value = {}; clipSearch.value = ''; propertySearch.value = '' })
</script>

<template>
  <AppWindow dock-panel-id="animationTree" title="AnimationNodeBlendTree" :subtitle="resourceRecord.name.replace(/\.blendtree$/i, '')"  :width="1050" :height="626" :min-height="340"
    persist="animation-blend-tree" :scroll="false" @keydown="handleWindowHistory" @close="$emit('close')">
    <div class="blend-workbench">
      <header class="blend-toolbar animation-graph-toolbar">
        <button v-if="trail.length || (view === 'graph' && rootMachine)" type="button" @click="back">‹ Volver</button>
        <strong class="workbench-location">{{ view === 'states' ? 'Máquina de estados' : branch?.name || 'Árbol de animación' }}</strong>
        <button v-if="view === 'states' && !trail.length" type="button" @click="navigate('graph')">Ver árbol completo</button>
        <button v-if="view === 'graph' && !rootMachine && !trail.length" type="button" @click="navigate('states')">Configurar estados</button>
        <button type="button" :disabled="!writable" :aria-expanded="!!quickAdd" @click="openCreate"><Icon name="plus" :size="14" /> Crear</button>
        <button type="button" :aria-expanded="tray === 'parameters'" @click="toggleTray('parameters')">Parámetros</button>
        <button v-if="clips.length" type="button" :aria-expanded="tray === 'clips'" @click="toggleTray('clips')">Clips</button>
        <button type="button" @click="frameCurrent">Encuadrar</button>
        <button type="button" aria-label="Deshacer" title="Deshacer (Ctrl+Z)" :disabled="!writable || !store.canUndo" @click="undoGraph">↶</button>
        <button type="button" aria-label="Rehacer" title="Rehacer (Ctrl+Y)" :disabled="!writable || !store.canRedo" @click="redoGraph">↷</button>
        <details ref="filesMenu" class="graph-files">
          <summary>Archivo</summary>
          <div>
            <button type="button" :disabled="!writable" @click="importGraph">Importar como recurso</button>
            <button type="button" @click="exportGraph">Exportar JSON</button>
          </div>
        </details>
        <button v-if="canExpand" type="button" @click="expandWorkspace">Ampliar pizarra</button>
        <button v-if="view === 'graph' && (selected || selectedLink || selectedIds.size)" type="button" :aria-expanded="inspector" @click="inspector = !inspector">Propiedades</button>
        <span class="grow"></span>
        <button type="button" :aria-pressed="preview" :disabled="!writable" @click="togglePreview"><Icon :name="preview ? 'stop' : 'play'" :size="13" /> {{ preview ? 'Cerrar vista previa' : 'Previsualizar' }}</button>
      </header>
      <div class="blend-body">
        <Transition name="animation-tray">
          <div v-if="tray" class="animation-graph-tray" data-graph-wheel="native" @wheel.stop>
            <AnimationParameters ref="parameterEditor" v-if="tray === 'parameters'" :parameters="declared" :values="values" :nodes="store.project.objects"
              :writable="writable" :value-writable="instanceWritable || preview" :instance-writable="instanceWritable" :preview="preview"
              @create="createVariable" @edit="editVariable" @remove="removeVariable" @value="setDeclaredValue" />
            <div v-else class="blend-clip-picker">
              <strong>Clips de animación</strong>
              <input v-model="clipSearch" type="search" aria-label="Buscar clip" placeholder="Buscar clip…">
              <p v-if="!visibleClips.length">Sin resultados</p>
              <button v-for="clip in visibleClips" :key="clip.name" type="button" draggable="true"
                :disabled="!writable" @dragstart="beginClipDrag($event, clip.name)" @click="addClip(clip.name); tray = ''">{{ clip.name }}</button>
            </div>
          </div>
        </Transition>
        <AnimationStateEditor v-show="view === 'states'" ref="stateEditor" :graph="resource" :machine="stateMachine" :clips="clips"
          :parameters="stateParameters" :scene-nodes="store.project.objects" :writable="writable" :trace-conditions="previewSession.traceConditions" :can-create-parameter="declared.length < 64" @create-parameter="openParameterCreator"
          :active="preview && stateMachine ? previewSession.state(stateMachine.id) : ''" :active-transition="preview && stateMachine ? previewSession.transition(stateMachine.id) : null"
          @init="startStateMachine" @edit="editStateGraph" @open-graph="openBlendBranch" :preview-ready="!!previewModel && !previewMessage"
          @play-state="id => previewSession.playState(stateMachine.id, id)"  />
        <main v-show="view === 'graph'" class="blend-content" @keydown="handleKeys">
          <div class="blend-graph-area">
          <div ref="viewport" tabindex="0" class="animation-graph-viewport" :class="{ 'is-panning': panning }" aria-label="Grafo de animación"
            :style="grid" @wheel="zoomAt" @pointerdown="startCanvasPan" @contextmenu.prevent="openQuickAdd($event, $event)"
            @pointermove="moveCanvas" @pointerup="endCanvas" @pointercancel="endCanvas" @lostpointercapture="endCanvas" @dragover.prevent @drop.prevent="dropClip">
            <div ref="canvas" class="animation-graph-surface" :style="{ transform }">
              <AnimationGraphAnnotations :items="displayedAnnotations" :zoom="camera.zoom" :writable="writable" :selected-ids="selectedIds"
                @select="(event, id) => selection.beginMove(event, id, writable)" @context="openSelectionMenu"
                @patch="(id, patch) => changeGraph((_, graph) => patchGraphAnnotation(graph, id, patch), 'Editar anotación')"
                @remove="id => changeGraph((_, graph) => removeGraphAnnotation(graph, id), 'Quitar anotación')" />
            <svg class="blend-links" :width="svgFrame.width" :height="svgFrame.height" :viewBox="svgFrame.viewBox" :style="svgFrame.style" aria-hidden="true">
              <path v-if="wirePath" class="wire-draft" :d="wirePath" />
              <AnimationGraphCable v-for="link in links" :key="link.key" :data-cable-target="link.target" :data-cable-port="link.port" :data-cable-source="link.source" :start="link.start" :end="link.end" :cable-style="link.style" :zoom="camera.zoom"
                :selected="selectedLink?.target === link.target && selectedLink?.port === link.port" :writable="writable" hit-class="wire-hit"
                @select="selectCable(link)" @context="(event, geometry) => openWireMenu(event, link, geometry)"
                @reconnect="(event, endpoint) => startReconnect(event, link, endpoint)" @route="points => { selectCable(link); setCableStyle({ points }) }" />
            </svg>
            <article v-for="node in shownNodes" :key="node.id" class="blend-node" :data-blend-node="node.id"
              :class="{ selected: selectedIds.has(node.id), output: node.kind === 'output' }"
              :style="{ left: position(node).x + 'px', top: position(node).y + 'px' }" @pointerdown="beginDrag($event, node)" @click="($event.detail === 0) && !$event.target.closest('.port') && selectNode(node.id, true, $event)" @contextmenu.stop.prevent="openSelectionMenu($event, node.id)"
              @dblclick.stop="node.kind === 'stateMachine' && openMachine(node.id)">
              <header>
                <button type="button" class="node-label" :title="node.name" @click.stop="$event.detail === 0 && selectNode(node.id, true, $event)">{{ node.name }}</button>
                <button v-if="node.kind !== 'output' && node.id !== branch?.id" type="button" class="port source-port" :data-blend-output="node.id"
                  :aria-label="'Salida de ' + node.name" :aria-pressed="wire === node.id" :disabled="!writable"
                  @pointerdown="startWire($event, node.id)"
                  @click="$event.detail === 0 && (wire = wire === node.id ? null : node.id)"></button>
              </header>
              <div v-for="(label, index) in blendPorts(node)" :key="index" class="node-port-row">
                <button type="button" class="port input-port" :class="{ linked: node.inputs[index] }"
                  :data-blend-input="node.id" :data-blend-port="index" :disabled="!writable" :aria-label="'Conectar a ' + node.name + ' / ' + label"
                  @pointerdown="startWire($event, node.id, index)"
                  @click="$event.detail === 0 && wire && wire !== node.id && connect(node.id, index, wire)"></button>
                <span :title="node.inputs[index] ? byId.get(node.inputs[index]).name : ''">{{ label }}</span>
              </div>
              <div v-if="!node.inputs.length" class="node-caption" :title="node.clip">{{ node.clip || BLEND_NODES[node.kind].label }}
                <progress v-if="preview && node.kind === 'animation'" max="1" :value="weights.get(node.id)?.weight || 0" aria-label="Peso de la animación"></progress>
              </div>
            </article>
            <div v-if="rectangle" class="graph-selection-rect" :style="{left: rectangle.x+'px', top: rectangle.y+'px', width: rectangle.width+'px', height: rectangle.height+'px'}"></div>
          </div>
          <AnimationGraphMinimap v-if="view === 'graph'" :boxes="boxes()" :viewport="visibleBounds" :selection="selectedIds" @focus="focusAt" />
          <AnimationGraphMenu v-if="quickAdd" :key="quickAdd.kind + ':' + quickAdd.left + ':' + quickAdd.top" :items="menuItems" :left="quickAdd.left" :top="quickAdd.top" :title="quickAdd.kind === 'wire' ? 'Cable' : quickAdd.kind === 'selection' ? 'Selección' : 'Crear nodo'" @choose="insertQuickAdd" @close="closeMenu" />
          <div class="graph-status">{{ reconnectPick ? 'Selecciona un puerto compatible · Esc Cancelar' : selectedIds.size ? selectedIds.size + ' elementos seleccionados' : 'Shift + A · Crear / Clic central · Pan' }} <span>{{ Math.round(camera.zoom * 100) }} %</span></div>
        </div>
        </div>
        <Transition name="animation-tray">
        <aside v-if="inspector && selected" class="blend-properties" data-graph-wheel="native" @wheel.stop aria-label="Propiedades de nodo de mezcla">
          <header><b>{{ BLEND_NODES[selected.kind].label }}</b><span class="grow"></span>
            <button v-if="selected.kind !== 'output'" type="button" title="Duplicar nodo" aria-label="Duplicar nodo" :disabled="!writable" @click="duplicateNode"><Icon name="copy" :size="14" /></button>
            <button v-if="selected.kind !== 'output' && selected.id !== branch?.id" type="button" title="Quitar nodo" aria-label="Quitar nodo" :disabled="!writable" @click="removeNode"><Icon name="trash" :size="14" /></button>
            <button type="button" aria-label="Ocultar propiedades" @click="inspector = false">×</button>
          </header>
          <input v-model="propertySearch" class="property-search" type="search" aria-label="Buscar propiedad" placeholder="Buscar propiedad…">
          <fieldset :disabled="!writable">
            <label v-show="propertyMatches('Nombre')" v-if="selected.kind !== 'output'">Nombre
              <input :key="selected.id" :value="selected.name" maxlength="80" @change="changeNode(selected.id, { name: $event.target.value }) || ($event.target.value = selected.name)" />
            </label>
            <template v-if="selected.kind === 'animation'">
              <label v-show="propertyMatches('Clip')">Clip <input :key="selected.id" :value="selected.clip" list="animation-tree-clips" placeholder="Nombre del clip"
                @change="changeNode(selected.id, { clip: $event.target.value.trim() })" /></label>
              <datalist id="animation-tree-clips"><option v-for="clip in clips" :key="clip.name" :value="clip.name"></option></datalist>
              <label v-show="propertyMatches('Bucle')" class="check"><input type="checkbox" :checked="selected.loop" @change="changeNode(selected.id, { loop: $event.target.checked })" /> Bucle</label>
            </template>
            <template v-if="selected.kind === 'oneShot'">
              <label v-show="propertyMatches('Fundido de entrada')">Fundido de entrada <input type="number" min="0" step="0.05" :value="selected.fadeIn" @change="changeNode(selected.id, { fadeIn: $event.target.valueAsNumber })" /></label>
              <label v-show="propertyMatches('Fundido de salida')">Fundido de salida <input type="number" min="0" step="0.05" :value="selected.fadeOut" @change="changeNode(selected.id, { fadeOut: $event.target.valueAsNumber })" /></label>
              <button type="button" :disabled="!preview" @click="previewSession.fire(selected.id)">Disparar OneShot</button>
            </template>
            <AnimationMotionInput v-show="propertyMatches('Entrada de movimiento Fuente Escala Límites')" v-if="selected.kind === 'oneShot' || (hasBlendVariableInput(selected.kind) && !selected.parameterId)"
              :target="{ id:selected.id, kind:selected.kind === 'oneShot' ? 'oneShot' : 'parameter', type:selected.kind === 'blendSpace2D' ? 'vec2' : 'number' }"
              :binding="selected.motionBinding" :disabled="!writable" @change="changeNode(selected.id, { motionBinding: $event.motionBinding })" />
            <label v-show="propertyMatches('Variable de entrada')" v-if="hasBlendVariableInput(selected.kind) && compatibleParameters.length">Variable de entrada
              <select :value="selected.parameterId || ''" @change="changeNode(selected.id, { parameterId: $event.target.value })">
                <option value="">Valor del nodo</option>
                <option v-for="item in compatibleParameters" :key="item.id" :value="item.id">{{ item.name }}</option>
              </select>
            </label>
            <template v-if="selected.kind === 'blendSpace2D'">
              <label v-for="axis in [0,1]" :key="axis" v-show="propertyMatches(axis ? 'Blend Y' : 'Blend X')">{{ axis ? 'Blend Y' : 'Blend X' }}
                <input type="number" step="0.05" :disabled="!instanceWritable && !preview" :value="parameterValue[axis]" @change="setVectorParameter(selected.id,axis,$event)" />
              </label>
              <label v-show="propertyMatches('Triangulación automática')"><input type="checkbox" :checked="selected.autoTriangles" @change="changeNode(selected.id,{autoTriangles:$event.target.checked},'Triangulación automática')" /> Triangulación automática</label>
              <label v-show="propertyMatches('Triángulos (índices)')">Triángulos (índices)<input :readonly="selected.autoTriangles" :value="JSON.stringify(selected.triangles)" @change="setTriangles(selected,$event.target.value)" /></label>
            </template>
            <label v-else-if="parameter" v-show="propertyMatches(parameter[0])">{{ parameter[0] }}
              <input type="number" step="0.05" :min="parameter[2]" :max="parameter[3]"
                :disabled="!instanceWritable && !preview" :value="parameterValue" @change="setParameter(selected.id, $event)" />
            </label>
            <input v-show="parameter && propertyMatches(parameter[0])" v-if="parameter && !['timeScale','timeSeek','blendSpace2D'].includes(selected.kind)" type="range" :aria-label="'Ajustar ' + parameter[0]"
              step="any" :min="parameterRange[0]" :max="parameterRange[1]" :disabled="!instanceWritable && !preview" :value="parameterValue"
              @input="previewSession.setValue(boundParameter?.id || selected.id, $event.target.valueAsNumber)" @change="setParameter(selected.id, $event)" />
            <label v-show="propertyMatches('Modo')" v-if="['blendSpace1D','blendSpace2D'].includes(selected.kind)">Modo
              <select :value="selected.mode" @change="changeNode(selected.id, { mode: $event.target.value })">
                <option value="linear">Interpolado</option><option value="discrete">Discreto</option>
              </select>
            </label>
            <template v-if="['transition','stateMachine'].includes(selected.kind)">
              <label v-show="propertyMatches('Fundido (s)')">Fundido (s)<input type="number" min="0" step="0.05" :value="selected.fade" @change="changeNode(selected.id,{fade:$event.target.valueAsNumber})" /></label>
              <label v-if="preview">Estado activo: {{ previewSession.state(selected.id) }}</label>
            </template>
            <div v-for="(label, port) in blendPorts(selected)" :key="port" class="input-setting" v-show="propertyMatches('Entrada Posición Estado ' + label)">
              <div v-if="selected.kind === 'blendSpace1D'" class="point-settings">
                <label>Posición <input type="number" step="0.1" :value="selected.points[port]" @change="setPoint(selected, port, $event)" /></label>
                <button type="button" :aria-label="'Quitar punto ' + label" @click="removePoint(selected, port)"><Icon name="x" :size="12" /></button>
              </div>
              <div v-if="selected.kind === 'blendSpace2D'" class="point-settings">
                <label v-for="axis in [0,1]" :key="axis">{{ axis ? 'Y' : 'X' }}<input type="number" step="0.1" :value="selected.points[port][axis]" @change="setPoint2D(selected,port,axis,$event)" /></label>
                <button type="button" :aria-label="'Quitar punto ' + port" @click="removePoint2D(selected,port)"><Icon name="x" :size="12" /></button>
              </div>
              <div v-if="['transition','stateMachine'].includes(selected.kind)" class="point-settings">
                <input :value="selected.states[port].name" @change="renameState(selected,port,$event.target.value)" />
                <button v-if="preview" type="button" @click="previewSession.playState(selected.id,selected.states[port].id)">Play</button>
                <button type="button" :disabled="selected.states.length <= 1" @click="removeState(selected,port)"><Icon name="x" :size="12" /></button>
              </div>
              <label>{{ selected.kind.startsWith('blendSpace') ? 'Entrada' : label }}
                <select :value="selected.inputs[port] || ''" @change="connect(selected.id, port, $event.target.value)">
                  <option value="">Sin conexión</option>
                  <option v-for="node in sources" :key="node.id" :value="node.id">{{ node.name }}</option>
                </select>
              </label>
            </div>
            <button v-if="selected.kind === 'blendSpace1D'" type="button" :disabled="selected.points.length >= 64" @click="addPoint(selected)">Añadir punto</button>
            <button v-if="selected.kind === 'blendSpace2D'" type="button" :disabled="selected.points.length >= 64" @click="addPoint2D(selected)">Añadir punto</button>
            <button v-if="selected.kind === 'transition'" type="button" :disabled="selected.states.length >= 64" @click="addState(selected)">Añadir entrada</button>
            <button v-if="selected.kind === 'stateMachine'" type="button" @click="openMachine(selected.id)">Editar estados y transiciones</button>
          </fieldset>
        </aside>
        <aside v-else-if="inspector && selectedLink" class="blend-properties" data-graph-wheel="native" @wheel.stop aria-label="Propiedades del cable">
          <header><b>Cable</b><button type="button" aria-label="Ocultar propiedades" @click="inspector = false">×</button></header>
          <input v-model="propertySearch" class="property-search" type="search" aria-label="Buscar propiedad" placeholder="Buscar propiedad…">
          <fieldset :disabled="!writable">
            <label v-show="propertyMatches('Tipo de cable')">Tipo de cable
              <select :value="cableStyle(selectedLink.source).type || 'curve'" @change="setCableStyle({ type: $event.target.value })">
                <option v-for="(label, type) in BLEND_CABLE_TYPES" :key="type" :value="type">{{ label }}</option>
              </select>
            </label>
            <label v-show="propertyMatches('Color del cable')">Color del cable
              <input type="color" :value="cableStyle(selectedLink.source).color || '#9ba9be'" @change="setCableStyle({ color: $event.target.value })">
            </label>
            <label>Etiqueta <input :value="cableStyle(selectedLink.source).label || ''" @change="setCableStyle({ label: $event.target.value })"></label>
            <label v-for="[end, label] in [['fromSide', 'Salida visual'], ['toSide', 'Entrada visual']]" :key="end">{{ label }}
              <select :value="cableStyle(selectedLink.source)[end] || ''" @change="setCableStyle({ [end]: $event.target.value })">
                <option value="">Puerto</option>
                <option v-for="(name, side) in BLEND_CABLE_SIDES" :key="side" :value="side">{{ name }}</option>
              </select>
            </label>
            <button type="button" @click="connect(selectedLink.target, selectedLink.port, null)">Desconectar</button>
          </fieldset>
        </aside>
        <aside v-else-if="inspector && selectedIds.size" class="blend-properties" data-graph-wheel="native" @wheel.stop aria-label="Propiedades de selección">
          <header><b>Selección · {{ selectedIds.size }}</b><button type="button" aria-label="Ocultar propiedades" @click="inspector = false">×</button></header>
          <AnimationGroupMembers v-if="selectedGroup" :group="selectedGroup" :choices="shownNodes" :boxes="boxes()" :writable="writable"
            @change="members => changeGraph((_, graph) => patchGraphAnnotation(graph, selectedGroup.id, { members }), 'Editar miembros del grupo')" />
          <fieldset :disabled="!writable">
            <button type="button" @click="groupSelection">Agrupar selección</button>
            <button type="button" @click="arrange('horizontal')">Alinear horizontalmente</button>
            <button type="button" @click="arrange('vertical')">Alinear verticalmente</button>
            <button type="button" @click="duplicateSelection()">Duplicar selección</button>
            <button type="button" @click="removeGraphSelection">Eliminar selección</button>
            <button type="button" @click="frameSelection">Encuadrar selección</button>
          </fieldset>
        </aside>
        </Transition>
        </main>
        <AnimationTreePreview v-if="preview" :model="previewModel" :weights="weights" :nodes="byId" :paused="paused"
          :message="previewMessage" :active="stateMachine ? previewSession.state(stateMachine.id) : ''"
          @close="togglePreview" @pause="previewSession.togglePaused" @step="previewSession.step" @restart="previewSession.restart">
          <select v-if="modelOptions.length" v-model="previewModelChoice" class="preview-source" aria-label="Modelo de vista previa">
            <option value="">Automático · {{ modelOptions.find(item => item.id === defaultPreviewModel)?.name?.replace(/\.[^.]+$/, '') || 'Modelo de la instancia' }}</option>
            <option v-for="item in modelOptions" :key="item.id" :value="item.id">{{ item.name.replace(/\.[^.]+$/, '') }}</option>
          </select>
        </AnimationTreePreview>
      </div>
    </div>
  </AppWindow>
</template>

<style scoped>
.graph-files { position:relative; }
.graph-files summary { cursor:pointer; padding:4px; }
.graph-files > div { position:absolute; top:100%; left:0; z-index:25; min-width:158px; padding:5px; display:grid; gap:4px; background:var(--g-900); border:1px solid var(--hair); border-radius:5px; }
.blend-workbench { height:100%; min-height:0; display:flex; flex-direction:column; }
.blend-toolbar { display:flex; align-items:center; flex-wrap:wrap; gap:6px; padding:7px 9px; background:var(--g-850); border-bottom:1px solid var(--hair); }
.blend-toolbar button,.wire-status button { display:inline-flex; align-items:center; gap:5px; }
.blend-toolbar button[aria-pressed=true] { border-color:var(--blue); background:var(--blue-wash); color:var(--blue-hi); }
.grow { flex:1; }
.blend-body { flex:1; min-height:0; display:flex; position:relative; overflow:hidden; }
.blend-content,.blend-graph-area { position:relative; flex:1; height:100%; min-width:0; min-height:0; }
.blend-content { display:flex; }
.workbench-location { max-width:230px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding:0 4px; }
.blend-clip-picker { display:grid; gap:4px; max-height:40vh; overflow:auto; }
.preview-source { margin:0 6px 5px; min-width:0; }
.blend-links .wire-hit { stroke:transparent; stroke-width:14; pointer-events:stroke; cursor:pointer; }
.blend-links .wire-draft { stroke:var(--blue-hi); stroke-width:2; stroke-dasharray:5 3; }
.blend-links { position:absolute; inset:auto; z-index:2; pointer-events:none; }
.blend-links path { stroke:var(--wire-color, var(--text-3)); stroke-width:2; fill:none; }
.blend-links path.selected { stroke:var(--wire-color, var(--blue-hi)); stroke-width:3; filter:drop-shadow(0 0 2px var(--blue-hi)); }
.blend-node { position:absolute; z-index:1; width:164px; border-radius:5px; outline:1px solid var(--hair); background:var(--g-850); box-shadow:0 3px 10px #0006; }
.blend-node.selected { outline:2px solid var(--blue); }
.blend-node > header { height:34px; border-radius:5px 5px 0 0; display:flex; align-items:center; padding:0 8px; background:var(--g-700); cursor:move; touch-action:none; }
.blend-node.output > header { background:var(--blue-wash); }
.node-label { font-weight:600; text-align:left; border:0; min-width:0; padding:0; background:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.node-port-row,.node-caption { height:25px; position:relative; display:flex; align-items:center; padding:0 10px; color:var(--text-2); }
.node-caption { display:block; line-height:25px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.node-caption progress { width:100%; height:3px; position:absolute; bottom:0; left:0; accent-color:var(--blue); }
.blend-node .port { position:absolute; width:14px; height:14px; padding:0; border:2px solid var(--text-2); border-radius:50%; background:var(--g-950); z-index:1; }
.source-port { right:-7px; }
.input-port { left:-7px; }
.blend-node .port.linked,.blend-node .port[aria-pressed=true] { border-color:var(--blue-hi); background:var(--blue-wash); }
.blend-properties { position:relative; flex:0 0 auto; width:260px; min-width:210px; max-width:45%; resize:horizontal; max-height:100%; overflow:auto; background:var(--g-900); border-left:1px solid var(--hair); }
.property-search { margin:7px 9px 0; width:calc(100% - 18px)!important; }
.blend-properties > header { display:flex; justify-content:space-between; align-items:center; padding:7px 9px; border-bottom:1px solid var(--hair); }
.blend-properties fieldset { display:grid; gap:8px; min-width:0; border:0; margin:0; padding:10px; }
.blend-properties label { display:grid; gap:4px; min-width:0; }
.blend-properties label.check,.point-settings { display:flex; align-items:center; gap:5px; }
.point-settings > label { flex:1; }
.blend-properties :is(input:not([type=checkbox]), select) { width:100%; min-width:0; }
.input-setting { display:grid; gap:6px; padding-top:6px; border-top:1px solid var(--hair-soft); }
</style>
