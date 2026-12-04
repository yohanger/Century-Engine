// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Definición, validación y evaluación de grafos de animación.
import { uid } from '../util.js'

export const BLEND_TREE_TYPE = 'AnimationNodeBlendTree'
export function blendTreeIds(node) {
  const props = node?.props
  if (!props) return []
  // La referencia principal existente se conserva al abrir datos ya creados.
  const ids = Array.isArray(props.blendTreeIds) ? props.blendTreeIds : [props.blendTreeId]
  return [...new Set(ids.filter(id => typeof id === 'string' && id))]
}
export function mainBlendTreeId(node) {
  const id = node?.props?.blendTreeId
  return blendTreeIds(node).includes(id) ? id : null
}
export function resolveBlendTree(project, node, id = mainBlendTreeId(node)) {
  const props = node?.props
  if (!props) return null
  if (!Object.hasOwn(props, 'blendTreeId') && !Object.hasOwn(props, 'blendTreeIds')) return props.treeRoot ?? null
  if (!id || (Array.isArray(props.blendTreeIds) ? !props.blendTreeIds.includes(id) : props.blendTreeId !== id)) return null
  return project?.blendTrees?.find(entry => entry.id === id)?.graph ?? null
}

export const ANIMATION_TREE_NODE = 'animationtree'

export const BLEND_NODES = Object.freeze({
  animation: { label: 'Animation', ports: [] },
  blend2: { label: 'Blend2', ports: ['Entrada', 'Mezcla'], parameter: ['blend_amount', 0, 0, 1] },
  blend3: { label: 'Blend3', ports: ['Negativa', 'Centro', 'Positiva'], parameter: ['blend_amount', 0, -1, 1] },
  blendSpace1D: { label: 'BlendSpace1D', parameter: ['blend_position', 0, -10000, 10000] },
  blendSpace2D: { label: 'BlendSpace2D', parameter: ['blend_position', [0, 0], -10000, 10000] },
  timeSeek: { label: 'TimeSeek', ports: ['Entrada'], parameter: ['seek_request', -1, -1, 100000] },
  transition: { label: 'Transition' },
  stateMachine: { label: 'StateMachine' },
  add2: { label: 'Add2', ports: ['Base', 'Aditiva'], parameter: ['add_amount', 0, 0, 1] },
  add3: { label: 'Add3', ports: ['Negativa', 'Base', 'Positiva'], parameter: ['add_amount', 0, -1, 1] },
  sub2: { label: 'Sub2', ports: ['Base', 'Sustractiva'], parameter: ['sub_amount', 0, 0, 1] },
  timeScale: { label: 'TimeScale', ports: ['Entrada'], parameter: ['scale', 1, -16, 16] },
  oneShot: { label: 'OneShot', ports: ['Base', 'Shot'] },
  output: { label: 'Output', ports: ['Entrada'] },
})

const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const numeric = (value, fallback, low, high) => Number.isFinite(value) ? clamp(value, low, high) : fallback
const coordinate = value => numeric(value, 28, -12000, 12000)

export const BLEND_PARAMETER_TYPES = Object.freeze({
  number: 'Decimal', integer: 'Entero', bool: 'Booleano', trigger: 'Trigger', string: 'Texto', vec2: 'Vector 2D', vec3: 'Vector 3D', node: 'Nodo de escena',
})
export const BLEND_CABLE_TYPES = Object.freeze({ curve: 'Curvo', straight: 'Recto', elbow: 'En ángulo' })
export const BLEND_CABLE_SIDES = Object.freeze({ top: 'Arriba', right: 'Derecha', bottom: 'Abajo', left: 'Izquierda' })
export const STATE_ENTRY = '@entry'
export const STATE_ANY = '@any'
export const STATE_EXIT = '@exit'
export function validStateTransition(machine, from, to) {
  const has = id => machine.states.some(state => state.id === id)
  return from !== to && (has(from) || (machine.kind === 'stateMachine' && from === STATE_ANY)) &&
    (has(to) || (machine.kind === 'stateMachine' && to === STATE_EXIT && from !== STATE_ANY))
}
export const isNumericBlendParameter = type => type === 'number' || type === 'integer' || !type
export const hasBlendVariableInput = kind => kind !== 'timeSeek' && !!BLEND_NODES[kind]?.parameter

export function blendParameterDefault(type) {
  return ({ bool: false, trigger: false, string: '', node: '', vec2: [0, 0], vec3: [0, 0, 0] })[type] ?? 0
}

export function isBlendParameterValue(type, value) {
  if (type === 'trigger' || type === 'bool') return typeof value === 'boolean'
  if (['string', 'node'].includes(type)) return typeof value === 'string'
  if (type === 'vec2' || type === 'vec3') return Array.isArray(value) && value.length === Number(type.at(-1)) && value.every(Number.isFinite)
  return Number.isFinite(value)
}

const hexColor = color => typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)
export function normalizeBlendCable(style) {
  const color = hexColor(style?.color) ? style.color : null
  const type = Object.hasOwn(BLEND_CABLE_TYPES, style?.type) ? style.type : null
  const points = Array.isArray(style?.points) ? style.points.slice(0, 32).filter(p => Number.isFinite(p?.x) && Number.isFinite(p?.y)).map(p => ({ x: coordinate(p.x), y: coordinate(p.y) })) : []
  return { ...(color ? { color } : {}), ...(type ? { type } : {}), ...(points.length ? { points } : {}),
    ...(Object.hasOwn(BLEND_CABLE_SIDES, style?.fromSide) ? { fromSide: style.fromSide } : {}),
    ...(Object.hasOwn(BLEND_CABLE_SIDES, style?.toSide) ? { toSide: style.toSide } : {}),
    ...(['arrow', 'none', 'both'].includes(style?.head) ? { head: style.head } : {}),
    ...(typeof style?.label === 'string' && style.label.trim() ? { label: style.label.trim().slice(0, 100) } : {}) }
}

function blendEditorLayout(editor, nodes, connections) {
  const validScopes = new Set(['graph', ...nodes.filter(n => n.kind === 'stateMachine').map(n => n.id), ...nodes.filter(n => n.kind !== 'output').map(n => 'branch:' + n.id)])
  const ids = new Set()
  const nodeIds = new Set(nodes.map(node => node.id))
  const stateIds = new Map(nodes.filter(node => node.kind === 'stateMachine').map(node => [node.id, new Set(node.states.map(state => state.id))]))
  const annotations = (Array.isArray(editor?.annotations) ? editor.annotations : []).slice(0, 128).flatMap(item => {
    if (typeof item?.id !== 'string' || !item.id || ids.has(item.id) || !validScopes.has(item.scope)) return []
    ids.add(item.id)
    const kind = item.kind === 'group' ? 'group' : 'comment'
    return [{
      id: item.id, scope: item.scope, kind, x: coordinate(item.x), y: coordinate(item.y),
      width: numeric(item.width, kind === 'group' ? 330 : 230, 150, 2400),
      height: numeric(item.height, kind === 'group' ? 180 : 120, 76, 1600),
      title: String(item.title ?? '').slice(0, 80), text: String(item.text ?? '').slice(0, 3000),
      color: hexColor(item.color) ? item.color : kind === 'group' ? '#758dca' : '#d5ad62',
      ...(kind === 'group' && Array.isArray(item.members)
        ? { members: [...new Set(item.members)].filter(id => (stateIds.get(item.scope) || nodeIds).has(id)) } : {}),
    }]
  })
  const cables = Object.fromEntries([...connections].flatMap(id => {
    const cable = normalizeBlendCable(Object.hasOwn(editor?.cables ?? {}, id) ? editor.cables[id] : null)
    return Object.keys(cable).length ? [[id, cable]] : []
  }))
  return annotations.length || Object.keys(cables).length ? { annotations, cables } : null
}

export function blendPorts(node) {
  if (node.kind === 'blendSpace1D' || node.kind === 'blendSpace2D') return node.points.map(position => String(position))
  if (node.kind === 'transition' || node.kind === 'stateMachine') return node.states.map(state => state.name)
  return BLEND_NODES[node.kind].ports
}

export function newBlendNode(kind, nodes = []) {
  if (!Object.hasOwn(BLEND_NODES, kind) || kind === 'output') throw new Error('Tipo de nodo de mezcla inválido')
  const { label, ports } = BLEND_NODES[kind]
  let name = label
  for (let i = 2; nodes.some(node => node.name === name); i++) name = `${label}${i}`
  return {
    id: uid('blend'), kind, name,
    x: 28 + (nodes.length - 1) % 3 * 190, y: 28 + Math.floor((nodes.length - 1) / 3) * 106,
    inputs: Array(ports?.length ?? 2).fill(null),
    ...(kind === 'animation' ? { clip: '', loop: true } : {}),
    ...(kind === 'blendSpace1D' ? { points: [0, 1], mode: 'linear' } : {}),
    ...(kind === 'blendSpace2D' ? { points: [[0, 0], [1, 0], [0, 1]], triangles: [[0, 1, 2]], autoTriangles: false, inputs: [null, null, null], mode: 'linear' } : {}),
    ...(['transition', 'stateMachine'].includes(kind) ? { states: [{ id: uid('state'), name: 'State1' }, { id: uid('state'), name: 'State2' }], fade: 0.15, transitions: [] } : {}),
    ...(kind === 'oneShot' ? { fadeIn: 0.15, fadeOut: 0.15 } : {}),
  }
}

export function newBlendTree() {
  return {
    type: BLEND_TREE_TYPE, version: 1,
    nodes: [{ id: 'output', kind: 'output', name: 'Output', x: 600, y: 28, inputs: [null] }],
  }
}

export const BLEND_OPERATORS = Object.freeze({ '>': 'Mayor que', '<': 'Menor que', '>=': 'Mayor o igual', '<=': 'Menor o igual', '==': 'Igual a', '!=': 'Distinto de' })
export const BLEND_LOGIC = Object.freeze(['AND', 'OR', 'XOR', 'NAND', 'NOR', 'XNOR'])
export const BLEND_PROJECTIONS = Object.freeze({ vector: 'Vector completo', x: 'Componente X', y: 'Componente Y', z: 'Componente Z', length: 'Magnitud', lengthSquared: 'Magnitud²' })
export const BLEND_CONDITION_LIMITS = Object.freeze({ leaves: 16, groups: 16, depth: 8 })
export const isBlendVector = type => type === 'vec2' || type === 'vec3'
export const blendConditionProjections = type => isBlendVector(type) ? Object.keys(BLEND_PROJECTIONS).filter(key => key !== 'z' || type === 'vec3') : []
export function blendConditionOperators(type, projection = 'vector') {
  if (type === 'trigger') return ['==']
  return isNumericBlendParameter(type) || (isBlendVector(type) && projection !== 'vector') ? Object.keys(BLEND_OPERATORS) : ['==', '!=']
}
export function blendTransitionExpression(transition) {
  if (!transition) return { logic: 'AND', conditions: [] }
  return { logic: transition.conditionLogic ?? 'AND', conditions: transition.conditions ?? (transition.condition ? [transition] : []), ...(transition.conditionNegated ? { negated: true } : {}) }
}
export function blendTransitionConditions(transition) {
  const leaves = []
  function visit(items) { for (const item of items) { if (Array.isArray(item.conditions)) visit(item.conditions); else leaves.push(item) } }
  visit(blendTransitionExpression(transition).conditions)
  return leaves
}
export function setBlendTransitionExpression(transition, expression) {
  delete transition.condition; delete transition.operator; delete transition.threshold; delete transition.projection; delete transition.negated
  delete transition.conditionLogic; delete transition.conditionNegated
  transition.conditions = expression.conditions
  if (expression.logic !== 'AND') transition.conditionLogic = expression.logic
  if (expression.negated) transition.conditionNegated = true
  return transition
}
export function defaultBlendCondition(spec, projection = isBlendVector(spec?.type) ? 'length' : undefined) {
  const type = spec?.type || 'number'
  const vector = isBlendVector(type)
  return { condition: spec.id, operator: blendConditionOperators(type, projection)[0],
    threshold: type === 'trigger' ? true : vector ? (projection === 'vector' ? blendParameterDefault(type) : 0) : (spec.default ?? blendParameterDefault(type)),
    ...(vector ? { projection } : {}) }
}
function normalizeCondition(item) {
  if (typeof item?.condition !== 'string' || !item.condition || item.condition.length > 96 ||
      (item.operator != null && !Object.hasOwn(BLEND_OPERATORS, item.operator))) throw new Error('Condición de transición inválida')
  return { condition: item.condition, threshold: Array.isArray(item.threshold) ? [...item.threshold] : item.threshold,
    ...(item.operator != null ? { operator: item.operator } : {}),
    ...(item.projection != null ? { projection: item.projection } : {}), ...(item.negated === true ? { negated: true } : {}) }
}
function normalizeExpression(expression, depth = 0, budget = { leaves: 0, groups: 0 }) {
  if (!BLEND_LOGIC.includes(expression.logic) || !Array.isArray(expression.conditions) || depth > BLEND_CONDITION_LIMITS.depth || ++budget.groups > BLEND_CONDITION_LIMITS.groups)
    throw new Error('Grupo de condiciones inválido o límite estructural excedido')
  const conditions = expression.conditions.map(item => {
    if (item && Object.hasOwn(item, 'conditions')) return normalizeExpression(item, depth + 1, budget)
    if (++budget.leaves > BLEND_CONDITION_LIMITS.leaves) throw new Error('Límite de condiciones excedido')
    return normalizeCondition(item)
  })
  return { logic: expression.logic, conditions, ...(expression.negated === true ? { negated: true } : {}) }
}
function normalizeConditionType(condition, spec) {
  if (!spec) { if (condition.operator === '>') delete condition.operator; return } // Referencia ausente: conservar para reparación, nunca activar.
  const type = spec.type
  if (isBlendVector(type)) {
    const projection = condition.projection ?? 'vector'
    if (!blendConditionProjections(type).includes(projection) || !blendConditionOperators(type, projection).includes(condition.operator || '>')) throw new Error('Comparación vectorial incompatible')
    const valid = projection === 'vector' ? isBlendParameterValue(type, condition.threshold) : Number.isFinite(condition.threshold)
    if (!valid || (['length', 'lengthSquared'].includes(projection) && condition.threshold < 0)) throw new Error('Umbral vectorial inválido')
    condition.projection = projection
  } else {
    if (condition.projection != null) throw new Error('Proyección incompatible con el parámetro')
    if (type === 'trigger') { if (condition.operator != null && condition.operator !== '==') throw new Error('Operador incompatible con Trigger'); condition.operator = '=='; condition.threshold = true }
    else if (['bool', 'string', 'node'].includes(type)) {
      if (condition.operator != null && !['==','!='].includes(condition.operator)) throw new Error('Operador incompatible con el parámetro')
      condition.operator = condition.operator === '!=' ? '!=' : '=='
      if (!isBlendParameterValue(type, condition.threshold)) throw new Error('Valor de condición incompatible')
      condition.threshold = graphParameterValue(spec, { [spec.id]: condition.threshold })
    } else {
      if (!Number.isFinite(condition.threshold) || (type === 'integer' && !Number.isInteger(condition.threshold))) throw new Error('Umbral numérico inválido')
      condition.threshold = numeric(condition.threshold, 0, -100000, 100000)
    }
  }
  if (condition.operator === '>') delete condition.operator
}
// Una expresión nueva es una sola autoridad: las hojas se recorren para copiar y remapear referencias.
export function validateBlendExpression(expression, specs) {
  const lookup = specs instanceof Map ? specs : new Map(specs.map(spec => [spec.id, spec]))
  let leaves = 0, groups = 0
  function visit(group, depth = 0) {
    if (!group || !BLEND_LOGIC.includes(group.logic) || !Array.isArray(group.conditions) || !group.conditions.length || depth > BLEND_CONDITION_LIMITS.depth || ++groups > BLEND_CONDITION_LIMITS.groups) return false
    return group.conditions.every(item => {
      if (!item || typeof item !== 'object') return false
      if (Array.isArray(item.conditions)) return visit(item, depth + 1)
      if (++leaves > BLEND_CONDITION_LIMITS.leaves) return false
      const spec = lookup.get(item.condition)
      if (!spec) return false
      const type = spec.type, projection = item.projection ?? 'vector', operator = item.operator || '>'
      if (!blendConditionOperators(type, projection).includes(operator)) return false
      if (isBlendVector(type)) return blendConditionProjections(type).includes(projection) && (projection === 'vector' ? isBlendParameterValue(type, item.threshold) : Number.isFinite(item.threshold) && (!['length','lengthSquared'].includes(projection) || item.threshold >= 0))
      return item.projection == null && isBlendParameterValue(type, item.threshold) && (type !== 'integer' || Number.isInteger(item.threshold)) && (type !== 'trigger' || item.threshold === true)
    })
  }
  if (!visit(expression)) return false
  const complex = expression.logic !== 'AND' || expression.negated || expression.conditions.some(c => Array.isArray(c?.conditions) || c?.negated)
  return !complex || !blendExpressionHasDuplicates(expression)
}
export function blendExpressionHasDuplicates(group) {
  const seen = new Set()
  for (const item of group.conditions) {
    const key = JSON.stringify(Array.isArray(item.conditions) ? item : { condition:item.condition, operator:item.operator || '>', threshold:item.threshold, projection:item.projection, negated:!!item.negated })
    if (seen.has(key) || (Array.isArray(item.conditions) && blendExpressionHasDuplicates(item))) return true
    seen.add(key)
  }
  return false
}
export function formatBlendExpression(expression, nameOf = id => id) {
  const describe = item => Array.isArray(item.conditions) ? formatBlendExpression(item, nameOf) : `${item.negated ? 'NOT ' : ''}${nameOf(item.condition)}${item.projection ? '.' + item.projection : ''} ${item.operator || '>'} ${JSON.stringify(item.threshold)}`
  const logic = expression.logic, negative = ['NAND','NOR','XNOR'].includes(logic)
  const base = ({ NAND:'AND', NOR:'OR', XNOR:'XOR' })[logic] || logic
  return `${!!expression.negated !== negative ? 'NOT ' : ''}(${expression.conditions.map(describe).join(' ' + base + ' ')})`
}

function normalizeBlendNode(node) {
  if (!node || !Object.hasOwn(BLEND_NODES, node.kind)) throw new Error('Nodo desconocido en el Blend Tree')
  const isOutput = node.kind === 'output'
  const id = typeof node.id === 'string' ? node.id : ''
  const name = isOutput ? 'Output' : typeof node.name === 'string' ? node.name.trim() : ''
  if (!id || id.length > 96 || (isOutput !== (id === 'output')) || !name || name.length > 80 || name.includes('/')) {
    throw new Error('Identidad o nombre de nodo de mezcla inválido')
  }
  const result = { id, kind: node.kind, name, x: coordinate(node.x), y: coordinate(node.y) }
  if (node.motionBinding && (hasBlendVariableInput(node.kind) || node.kind === 'oneShot')) {
    const b = node.motionBinding
    result.motionBinding = { source: String(b.source || ''), component: String(b.component || ''), scale: b.scale ?? 1, min: b.min ?? null, max: b.max ?? null }
  }
  if (node.kind === 'animation') {
    result.clip = typeof node.clip === 'string' ? node.clip : ''
    result.loop = node.loop !== false
  }
  if (node.kind === 'blendSpace1D') {
    if (!Array.isArray(node.points) || node.points.length > 64 || !node.points.every(Number.isFinite) ||
        new Set(node.points).size !== node.points.length) throw new Error('BlendSpace1D requiere posiciones numéricas distintas')
    result.points = [...node.points]
    result.mode = node.mode === 'discrete' ? 'discrete' : 'linear'
  }
  if (node.kind === 'blendSpace2D') {
    if (!Array.isArray(node.points) || node.points.length > 64 || !node.points.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) || new Set(node.points.map(p => p.join(','))).size !== node.points.length) throw new Error('BlendSpace2D requiere puntos distintos')
    result.points = node.points.map(p => [...p])
    result.mode = node.mode === 'discrete' ? 'discrete' : 'linear'
    result.autoTriangles = node.autoTriangles === true
    const triangles = result.autoTriangles ? triangulateBlendSpace2D(result.points) : node.triangles
    if (!Array.isArray(triangles) || triangles.length > 256) throw new Error('Triángulos de BlendSpace2D inválidos')
    result.triangles = triangles.map(t => {
      if (!Array.isArray(t) || t.length !== 3 || new Set(t).size !== 3 || !t.every(i => Number.isInteger(i) && i >= 0 && i < result.points.length) || Math.abs(cross2(result.points[t[0]], result.points[t[1]], result.points[t[2]])) < 1e-10) throw new Error('Triángulo de BlendSpace2D degenerado')
      return [...t]
    })
  }
  if (node.kind === 'transition' || node.kind === 'stateMachine') {
    if (!Array.isArray(node.states) || !node.states.length || node.states.length > 64 || !node.states.every(v => v && typeof v.id === 'string' && v.id && typeof v.name === 'string' && v.name.trim()) || new Set(node.states.map(v => v.id)).size !== node.states.length || new Set(node.states.map(v => v.name)).size !== node.states.length) throw new Error('Estados de animación inválidos')
    result.states = node.states.map(v => ({ id: v.id, name: v.name.trim(),
      ...(Number.isFinite(v.x) && Number.isFinite(v.y) ? { x: coordinate(v.x), y: coordinate(v.y) } : {}) }))
    if (result.states.some(state => [STATE_ENTRY, STATE_ANY, STATE_EXIT].includes(state.id))) throw new Error('ID reservado para la máquina de estados')
    if (node.kind === 'stateMachine') {
      const markers = Object.fromEntries([STATE_ENTRY, STATE_ANY, STATE_EXIT].flatMap(id => {
        const point = node.markers?.[id]
        return Number.isFinite(point?.x) && Number.isFinite(point?.y) ? [[id, { x: coordinate(point.x), y: coordinate(point.y) }]] : []
      }))
      if (Object.keys(markers).length) result.markers = markers
      const entryStyle = normalizeBlendCable(node.entryStyle)
      if (Object.keys(entryStyle).length) result.entryStyle = entryStyle
    }
    if (node.initialState != null) {
      if (!result.states.some(state => state.id === node.initialState)) throw new Error('Estado inicial inválido')
      result.initialState = node.initialState
    }
    result.fade = numeric(node.fade, 0.15, 0, 60)
    result.transitions = (node.transitions || []).map(t => {
      if (!validStateTransition(result, t.from, t.to)) throw new Error('Transición de estados inválida')
      const expression = normalizeExpression(blendTransitionExpression(t))
      const style = normalizeBlendCable(t.style)
      return {
        from: t.from, to: t.to, fade: numeric(t.fade, result.fade, 0, 60), mode: t.mode === 'atEnd' ? 'atEnd' : 'immediate',
        ...(t.automatic === true ? { automatic: true } : {}),
        ...(Number.isFinite(t.exitTime) ? { exitTime: numeric(t.exitTime, 1, 0, 20) } : {}),
        ...(Number.isFinite(t.offset) ? { offset: numeric(t.offset, 0, 0, 1) } : {}),
        ...(t.durationMode === 'normalized' ? { durationMode: 'normalized' } : {}),
        ...(typeof t.name === 'string' && t.name.trim() ? { name: t.name.trim().slice(0, 80) } : {}),
        ...(t.conditions != null || t.conditionLogic || t.conditionNegated ? { conditions: expression.conditions, ...(expression.logic !== 'AND' ? { conditionLogic: expression.logic } : {}), ...(expression.negated ? { conditionNegated: true } : {}) } : t.condition ? normalizeCondition(t) : {}),
        ...(Object.keys(style).length ? { style } : {}),
      }
    })
  }
  if (node.parameterId) {
    if (!hasBlendVariableInput(node.kind) || typeof node.parameterId !== 'string') throw new Error('Parámetro de mezcla inválido')
    result.parameterId = node.parameterId
  }
  if (node.kind === 'oneShot') {
    result.fadeIn = numeric(node.fadeIn, 0.15, 0, 60)
    result.fadeOut = numeric(node.fadeOut, 0.15, 0, 60)
  }
  const count = blendPorts(result).length
  if (!Array.isArray(node.inputs) || node.inputs.length !== count ||
      node.inputs.some(source => source !== null && typeof source !== 'string')) throw new Error('Puertos de mezcla inválidos')
  result.inputs = [...node.inputs]
  return result
}

/** Devuelve un recurso independiente y valida las conexiones antes de cambiar la escena. */
export function normalizeBlendTree(resource) {
  if (resource?.type !== BLEND_TREE_TYPE || resource.version !== 1 || !Array.isArray(resource.nodes) ||
      resource.nodes.length < 1 || resource.nodes.length > 256) throw new Error('Recurso AnimationNodeBlendTree inválido')
  const nodes = resource.nodes.map(normalizeBlendNode)
  const byId = new Map(nodes.map(node => [node.id, node]))
  if (!byId.has('output') || byId.size !== nodes.length ||
      new Set(nodes.map(node => node.name.toLowerCase())).size !== nodes.length) throw new Error('Hace falta una salida y nodos con nombres e IDs únicos')
  const sources = new Set()
  for (const node of nodes) for (const source of node.inputs.filter(input => input !== null)) {
    if (!byId.has(source) || source === 'output') throw new Error('Origen de conexión inválido')
    if (sources.has(source)) throw new Error('Cada salida de nodo se conecta a un puerto')
    sources.add(source)
  }
  const visited = new Set(), pending = new Set()
  function visit(id) {
    if (pending.has(id)) throw new Error('El Blend Tree contiene una conexión circular')
    if (visited.has(id)) return
    pending.add(id)
    for (const source of byId.get(id).inputs) if (source !== null) visit(source)
    pending.delete(id)
    visited.add(id)
  }
  for (const { id } of nodes) visit(id)
  const declared = resource.parameters ?? []
  if (!Array.isArray(declared) || declared.length > 64) throw new Error('Parámetros de animación inválidos')
  const ids = new Set(byId.keys()), names = new Set()
  const parameters = declared.map(item => {
    const id = item?.id, name = typeof item?.name === 'string' ? item.name.trim() : ''
    if (typeof id !== 'string' || !id || id.length > 96 || ids.has(id) || !name ||
      name.length > 80 || name.includes('/') || names.has(name.toLowerCase())) throw new Error('Nombre o ID de parámetro inválido o duplicado')
    ids.add(id); names.add(name.toLowerCase())
    const type = item.type ?? 'number'
    if (!Object.hasOwn(BLEND_PARAMETER_TYPES, type)) throw new Error('Tipo de parámetro inválido')
    const spec = { id, type, default: blendParameterDefault(type), min: -100000, max: 100000 }
    return { id, name, ...(item.type ? { type } : {}),
      ...(typeof item.motionSource === 'string' && item.motionSource.length <= 40 ? { motionSource: item.motionSource } : {}),
      ...(item.motionBinding ? { motionBinding: { source: String(item.motionBinding.source || ''), component: String(item.motionBinding.component || ''), scale: item.motionBinding.scale ?? 1, min: item.motionBinding.min ?? null, max: item.motionBinding.max ?? null } } : {}), default: type === 'trigger' ? false : graphParameterValue(spec, { [id]: item.default }) }
  })
  const specs = new Map(blendParameters(byId, parameters).map(spec => [spec.id, spec]))
  const parameterIds = new Set(parameters.map(item => item.id))
  for (const node of nodes) {
    if (node.parameterId) {
      const spec = specs.get(node.parameterId)
      if (!parameterIds.has(node.parameterId) || (node.kind === 'blendSpace2D' ? spec.type !== 'vec2' : !isNumericBlendParameter(spec.type))) {
        throw new Error('El parámetro de mezcla no existe o tiene un tipo incompatible')
      }
    }
    for (const transition of node.transitions || []) {
      for (const condition of blendTransitionConditions(transition)) normalizeConditionType(condition, specs.get(condition.condition))

    }
  }

  const editor = blendEditorLayout(resource.editor, nodes, sources)
  return { type: BLEND_TREE_TYPE, version: 1, nodes, ...(parameters.length ? { parameters } : {}), ...(editor ? { editor } : {}) }
}

export function blendParameter(node, values = {}) {
  const spec = BLEND_NODES[node.kind].parameter
  if (!spec) return undefined
  const value = Object.hasOwn(values, node.id) ? values[node.id] : undefined
  if (Array.isArray(spec[1])) return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) ? value.map(v => clamp(v, spec[2], spec[3])) : [...spec[1]]
  return numeric(value, ...spec.slice(1))
}

export function blendSpaceWeights(points, value, discrete = false) {
  const sorted = points.map((at, index) => ({ at, index })).sort((a, b) => a.at - b.at)
  if (!sorted.length) return []
  const right = sorted.findIndex(point => point.at >= value)
  if (right === 0) return [[sorted[0].index, 1]]
  if (right < 0) return [[sorted.at(-1).index, 1]]
  const a = sorted[right - 1], b = sorted[right]
  const fraction = (value - a.at) / (b.at - a.at)
  return discrete ? [[fraction < 0.5 ? a.index : b.index, 1]] : [[a.index, 1 - fraction], [b.index, fraction]]
}

const cross2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

/** Delaunay incremental: el borde de la cavidad se conserva por arista no compartida. */
export function triangulateBlendSpace2D(points) {
  if (points.length < 3) return []
  const minX = Math.min(...points.map(p => p[0])), maxX = Math.max(...points.map(p => p[0]))
  const minY = Math.min(...points.map(p => p[1])), maxY = Math.max(...points.map(p => p[1]))
  const scale = Math.max(maxX - minX, maxY - minY)
  if (!Number.isFinite(scale) || scale <= 0) return []
  const work = points.map(p => [(p[0]-minX)/scale,(p[1]-minY)/scale])
  const n = work.length
  work.push([-16,-16],[17,-16],[.5,17])
  let triangles = [[n,n+1,n+2]]
  const inCircle = (t,p) => {
    const [a,b,c] = t.map(i=>[work[i][0]-p[0],work[i][1]-p[1]])
    return (a[0]**2+a[1]**2)*(b[0]*c[1]-b[1]*c[0]) - (b[0]**2+b[1]**2)*(a[0]*c[1]-a[1]*c[0]) + (c[0]**2+c[1]**2)*(a[0]*b[1]-a[1]*b[0]) > 0
  }
  for (let i=0;i<n;i++) {
    const cavity=new Map(), kept=[]
    for(const t of triangles) {
      if(!inCircle(t,work[i])) { kept.push(t); continue }
      for(const [a,b] of [[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]]) {
        const key=a<b?`${a}:${b}`:`${b}:${a}`
        if(cavity.has(key)) cavity.delete(key); else cavity.set(key,[a,b])
      }
    }
    for(const [a,b] of cavity.values()) {
      const area=cross2(work[a],work[b],work[i])
      if(area!==0) kept.push(area>0?[a,b,i]:[b,a,i])
    }
    triangles=kept
  }
  return triangles.filter(t=>t.every(i=>i<n)&&Math.abs(cross2(points[t[0]],points[t[1]],points[t[2]]))>=1e-10)
}

/** Coordenadas baricéntricas en triángulos autorados; fuera, proyecta al borde más cercano. */
export function blendSpace2DWeights(points, triangles, value, discrete = false) {
  if (!points.length) return []
  const distance = p => (p[0] - value[0]) ** 2 + (p[1] - value[1]) ** 2
  let nearest = 0
  for (let i = 1; i < points.length; i++) if (distance(points[i]) < distance(points[nearest])) nearest = i
  if (discrete) return [[nearest, 1]]
  let best = [[nearest, 1]], bestDistance = distance(points[nearest])
  for (const [i,j,k] of triangles) {
    const a = points[i], b = points[j], c = points[k], d = cross2(a,b,c)
    const w = [cross2(value,b,c)/d, cross2(a,value,c)/d, cross2(a,b,value)/d]
    if (w.every(n => n >= -1e-10)) return [i,j,k].map((id, x) => [id, clamp(w[x],0,1)])
    for (const [u,v] of [[i,j],[j,k],[k,i]]) {
      const p = points[u], q = points[v], dx = q[0]-p[0], dy = q[1]-p[1]
      const t = clamp(((value[0]-p[0])*dx + (value[1]-p[1])*dy)/(dx*dx+dy*dy),0,1)
      const dist = distance([p[0]+dx*t,p[1]+dy*t])
      if (dist < bestDistance) { bestDistance = dist; best = [[u,1-t],[v,t]] }
    }
  }
  if (!triangles.length && points.length >= 2 && points.every(p=>Math.abs(cross2(points[0],points[1],p))<1e-10)) {
    const dx=points[1][0]-points[0][0],dy=points[1][1]-points[0][1],length=dx*dx+dy*dy
    const project=p=>((p[0]-points[0][0])*dx+(p[1]-points[0][1])*dy)/length
    return blendSpaceWeights(points.map(project),project(value))
  }
  return best
}

export function blendParameters(graph, declared = []) {
  const implicit = [...graph.values()].filter(node => BLEND_NODES[node.kind].parameter).map(node => {
    const [name, initial, min, max] = BLEND_NODES[node.kind].parameter
    return { id: node.id, path: `${node.name}/${name}`, name, type: Array.isArray(initial) ? 'vec2' : 'number', default: Array.isArray(initial) ? [...initial] : initial, min, max }
  })
  return [...declared.map(p => ({ ...p, path: p.name, type: p.type ?? 'number', min: -100000, max: 100000 })), ...implicit]
}

export function graphParameterValue(spec, values = {}) {
  const value = Object.hasOwn(values, spec.id) ? values[spec.id] : undefined
  if (spec.type === 'vec2' || spec.type === 'vec3') {
    return isBlendParameterValue(spec.type, value)
      ? value.map(v => clamp(v, spec.min, spec.max)) : [...spec.default]
  }
  if (spec.type === 'bool' || spec.type === 'trigger') return typeof value === 'boolean' ? value : spec.default
  if (spec.type === 'string' || spec.type === 'node') return typeof value === 'string' ? value.slice(0, 500) : spec.default
  const result = numeric(value, spec.default, spec.min, spec.max)
  return spec.type === 'integer' ? Math.trunc(result) : result
}

export function matchesBlendCondition(value, { operator, threshold, projection }) {
  if (operator != null && !Object.hasOwn(BLEND_OPERATORS, operator)) return false
  if (Array.isArray(value)) {
    if (![2, 3].includes(value.length) || !value.every(Number.isFinite)) return false
    if (!projection || projection === 'vector') {
      if (!Array.isArray(threshold) || threshold.length !== value.length || !threshold.every(Number.isFinite)) return false
      const equal = value.every((v, i) => v === threshold[i])
      return operator === '==' ? equal : operator === '!=' ? !equal : false
    }
    if (projection === 'length' || projection === 'lengthSquared') {
      const squared = value[0] * value[0] + value[1] * value[1] + (value.length === 3 ? value[2] * value[2] : 0)
      value = projection === 'length' ? Math.sqrt(squared) : squared
    } else if (['x','y','z'].includes(projection)) value = value['xyz'.indexOf(projection)]
    else return false
  } else if (projection != null) return false
  if (!['number', 'boolean', 'string'].includes(typeof value) || typeof value !== typeof threshold || (typeof value === 'number' && (!Number.isFinite(value) || !Number.isFinite(threshold)))) return false
  if (operator === '==') return value === threshold
  if (operator === '!=') return value !== threshold
  if (typeof value !== 'number') return false
  switch (operator) {
    case '<': return value < threshold
    case '<=': return value <= threshold
    case '>=': return value >= threshold
    default: return value > threshold
  }
}

// Compila una vez por recurso. Los testigos se acumulan únicamente en ramas positivas.
export function compileBlendExpression(expression, specs) {
  const lookup = specs instanceof Map ? specs : new Map(specs.map(spec => [spec.id, spec]))
  const valid = validateBlendExpression(expression, lookup)
  function compile(item) {
    if (!Array.isArray(item.conditions)) {
      const spec = lookup.get(item.condition), negated = !!item.negated
      return (read, witnesses, trace, path) => {
        const raw = read(item.condition)
        if (!isBlendParameterValue(spec.type, raw)) { if (trace) trace[path] = false; return null }
        const value = matchesBlendCondition(raw, item) !== negated
        if (value && !negated && spec?.type === 'trigger' && !witnesses.includes(item.condition)) witnesses.push(item.condition)
        if (trace) trace[path] = value
        return value
      }
    }
    const children = item.conditions.map(compile), logic = item.logic
    const negative = ['NAND','NOR','XNOR'].includes(logic), negate = negative !== !!item.negated
    const base = ({ NAND:'AND', NOR:'OR', XNOR:'XOR' })[logic] || logic
    return (read, witnesses, trace, path) => {
      const start = witnesses.length
      let result = base === 'AND', decided = false
      for (let i = 0; i < children.length; i++) {
        const offset = witnesses.length
        const value = children[i](read, witnesses, trace, trace ? `${path}.${i}` : '')
        if (decided) { witnesses.length = offset; continue }
        if (value === null) { witnesses.length = start; if (trace) trace[path] = false; return null }
        if (base === 'AND') { if (!value) { result = false; decided = true } }
        else if (base === 'OR') { if (value) { result = true; decided = true } }
        else result = result !== value
        if (!value) witnesses.length = offset
        if (decided && !trace) break
      }
      const final = result !== negate
      if (!final || negate || negative || item.negated) witnesses.length = start
      if (trace) trace[path] = final
      return final
    }
  }
  const evaluate = valid ? compile(expression) : null
  return (read, witnesses, trace = null) => {
    witnesses.length = 0
    if (!evaluate) { if (trace) trace.root = false; return false }
    return evaluate(read, witnesses, trace, 'root') === true
  }
}
export function traceBlendExpression(expression, specs, read) {
  const trace = {}
  compileBlendExpression(expression, specs)(read, [], trace)
  return trace
}

/** Evalúa los pesos de los clips que llegan a Output y los parámetros de cada rama. */
export function evaluateBlendTree(byId, values = {}, shots = new Map(), states = new Map(), readParameter = null) {
  const clips = new Map()
  function visit(id, weight, speed, additive = false) {
    if (!id || weight === 0) return
    const node = byId.get(id)
    const input = (index, factor = 1, timeScale = 1, add = additive) => visit(node.inputs[index], weight * factor, speed * timeScale, add)
    const bound = node.parameterId && readParameter ? readParameter(node.parameterId) : undefined
    const value = blendParameter(node, bound === undefined ? values : { [id]: bound })
    switch (node.kind) {
      case 'animation': if (node.clip) clips.set(id, { weight, speed, ...(additive ? { additive: true } : {}) }); break
      case 'blend2': input(0, 1 - value); input(1, value); break
      case 'blend3': input(0, Math.max(0, -value)); input(1, 1 - Math.abs(value)); input(2, Math.max(0, value)); break
      case 'blendSpace1D':
        for (const [index, factor] of blendSpaceWeights(node.points, value, node.mode === 'discrete')) input(index, factor)
        break
      case 'blendSpace2D':
        for (const [index, factor] of blendSpace2DWeights(node.points, node.triangles, value, node.mode === 'discrete')) input(index, factor)
        break
      case 'timeSeek': input(0); break
      case 'add2': input(0); input(1, value, 1, true); break
      case 'add3': input(1); input(0, Math.max(0,-value), 1, true); input(2, Math.max(0,value), 1, true); break
      case 'sub2': input(0); input(1, -value, 1, true); break
      case 'transition': case 'stateMachine': {
        const state = states.get(id) || { current: Math.max(0, node.states.findIndex(state => state.id === node.initialState)), previous: -1, mix: 1 }
        if (state.previous >= 0) input(state.previous, 1-state.mix)
        input(state.current, state.mix, state.exited ? 0 : 1)
        break
      }
      case 'timeScale': input(0, 1, value); break
      case 'oneShot': {
        const blend = shots.get(id) || 0
        input(0, 1 - blend); input(1, blend)
        break
      }
      case 'output': input(0); break
    }
  }
  visit('output', 1, 1)
  return clips
}
