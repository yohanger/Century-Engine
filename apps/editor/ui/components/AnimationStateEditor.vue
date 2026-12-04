<!-- @author: ArielByx
Fecha: 02/12/2026
Descripcion del archivo: Edición visual de estados y condiciones del Blend Tree. -->
<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { undo, redo } from '../../../authoring/state/history.js'
import { acquirePointer } from '../../../../engine/runtime/input/pointer-capture.js'
import { uid } from '../../../../engine/runtime/util.js'
import { BLEND_NODES, BLEND_CABLE_TYPES, BLEND_CABLE_SIDES, STATE_ENTRY, STATE_ANY, STATE_EXIT, validStateTransition, blendTransitionExpression, setBlendTransitionExpression, defaultBlendCondition, validateBlendExpression, formatBlendExpression, isNumericBlendParameter, newBlendNode } from '../../../../engine/runtime/anim/blend-tree.js'
import { graphMenuPosition, useGraphCanvas, useGraphSelection } from '../../../authoring/anim/graph-canvas.js'
import { addCablePoint, graphAnchor, graphCableGeometry, nearestGraphSide, translatedCableStyle } from '../../../authoring/anim/graph-geometry.js'
import { graphDropHit, applyGraphPositions, arrangeGraphBoxes, graphBounds, graphClipboard, graphNodeGroup, graphShortcut, reconnectStateTransition, duplicateGraphSelection, deleteGraphSelection, pasteGraphClipboard, selectedGraphBoxes, stateMarkerPositions } from '../../../authoring/anim/graph-authoring.js'
import AnimationGraphMenu from './AnimationGraphMenu.vue'
import AnimationGraphCable from './AnimationGraphCable.vue'
import AnimationGraphMinimap from './AnimationGraphMinimap.vue'
import AnimationGroupMembers from './AnimationGroupMembers.vue'
import { addGraphAnnotation, patchGraphAnnotation, removeGraphAnnotation } from '../../../authoring/anim/graph-annotations.js'
import AnimationGraphAnnotations from './AnimationGraphAnnotations.vue'
import AnimationConditionEditor from './AnimationConditionEditor.vue'

const props = defineProps({
  graph: { type: Object, required: true },
  machine: { type: Object, default: null },
  clips: { type: Array, default: () => [] },
  parameters: { type: Array, default: () => [] },
  active: { type: String, default: '' }, activeTransition: { type: Object, default: null },
  writable: Boolean,
  sceneNodes: Array,
  previewReady: Boolean,
  traceConditions: Function,
  canCreateParameter: Boolean,
})
const emit = defineEmits(['edit', 'init', 'open-graph', 'play-state', 'create-parameter'])
const selected = ref(null), selectedEdge = ref(null)
const transitionSource = ref(null)
const surface = ref(null), stage = ref(null), wire = ref(null)
const menu = ref(null), cursor = ref(null), clipboard = ref(null), reconnectPick = ref(null), conditionClipboard = ref(null)
const propertySearch = ref(''), clipSearch = ref('')
const visibleClips = computed(() => props.clips.filter(clip => clip.name.toLowerCase().includes(clipSearch.value.trim().toLowerCase())))
const propertyMatches = label => !propertySearch.value.trim() || label.toLowerCase().includes(propertySearch.value.trim().toLowerCase())
const { camera, transform, grid, svgFrame, panning, point, zoomAt, beginPan, movePan, endPan, cancelPan, frame, restoreCamera, visibleBounds, focusAt } = useGraphCanvas(stage)
const annotations = computed(() => (props.graph.editor?.annotations || []).filter(item => item.scope === props.machine?.id))
const propertiesOpen = ref(false)
const draftEdgeColor = '#9ba9be'
const marker = uid('arrow')
const stateWidth = 154, stateHeight = 58
const markerNames = { [STATE_ENTRY]: 'Entry', [STATE_ANY]: 'Any State', [STATE_EXIT]: 'Exit' }
const sides = ['right', 'top', 'bottom', 'left']
const stateName = id => markerNames[id] || states.value.find(item => item.id === id)?.name
const states = computed(() => props.machine?.states || [])
const transitions = computed(() => props.machine?.transitions || [])
const initial = computed(() => props.machine?.initialState || states.value[0]?.id)
const index = computed(() => new Map(props.graph.nodes.map(node => [node.id, node])))
const declared = computed(() => (props.graph.parameters || []).filter(p => isNumericBlendParameter(p.type)))
const parameterNames = computed(() => new Map(props.parameters.map(p => [p.id, p.path])))
const state = computed(() => states.value.find(item => item.id === selected.value))
const edge = computed(() => transitions.value[selectedEdge.value])
const conditionOptions = computed(() => props.parameters)
const edgeExpression = computed(() => blendTransitionExpression(edge.value))
const edgeTrace = computed(() => edge.value ? props.traceConditions?.(props.machine.id, selectedEdge.value) : null)
const branchOf = id => index.value.get(props.machine?.inputs[states.value.findIndex(item => item.id === id)])
const editable = computed(() => props.writable && !!props.machine)
const storedPosition = (item, i) => ({ x: item.x ?? 30 + (i % 3) * 210, y: item.y ?? 36 + Math.floor(i / 3) * 115 })
const storedLayout = computed(() => new Map(states.value.map((item, i) => [item.id, storedPosition(item, i)])))
const layout = computed(() => new Map([...storedLayout.value].map(([id, at]) => [id, selection.positions.value.get(id) || at])))
const stateBoxes = () => states.value.map(item => ({ ...layout.value.get(item.id), id: item.id, width: stateWidth, height: stateHeight }))
const markerBoxes = computed(() => {
  if (!props.machine) return []
  return Object.entries(stateMarkerPositions(props.machine)).map(([id, at]) => ({
    id, width: 126, height: 38, ...at, ...selection.positions.value.get(id),
  }))
})
const displayedAnnotations = computed(() => annotations.value.map(item => ({ ...item, ...selection.positions.value.get(item.id) })))
const boxes = () => [...stateBoxes(), ...markerBoxes.value, ...displayedAnnotations.value]
const selection = useGraphSelection(stage, point, boxes, ids => {
  selected.value = ids.size === 1 && states.value.some(item => ids.has(item.id)) ? [...ids][0] : null
  selectedEdge.value = null
  propertiesOpen.value = ids.size > 0
}, positions => editMachine('Mover selección', (_, graph) => applyGraphPositions(graph, props.machine.id, positions)))
const { ids: selectedIds, rectangle } = selection
function frameStates() { frame(boxes) }
function frameSelection() { const items = selectedGraphBoxes(boxes(), selectedIds.value, false); frame(items.length ? items : boxes()) }
function selectCreated(ids) { nextTick(() => selection.update(new Set(ids.filter(id => boxes().some(box => box.id === id))))) }
const selectedGroup = computed(() => selectedIds.value.size === 1 ? annotations.value.find(item => item.kind === 'group' && selectedIds.value.has(item.id)) : null)
function groupOperation(action) {
  const group = selectedGroup.value
  if (!group) return
  const members = selectedGraphBoxes(boxes(), [group.id]).filter(item => item.id !== group.id)
  const bounds = graphBounds(members)
  const operation = graph => {
    if (action === 'ungroup') removeGraphAnnotation(graph, group.id)
    else if (action === 'deleteGroup') deleteGraphSelection(graph, [group.id, ...members.map(item => item.id)], props.machine.id)
    else if (bounds && bounds.width + 40 <= 2400 && bounds.height + 70 <= 1600) patchGraphAnnotation(graph, group.id, { x: bounds.x - 20, y: bounds.y - 50, width: bounds.width + 40, height: bounds.height + 70 })
  }
  editMachine('Editar grupo', (_, graph) => operation(graph))
}
function groupSelection() {
  const bounds = graphBounds(selectedGraphBoxes(boxes(), selectedIds.value, false))
  if (!bounds || !editable.value) return
  if (bounds.width + 40 > 2400 || bounds.height + 70 > 1600) return
  addAnnotation('group', { x: bounds.x - 20, y: bounds.y - 50, width: bounds.width + 40, height: bounds.height + 70,
    members: states.value.filter(state => selectedIds.value.has(state.id)).map(state => state.id) })
}
function arrange(mode) {
  if (!editable.value) return
  const items = stateBoxes().filter(box => selectedIds.value.has(box.id))
  const positions = arrangeGraphBoxes(items, mode)
  if (positions.size) editMachine('Organizar selección', (_, graph) => applyGraphPositions(graph, props.machine.id, positions))
}
function copySelection() { if (selectedIds.value.size) clipboard.value = graphClipboard(props.graph, selectedGraphBoxes(boxes(), selectedIds.value).map(b => b.id), props.machine.id) }
function duplicateSelection(paste = false) {
  if (!editable.value || (!paste && !selectedIds.value.size) || (paste && !clipboard.value)) return
  let created = []
  editMachine(paste ? 'Pegar selección' : 'Duplicar selección', (_, graph) => {
    created = paste ? pasteGraphClipboard(graph, clipboard.value, props.machine.id) : duplicateGraphSelection(graph, selectedGraphBoxes(boxes(), selectedIds.value).map(b => b.id), props.machine.id)
  })
  selectCreated(created)
}
const endpointBoxes = computed(() => new Map([...stateBoxes(), ...markerBoxes.value].map(box => [box.id, box])))
const pathBetween = (a, b, style, offset = 0) => {
  const right = b.x >= a.x
  return { start: graphAnchor(a, style.fromSide || (right ? 'right' : 'left'), offset),
    end: graphAnchor(b, style.toSide || (right ? 'left' : 'right'), offset), direction: right ? 1 : -1 }
}
const entryArrow = computed(() => {
  const from = endpointBoxes.value.get(STATE_ENTRY), to = endpointBoxes.value.get(initial.value)
  const style = props.machine?.entryStyle || {}
  if (!from || !to) return null
  const { start, end, direction } = pathBetween(from, to, style)
  return graphCableGeometry(start, end, style, direction)
})
const arrows = computed(() => transitions.value.map((item, i) => {
  const inverse = transitions.value.some(e => e.from === item.to && e.to === item.from)
  const from = endpointBoxes.value.get(item.from), to = endpointBoxes.value.get(item.to)
  const offset = inverse ? (item.from < item.to ? -8 : 8) : 0
  const expression = blendTransitionExpression(item)
  const full = expression.conditions.length ? formatBlendExpression(expression, id => parameterNames.value.get(id) || id) : ''
  const label = item.name || (full.length > 56 ? full.slice(0, 53) + '…' : full)
  const style = translatedCableStyle(item.style || {}, from, to, storedLayout.value.get(item.from), storedLayout.value.get(item.to))
  return { ...pathBetween(from, to, style, offset), style, i, label }
}))
watch(() => props.machine?.id, async () => {
  cancelGestures()
  clearSelection()
  clipboard.value = null
  await nextTick()
  frameStates()
})
let ownerWindow
onMounted(() => {
  frameStates()
  ownerWindow = stage.value?.ownerDocument.defaultView
  ownerWindow?.addEventListener('blur', cancelGestures)
  ownerWindow?.addEventListener('pointerup', end, true)
  ownerWindow?.addEventListener('pointercancel', end, true)
})
onBeforeUnmount(() => {
  ownerWindow?.removeEventListener('blur', cancelGestures)
  ownerWindow?.removeEventListener('pointerup', end, true)
  ownerWindow?.removeEventListener('pointercancel', end, true)
  cancelGestures()
})
watch(transitions, () => { if (!edge.value) selectedEdge.value = null })

function editMachine(label, operation) {
  if (!editable.value) return
  const id = props.machine.id
  emit('edit', graph => operation(graph.nodes.find(node => node.id === id), graph), label)
}
function clearSelection() { selection.clear(); selectedEdge.value = null; propertiesOpen.value = false }
function selectState(id, event) { selection.select(id, event); propertiesOpen.value = true }
function selectTransition(i) { selection.clear(); selectedEdge.value = i; propertiesOpen.value = true; stage.value?.focus({ preventScroll: true }) }
function renameState(event) {
  const name = event.target.value.trim()
  if (!name || states.value.some(item => item.id !== state.value.id && item.name === name)) {
    event.target.value = state.value.name
    return
  }
  const id = state.value.id
  editMachine('Renombrar estado', machine => { machine.states.find(item => item.id === id).name = name })
}
function newState(clip = '', at = null, mix = false, pending = null) {
  if (!editable.value) return
  if (!at && stage.value) {
    const bounds = stage.value.getBoundingClientRect()
    at = point({ clientX: bounds.left + bounds.width * .46, clientY: bounds.top + bounds.height * .42 })
    while ([...layout.value.values()].some(pos => Math.abs(pos.x - at.x) < stateWidth && Math.abs(pos.y - at.y) < stateHeight)) at.y += stateHeight + 25
    at.x = Math.round(at.x)
    at.y = Math.round(at.y)
  }
  const branchKind = mix === true ? 'blendSpace1D' : typeof mix === 'string' ? mix : clip ? 'animation' : null
  const first = !pending && states.value.length === 1 && !props.machine?.inputs[0] && (clip || branchKind === 'blendSpace1D') ? states.value[0] : null
  if (!first && states.value.length >= 64) return
  const id = first?.id || uid('state')
  const base = clip || (branchKind ? BLEND_NODES[branchKind].label : 'Estado')
  let name = base
  for (let i = 2; states.value.some(x => x.id !== id && x.name === name); i++) name = base + ' ' + i
  const n = states.value.length
  editMachine('Crear estado de animación', (machine, graph) => {
    const pos = at || { x: 30 + (n % 3) * 210, y: 36 + Math.floor(n / 3) * 115 }
    const record = { id, name, ...pos }
    let branch = null
    if (branchKind) {
      branch = newBlendNode(branchKind, graph.nodes)
      if (clip && branchKind === 'animation') branch.clip = clip
      if (branchKind === 'blendSpace1D' && declared.value[0]) branch.parameterId = declared.value[0].id
      if (branchKind === 'blendSpace2D') branch.autoTriangles = true
      graph.nodes.push(branch)
    }
    if (first) { machine.states[0] = record; machine.inputs[0] = branch?.id || null }
    else { machine.states.push(record); machine.inputs.push(branch?.id || null) }
    if (pending?.endpoint) reconnectStateTransition(machine, pending.index, pending.endpoint, id)
    else if (pending?.from === STATE_ENTRY) {
      machine.initialState = id
      machine.entryStyle = { ...machine.entryStyle, fromSide: pending.fromSide, toSide: 'left' }
    } else if (pending) machine.transitions.push(transitionRecord(machine, pending.from, id, { fromSide: pending.fromSide }))
  })
  selectState(id)
}
function setClip(clip) {
  if (!clip) return
  const id = state.value.id
  editMachine('Asignar clip al estado', (machine, graph) => {
    const i = machine.states.findIndex(item => item.id === id)
    let branch = graph.nodes.find(node => node.id === machine.inputs[i])
    if (branch?.kind !== 'animation') {
      branch = newBlendNode('animation', graph.nodes)
      graph.nodes.push(branch)
      machine.inputs[i] = branch.id
    }
    branch.clip = clip
  })
}
function editBlend(label, operation) {
  const id = branchOf(state.value?.id)?.id
  if (!id) return
  editMachine(label, (_, graph) => operation(graph.nodes.find(node => node.id === id), graph))
}
function patchBlend(patch) {
  editBlend('Editar mezcla del estado', node => Object.assign(node, patch))
}
function moveThreshold(i, event) {
  const value = event.target.valueAsNumber
  editBlend('Cambiar umbral de mezcla', node => {
    if (Number.isFinite(value) && !node.points.some((p, k) => k !== i && p === value)) node.points[i] = value
  })
}
function setBlendClip(i, clip) {
  editBlend('Asignar clip a la mezcla', (node, graph) => {
    if (!clip) { node.inputs[i] = null; return }
    let child = graph.nodes.find(item => item.id === node.inputs[i])
    if (child?.kind !== 'animation') {
      child = newBlendNode('animation', graph.nodes)
      graph.nodes.push(child)
      node.inputs[i] = child.id
    }
    child.clip = clip
  })
}
function appendThreshold() {
  editBlend('Añadir punto de mezcla', node => {
    node.points.push(node.points.length ? Math.max(...node.points) + 1 : 0)
    node.inputs.push(null)
  })
}
function removeThreshold(i) {
  editBlend('Quitar punto de mezcla', node => {
    node.points.splice(i, 1)
    node.inputs.splice(i, 1)
  })
}
function setInitial() {
  const id = state.value.id
  editMachine('Cambiar estado inicial', machine => { machine.initialState = id })
}
function removeSelection() {
  if (!editable.value) return
  if (edge.value) {
    const i = selectedEdge.value
    editMachine('Quitar transición', machine => { machine.transitions.splice(i, 1) })
    selectedEdge.value = null
  } else if (selectedIds.value.size) {
    editMachine('Quitar selección', (_, graph) => deleteGraphSelection(graph, selectedIds.value, props.machine.id))
  }
  clearSelection()
}
function patchEdge(patch) {
  const i = selectedEdge.value
  editMachine('Editar transición', machine => Object.assign(machine.transitions[i], patch))
}
function changeExpression(expression) {
  const i = selectedEdge.value
  editMachine('Editar condiciones de transición', machine => setBlendTransitionExpression(machine.transitions[i], expression))
}
function addAnnotation(kind, at = null) {
  if (!stage.value || !editable.value) return
  const bounds = stage.value.getBoundingClientRect()
  at ||= point({ clientX: bounds.left + bounds.width * .32, clientY: bounds.top + bounds.height * .32 })
  editMachine(kind === 'group' ? 'Crear grupo' : 'Crear comentario', (machine, graph) => addGraphAnnotation(graph, machine.id, kind, at))
}
const createItems = computed(() => [
  { key: 'state', label: 'Estado', group: 'Estados' },
  ...Object.entries(BLEND_NODES).filter(([kind]) => kind !== 'output').map(([key, info]) => ({ key, label: info.label, group: graphNodeGroup(key) })).sort((a,b) => a.group.localeCompare(b.group)),
  ...(!menu.value?.pending ? [{ key: 'comment', label: 'Comentario', group: 'Organización' }, { key: 'group', label: 'Grupo', group: 'Organización' }] : []),
])
const menuItems = computed(() => menu.value?.kind === 'wire' ? [
  { key: 'properties', label: 'Propiedades' }, { key: 'from', label: 'Reconectar origen' }, { key: 'to', label: 'Reconectar destino' },
  { key: 'addPoint', label: 'Añadir punto de control' }, { key: 'removePoint', label: 'Eliminar punto de control', disabled: !menu.value.geometry.points.length },
  ...Object.entries(BLEND_CABLE_TYPES).map(([type, label]) => ({ key: 'style:' + type, label, group: 'Tipo de cable' })),
  { key: 'color', label: 'Color', group: 'Apariencia' }, { key: 'reset', label: 'Restablecer recorrido', group: 'Apariencia' },
  { key: 'copyConditions', label: 'Copiar condiciones', group: 'Condiciones' }, { key: 'pasteConditions', label: 'Pegar condiciones', group: 'Condiciones', disabled: !conditionClipboard.value },
  { key: 'delete', label: 'Eliminar transición', group: 'Edición' },
] : menu.value?.kind === 'selection' ? [
  { key: 'fitGroup', label: 'Ajustar grupo al contenido', disabled: !selectedGroup.value }, { key: 'ungroup', label: 'Desagrupar', disabled: !selectedGroup.value }, { key: 'deleteGroup', label: 'Eliminar grupo y contenido', disabled: !selectedGroup.value },
  { key: 'group', label: 'Agrupar selección' }, { key: 'horizontal', label: 'Alinear horizontalmente' }, { key: 'vertical', label: 'Alinear verticalmente' },
  { key: 'distributeX', label: 'Distribuir horizontalmente' }, { key: 'distributeY', label: 'Distribuir verticalmente' },
  { key: 'copy', label: 'Copiar selección' }, { key: 'duplicate', label: 'Duplicar selección' }, { key: 'frame', label: 'Encuadrar selección' }, { key: 'delete', label: 'Eliminar selección' },
] : props.machine ? createItems.value : [{ key: 'machine', label: 'Máquina de estados', group: 'Estados' }])
function openCreateMenu(event, at = cursor.value, pending = null) {
  if (!props.writable || !stage.value) return
  event?.preventDefault?.()
  menu.value = { ...graphMenuPosition(stage.value, point, at), kind: 'create', pending }
}
function openWireMenu(event, arrow, geometry) {
  selectTransition(arrow.i)
  menu.value = { ...graphMenuPosition(stage.value, point, event), kind: 'wire', geometry, index: arrow.i }
}
function openSelectionMenu(event, id) {
  if (!selectedIds.value.has(id)) selection.select(id)
  menu.value = { ...graphMenuPosition(stage.value, point, event), kind: 'selection' }
}
function closeMenu() { menu.value = null; stage.value?.focus({ preventScroll: true }) }
function setRoute(points) { if (edge.value) patchEdge({ style: { ...edge.value.style, points } }) }
function chooseMenu(key) {
  const request = menu.value
  if (!request) return
  closeMenu()
  if (request.kind === 'wire') {
    if (key === 'properties' || key === 'color') { propertiesOpen.value = true; if (key === 'color') nextTick(() => surface.value?.parentElement?.parentElement?.querySelector('.state-inspector input[type=color]')?.focus()); return }
    if (key === 'from' || key === 'to') { reconnectPick.value = { index: request.index, endpoint: key }; return }
    if (key === 'delete') return removeSelection()
    if (key === 'addPoint') return setRoute(addCablePoint(request.geometry, request.at))
    if (key === 'removePoint') {
      const points = request.geometry.points
      const nearest = points.reduce((best, p, i) => (p.x - request.at.x)**2 + (p.y - request.at.y)**2 < best.distance ? { index:i, distance:(p.x-request.at.x)**2+(p.y-request.at.y)**2 } : best, { index:-1, distance:Infinity })
      return setRoute(points.filter((_,i) => i !== nearest.index))
    }
    if (key === 'reset') return setRoute([])
    if (key.startsWith('style:')) return patchEdge({ style: { ...edge.value.style, type: key.slice(6) } })
    if (key === 'copyConditions') { conditionClipboard.value = JSON.parse(JSON.stringify(edgeExpression.value)); return }
    if (key === 'pasteConditions' && conditionClipboard.value && validateBlendExpression(conditionClipboard.value, conditionOptions.value)) return changeExpression(JSON.parse(JSON.stringify(conditionClipboard.value)))
    return
  }
  if (request.kind === 'selection') {
    if (['fitGroup', 'ungroup', 'deleteGroup'].includes(key)) return groupOperation(key)
    if (key === 'group') return groupSelection()
    if (key === 'copy') return copySelection()
    if (key === 'duplicate') return duplicateSelection()
    if (key === 'frame') return frameSelection()
    if (key === 'delete') return removeSelection()
    return arrange(key)
  }
  if (key === 'machine') return emit('init')
  if (key === 'group' || key === 'comment') return addAnnotation(key, request.at)
  newState('', request.at, key === 'state' ? false : key, request.pending)
}
function cancelGestures() {
  selection.cancel(); cancelPan(); menu.value = null; reconnectPick.value = null; transitionSource.value = null
  const active = wire.value; wire.value = null
  if (active && stage.value?.hasPointerCapture(active.pointer)) stage.value.releasePointerCapture(active.pointer)
}
function handleKeys(event) {
  graphShortcut(event, { create: e => openCreateMenu(e), cancel: cancelGestures, selectAll: selection.selectAll, copy: copySelection,
    paste: () => duplicateSelection(true), duplicate: () => duplicateSelection(), remove: removeSelection,
    undo: () => { if (editable.value) { cancelGestures(); undo() } }, redo: () => { if (editable.value) { cancelGestures(); redo() } }, frameSelection, frameAll: frameStates })
}
function startCanvasPan(event) {
  if (beginPan(event)) return
  if (event.target !== stage.value && event.target !== surface.value) return
  if (event.button === 0 && !event.altKey) {
    menu.value = null; reconnectPick.value = null
    if (props.machine) selection.beginBox(event)
  }
}
function dragState(event, id) {
  if (event.button !== 0 || event.altKey) return
  if (reconnectPick.value) { const pick = reconnectPick.value; reconnectPick.value = null; editMachine('Reconectar transición', machine => reconnectStateTransition(machine, pick.index, pick.endpoint, id)); event.preventDefault(); event.stopPropagation(); return }
  if (transitionSource.value) return
  selection.beginMove(event, id, editable.value)
}
function move(event) {
  cursor.value = { x: event.clientX, y: event.clientY }
  movePan(event); selection.move(event)
  if (wire.value?.pointer === event.pointerId) Object.assign(wire.value, point(event))
}
function startTransition(event, from, fromSide = 'right') {
  if (!editable.value || event.button !== 0 || event.altKey || wire.value) return
  event.preventDefault(); event.stopPropagation()
  stage.value.focus({ preventScroll: true }); if (!acquirePointer(stage.value, event, 'AnimationStateEditor')) return
  wire.value = { from, fromSide, pointer: event.pointerId, ...point(event) }
}
function startReconnect(event, index, endpoint) {
  if (!editable.value || event.button !== 0 || event.altKey || wire.value) return
  const original = transitions.value[index]
  if (!original) return
  stage.value.focus({ preventScroll: true })
  if (!acquirePointer(stage.value, event, 'AnimationStateEditor')) return
  selectTransition(index)
  wire.value = { index, endpoint, from: original.from, to: original.to, pointer: event.pointerId, ...point(event) }
}
function transitionRecord(machine, from, to, style) {
  const param = declared.value[0]
  return { from, to, fade: machine.fade, mode: 'immediate', ...(style ? { style } : {}), ...(param ? defaultBlendCondition(param) : {}) }
}
function createTransition(from, to, fromSide, toSide) {
  if (!editable.value || !to) return
  if (from === STATE_ENTRY && states.value.some(state => state.id === to)) {
    return editMachine('Conectar Entry', machine => {
      machine.initialState = to
      machine.entryStyle = { ...machine.entryStyle, fromSide, toSide }
    })
  }
  if (!validStateTransition(props.machine, from, to)) return
  const old = transitions.value.findIndex(t => t.from === from && t.to === to)
  if (old >= 0) {
    selectTransition(old)
    if (fromSide || toSide) patchEdge({ style: { ...transitions.value[old].style, fromSide, toSide } })
    return
  }
  const i = transitions.value.length
  editMachine('Crear transición', machine => { machine.transitions.push(transitionRecord(machine, from, to, { fromSide, toSide })) })
  selectTransition(i)
}
function chooseState(id, event) {
  if (event?.detail > 0 && !transitionSource.value && !reconnectPick.value) return
  if (reconnectPick.value) { const pick = reconnectPick.value; reconnectPick.value = null; return editMachine('Reconectar transición', machine => reconnectStateTransition(machine, pick.index, pick.endpoint, id)) }
  if (!transitionSource.value) { selectState(id, event); return }
  const { id: from, side } = transitionSource.value
  transitionSource.value = null
  createTransition(from, id, side)
}
function end(event) {
  endPan(event); selection.end(event)
  const pending = wire.value
  if (pending?.pointer !== event.pointerId) return
  if (event.type === 'lostpointercapture') return
  wire.value = null
  if (event.type !== 'pointerup') return
  const { target, empty } = graphDropHit(stage.value, surface.value, event, '[data-state-id]')
  const dest = target?.dataset.stateId
  if (dest) {
    const anchor = target.ownerDocument.elementsFromPoint(event.clientX, event.clientY).find(el => el.dataset.anchorSide && target.contains(el))
    const side = anchor?.dataset.anchorSide ?? (dest === STATE_EXIT ? nearestGraphSide(endpointBoxes.value.get(dest), point(event)) : undefined)
    if (pending.endpoint) editMachine('Reconectar transición', machine => reconnectStateTransition(machine, pending.index, pending.endpoint, dest, side))
    else createTransition(pending.from, dest, pending.fromSide, side)
  } else if (empty) openCreateMenu(event, event, pending)
}
const draftLine = computed(() => {
  const pending = wire.value
  if (!pending) return ''
  const at = endpointBoxes.value.get(pending.endpoint === 'from' ? pending.to : pending.from)
  if (!at) return ''
  const style = transitions.value[pending.index]?.style || { fromSide: pending.fromSide }
  const from = pending.endpoint === 'from' ? pending : graphAnchor(at, style.fromSide || 'right')
  const to = pending.endpoint === 'from' ? graphAnchor(at, style.toSide || 'left') : pending
  return graphCableGeometry(from, to, style).path
})
defineExpose({ newState, frameStates, addAnnotation, beginClipDrag, openCreateMenu, cancelGestures,
  cameraSnapshot: () => ({ ...camera }), restoreCamera,
})
const clipMime = 'application/x-century-animation-clip'
function beginClipDrag(event, clip) { event.dataTransfer.setData(clipMime, clip) }
function dropClip(event) {
  const clip = event.dataTransfer.getData(clipMime)
  if (props.clips.some(item => item.name === clip)) newState(clip, point(event))
}
</script>

<template>
  <div class="states-workspace" @keydown="handleKeys">
    <div ref="stage" class="animation-graph-viewport" :class="{ 'is-panning': panning }" tabindex="0" aria-label="Grafo de estados"
      :style="grid" @wheel="zoomAt" @pointerdown="startCanvasPan" @pointermove="move"
      @pointerup="end" @pointercancel="end" @lostpointercapture="end" @contextmenu.prevent="openCreateMenu($event, $event)"
      @dragover.prevent @drop.prevent="dropClip">
      <div v-if="!machine" class="states-empty">
        <button type="button" :disabled="!writable" @click="$emit('init')">Crear máquina de estados</button>
      </div>
      <div v-else ref="surface" class="animation-graph-surface states-canvas" :style="{ transform }">
        <AnimationGraphAnnotations :items="displayedAnnotations" :zoom="camera.zoom" :writable="editable" :selected-ids="selectedIds"
          @select="(event, id) => selection.beginMove(event, id, editable)" @context="openSelectionMenu"
          @patch="(id, patch) => editMachine('Editar anotación', (_, graph) => patchGraphAnnotation(graph, id, patch))"
          @remove="id => editMachine('Quitar anotación', (_, graph) => removeGraphAnnotation(graph, id))" />
          <svg class="state-wires" :width="svgFrame.width" :height="svgFrame.height" :viewBox="svgFrame.viewBox" :style="svgFrame.style" aria-hidden="true">
            <defs><marker :id="marker" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0L8 4L0 8Z" fill="context-stroke" />
            </marker></defs>
            <path v-if="entryArrow" :d="entryArrow.path" class="state-line state-entry-line" :marker-end="'url(#' + marker + ')'" />
            <AnimationGraphCable v-for="arrow in arrows" :key="arrow.i" :data-transition-index="arrow.i" :start="arrow.start" :end="arrow.end" :cable-style="arrow.style" :direction="arrow.direction" :active="activeTransition?.from === transitions[arrow.i].from && activeTransition?.to === transitions[arrow.i].to"
              :zoom="camera.zoom" :selected="selectedEdge === arrow.i" :writable="editable" :marker="'url(#' + marker + ')'" :label="arrow.label"
              hit-class="transition-hit" line-class="state-line" @select="selectTransition(arrow.i)" @context="(event, geometry) => openWireMenu(event, arrow, geometry)"
              @reconnect="(event, endpoint) => startReconnect(event, arrow.i, endpoint)" @route="points => { selectTransition(arrow.i); setRoute(points) }" />
            <path v-if="draftLine" :d="draftLine" class="state-line chosen" />
          </svg>
          <article v-for="item in markerBoxes" :key="item.id" class="state-pseudo" :data-state-id="item.id"
            :class="{ active: item.id === STATE_EXIT && activeTransition?.to === STATE_EXIT, chosen: selectedIds.has(item.id) }"
            :style="{ left: item.x + 'px', top: item.y + 'px' }">
            <button type="button" class="state-card-title" @pointerdown="dragState($event, item.id)" @click="chooseState(item.id, $event)">{{ markerNames[item.id] }}</button>
            <template v-if="item.id !== STATE_EXIT">
              <button v-for="side in sides" :key="side" type="button" class="state-connect" :data-anchor-side="side" :disabled="!editable"
                :aria-label="'Crear transición desde ' + markerNames[item.id] + ' · ' + BLEND_CABLE_SIDES[side]"
                @pointerdown="startTransition($event, item.id, side)"
                @click="$event.detail === 0 && (transitionSource = { id: item.id, side })">○</button>
            </template>
          </article>
          <article v-for="item in states" :key="item.id" class="state-card" :data-state-id="item.id"
            :class="{ chosen: selectedIds.has(item.id), active: active === item.name && activeTransition?.to !== STATE_EXIT, initial: initial === item.id }"
            :style="{ left: layout.get(item.id).x + 'px', top: layout.get(item.id).y + 'px' }" @contextmenu.stop.prevent="openSelectionMenu($event, item.id)">
            <button type="button" class="state-card-title" @pointerdown="dragState($event, item.id)" @click="chooseState(item.id, $event)" @dblclick="branchOf(item.id) && $emit('open-graph', branchOf(item.id).id, item.name)">{{ item.name }}</button>
            <small>{{ initial === item.id ? 'Inicial · ' : '' }}{{ branchOf(item.id)?.clip || branchOf(item.id)?.name || 'Sin movimiento' }}</small>
            <button v-for="side in sides" :key="side" type="button" class="state-connect" :data-anchor-side="side" :disabled="!editable"
              :aria-label="'Crear transición desde ' + item.name + (side === 'right' ? '' : ' · ' + BLEND_CABLE_SIDES[side])"
              @pointerdown="startTransition($event, item.id, side)" :aria-pressed="transitionSource?.id === item.id && transitionSource.side === side"
              @click="$event.detail === 0 && (transitionSource = { id: item.id, side })">○</button>
          </article>
        <div v-if="rectangle" class="graph-selection-rect" :style="{left: rectangle.x+'px', top: rectangle.y+'px', width: rectangle.width+'px', height: rectangle.height+'px'}"></div>
      </div>
      <AnimationGraphMenu v-if="menu" :key="menu.kind + ':' + menu.left + ':' + menu.top" :items="menuItems" :left="menu.left" :top="menu.top" :title="menu.kind === 'wire' ? 'Transición' : menu.kind === 'selection' ? 'Selección' : 'Crear nodo'" @choose="chooseMenu" @close="closeMenu" />
      <AnimationGraphMinimap v-if="machine" :boxes="boxes()" :viewport="visibleBounds" :selection="selectedIds" @focus="focusAt" />
      <div class="graph-status">{{ reconnectPick ? 'Selecciona un estado para reconectar · Esc Cancelar' : selectedIds.size ? selectedIds.size + ' elementos seleccionados' : 'Shift + A · Crear / Clic central · Pan' }} <span>{{ Math.round(camera.zoom * 100) }} %</span></div>
    </div>
    <Transition name="animation-tray">
    <aside v-if="propertiesOpen && (state || edge || selectedIds.size)" class="states-pane state-inspector" data-graph-wheel="native" @wheel.stop>
      <header><strong>{{ state ? 'Estado' : edge ? 'Transición' : 'Selección' }}</strong>
        <button type="button" aria-label="Ocultar propiedades" @click="propertiesOpen = false">×</button>
      </header>
      <input v-model="propertySearch" type="search" aria-label="Buscar propiedad" placeholder="Buscar propiedad…">
      <template v-if="!state && !edge">
        <p>{{ selectedIds.size }} elementos seleccionados</p>
        <AnimationGroupMembers v-if="selectedGroup" :group="selectedGroup" :choices="states" :boxes="boxes()" :writable="editable"
          @change="members => editMachine('Editar miembros del grupo', (_, graph) => patchGraphAnnotation(graph, selectedGroup.id, { members }))" />
        <button type="button" :disabled="!editable" @click="groupSelection">Agrupar selección</button>
        <button type="button" :disabled="!editable" @click="arrange('horizontal')">Alinear horizontalmente</button>
        <button type="button" :disabled="!editable" @click="arrange('vertical')">Alinear verticalmente</button>
        <button type="button" :disabled="!editable" @click="duplicateSelection()">Duplicar selección</button>
        <button type="button" :disabled="!editable" @click="removeSelection">Eliminar selección</button>
        <button type="button" @click="frameSelection">Encuadrar selección</button>
      </template>
      <template v-else-if="state">
        <button v-if="previewReady && branchOf(state.id)" type="button" @click="$emit('play-state', state.id)">Reproducir estado</button>
        <label v-show="propertyMatches('Nombre')">Nombre <input :value="state.name" :disabled="!editable" @change="renameState"></label>
        <label v-if="!branchOf(state.id) || branchOf(state.id).kind === 'animation'" v-show="propertyMatches('Clip')">Clip
          <input v-model="clipSearch" type="search" placeholder="Buscar clip…" aria-label="Buscar clip">
          <select :value="branchOf(state.id)?.clip || ''" :disabled="!editable" @change="setClip($event.target.value)">
            <option disabled value="">Seleccionar clip</option>
            <option v-if="branchOf(state.id)?.clip && !visibleClips.some(clip => clip.name === branchOf(state.id).clip)" :value="branchOf(state.id).clip">{{ branchOf(state.id).clip }}</option>
            <option v-for="clip in visibleClips" :key="clip.name" :value="clip.name">{{ clip.name }}</option>
          </select>
        </label>
        <template v-else>
          <template v-if="branchOf(state.id).kind === 'blendSpace1D'">
            <label>Parámetro de mezcla
              <select :value="branchOf(state.id).parameterId || ''" :disabled="!editable"
                @change="patchBlend({ parameterId: $event.target.value || null })">
                <option value="">Parámetro propio</option>
                <option v-for="p in declared" :key="p.id" :value="p.id">{{ p.name }}</option>
              </select>
            </label>
            <div v-for="(at, i) in branchOf(state.id).points" :key="i" class="blend-row">
              <label>Umbral <input type="number" step="any" :value="at" :disabled="!editable" @change="moveThreshold(i, $event)"></label>
              <label>Clip
                <select :value="index.get(branchOf(state.id).inputs[i])?.clip || ''"
                  :disabled="!editable || (branchOf(state.id).inputs[i] && index.get(branchOf(state.id).inputs[i])?.kind !== 'animation')"
                  @change="setBlendClip(i, $event.target.value)">
                  <option value="">Sin clip</option>
                  <option v-for="clip in visibleClips" :key="clip.name" :value="clip.name">{{ clip.name }}</option>
                </select>
              </label>
              <button type="button" :disabled="!editable || branchOf(state.id).points.length <= 1" @click="removeThreshold(i)">Quitar punto</button>
            </div>
            <button type="button" :disabled="!editable || branchOf(state.id).points.length >= 64" @click="appendThreshold">Añadir punto</button>
          </template>
        </template>
        <button v-if="branchOf(state.id)" type="button" @click="$emit('open-graph', branchOf(state.id).id, state.name)">Editar mezcla del estado</button>
        <button type="button" :disabled="!editable || initial === state.id" @click="setInitial">Usar como inicial</button>
        <button type="button" :disabled="!editable || states.length <= 1" @click="removeSelection()">Quitar estado</button>
      </template>
      <template v-else-if="edge">
        <div class="transition-route">
          <strong>{{ stateName(edge.from) }}</strong><span aria-hidden="true">→</span><strong>{{ stateName(edge.to) }}</strong>
        </div>
        <label>Nombre <input :value="edge.name || ''" placeholder="Nombre de la transición" :disabled="!editable" @change="patchEdge({ name: $event.target.value })"></label>
        <details open class="transition-section">
          <summary>Temporización</summary>
          <label>Momento
            <select :value="edge.mode" :disabled="!editable" @change="patchEdge({ mode: $event.target.value, exitTime: $event.target.value === 'atEnd' ? edge.exitTime ?? 1 : undefined })">
              <option value="immediate">Inmediato</option><option value="atEnd">Tiempo de salida</option>
            </select>
          </label>
          <label v-if="edge.mode === 'atEnd'">Tiempo de salida normalizado
            <input type="number" min="0" max="20" step=".05" :value="edge.exitTime ?? 1" :disabled="!editable" @change="patchEdge({ exitTime: $event.target.valueAsNumber })">
          </label>
          <label v-if="edge.to !== STATE_EXIT" class="transition-check"><input type="checkbox" :checked="edge.durationMode !== 'normalized'" :disabled="!editable"
            @change="patchEdge({ durationMode: $event.target.checked ? undefined : 'normalized' })"> Duración fija</label>
          <label v-if="edge.to !== STATE_EXIT">{{ edge.durationMode === 'normalized' ? 'Duración normalizada' : 'Fundido (s)' }}
            <input type="number" min="0" max="60" step=".05" :value="edge.fade" :disabled="!editable" @change="patchEdge({ fade: $event.target.valueAsNumber })">
          </label>
          <label v-if="edge.to !== STATE_EXIT">Desfase de destino
            <input type="range" min="0" max="1" step=".01" :value="edge.offset || 0" :disabled="!editable" @change="patchEdge({ offset: $event.target.valueAsNumber })">
          </label>
        </details>
        <div v-show="propertyMatches('Condiciones Parámetro Comparación Valor Grupo Vector Magnitud Operador AND OR NOT XOR NAND NOR XNOR')" class="condition-list">
          <AnimationConditionEditor :expression="edgeExpression" :parameters="conditionOptions" :scene-nodes="sceneNodes" :trace="edgeTrace" :writable="editable" :can-create-parameter="canCreateParameter" @change="changeExpression" @create-parameter="$emit('create-parameter')" />
          <label v-if="!edgeExpression.conditions.length" class="transition-check"><input type="checkbox" :checked="!!edge.automatic" :disabled="!editable"
            @change="patchEdge({ automatic: $event.target.checked })"> Activar sin condiciones</label>
        </div>
        <details class="transition-section"><summary>Apariencia del cable</summary>
        <label>Tipo de cable
          <select :disabled="!editable" :value="edge.style?.type || 'curve'" @change="patchEdge({ style: { ...edge.style, type: $event.target.value } })">
            <option v-for="(label, type) in BLEND_CABLE_TYPES" :key="type" :value="type">{{ label }}</option>
          </select>
        </label>
        <label>Color del cable
          <input type="color" :disabled="!editable" :value="edge.style?.color || draftEdgeColor" @change="patchEdge({ style: { ...edge.style, color: $event.target.value } })">
        </label>
        <label>Punta de flecha
          <select :disabled="!editable" :value="edge.style?.head || 'arrow'" @change="patchEdge({ style: { ...edge.style, head: $event.target.value } })">
            <option value="arrow">Destino</option><option value="both">Ambos extremos</option><option value="none">Sin punta</option>
          </select>
        </label></details>
        <button type="button" :disabled="!editable" @click="removeSelection()">Quitar transición</button>
      </template>
    </aside>
    </Transition>
  </div>
</template>

<style scoped>
.states-workspace { position:relative; display:flex; flex:1; height:100%; min-height:0; min-width:0; overflow:hidden; }
.states-workspace > .animation-graph-viewport { flex:1; width:auto; min-width:0; }
.states-pane { position:relative; flex:0 0 auto; width:320px; min-width:210px; max-width:55%; resize:horizontal; max-height:100%; display:flex; flex-direction:column; gap:10px; padding:10px; overflow:auto; background:var(--g-900); border-left:1px solid var(--hair); }
.states-pane header { display:flex; gap:6px; align-items:center; justify-content:space-between; }
.blend-row { display:grid; gap:5px; padding:6px 0; border-bottom:1px solid var(--hair); }
.states-pane input:not([type=checkbox]),.states-pane select { width:100%; min-width:0; }
.states-pane label { display:grid; gap:3px; }
.state-hint { color:var(--text-3); margin:0; }
.transition-route { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; gap:8px; padding:8px; background:var(--g-850); border:1px solid var(--hair); border-radius:5px; }
.transition-route strong { overflow-wrap:anywhere; }
.transition-route strong:last-child { text-align:right; }
.transition-section { border-top:1px solid var(--hair); padding-block:8px; }
.transition-section summary { cursor:pointer; font-weight:600; }
.transition-section label { margin-top:7px; }
.states-pane .transition-check { display:flex; align-items:center; gap:6px; }
.states-empty { display:grid; place-items:center; height:100%; }
.state-wires { position:absolute; inset:auto; z-index:2; pointer-events:none; }
.state-line,.transition-hit { fill:none; stroke:var(--edge-color, var(--text-3)); stroke-width:2; }
.state-line.chosen { stroke-width:3.5; filter:drop-shadow(0 0 2px var(--blue-hi)); }
.transition-hit { pointer-events:stroke; stroke:transparent; stroke-width:14; cursor:pointer; }
.transition-label { fill:var(--text-2); font-size:10px; text-anchor:middle; paint-order:stroke; stroke:var(--g-950); stroke-width:4; }
.state-card { position:absolute; z-index:1; width:154px; height:58px; border:1px solid var(--hair); border-radius:6px; background:var(--g-800); }
.state-pseudo { position:absolute; z-index:1; width:126px; height:38px; border:1px solid var(--hair); border-radius:18px; background:var(--g-850); }
.state-pseudo .state-card-title { height:100%; text-align:center; }
.state-pseudo.chosen,.state-pseudo.active { border-color:var(--blue-hi); }
.state-entry-line { stroke:var(--amber); stroke-dasharray:5 3; }
.state-card.chosen { border-color:var(--blue-hi); }
.state-card.active { box-shadow:0 0 0 2px var(--blue-hi); }
.state-card.initial { border-left:3px solid var(--amber); }
.state-card-title { width:100%; padding:6px; text-align:left; cursor:grab; touch-action:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.state-card small { display:block; padding:3px 8px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--text-2); }
.state-connect[aria-pressed="true"] { color:var(--blue-hi); }
.state-connect { position:absolute; width:16px; height:16px; border-radius:50%; padding:0; touch-action:none; cursor:crosshair; z-index:3; }
.state-connect[data-anchor-side="right"] { right:-8px; top:calc(50% - 8px); }
.state-connect[data-anchor-side="left"] { left:-8px; top:calc(50% - 8px); }
.state-connect[data-anchor-side="top"] { top:-8px; left:calc(50% - 8px); }
.state-connect[data-anchor-side="bottom"] { bottom:-8px; left:calc(50% - 8px); }
</style>
