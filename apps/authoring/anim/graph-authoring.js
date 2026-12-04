// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Operaciones de selección, disposición y edición transaccional de grafos de animación.
import { uid } from '../../../engine/runtime/util.js'
import { blendTransitionConditions, STATE_ENTRY, STATE_ANY, STATE_EXIT, validStateTransition } from '../../../engine/runtime/anim/blend-tree.js'

// El zoom pertenece al lienzo, no a sus controles descendientes.
export function graphWheelAllowed(event, viewport) {
  if (!viewport || event.defaultPrevented) return false
  const target = event.target
  if (!target || !viewport.contains(target)) return false
  return !target.closest('[data-graph-wheel="native"], input, select, textarea, button, [contenteditable=true], [role=listbox], [role=menu]')
}

const isGraphScope = scope => scope === 'graph' || scope?.startsWith('branch:')

/** Los cables pueden superponerse a un nodo; ningún panel ajeno al viewport es un destino válido. */
export function graphDropHit(viewport, surface, event, selector) {
  if (!viewport || !surface) return { target: null, empty: false }
  const { clientX: x, clientY: y } = event, rect = viewport.getBoundingClientRect()
  if (x < rect.left || y < rect.top || x >= rect.right || y >= rect.bottom) return { target: null, empty: false }
  const hits = viewport.ownerDocument.elementsFromPoint(x, y), first = hits[0]
  if (!first || !viewport.contains(first)) return { target: null, empty: false }
  for (const hit of hits) {
    if (!viewport.contains(hit)) break
    const target = hit.closest(selector)
    if (target && surface.contains(target)) return { target, empty: false }
    if (hit === viewport || hit === surface) return { target: null, empty: hit === first }
    // Solo la capa de cables es transparente para buscar un puerto o estado subyacente.
    if (!hit.closest('.animation-cable')) break
  }
  return { target: null, empty: false }
}

export function graphRect(a, b) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) }
}
export function intersectsGraphRect(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}
export function graphBounds(boxes) {
  if (!boxes.length) return null
  const x = Math.min(...boxes.map(b => b.x)), y = Math.min(...boxes.map(b => b.y))
  return { x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y }
}
export function selectGraphIds(base, ids, mode = 'replace') {
  const result = new Set(mode === 'replace' ? [] : base)
  for (const id of ids) {
    if (mode === 'toggle' && result.has(id)) result.delete(id)
    else result.add(id)
  }
  return result
}
export function selectedGraphBoxes(boxes, ids, includeMembers = true) {
  const result = new Set(ids)
  if (includeMembers) {
    // La pertenencia se resuelve por contención al iniciar el gesto, sin desplazar miembros dos veces.
    let changed = true
    while (changed) {
      changed = false
      for (const group of boxes) {
        if (group.kind !== 'group' || !result.has(group.id)) continue
        for (const item of boxes) {
          if (result.has(item.id)) continue
          const member = group.members
            ? group.members.includes(item.id)
            : item.x >= group.x && item.y >= group.y + 30 && item.x + item.width <= group.x + group.width && item.y + item.height <= group.y + group.height
          if (!member) continue
          result.add(item.id)
          changed = true
        }
      }
    }
  }
  return boxes.filter(box => result.has(box.id))
}
export function translatedGraphPositions(boxes, dx, dy) {
  if (!boxes.length) return new Map()
  dx = Math.round(Math.max(-12000 - Math.min(...boxes.map(b => b.x)), Math.min(12000 - Math.max(...boxes.map(b => b.x)), dx)))
  dy = Math.round(Math.max(-12000 - Math.min(...boxes.map(b => b.y)), Math.min(12000 - Math.max(...boxes.map(b => b.y)), dy)))
  return new Map(boxes.map(box => [box.id, { x: box.x + dx, y: box.y + dy }]))
}
export function arrangeGraphBoxes(boxes, mode) {
  if (boxes.length < 2) return new Map()
  const bounds = graphBounds(boxes)
  const result = new Map()
  if (mode === 'horizontal' || mode === 'vertical') {
    for (const b of boxes) result.set(b.id, mode === 'horizontal'
      ? { x: b.x, y: Math.round(bounds.y + (bounds.height - b.height) / 2) }
      : { x: Math.round(bounds.x + (bounds.width - b.width) / 2), y: b.y })
  } else {
    const axis = mode === 'distributeX' ? 'x' : 'y', size = axis === 'x' ? 'width' : 'height'
    const ordered = [...boxes].sort((a, b) => a[axis] - b[axis] || a.id.localeCompare(b.id))
    const gap = (bounds[size] - ordered.reduce((sum, box) => sum + box[size], 0)) / (ordered.length - 1)
    let at = bounds[axis]
    for (const box of ordered) {
      result.set(box.id, { x: box.x, y: box.y, [axis]: Math.round(at) })
      at += box[size] + gap
    }
  }
  return result
}
export function graphSelectionMode(event) {
  return event.ctrlKey || event.metaKey ? 'toggle' : event.shiftKey ? 'add' : 'replace'
}
export const isGraphTextInput = event => !!event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox]')
export function graphNodeGroup(kind) {
  if (['comment', 'group'].includes(kind)) return 'Organización'
  if (['timeScale', 'timeSeek'].includes(kind)) return 'Tiempo'
  if (['transition', 'oneShot', 'stateMachine', 'state'].includes(kind)) return 'Estados y control'
  if (['blend2', 'blend3', 'blendSpace1D', 'blendSpace2D', 'add2', 'add3', 'sub2'].includes(kind)) return 'Mezcla'
  return 'Animación'
}
export function reconnectStateTransition(machine, index, endpoint, id, side) {
  const edge = machine.transitions[index]
  if (!edge || !['from', 'to'].includes(endpoint)) throw new Error('Extremo de transición inválido')
  const next = { ...edge, [endpoint]: id }
  if (!validStateTransition(machine, next.from, next.to) || machine.transitions.some((item, i) => i !== index && item.from === next.from && item.to === next.to)) throw new Error('Extremos incompatibles o transición duplicada')
  if (side) next.style = { ...next.style, [endpoint + 'Side']: side }
  machine.transitions[index] = next
}
export function reconnectGraphWire(graph, original, next) {
  const byId = new Map(graph.nodes.map(node => [node.id, node]))
  const oldTarget = byId.get(original.target), target = byId.get(next.target)
  if (!oldTarget || oldTarget.inputs[original.port] !== original.source) throw new Error('La conexión original ya no existe')
  if (!target || !Number.isInteger(next.port) || next.port < 0 || next.port >= target.inputs.length || !byId.has(next.source) || next.source === 'output' || next.source === next.target) throw new Error('Puerto incompatible')
  if (next.target === original.target && next.port === original.port && next.source === original.source) return
  if (target.inputs[next.port] && !(next.target === original.target && next.port === original.port)) throw new Error('El destino ya está conectado')
  if (next.source !== original.source && graph.nodes.some(node => node.inputs.includes(next.source))) throw new Error('El origen ya está conectado')
  // El original solo se modifica en una copia; el consumidor normaliza antes de confirmar.
  oldTarget.inputs[original.port] = null
  target.inputs[next.port] = next.source
  if (graph.editor?.cables && original.source !== next.source) {
    const style = graph.editor.cables[original.source]
    if (style) graph.editor.cables[next.source] = style
    delete graph.editor.cables[original.source]
  }
}
const clone = value => JSON.parse(JSON.stringify(value))
function copyName(name, used) {
  let n = 2, next = name
  while (used.has(next.toLowerCase())) next = name.slice(0, 72) + ' ' + n++
  used.add(next.toLowerCase())
  return next
}
function cloneNodes(graph, ids, dx, dy) {
  const source = graph.nodes.filter(node => ids.has(node.id) && node.kind !== 'output')
  const map = new Map(source.map(node => [node.id, uid('blend')]))
  const stateMaps = new Map()
  const used = new Set(graph.nodes.map(node => node.name.toLowerCase()))
  const copies = source.map(node => {
    const record = clone(node)
    record.id = map.get(node.id)
    record.name = copyName(node.name, used)
    record.x += dx; record.y += dy
    record.inputs = node.inputs.map(id => map.get(id) || null)
    if (record.states) {
      const stateMap = new Map(record.states.map(state => [state.id, uid('state')]))
      stateMaps.set(node.id, stateMap)
      record.states = record.states.map(state => ({ ...state, id: stateMap.get(state.id) }))
      if (record.initialState) record.initialState = stateMap.get(record.initialState)
      record.transitions = record.transitions.map(t => ({ ...t, from: stateMap.get(t.from) ?? t.from, to: stateMap.get(t.to) ?? t.to }))
    }
    for (const t of record.transitions || []) for (const condition of blendTransitionConditions(t)) {
      if (map.has(condition.condition)) condition.condition = map.get(condition.condition)
    }
    return record
  })
  return { copies, map, stateMaps }
}
function offsetStyle(style, dx, dy) {
  const copy = clone(style)
  if (copy.points) copy.points = copy.points.map(p => ({ x: p.x + dx, y: p.y + dy }))
  return copy
}
function cloneAnnotations(graph, ids, scope, dx, dy) {
  const result = []
  for (const item of graph.editor?.annotations || []) {
    if (item.scope !== scope || !ids.has(item.id)) continue
    result.push({ ...clone(item), id: uid('annotation'), x: item.x + dx, y: item.y + dy })
  }
  return result
}
export function duplicateGraphSelection(graph, ids, scope = 'graph', dx = 30, dy = 30) {
  const set = new Set(ids)
  const annotations = cloneAnnotations(graph, set, scope, dx, dy)
  const result = annotations.map(item => item.id)
  const sourceNodes = new Set()
  let machine = null, selectedStates = []
  if (isGraphScope(scope)) for (const id of set) sourceNodes.add(id)
  else {
    machine = graph.nodes.find(node => node.id === scope && node.kind === 'stateMachine')
    if (!machine) throw new Error('Máquina de estados ausente')
    selectedStates = machine.states.filter(state => set.has(state.id))
    const index = new Map(graph.nodes.map(node => [node.id, node]))
    function visit(id) {
      if (!id || sourceNodes.has(id)) return
      sourceNodes.add(id)
      for (const input of index.get(id)?.inputs || []) visit(input)
    }
    for (const state of selectedStates) visit(machine.inputs[machine.states.indexOf(state)])
  }
  const { copies, map, stateMaps } = cloneNodes(graph, sourceNodes, isGraphScope(scope) ? dx : 0, isGraphScope(scope) ? dy : 0)
  let membershipMap = map
  if (isGraphScope(scope)) result.push(...copies.map(node => node.id))
  else {
    if (machine.states.length + selectedStates.length > 64) throw new Error('Límite de estados alcanzado')
    const stateMap = new Map(selectedStates.map(state => [state.id, uid('state')]))
    membershipMap = stateMap
    const used = new Set(machine.states.map(s => s.name.toLowerCase()))
    for (const state of selectedStates) {
      const input = machine.inputs[machine.states.indexOf(state)]
      machine.states.push({ ...state, id: stateMap.get(state.id), name: copyName(state.name, used), x: (state.x ?? 30) + dx, y: (state.y ?? 36) + dy })
      machine.inputs.push(map.get(input) || null)
      result.push(stateMap.get(state.id))
    }
    const internal = machine.transitions.filter(t => (stateMap.has(t.from) || t.from === STATE_ANY) && (stateMap.has(t.to) || t.to === STATE_EXIT))
    for (const t of internal) {
      const copy = clone(t)
      copy.from = stateMap.get(t.from) ?? t.from; copy.to = stateMap.get(t.to) ?? t.to
      if (copy.style) copy.style = offsetStyle(copy.style, dx, dy)
      for (const condition of blendTransitionConditions(copy)) if (map.has(condition.condition)) condition.condition = map.get(condition.condition)
      machine.transitions.push(copy)
    }
  }
  for (const item of annotations) if (item.members) item.members = item.members.flatMap(id => membershipMap.has(id) ? [membershipMap.get(id)] : [])
  const layout = graph.editor ??= { annotations: [], cables: {} }
  const cables = layout.cables ??= {}
  const internalSources = new Set(copies.flatMap(node => node.inputs.filter(Boolean)))
  for (const [old, next] of map) if (internalSources.has(next) && cables[old]) cables[next] = offsetStyle(cables[old], isGraphScope(scope) ? dx : 0, isGraphScope(scope) ? dy : 0)
  for (const item of layout.annotations) {
    const mappedScope = item.scope.startsWith('branch:') ? map.has(item.scope.slice(7)) && 'branch:' + map.get(item.scope.slice(7)) : map.get(item.scope)
    if (mappedScope) {
      const copy = { ...clone(item), id: uid('annotation'), scope: mappedScope }
      const members = stateMaps.get(item.scope) ?? map
      if (copy.members) copy.members = copy.members.flatMap(id => members.has(id) ? [members.get(id)] : [])
      annotations.push(copy)
    }
  }
  layout.annotations.push(...annotations)
  graph.nodes.push(...copies)
  return result
}
export function deleteGraphSelection(graph, ids, scope = 'graph', protectedIds = []) {
  const set = new Set(ids), protectedSet = new Set(protectedIds)
  if (isGraphScope(scope)) {
    const removed = new Set(graph.nodes.filter(n => n.kind !== 'output' && set.has(n.id) && !protectedSet.has(n.id)).map(n => n.id))
    graph.nodes = graph.nodes.filter(n => !removed.has(n.id))
    for (const n of graph.nodes) n.inputs = n.inputs.map(id => removed.has(id) ? null : id)
  } else {
    const machine = graph.nodes.find(n => n.id === scope)
    if (!machine) throw new Error('Máquina de estados ausente')
    const keep = machine.states.map((state, i) => ({ state, input: machine.inputs[i] })).filter(({ state }) => !set.has(state.id))
    if (!keep.length && machine.states.length) {
      const i = machine.states.findIndex(state => state.id === machine.initialState)
      const index = Math.max(0, i)
      keep.push({ state: machine.states[index], input: machine.inputs[index] })
    }
    const remaining = new Set(keep.map(({ state }) => state.id))
    machine.states = keep.map(({ state }) => state)
    machine.inputs = keep.map(({ input }) => input)
    machine.transitions = machine.transitions.filter(t => (remaining.has(t.from) || t.from === STATE_ANY) && (remaining.has(t.to) || t.to === STATE_EXIT))
    if (!remaining.has(machine.initialState)) machine.initialState = machine.states[0]?.id
  }
  if (graph.editor) graph.editor.annotations = graph.editor.annotations.filter(item => item.scope !== scope || !set.has(item.id))
}
export function graphClipboard(graph, ids, scope) {
  return { graph: clone(graph), ids: [...ids], scope }
}
export function pasteGraphClipboard(graph, clipboard, scope, dx = 30, dy = 30) {
  if (!clipboard || (isGraphScope(clipboard.scope)) !== (isGraphScope(scope))) throw new Error('Selección incompatible con esta vista')
  // La copia captura los datos del gesto de copiar; no depende de la selección o del original posterior.
  const source = clipboard.graph
  const existing = new Set(graph.nodes.map(n => n.id))
  const all = clone(source)
  const sourceIds = new Set(all.nodes.map(n => n.id))
  // Generar clones usando el catálogo de nombres del destino, sin introducir los nodos originales.
  for (const n of graph.nodes) if (!sourceIds.has(n.id)) all.nodes.push(n)
  const count = all.nodes.length, annotationCount = all.editor?.annotations?.length || 0
  const beforeStateCount = isGraphScope(clipboard.scope) ? 0 : all.nodes.find(n => n.id === clipboard.scope)?.states.length || 0
  const copied = duplicateGraphSelection(all, clipboard.ids, clipboard.scope, dx, dy)
  const added = all.nodes.slice(count)
  const used = new Set(graph.nodes.map(n => n.name.toLowerCase()))
  for (const n of added) n.name = copyName(n.name, used)
  if (added.some(n => existing.has(n.id))) throw new Error('Identificador de copia duplicado')
  const layout = graph.editor ??= { annotations: [], cables: {} }
  const copiedAnnotations = (all.editor?.annotations || []).slice(annotationCount).map(item => ({ ...item, scope: item.scope === clipboard.scope ? scope : item.scope }))
  layout.annotations.push(...copiedAnnotations)
  const newIds = new Set(added.map(n => n.id))
  for (const [id, style] of Object.entries(all.editor?.cables || {})) if (newIds.has(id)) (layout.cables ??= {})[id] = style
  if (!isGraphScope(scope)) {
    const dest = graph.nodes.find(n => n.id === scope), src = all.nodes.find(n => n.id === clipboard.scope)
    const states = src.states.slice(beforeStateCount), ids = new Set(states.map(state => state.id))
    const used = new Set(dest.states.map(s => s.name.toLowerCase()))
    for (const state of states) state.name = copyName(state.name, used)
    dest.states.push(...states); dest.inputs.push(...src.inputs.slice(beforeStateCount))
    dest.transitions.push(...src.transitions.filter(t => (ids.has(t.from) || t.from === STATE_ANY) && (ids.has(t.to) || t.to === STATE_EXIT)))
  }
  graph.nodes.push(...added)
  // El validador productivo decide si la topología y los parámetros del destino son válidos.
  return copied
}

export function applyGraphPositions(graph, scope, positions) {
  const annotations = graph.editor?.annotations || []
  const machine = isGraphScope(scope) ? null : graph.nodes.find(node => node.id === scope)
  const records = machine?.states || graph.nodes
  if (machine && positions.has(records[0]?.id)) {
    const markers = stateMarkerPositions(machine)
    machine.markers = { ...markers, ...machine.markers }
  }
  const deltas = new Map()
  records.forEach((record, i) => {
    const next = positions.get(record.id)
    if (!next) return
    const x = record.x ?? 30 + (i % 3) * 210, y = record.y ?? 36 + Math.floor(i / 3) * 115
    deltas.set(record.id, { x: next.x - x, y: next.y - y })
    Object.assign(record, next)
  })
  if (machine) for (const id of [STATE_ENTRY, STATE_ANY, STATE_EXIT]) {
    const position = positions.get(id)
    if (position) (machine.markers ??= {})[id] = position
  }
  for (const item of annotations) if (item.scope === scope && positions.has(item.id)) Object.assign(item, positions.get(item.id))
  function moveRoute(style, from, to) {
    const a = deltas.get(from), b = deltas.get(to)
    if (!style?.points?.length || !a || !b || a.x !== b.x || a.y !== b.y) return
    style.points = style.points.map(point => ({ x: point.x + a.x, y: point.y + a.y }))
  }
  if (machine) for (const t of machine.transitions) moveRoute(t.style, t.from, t.to)
  else for (const node of graph.nodes) for (const source of node.inputs) if (source) moveRoute(graph.editor?.cables?.[source], source, node.id)
}

export function stateMarkerPositions(machine) {
  const first = machine.states[0]
  const x = (first?.x ?? 30) - 200, y = first?.y ?? 36
  return { [STATE_ENTRY]: { x, y }, [STATE_ANY]: { x, y: y + 102 }, [STATE_EXIT]: { x, y: y + 204 }, ...machine.markers }
}

export function graphShortcut(event, commands) {
  if (event.defaultPrevented || event.isComposing || isGraphTextInput(event)) return false
  const key = event.key.toLowerCase(), mod = event.ctrlKey || event.metaKey
  let action
  if (key === 'escape') action = 'cancel'
  else if (event.shiftKey && !mod && key === 'a') action = 'create'
  else if (mod && key === 'a') action = 'selectAll'
  else if (mod && key === 'c') action = 'copy'
  else if (mod && key === 'v') action = 'paste'
  else if (mod && key === 'd') action = 'duplicate'
  else if (mod && key === 'z') action = event.shiftKey ? 'redo' : 'undo'
  else if (mod && key === 'y') action = 'redo'
  else if (!mod && ['delete', 'backspace'].includes(key)) action = 'remove'
  else if (!mod && key === 'f') action = 'frameSelection'
  else if (!mod && key === 'home') action = 'frameAll'
  if (!action || !commands[action]) return false
  event.preventDefault(); event.stopPropagation()
  commands[action](event)
  return true
}

export function blendTreeEvaluationKey(graph) {
  if (!graph) return ''
  const { editor, ...resource } = graph
  return JSON.stringify({ ...resource, nodes: resource.nodes.map(({ x, y, markers, entryStyle, ...node }) => ({ ...node,
    ...(node.states ? { states: node.states.map(({ x, y, ...state }) => state), transitions: node.transitions.map(({ style, name, ...edge }) => edge) } : {})
  })) })
}
