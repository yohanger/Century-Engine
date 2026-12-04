<script setup>
// Editor de nodos del Shader Graph. El grafo vive en project.shaders[i].graph; cada cambio regenera el GLSL (setShaderGraph)
// y se comprueba con el compilador real de WebGL. Ventana flotante igual que el editor de código.
import { computed, onBeforeUnmount, onMounted, reactive, ref, nextTick, watch } from 'vue'
import { store, setShaderGraph, closeShaderEditor, saveAll } from '../../../authoring/store.js'
import { NODE_DEFS, NODE_LIST, TYPE_COLORS, DIM } from '../../../../engine/shared/shader-graph/nodes.js'
import { newNode, newProp, graphTextureProperty, assignGraphTexture as setGraphTexture, normalizeGraph, compileGraph, PROP_TYPES, POST_NODES, canConnectGraph, compatiblePortTypes } from '../../../../engine/shared/shader-graph/compile.js'
import { checkShader } from '../../../../engine/runtime/render/pbr.js'
import { uid } from '../../../../engine/runtime/util.js'
import FloatingEditorWindow from './FloatingEditorWindow.vue'
import ShaderPreview from './ShaderPreview.vue'
import ColorInput from './ColorInput.vue'
import { assetUrl } from '../../../authoring/state/files.js'
import { allEntries } from '../../../authoring/project.js'
import { hasAssetDrag, resolveAssetDrop } from '../../../authoring/editor/asset-drop.js'
import ResourceDropSlot from './ResourceDropSlot.vue'
import { revealDockPanel } from '../../../authoring/editor/view-dock-session.js'
import { findDockPanel } from '../../../authoring/editor/docking.js'
import { shaderGraphSessions } from '../../../authoring/state/shaders.js'
import settingsIcon from '../../../assets/icons/shadder graph/settingsbutton.png'
import previewExpandIcon from '../../../assets/icons/shadder graph/PreviewExpand.png'
import previewCollapseIcon from '../../../assets/icons/shadder graph/PreviewCollapse.png'

const props = defineProps({ shaderId: { type: String, default: '' }, visible: { type: Boolean, default: true } })
const documentId = props.shaderId || store.shaderEditId
const project = store.project
const sc = computed(() => project.shaders.find((s) => s.id === documentId))
const workspaceDocked = computed(() => findDockPanel(store.prefs.dockLayout, 'shaderGraph')?.kind === 'dock')
const docked = computed(() => !!store.prefs.shaderGraphDocked || workspaceDocked.value)
const editorRoot = ref(null)
const g = reactive(normalizeGraph(sc.value?.graph))
const view = reactive({ x: 40, y: 40, k: 1 })
const sel = ref(null)
const selected = reactive(new Set())
const clipboard = ref(null)
const boxSelect = ref(null)
const post = computed(() => g.target === 'post')
const showCode = ref(false) // Pestaña de salida: errores o GLSL, nunca superpuesto al lienzo
const paletteQuery = ref('')
const nodeDragType = 'application/x-levelforge-shader-node'
const search = ref(null) // { x, y, wx, wy, q, context?: { from?, to?, type } }
const searchFocus = ref(0)
const pending = ref(null) // arista en curso { from:[node,key] | null, to:[node,key] | null, x, y }
const status = ref({ ok: true, message: 'Not checked', errors: [] })
const surface = ref(null)
const canvasGesture = ref('idle')
const spaceHeld = ref(false)
const windowTitle = computed(() => `Shader Graph - ${sc.value?.name || 'Untitled'}`)

const W = 222, HEAD = 32, ROW = 27, PARAM = 31
const undo = reactive([]), redo = reactive([])
const snap = () => JSON.stringify({ target: g.target, props: g.props, nodes: g.nodes, edges: g.edges })
function load(json) { const n = normalizeGraph(JSON.parse(json)); g.target = n.target; g.props = n.props; g.nodes = n.nodes; g.edges = n.edges }
function push(snapshot = snap()) { undo.push(snapshot); if (undo.length > 80) undo.shift(); redo.length = 0 }
function doUndo() { if (!undo.length) return; redo.push(snap()); load(undo.pop()); apply() }
function doRedo() { if (!redo.length) return; undo.push(snap()); load(redo.pop()); apply() }

let applyTimer = 0
function apply(now = false) {
  clearTimeout(applyTimer)
  const run = () => {
    applyTimer = 0
    if (!sc.value || store.project !== project) return
    const errors = setShaderGraph(sc.value.id, { target: g.target, props: g.props, nodes: g.nodes, edges: g.edges })
    let message = errors.length ? errors[0].message : 'Graph validated'
    let ok = !errors.length
    const vp = store.editor?.vp
    if (ok && vp && !post.value) { try { const e = checkShader(vp.pipeline.renderer, sc.value.code); if (e) { ok = false; message = e } } catch (e) { ok = false; message = String(e.message || e) } }
    status.value = { ok, message, errors }
  }
  if (now) run(); else applyTimer = setTimeout(run, 160)
}
function edit(fn) { push(); fn(); apply() }
function flush() { if (applyTimer) apply(true) }
function save() { flush(); return saveAll() }
function close() { flush(); closeShaderEditor() }
function previewError(message) { status.value = { ok: false, message, errors: [{ message }] } }
watch(() => props.visible, (visible) => { if (!visible) flush() })

// ---------- geometría ----------
const def = (n) => NODE_DEFS[n?.type]
const propOf = (n) => g.props.find((p) => p.id === n.params?.prop)
function outType(n, o, seen = new Set()) {
  if (!n || !o || seen.has(n.id)) return 'float'
  seen.add(n.id)
  if (def(n).dynOut === 'prop') { const p = propOf(n); return p?.type === 'color' || p?.type === 'vec3' ? 'vec3' : 'float' }
  if (o.t !== 'T') return o.t
  let d = 1
  for (const i of def(n).in) { const e = edgeTo(n.id, i.k); if (e) { const a = byId(e.from[0]); const ao = def(a).out.find((x) => x.k === e.from[1]); d = Math.max(d, DIM[outType(a, ao, new Set(seen))] || 1) } }
  return ['', 'float', 'vec2', 'vec3', 'vec4'][d]
}
const byId = (id) => g.nodes.find((n) => n.id === id)
const edgeTo = (id, k) => g.edges.find((e) => e.to[0] === id && e.to[1] === k)
const rows = (n) => Math.max(def(n).in.length, def(n).out.length)
const isTexture = (n) => ['texture', 'triplanar', 'packedOrm', 'triplanarNormal'].includes(n?.type)
const previewH = (n) => isTexture(n) ? 100 : n.type === 'color' ? 28 : 0
const inputStart = (n) => HEAD + (isTexture(n) ? 0 : previewH(n))
const paramStart = (n) => HEAD + (isTexture(n) ? Math.max(previewH(n), rows(n) * ROW) : previewH(n) + rows(n) * ROW)
const nodeH = (n) => paramStart(n) + (def(n).params?.length || 0) * PARAM + 8
const portPos = (n, side, idx) => ({ x: n.x + (side === 'out' ? W : 0), y: n.y + inputStart(n) + idx * ROW + ROW / 2 })
const colorOf = (t) => TYPE_COLORS[t] || '#aaa'
const edgePath = (a, b) => { const dx = Math.max(40, Math.abs(b.x - a.x) * 0.5); return `M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}` }
const paths = computed(() => g.edges.map((e) => {
  const a = byId(e.from[0]), b = byId(e.to[0])
  if (!a || !b) return null
  const oi = def(a).out.findIndex((o) => o.k === e.from[1]), ii = def(b).in.findIndex((i) => i.k === e.to[1])
  return { id: e.id, d: edgePath(portPos(a, 'out', oi), portPos(b, 'in', ii)), c: colorOf(outType(a, def(a).out[oi])) }
}).filter(Boolean))
const tempPath = computed(() => {
  const p = pending.value
  if (!p) return null
  const cur = { x: p.x, y: p.y }
  if (p.from) { const a = byId(p.from[0]); const oi = def(a).out.findIndex((o) => o.k === p.from[1]); return edgePath(portPos(a, 'out', oi), cur) }
  const b = byId(p.to[0]); const ii = def(b).in.findIndex((i) => i.k === p.to[1]); return edgePath(cur, portPos(b, 'in', ii))
})

// ---------- ratón ----------
const toWorld = (e) => { const r = surface.value.getBoundingClientRect(); return { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k } }
let drag = null, gestureWindow = null, ownerWindow = null
function bindPointerGesture() {
  unbindPointerGesture()
  gestureWindow = surface.value?.ownerDocument.defaultView
  gestureWindow?.addEventListener('pointermove', onMove)
  gestureWindow?.addEventListener('pointerup', onUp)
  gestureWindow?.addEventListener('pointercancel', cancelGesture)
}
function unbindPointerGesture() {
  gestureWindow?.removeEventListener('pointermove', onMove)
  gestureWindow?.removeEventListener('pointerup', onUp)
  gestureWindow?.removeEventListener('pointercancel', cancelGesture)
  gestureWindow = null
}
function syncOwner() {
  const next = editorRoot.value?.ownerDocument.defaultView
  if (next === ownerWindow) return
  cancelGesture()
  ownerWindow?.removeEventListener('keyup', onGlobalKeyUp)
  ownerWindow?.removeEventListener('blur', onWindowBlur)
  ownerWindow = next
  ownerWindow?.addEventListener('keyup', onGlobalKeyUp)
  ownerWindow?.addEventListener('blur', onWindowBlur)
}
function cancelGesture(event) {
  if (event?.type === 'pointercancel' && event.pointerId !== drag?.pointerId) return
  if (drag?.kind === 'node') for (const m of drag.moving) { m.node.x = m.x; m.node.y = m.y }
  if (drag?.kind === 'pan') { view.x = drag.vx; view.y = drag.vy }
  unbindPointerGesture()
  drag = null
  pending.value = null
  boxSelect.value = null
  canvasGesture.value = 'idle'
}
function onBgDown(e) {
  if (drag || ![0, 1, 2].includes(e.button)) return
  if (e.target.closest?.('.sg-search')) return
  search.value = null
  const pan = e.button === 1 || e.button === 2 || (e.button === 0 && spaceHeld.value)
  if (pan) {
    e.preventDefault()
    drag = { kind: 'pan', pointerId: e.pointerId, button: e.button, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y, moved: false }
  } else if (e.button === 0) {
    const additive = e.shiftKey || e.ctrlKey || e.metaKey
    if (!additive) { sel.value = null; selected.clear() }
    const w = toWorld(e)
    boxSelect.value = { x: w.x, y: w.y, x2: w.x, y2: w.y }
    drag = { kind: 'box', pointerId: e.pointerId, button: e.button, additive, moved: false }
  }
  if (drag) bindPointerGesture()
}
function onNodeDown(e, n) {
  if (drag || e.button !== 0 || spaceHeld.value || e.target.closest('input,select,.port,button')) return
  e.stopPropagation()
  sel.value = n.id
  if (e.shiftKey || e.ctrlKey || e.metaKey) {
    if (selected.has(n.id)) selected.delete(n.id); else selected.add(n.id)
    sel.value = selected.has(n.id) ? n.id : [...selected].at(-1) || null
    return
  }
  if (!selected.has(n.id)) { selected.clear(); selected.add(n.id) }
  const moving = g.nodes.filter((x) => selected.has(x.id)).map((x) => ({ node: x, x: x.x, y: x.y }))
  drag = { kind: 'node', pointerId: e.pointerId, button: e.button, moving, before: snap(), sx: e.clientX, sy: e.clientY, moved: false }
  bindPointerGesture()
}
function onPortDown(e, n, side, k) {
  if (drag || e.button !== 0 || spaceHeld.value) return
  e.stopPropagation(); e.preventDefault()
  const w = toWorld(e)
  if (side === 'out') pending.value = { from: [n.id, k], to: null, ...w }
  else {
    const ex = edgeTo(n.id, k)
    if (ex) pending.value = { from: ex.from, to: null, replaceEdgeId: ex.id, ...w }
    else pending.value = { from: null, to: [n.id, k], ...w }
  }
  drag = { kind: 'edge', pointerId: e.pointerId, button: e.button }
  canvasGesture.value = 'edge'
  bindPointerGesture()
}
function onMove(e) {
  if (!drag || e.pointerId !== drag.pointerId) return
  if (!(e.buttons & ({0:1,1:4,2:2}[drag.button] || 0))) { cancelGesture(); return }
  if (drag.kind === 'pan') {
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; canvasGesture.value = 'pan' }
    if (drag.moved) { view.x = drag.vx + dx; view.y = drag.vy + dy }
  }
  else if (drag.kind === 'node') {
    const dx = (e.clientX - drag.sx) / view.k, dy = (e.clientY - drag.sy) / view.k
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 1) { drag.moved = true; canvasGesture.value = 'node' }
    if (drag.moved) for (const m of drag.moving) { m.node.x = Math.round(m.x + dx); m.node.y = Math.round(m.y + dy) }
  }
  else if (drag.kind === 'box') {
    const w = toWorld(e)
    boxSelect.value.x2 = w.x; boxSelect.value.y2 = w.y
    if (!drag.moved && Math.abs(boxSelect.value.x2 - boxSelect.value.x) + Math.abs(boxSelect.value.y2 - boxSelect.value.y) > 2) {
      drag.moved = true; canvasGesture.value = 'box'
    }
  }
  else if (pending.value) Object.assign(pending.value, toWorld(e))
}
function onUp(e) {
  if (!drag || e.pointerId !== drag.pointerId || e.button !== drag.button) return
  unbindPointerGesture()
  const finished = drag
  if (finished?.kind === 'box' && boxSelect.value && finished.moved) {
    const b = boxSelect.value
    const left = Math.min(b.x, b.x2), right = Math.max(b.x, b.x2), top = Math.min(b.y, b.y2), bottom = Math.max(b.y, b.y2)
    for (const n of g.nodes) if (n.x < right && n.x + W > left && n.y < bottom && n.y + nodeH(n) > top) selected.add(n.id)
    sel.value = [...selected].at(-1) || null
  }
  boxSelect.value = null
  if (finished?.kind === 'edge' && pending.value) {
    const target = surface.value?.ownerDocument.elementFromPoint(e.clientX, e.clientY)
    const el = target?.closest?.('.port')
    const context = { from: pending.value.from, to: pending.value.to, type: pendingType(pending.value), replaceEdgeId: pending.value.replaceEdgeId }
    if (el && surface.value?.contains(el)) {
      const nid = el.dataset.node, side = el.dataset.side, k = el.dataset.key
      const p = pending.value
      if (p.from && side === 'in' && nid !== p.from[0]) connect(p.from, [nid, k], p.replaceEdgeId)
      else if (p.to && side === 'out' && nid !== p.to[0]) connect([nid, k], p.to)
    } else if (target && surface.value?.contains(target) && !target.closest('.node,.sg-search')) openSearch(e, context)
    pending.value = null
  }
  if (finished?.kind === 'pan' && finished.button === 2 && !finished.moved) openSearch(e)
  const changed = finished?.kind === 'node' && finished.moved
  drag = null
  canvasGesture.value = 'idle'
  if (changed) { push(finished.before); apply() }
}
function connect(from, to, replaceEdgeId = null) {
  if (!canConnectGraph(g, from, to, replaceEdgeId)) return
  if (g.edges.some(e => e.from[0] === from[0] && e.from[1] === from[1] && e.to[0] === to[0] && e.to[1] === to[1]) && (!replaceEdgeId || g.edges.some(e => e.id === replaceEdgeId && e.to[0] === to[0] && e.to[1] === to[1]))) return
  push()
  g.edges = g.edges.filter((e) => e.id !== replaceEdgeId && !(e.to[0] === to[0] && e.to[1] === to[1]))
  g.edges.push({ id: uid('e'), from, to })
  apply()
}
function onWheel(e) {
  const r = surface.value.getBoundingClientRect()
  const k = Math.min(2, Math.max(0.3, view.k * (e.deltaY < 0 ? 1.1 : 1 / 1.1)))
  const mx = e.clientX - r.left, my = e.clientY - r.top
  view.x = mx - (mx - view.x) * (k / view.k); view.y = my - (my - view.y) * (k / view.k); view.k = k
}
function pendingType(p) {
  if (p.from) {
    const n = byId(p.from[0]), o = def(n)?.out.find((port) => port.k === p.from[1])
    return outType(n, o)
  }
  if (p.to) {
    const n = byId(p.to[0]), i = def(n)?.in.find((port) => port.k === p.to[1])
    return i?.t || 'float'
  }
  return 'float'
}
function openSearch(e, context = null) {
  const r = surface.value.getBoundingClientRect()
  const w = e ? toWorld(e) : { x: (200 - view.x) / view.k, y: (120 - view.y) / view.k }
  searchFocus.value = 0
  search.value = { x: e ? e.clientX - r.left : 200, y: e ? e.clientY - r.top : 120, wx: w.x, wy: w.y, q: '', context }
  nextTick(() => editorRoot.value?.querySelector('#sg-search')?.focus())
}
const CATEGORY_PATH = {
  Input: 'Input › Constants & Coordinates', Screen: 'Input › Scene',
  Math: 'Math › Arithmetic', Trigonometry: 'Math › Trigonometry', Vector: 'Math › Vector',
  Procedural: 'Procedural › Patterns & Noise', Texture: 'Texture › Sampling', Utility: 'Utilities › Flow',
}
const CATEGORY_ORDER = [...new Set(['Input › Constants & Coordinates', 'Input › Scene', 'Texture › Sampling', 'Math › Arithmetic', 'Math › Trigonometry', 'Math › Vector', 'Procedural › Patterns & Noise', 'Utilities › Flow'])]
function contextualPort(node, context, graph) {
  if (!context) return null
  const ports = context.from ? def(node).in : def(node).out
  const candidates = ports.filter(port => compatiblePortTypes(port.t, context.type))
    .sort((a, b) => Number(b.t === context.type) - Number(a.t === context.type) || Number(b.t === 'T') - Number(a.t === 'T'))
  return candidates.find(port => canConnectGraph(graph,
    context.from || [node.id, port.k], context.to || [node.id, port.k], context.replaceEdgeId)) || null
}
function contextAccepts(d, context) {
  if (!context) return true
  let id = '__candidate__'
  while (byId(id)) id += '_'
  const candidate = { id, type: d.id }
  return !!contextualPort(candidate, context, { ...g, nodes: [...g.nodes, candidate] })
}
function findNodes(query, context = null) {
  const q = query.toLowerCase().trim()
  const list = NODE_LIST.filter((d) => (post.value ? POST_NODES.has(d.id) : !d.postOnly) && contextAccepts(d, context) && (!q || d.label.toLowerCase().includes(q) || d.id.toLowerCase().includes(q) || d.cat.toLowerCase().includes(q) || (CATEGORY_PATH[d.cat] || '').toLowerCase().includes(q)))
  return CATEGORY_ORDER.map((cat) => ({ cat, items: list.filter((d) => (CATEGORY_PATH[d.cat] || d.cat) === cat).sort((a, b) => a.label.localeCompare(b.label)) })).filter((group) => group.items.length)
}
const results = computed(() => findNodes(search.value?.q || '', search.value?.context || null))
const flatResults = computed(() => results.value.flatMap((group) => group.items))
const activeSearchId = computed(() => flatResults.value[searchFocus.value]?.id || '')
const searchContextLabel = computed(() => {
  const context = search.value?.context
  if (!context) return 'All Actions'
  return `${context.from ? 'Compatible inputs' : 'Compatible outputs'} · ${context.type}`
})
const palette = computed(() => findNodes(paletteQuery.value))
watch(() => search.value?.q, () => { searchFocus.value = 0 })
function scrollActiveSearch() {
  nextTick(() => editorRoot.value?.querySelector('.sg-search button.active')?.scrollIntoView({ block: 'nearest' }))
}
function onSearchKeydown(e) {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const count = flatResults.value.length
    if (count) searchFocus.value = (searchFocus.value + (e.key === 'ArrowDown' ? 1 : -1) + count) % count
    scrollActiveSearch()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = flatResults.value[searchFocus.value]
    if (item) addNode(item.id)
  } else if (e.key === 'Escape') {
    e.stopPropagation(); search.value = null
  }
}
function dragPaletteNode(event, type) {
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData(nodeDragType, type)
}
function allowPaletteDrop(event) {
  if (!event.dataTransfer.types.includes(nodeDragType) && !(hasAssetDrag(event.dataTransfer) && !post.value)) return
  event.preventDefault()
  event.stopPropagation()
  const target = event.target.closest?.('.node')
  event.dataTransfer.dropEffect = hasAssetDrag(event.dataTransfer) && target && !isTexture(byId(target.dataset.nodeId)) ? 'none' : 'copy'
}
function dropPaletteNode(event) {
  if (hasAssetDrag(event.dataTransfer)) {
    event.preventDefault()
    event.stopPropagation()
    if (post.value) return
    const entry = resolveAssetDrop(event.dataTransfer, allEntries(project), { kinds: ['texture'] })
    if (!entry) return
    const target = event.target.closest?.('.node')
    const node = target && byId(target.dataset.nodeId)
    if (target && (!node || !isTexture(node))) return
    if (node) assignGraphTexture(node, entry.id)
    else {
      const point = toWorld(event)
      edit(() => {
        const prop = graphTextureProperty(g, entry.name, entry.id)
        const n = newNode('texture', Math.round(point.x), Math.round(point.y), { params: { prop: prop.id } })
        g.nodes.push(n); selected.clear(); selected.add(n.id); sel.value = n.id
      })
    }
    return
  }
  const type = event.dataTransfer.getData(nodeDragType)
  if (!findNodes('').some(group => group.items.some(node => node.id === type))) return
  event.preventDefault()
  addNode(type, null, toWorld(event))
}
function insertPaletteNode(type) {
  if (!surface.value) return
  addNode(type, null, {
    x: (surface.value.clientWidth / 2 - view.x) / view.k - W / 2,
    y: (surface.value.clientHeight / 2 - view.y) / view.k - HEAD / 2,
  })
}
function addNode(type, params = null, point = null) {
  const s = search.value
  const x = point?.x ?? s?.wx ?? 120, y = point?.y ?? s?.wy ?? 120
  const n = newNode(type, Math.round(x), Math.round(y)); if (params) Object.assign(n.params, params)
  const context = s?.context
  const port = contextualPort(n, context, { ...g, nodes: [...g.nodes, n] })
  if (context && !port) return
  edit(() => {
    g.nodes.push(n); sel.value = n.id; selected.clear(); selected.add(n.id)
    if (port) {
      const from = context.from || [n.id, port.k], to = context.to || [n.id, port.k]
      g.edges = g.edges.filter(edge => edge.id !== context.replaceEdgeId && !(edge.to[0] === to[0] && edge.to[1] === to[1]))
      g.edges.push({ id: uid('e'), from, to })
    }
  })
  search.value = null
}
function delNode(id) {
  const n = byId(id)
  if (!n || def(n).master) return
  edit(() => { g.nodes = g.nodes.filter((x) => x.id !== id); g.edges = g.edges.filter((e) => e.from[0] !== id && e.to[0] !== id) })
  if (sel.value === id) sel.value = null
}
function dupNode(id) {
  const n = byId(id)
  if (!n || def(n).master) return
  edit(() => { const c = JSON.parse(JSON.stringify(n)); c.id = uid('n'); c.x += 30; c.y += 30; g.nodes.push(c); sel.value = c.id })
}
function removeSelected() {
  const ids = new Set([...selected].filter((id) => !def(byId(id))?.master))
  if (!ids.size) return
  edit(() => { g.nodes = g.nodes.filter((n) => !ids.has(n.id)); g.edges = g.edges.filter((e) => !ids.has(e.from[0]) && !ids.has(e.to[0])) })
  selected.clear(); sel.value = null
}
function copySelected() {
  const ids = new Set(selected)
  clipboard.value = { nodes: g.nodes.filter((n) => ids.has(n.id)).map((n) => JSON.parse(JSON.stringify(n))),
    edges: g.edges.filter((e) => ids.has(e.from[0]) && ids.has(e.to[0])).map((e) => JSON.parse(JSON.stringify(e))) }
}
function pasteSelected() {
  if (!clipboard.value?.nodes.length) return
  edit(() => {
    const idMap = new Map()
    selected.clear()
    for (const n of clipboard.value.nodes) {
      if (def(n).master) continue
      const id = uid('n'); idMap.set(n.id, id)
      g.nodes.push({ ...JSON.parse(JSON.stringify(n)), id, x: n.x + 48, y: n.y + 48 }); selected.add(id)
    }
    for (const e of clipboard.value.edges) if (idMap.has(e.from[0]) && idMap.has(e.to[0])) {
      g.edges.push({ id: uid('e'), from: [idMap.get(e.from[0]), e.from[1]], to: [idMap.get(e.to[0]), e.to[1]] })
    }
    sel.value = [...selected].at(-1) || null
  })
  clipboard.value.nodes.forEach((n) => { n.x += 28; n.y += 28 })
}
function frameNodes(onlySelected = false) {
  const nodes = onlySelected ? g.nodes.filter((n) => selected.has(n.id)) : g.nodes
  if (!nodes.length || !surface.value) return
  const minX = Math.min(...nodes.map((n) => n.x)), minY = Math.min(...nodes.map((n) => n.y))
  const maxX = Math.max(...nodes.map((n) => n.x + W)), maxY = Math.max(...nodes.map((n) => n.y + nodeH(n)))
  const rect = surface.value.getBoundingClientRect()
  const k = Math.max(0.3, Math.min(1.7, Math.min((rect.width - 100) / (maxX - minX), (rect.height - 100) / (maxY - minY))))
  view.k = k; view.x = (rect.width - (maxX + minX) * k) / 2; view.y = (rect.height - (maxY + minY) * k) / 2
}
function onKey(e) {
  e.stopPropagation()
  if (e.target.closest?.('input,select,textarea,[contenteditable=true]')) return
  if (e.target.closest?.('button') && [' ', 'Enter'].includes(e.key)) return
  if (e.key === 'Delete' || e.key === 'Backspace') { removeSelected() }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo() }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo() }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); copySelected(); pasteSelected() }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); g.nodes.forEach((n) => selected.add(n.id)); sel.value = [...selected].at(-1) }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { e.preventDefault(); copySelected() }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteSelected() }
  else if (e.key === 'Home') { e.preventDefault(); frameNodes() }
  else if (e.key.toLowerCase() === 'f') { e.preventDefault(); frameNodes(true) }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save() }
  else if (e.code === 'Space') { e.preventDefault(); spaceHeld.value = true }
  else if (e.key === 'Tab') { e.preventDefault(); openSearch(null) }
}
function onGlobalKeyUp(e) { if (e.code === 'Space') spaceHeld.value = false }
function onWindowBlur() { spaceHeld.value = false; cancelGesture() }
function onEsc(e) { if (drag) { cancelGesture(); e.stopPropagation(); return } if (search.value) { search.value = null; e.stopPropagation(); return } close() }

// ---------- valores en línea / parámetros / propiedades ----------
const inline = (n, i) => (n.v[i.k] !== undefined ? n.v[i.k] : (typeof i.def === 'string' ? null : i.def))
function setInline(n, i, comp, val) {
  const v = parseFloat(val)
  edit(() => {
    if (Array.isArray(i.def)) { const cur = Array.isArray(n.v[i.k]) ? [...n.v[i.k]] : [...i.def]; cur[comp] = Number.isFinite(v) ? v : 0; n.v[i.k] = cur }
    else n.v[i.k] = Number.isFinite(v) ? v : 0
  })
}
function setParam(n, p, val, comp = -1) {
  edit(() => {
    if (p.type === 'number') n.params[p.k] = Number.isFinite(parseFloat(val)) ? parseFloat(val) : 0
    else if (p.type === 'vec') { const cur = [...(n.params[p.k] || p.def)]; cur[comp] = parseFloat(val) || 0; n.params[p.k] = cur }
    else n.params[p.k] = val
  })
}
const propsFor = (p) => g.props.filter((x) => (p.only ? x.type === p.only : x.type !== 'texture'))
const connected = (n, k) => !!edgeTo(n.id, k)
function addProp(type) { edit(() => { const p = newProp(type); let nm = p.name, i = 2; while (g.props.some((x) => x.name === nm)) nm = p.name + i++; p.name = p.label = nm; g.props.push(p) }) }
function delProp(p) { edit(() => { g.props = g.props.filter((x) => x !== p); for (const n of g.nodes) if (n.params?.prop === p.id) n.params.prop = '' }) }
function setProp(p, k, val) { edit(() => { p[k] = val; if (k === 'name') p.label = val }) }
function setPropDef(p, val, comp = -1) {
  edit(() => {
    if (p.type === 'float') p.def = parseFloat(val) || 0
    else if (p.type === 'bool') p.def = !!val
    else if (p.type === 'vec3') { const c = [...p.def]; c[comp] = parseFloat(val) || 0; p.def = c }
    else p.def = val
  })
}
const propNode = (p) => { search.value = { wx: (260 - view.x) / view.k, wy: (140 - view.y) / view.k, q: '' }; addNode(p.type === 'texture' ? 'texture' : 'property', { prop: p.id }) }
const code = computed(() => sc.value?.code || '')
const nodeTitle = (n) => def(n).label
const hasVertex = computed(() => g.nodes.some((n) => n.type === 'vertex'))
function addVertexOut() { edit(() => { const n = newNode('vertex', 760, 360); g.nodes.push(n); sel.value = n.id }) }
const selectablePropTypes = computed(() => post.value ? PROP_TYPES.filter((t) => t[0] !== 'texture') : PROP_TYPES)
const errNodes = computed(() => new Set((status.value.errors || []).map((e) => e.node).filter(Boolean)))
// Un solo origen de datos para parámetros: el Inspector y cada nodo editan los mismos objetos del grafo.
const selectedNode = computed(() => byId(sel.value))
const uvNode = computed(() => {
  const edge = selectedNode.value && edgeTo(selectedNode.value.id, 'uv')
  const node = edge && byId(edge.from[0])
  return node?.type === 'tilingOffset' ? node : null
})
const visibleNodeCount = computed(() => `${g.nodes.length} nodes · ${g.edges.length} connections`)
const detailTab = ref('node')
watch(sel, (id) => { if (id) detailTab.value = 'node' })
const moreTools = ref(false)
const showBlackboard = ref(true)
const showInspector = ref(true)
const showPreview = ref(true)
const outputOpen = ref(false)
const colorMode = ref('None')
const materialId = ref('')
const linkedMaterials = computed(() => (project.materials || []).filter((m) => m.mat?.shader === documentId))
const activeMaterial = computed(() => linkedMaterials.value.find((m) => m.id === materialId.value) || null)
const textureEntries = computed(() => allEntries(project).filter(a => a.kind === 'texture'))
const textureIds = computed(() => textureEntries.value.map(a => a.id))
function assignGraphTexture(node, id) {
  if (!isTexture(node) || (id && !textureIds.value.includes(id))) return
  edit(() => setGraphTexture(g, node, id, textureEntries.value.find(a => a.id === id)?.name))
}
function revealTexture(id) {
  const entry = textureEntries.value.find(a => a.id === id)
  if (!entry) return
  store.projFolder = entry.folder
  store.projSel = { kind: entry.kind, id: entry.id }
  revealDockPanel(store, 'project')
}
function revealShader() {
  if (!sc.value) return
  store.projFolder = sc.value.folder
  store.projSel = { kind: 'shader', id: sc.value.id }
  revealDockPanel(store, 'project')
}
const assetThumbs = reactive({})
const textureName = (n) => project.assets?.find((a) => a.id === linkedTextureId(n))?.name || propOf(n)?.name || 'No texture'
const linkedTextureId = (n) => {
  if (!n || !['texture', 'triplanar', 'packedOrm', 'triplanarNormal'].includes(n.type)) return ''
  const property = propOf(n)
  return property?.type === 'texture' ? (Object.hasOwn(activeMaterial.value?.mat?.params || {}, 'u' + property.name) ? activeMaterial.value.mat.params['u' + property.name] : property.def) || '' : ''
}
watch(() => JSON.stringify({ shader: sc.value?.id, props: g.props.filter((p) => p.type === 'texture'), params: activeMaterial.value?.mat?.params, nodes: g.nodes.map((n) => n.params?.prop) }), async () => {
  const ids = new Set(g.nodes.map(linkedTextureId).filter(Boolean))
  for (const id of ids) {
    if (assetThumbs[id]) continue
    const url = await assetUrl(id)
    if (url) assetThumbs[id] = url
  }
}, { immediate: true })

onMounted(async () => {
  syncOwner()
  const session = shaderGraphSessions(project).get(documentId)
  if (session) {
    Object.assign(view, session.view)
    sel.value = g.nodes.some((n) => n.id === session.sel) ? session.sel : null
    for (const id of session.selected) if (byId(id)) selected.add(id)
    detailTab.value = session.detailTab; showCode.value = session.showCode
    showBlackboard.value = session.showBlackboard ?? true
    showInspector.value = session.showInspector ?? true
    showPreview.value = session.showPreview ?? true
    outputOpen.value = session.outputOpen ?? false
    materialId.value = session.materialId; clipboard.value = session.clipboard
    if (session.snapshot === snap()) { undo.push(...session.undo); redo.push(...session.redo) }
  } else {
    const initial = g.nodes.find((n) => !def(n)?.master) || g.nodes[0]
    if (initial) { sel.value = initial.id; selected.add(initial.id) }
    await nextTick(); frameNodes()
  }
  apply(true)
})
onBeforeUnmount(() => {
  cancelGesture()
  flush()
  shaderGraphSessions(project).set(documentId, { view: { ...view }, sel: sel.value, selected: [...selected],
    detailTab: detailTab.value, showCode: showCode.value, showBlackboard: showBlackboard.value,
    showInspector: showInspector.value, showPreview: showPreview.value, outputOpen: outputOpen.value,
    materialId: materialId.value, clipboard: clipboard.value,
    undo: [...undo], redo: [...redo], snapshot: snap() })
  ownerWindow?.removeEventListener('keyup', onGlobalKeyUp)
  ownerWindow?.removeEventListener('blur', onWindowBlur)
  ownerWindow = null
  unbindPointerGesture()
})
</script>

<template>
  <FloatingEditorWindow dock-panel-id="shaderGraph" native-tool="shaderGraph" :native-on-demand="true" :show-window-actions="false" v-if="sc" :initial-width="1180" :initial-height="760" :start-maximized="true" :docked="docked" :visible="visible" :label="windowTitle" @native-change="syncOwner" @close="close">
    <div ref="editorRoot" v-show="visible" class="edwin sg" :class="{ docked }" tabindex="0" @keydown="onKey" @keydown.esc.stop="onEsc">
      <div class="sg-tools" role="toolbar" aria-label="Shader Graph actions">
        <div class="sg-tools-group unity-file-actions">
          <button class="unity-menu-button" aria-label="Guardar grafo" @click="save">Save Asset</button>
          <button class="unity-menu-button" aria-label="Guardar grafo como" title="Uses the current Century asset" @click="save">Save As...</button>
          <button class="unity-menu-button" aria-label="Mostrar en proyecto" @click="revealShader">Show In Project</button>
        </div>
        <div class="sg-tools-group sg-graph-actions">
          <button class="unity-icon-button" :disabled="!undo.length" @click="doUndo" aria-label="Deshacer" title="Undo (Ctrl+Z)">↶</button>
          <button class="unity-icon-button" :disabled="!redo.length" @click="doRedo" aria-label="Rehacer" title="Redo (Ctrl+Y)">↷</button>
          <button class="unity-icon-button" aria-label="Buscar nodo" title="Create Node (Tab)" @click="openSearch(null)">＋</button>
          <button class="unity-icon-button" aria-label="Encajar nodos" title="Frame All (Home)" @click="frameNodes()">⊞</button>
          <button class="unity-icon-button" aria-label="Compilar grafo" title="Compile Graph" @click="apply(true)">▶</button>
          <div class="sg-more-wrap">
            <button class="unity-icon-button" :aria-expanded="moreTools" aria-label="Más acciones" @click="moreTools = !moreTools">⋮</button>
            <div v-if="moreTools" class="sg-more-menu" @pointerdown.stop>
              <button :disabled="!selected.size" @click="copySelected(); pasteSelected(); moreTools = false">Duplicate</button>
              <button :disabled="!selected.size" @click="copySelected(); moreTools = false">Copy</button>
              <button :disabled="!clipboard?.nodes?.length" @click="pasteSelected(); moreTools = false">Paste</button>
              <button :disabled="!selected.size" @click="removeSelected(); moreTools = false">Delete</button>
              <button :disabled="!selected.size" @click="frameNodes(true); moreTools = false">Frame Selection</button>
              <button v-if="!post" :disabled="hasVertex" @click="addVertexOut(); moreTools = false">Add Vertex Output</button>
              <button @click="showCode = true; outputOpen = true; moreTools = false">Generated Code</button>
            </div>
          </div>
        </div>
        <span class="grow"></span>
        <label class="sg-color-mode">Color Mode
          <select v-model="colorMode" aria-label="Color Mode"><option>None</option><option>Category</option><option>Precision</option></select>
        </label>
        <button class="unity-panel-toggle" :class="{ active: showBlackboard }" @click="showBlackboard = !showBlackboard">Blackboard</button>
        <button class="unity-panel-toggle" :class="{ active: showInspector }" @click="showInspector = !showInspector">Graph Inspector</button>
        <button class="unity-panel-toggle" :class="{ active: showPreview }" @click="showPreview = !showPreview"><img :src="showPreview ? previewCollapseIcon : previewExpandIcon" alt="" />Main Preview</button>
      </div>
      <div class="sg-workspace" :class="{ 'no-blackboard': !showBlackboard, 'no-inspector': !showInspector }">
        <aside v-if="showBlackboard" class="sg-blackboard" aria-label="Blackboard">
          <header class="sg-subwindow-title">
            <span>{{ sc.name }}</span>
            <details class="sg-blackboard-add">
              <summary aria-label="Add exposed property">＋</summary>
              <div class="sg-blackboard-add-menu">
                <button v-for="t in selectablePropTypes" :key="t[0]" type="button" @click="addProp(t[0])">{{ t[1] }}</button>
              </div>
            </details>
          </header>
          <div class="sg-blackboard-kind">{{ post ? 'Post Processing Graph' : 'Shader Graphs' }}</div>
          <section class="sg-blackboard-section">
            <div class="sg-blackboard-label">Properties</div>
            <div v-if="!g.props.length" class="sg-blackboard-empty">No exposed properties</div>
            <button v-for="p in g.props" :key="p.id" class="sg-blackboard-property" type="button" title="Double-click to create a Property node" @dblclick="propNode(p)">
              <span class="sg-property-dot" :style="{ background: p.type === 'texture' ? '#74b9ff' : p.type === 'color' || p.type === 'vec3' ? '#fff36a' : p.type === 'bool' ? '#9fe16a' : '#72d7e8' }"></span>
              <span>{{ p.name }}</span><small>{{ PROP_TYPES.find((t) => t[0] === p.type)?.[1] }}</small>
            </button>
          </section>
          <section class="sg-blackboard-section keywords">
            <div class="sg-blackboard-label">Keywords</div>
          </section>
        </aside>
        <div class="sg-graph-pane">
          <div ref="surface" class="sg-canvas" :class="{ 'is-panning': canvasGesture === 'pan', 'is-box-selecting': canvasGesture === 'box', 'is-node-dragging': canvasGesture === 'node', 'is-routing': canvasGesture === 'edge' }" @pointerdown="onBgDown" @wheel.prevent="onWheel" @contextmenu.prevent @dragover="allowPaletteDrop" @drop="dropPaletteNode">
          <div class="grid" :style="{ backgroundSize: `${24 * view.k}px ${24 * view.k}px, ${24 * view.k}px ${24 * view.k}px, ${120 * view.k}px ${120 * view.k}px, ${120 * view.k}px ${120 * view.k}px`, backgroundPosition: `${view.x}px ${view.y}px` }"></div>
          <div v-if="boxSelect" class="sg-marquee" :style="{ left: Math.min(boxSelect.x, boxSelect.x2) * view.k + view.x + 'px', top: Math.min(boxSelect.y, boxSelect.y2) * view.k + view.y + 'px', width: Math.abs(boxSelect.x2 - boxSelect.x) * view.k + 'px', height: Math.abs(boxSelect.y2 - boxSelect.y) * view.k + 'px' }"></div>
          <div class="world" :style="{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }">
            <svg class="edges" width="1" height="1" style="overflow: visible">
              <path v-for="p in paths" :key="p.id" :d="p.d" :stroke="p.c" fill="none" stroke-width="2" class="sg-wire" />
              <path v-if="tempPath" :d="tempPath" stroke="#fff" stroke-dasharray="5 4" fill="none" stroke-width="2" />
            </svg>
            <div v-for="n in g.nodes" :key="n.id" class="node" :class="{ texture: isTexture(n), sel: selected.has(n.id), master: def(n).master, bad: errNodes.has(n.id) }"
                 :style="{ left: n.x + 'px', top: n.y + 'px', width: W + 'px', height: nodeH(n) + 'px' }" :data-type="n.type" :data-node-id="n.id" @pointerdown="onNodeDown($event, n)">
              <div class="nh" :class="'c-' + (def(n).cat || 'x')">{{ nodeTitle(n) }} <span v-if="isTexture(n)" class="nh-sub">TEX</span></div>
              <div v-if="isTexture(n)" class="sg-texture-thumb" :class="{ empty: !assetThumbs[linkedTextureId(n)] }" aria-hidden="true">
                <img v-if="assetThumbs[linkedTextureId(n)]" :src="assetThumbs[linkedTextureId(n)]" alt="" />
                <span v-else>No texture</span>
              </div>
              <div v-if="n.type === 'color'" class="sg-color-chip" :style="{ background: n.params.v }" aria-hidden="true"></div>
              <div v-for="r in rows(n)" :key="r" class="nrow" :class="{ 'texture-row': isTexture(n) }" :style="{ top: inputStart(n) + (r - 1) * ROW + 'px', height: ROW + 'px' }">
                <template v-if="def(n).in[r - 1]">
                  <span class="port in" :data-node="n.id" :data-side="'in'" :data-key="def(n).in[r - 1].k"
                        :style="{ background: colorOf(def(n).in[r - 1].t === 'T' ? 'float' : def(n).in[r - 1].t) }"
                        @pointerdown="onPortDown($event, n, 'in', def(n).in[r - 1].k)"></span>
                  <span v-if="!isTexture(n)" class="lbl">{{ def(n).in[r - 1].label }}</span>
                  <template v-if="!connected(n, def(n).in[r - 1].k) && inline(n, def(n).in[r - 1]) !== null && !def(n).master && !isTexture(n)">
                    <template v-if="Array.isArray(inline(n, def(n).in[r - 1]))">
                      <input v-for="(c, ci) in inline(n, def(n).in[r - 1])" :key="ci" class="iv s" type="number" step="any" :value="c"
                             @change="setInline(n, def(n).in[r - 1], ci, $event.target.value)" />
                    </template>
                    <input v-else class="iv" type="number" step="any" :value="inline(n, def(n).in[r - 1])" @change="setInline(n, def(n).in[r - 1], 0, $event.target.value)" />
                  </template>
                  <template v-else-if="def(n).master && !connected(n, def(n).in[r - 1].k)">
                    <span class="off">Unassigned</span>
                  </template>
                </template>
                <template v-if="def(n).out[r - 1]">
                  <span class="grow"></span>
                  <span class="lbl r">{{ def(n).out[r - 1].label }}</span>
                  <span class="port out" :data-node="n.id" :data-side="'out'" :data-key="def(n).out[r - 1].k"
                        :style="{ background: colorOf(outType(n, def(n).out[r - 1])) }" @pointerdown="onPortDown($event, n, 'out', def(n).out[r - 1].k)"></span>
                </template>
              </div>
              <div v-for="(p, pi) in def(n).params || []" :key="p.k" class="nparam" :style="{ top: paramStart(n) + pi * PARAM + 'px', height: PARAM + 'px' }">
                <label class="nparam-label">{{ p.label }}</label>
                <input v-if="p.type === 'number'" type="number" step="any" :value="n.params[p.k]" @change="setParam(n, p, $event.target.value)" />
                <template v-else-if="p.type === 'vec'">
                  <input v-for="c in p.n" :key="c" class="s" type="number" step="any" :value="(n.params[p.k] || p.def)[c - 1]" @change="setParam(n, p, $event.target.value, c - 1)" />
                </template>
                <ColorInput v-else-if="p.type === 'color'" :value="n.params[p.k]" @input="setParam(n, p, $event.target.value)" />
                <select v-else-if="p.type === 'prop'" :value="n.params[p.k]" @change="setParam(n, p, $event.target.value)">
                  <option value="">— Property —</option>
                  <option v-for="o in propsFor(p)" :key="o.id" :value="o.id">{{ o.name }}</option>
                </select>
              </div>
            </div>
          </div>
          <div v-if="search" class="sg-search" :style="{ left: Math.max(0, Math.min(search.x, (surface?.clientWidth || 380) - 350)) + 'px', top: Math.max(0, Math.min(search.y, (surface?.clientHeight || 430) - 410)) + 'px' }" @pointerdown.stop @wheel.stop>
            <div class="sg-search-heading"><span>All Actions</span><small>{{ searchContextLabel }}</small></div>
            <input id="sg-search" v-model="search.q" placeholder="Search nodes and categories…" autocomplete="off" @keydown="onSearchKeydown" />
            <div class="list" role="listbox" aria-label="Available graph nodes" @wheel.stop>
              <template v-for="c in results" :key="c.cat">
                <div class="cat"><span>{{ c.cat }}</span><small>{{ c.items.length }}</small></div>
                <button v-for="d in c.items" :key="d.id" type="button" role="option" :aria-selected="activeSearchId === d.id" :class="{ active: activeSearchId === d.id }" :data-node-type="d.id" @pointermove="searchFocus = flatResults.findIndex((item) => item.id === d.id)" @click="addNode(d.id)"><span class="sg-search-node-mark" :class="'cat-' + d.cat"></span><span>{{ d.label }}</span><small>{{ d.cat }}</small></button>
              </template>
              <div v-if="!flatResults.length" class="sg-search-empty">No compatible nodes found</div>
            </div>
            <div class="sg-search-footer"><span>↑↓ Navigate</span><span>Enter Place</span><span>Esc Close</span></div>
          </div>
          </div>
          <section v-if="outputOpen" class="sg-output" aria-label="Compilation Output">
            <div class="sg-output-tabs" role="tablist" aria-label="Output Panel">
              <button type="button" role="tab" :aria-selected="!showCode" :class="{ active: !showCode }" @click="showCode = false">Output</button>
              <button type="button" role="tab" :aria-selected="showCode" :class="{ active: showCode }" @click="showCode = true">Generated Code</button>
              <span class="grow"></span>
              <span class="output-count" :class="status.ok ? 'ok' : 'bad'">{{ status.errors.length }} errors</span>
              <button type="button" aria-label="Close Output" @click="outputOpen = false">✕</button>
            </div>
            <pre v-if="showCode" class="sg-code" tabindex="0">{{ code }}</pre>
            <div v-else class="sg-messages" role="status" aria-live="polite">
              <div class="sg-result" :class="status.ok ? 'ok' : 'bad'">{{ status.ok ? '✓' : '✕' }} {{ status.message }}</div>
              <div v-for="(error, i) in status.errors" :key="i" class="sg-error">{{ error.message }}</div>
              <div v-if="status.ok" class="sg-output-note">Code updates as the graph changes. Use Compile to validate it again.</div>
            </div>
          </section>
        </div>
        <aside v-if="showInspector" class="sg-inspector" aria-label="Graph Inspector">
          <header class="sg-subwindow-title sg-inspector-title"><span>Graph Inspector</span><img :src="settingsIcon" alt="" /></header>
          <div class="sg-detail-tabs" role="tablist" aria-label="Graph Inspector">
            <button :class="{ active: detailTab === 'node' }" role="tab" :aria-selected="detailTab === 'node'" @click="detailTab = 'node'">Node Settings</button>
            <button :class="{ active: detailTab === 'graph' }" role="tab" :aria-selected="detailTab === 'graph'" @click="detailTab = 'graph'">Graph Settings</button>
          </div>
          <section v-if="detailTab === 'palette'" class="sg-board sg-palette" aria-label="Node Palette">
            <input v-model="paletteQuery" type="search" placeholder="Search nodes…" aria-label="Search Node Palette" />
            <p v-if="!palette.length" class="lf-help">No results</p>
            <div v-for="group in palette" :key="group.cat">
              <div class="bh">{{ group.cat }}</div>
              <button v-for="node in group.items" :key="node.id" class="sg-palette-node" type="button" draggable="true"
                @dragstart="dragPaletteNode($event, node.id)" @click="insertPaletteNode(node.id)">
                <span class="sg-type-mark" :class="'c-' + group.cat"></span>{{ node.label }}
              </button>
            </div>
          </section>
          <section v-else-if="detailTab === 'node'" class="sg-board" aria-label="Selected Node Properties">
            <template v-if="selectedNode">
              <div class="sg-node-title"><div class="sg-detail-type"><span class="sg-type-mark" :class="'c-' + def(selectedNode).cat"></span><strong>{{ nodeTitle(selectedNode) }}</strong></div><small>{{ def(selectedNode).cat }} · {{ selectedNode.type }}</small></div>
              <div v-if="isTexture(selectedNode)" class="sg-detail-group">
                <div class="bh">Texture Asset</div>
                <ResourceDropSlot :kinds="['texture']" :accepted-ids="textureIds" @assign="assignGraphTexture(selectedNode, $event)">
                <div class="sg-texture-resource">
                  <div class="sg-resource-thumb"><img v-if="assetThumbs[linkedTextureId(selectedNode)]" :src="assetThumbs[linkedTextureId(selectedNode)]" alt="Texture thumbnail" /><span v-else>Unassigned</span></div>
                  <div class="sg-resource-info"><strong>{{ textureName(selectedNode) }}</strong><small>{{ activeMaterial ? 'Material preview' : 'Graph default' }}</small></div>
                </div>
                <select aria-label="Default texture" :value="propOf(selectedNode)?.def || ''" @change="assignGraphTexture(selectedNode, $event.target.value)"><option value="">None (Texture)</option><option v-for="a in textureEntries" :key="a.id" :value="a.id">{{ a.name }}</option></select>
                </ResourceDropSlot>
                <button v-if="linkedTextureId(selectedNode)" class="mini" @click="revealTexture(linkedTextureId(selectedNode))">Locate in Project</button>
                <div v-if="propOf(selectedNode)" class="sg-detail-field"><label>Color Space</label><select :value="propOf(selectedNode).srgb ? 'srgb' : 'linear'" aria-label="Color Space" @change="setProp(propOf(selectedNode), 'srgb', $event.target.value === 'srgb')"><option value="srgb">sRGB · Color</option><option value="linear">Linear · Data</option></select></div>
              </div>
              <div v-if="def(selectedNode).params?.length" class="sg-detail-group">
                <div class="bh">Parameters</div>
                <div v-for="p in def(selectedNode).params" :key="p.k" class="sg-detail-field">
                  <label>{{ p.label }}</label>
                  <input v-if="p.type === 'number'" type="number" step="any" :value="selectedNode.params[p.k]" @change="setParam(selectedNode, p, $event.target.value)" />
                  <div v-else-if="p.type === 'vec'" class="sg-vector-fields">
                    <input v-for="i in p.n" :key="i" type="number" step="any" :aria-label="`${p.label} ${['X','Y','Z','W'][i-1]}`" :value="(selectedNode.params[p.k] || p.def)[i-1]" @change="setParam(selectedNode, p, $event.target.value, i-1)" />
                  </div>
                  <div v-else-if="p.type === 'color'" class="sg-detail-color"><ColorInput :value="selectedNode.params[p.k]" @change="setParam(selectedNode, p, $event.target.value)" /><code>{{ selectedNode.params[p.k] }}</code></div>
                  <select v-else-if="p.type === 'prop'" :value="selectedNode.params[p.k]" @change="setParam(selectedNode, p, $event.target.value)">
                    <option value="">— Property —</option><option v-for="o in propsFor(p)" :key="o.id" :value="o.id">{{ o.name }}</option>
                  </select>
                  <span v-if="p.type === 'prop' && ['texture','triplanar'].includes(selectedNode.type)" class="sg-detail-hint">Drop a texture to set the graph default. Material overrides are independent.</span>
                </div>
              </div>
              <div v-if="def(selectedNode).in.length" class="sg-detail-group">
                <div class="bh">Inputs</div>
                <div v-for="i in def(selectedNode).in" :key="i.k" class="sg-detail-field">
                  <label><span class="sg-pin-mini" :style="{ background: colorOf(i.t === 'T' ? 'float' : i.t) }"></span>{{ i.label }}</label>
                  <span v-if="connected(selectedNode, i.k)" class="sg-connected">Conectada</span>
                  <template v-else-if="inline(selectedNode, i) !== null && !def(selectedNode).master">
                    <div v-if="Array.isArray(inline(selectedNode, i))" class="sg-vector-fields">
                      <input v-for="(v, ci) in inline(selectedNode, i)" :key="ci" type="number" step="any" :value="v" :aria-label="`${i.label} ${ci+1}`" @change="setInline(selectedNode, i, ci, $event.target.value)" />
                    </div>
                    <input v-else type="number" step="any" :value="inline(selectedNode, i)" @change="setInline(selectedNode, i, 0, $event.target.value)" />
                  </template>
                  <span v-else class="sg-detail-hint">{{ def(selectedNode).master ? 'Unassigned' : 'Automatic' }}</span>
                </div>
              </div>
              <div v-if="!def(selectedNode).params?.length && !def(selectedNode).in.length" class="sg-detail-empty">This node has no editable parameters. Connect its outputs on the canvas.</div>
              <details v-if="uvNode" class="sg-detail-group" open>
                <summary class="bh">Coordenadas UV · nodo conectado</summary>
                <div v-for="i in def(uvNode).in.filter((i) => i.k !== 'uv')" :key="i.k" class="sg-detail-field">
                  <label>{{ i.label }}</label><span v-if="connected(uvNode, i.k)" class="sg-connected">Conectada</span>
                  <div v-else class="sg-vector-fields"><input v-for="(v, ci) in inline(uvNode, i)" :key="ci" type="number" step="any" :value="v" :aria-label="`${i.label} ${['X','Y'][ci]}`" @change="setInline(uvNode, i, ci, $event.target.value)" /></div>
                </div>
              </details>
            </template>
            <div v-else class="sg-detail-empty"><strong>No Node Selected</strong><span>Select a node to edit its parameters, inputs and properties.</span></div>
          </section>
          <section v-else class="sg-board sg-graph-properties" aria-label="Graph Properties">
            <div class="sg-node-title"><strong>{{ sc.name }}</strong><small>{{ post ? 'Post Processing' : 'Material' }} · {{ visibleNodeCount }}</small></div><div class="bh">Exposed Properties</div>
            <div v-if="!g.props.length" class="hint lf-help">Add properties to expose parameters to materials and scripts.</div>
            <div v-for="p in g.props" :key="p.id" class="prop">
              <div class="prow">
                <input class="pname" :value="p.name" @change="setProp(p, 'name', $event.target.value)" />
                <span class="ptype">{{ PROP_TYPES.find((t) => t[0] === p.type)?.[1] }}</span>
                <button class="x" data-tooltip="Create Property Node" @click="propNode(p)">⊕</button>
                <button class="x" data-tooltip="Delete" @click="delProp(p)">✕</button>
              </div>
              <div class="prow sub">
                <template v-if="p.type === 'float'">
                  <input type="number" step="any" :value="p.def" data-tooltip="Default" @change="setPropDef(p, $event.target.value)" />
                  <input type="number" step="any" :value="p.min" data-tooltip="Min" @change="setProp(p, 'min', parseFloat($event.target.value) || 0)" />
                  <input type="number" step="any" :value="p.max" data-tooltip="Max" @change="setProp(p, 'max', parseFloat($event.target.value) || 0)" />
                </template>
                <ColorInput v-else-if="p.type === 'color'" :value="p.def" @input="setPropDef(p, $event.target.value)" />
                <template v-else-if="p.type === 'vec3'">
                  <input v-for="c in 3" :key="c" type="number" step="any" :value="p.def[c - 1]" @change="setPropDef(p, $event.target.value, c - 1)" />
                </template>
                <label v-else-if="p.type === 'bool'"><input type="checkbox" :checked="p.def" @change="setPropDef(p, $event.target.checked)" /> Enabled</label>
                <ResourceDropSlot v-else-if="p.type === 'texture'" :kinds="['texture']" :accepted-ids="textureIds" @assign="setPropDef(p, $event)"><select :value="p.def || ''" aria-label="Default texture" @change="setPropDef(p, $event.target.value || null)"><option value="">None (Texture)</option><option v-for="a in textureEntries" :key="a.id" :value="a.id">{{ a.name }}</option></select></ResourceDropSlot>
              </div>
            </div>
            <div class="addrow">
              <button v-for="t in selectablePropTypes" :key="t[0]" class="mini" @click="addProp(t[0])">＋ {{ t[1] }}</button>
            </div>
          </section>
        </aside>
        <section v-if="showPreview" class="sg-preview-panel" aria-label="Main Preview">
          <div class="sg-panel-heading"><span>Main Preview</span><button type="button" aria-label="Hide Main Preview" @click="showPreview = false"><img :src="previewCollapseIcon" alt="" /></button></div>
          <div v-if="linkedMaterials.length" class="sg-material-picker"><label>Material</label><select :value="activeMaterial?.id || ''" aria-label="Preview material" @change="materialId = $event.target.value"><option value="">Graph Defaults</option><option v-for="m in linkedMaterials" :key="m.id" :value="m.id">{{ m.name }}</option></select></div>
          <div class="sg-preview-stage"><ShaderPreview :code="code" :target="g.target" :graph="g" :shader-id="sc.id" :material-id="activeMaterial?.id || ''" :active="visible" :size="300" @error="previewError" /></div>
        </section>
      </div>
      <div class="sg-status">
        <span :class="status.ok ? 'ok' : 'bad'" :data-tooltip="status.message">{{ status.ok ? '✓' : '✕' }} {{ status.message }}</span>
        <span class="grow"></span>
        <span class="sg-count">{{ g.nodes.length }} nodes · {{ g.edges.length }} connections · {{ selected.size }} selected</span><button class="sg-zoom" aria-label="Reset Zoom" @click="view.k = 1">{{ Math.round(view.k * 100) }}%</button>
        <span class="sg-hint">RMB/Middle/Space+LMB: pan · LMB drag: select · Wheel: zoom · RMB/Tab: actions</span>
      </div>
    </div>
  </FloatingEditorWindow>
</template>

<style scoped>
.edwin.sg { --sg-line:#394045; display:flex; flex-direction:column; width:100%; height:100%; max-width:none; max-height:none; min-width:0; min-height:0; margin:0; overflow:hidden; container-type:size; color:#d6d9db; background:#202528; border:1px solid #43494d; border-radius:3px; outline:none; font:12px/1.4 var(--font,'IBM Plex Sans',sans-serif); }
.edwin.sg.docked { border:0; border-radius:0; }
.edwin.sg .sg-header { display:flex; flex:none; align-items:center; gap:10px; height:32px; min-height:32px; margin:0; padding:0 90px 0 13px; background:#1b2023; border-bottom:1px solid #101618; font:500 12px var(--font); }
.cap { color:#e8ebed; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.div { height:14px; border-left:1px solid #465058; }
.path { color:#97a0a7; font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sg-tools { display:flex; flex:none; align-items:center; gap:7px; min-width:0; height:38px; padding:3px 8px; background:linear-gradient(#2b3135,#252a2e); border-bottom:1px solid #101619; overflow:visible; }
.sg-tools-group { display:flex; align-items:center; gap:3px; flex:none; min-width:0; }
.sg-tools .mini { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-height:28px; height:28px; padding:3px 9px; border:1px solid transparent; border-radius:2px; white-space:nowrap; font:12px var(--font); color:#cfd4d8; background:transparent; }
.sg-tools .mini:hover:not(:disabled) { background:#3a4349; border-color:#4b555b; }
.sg-tools .mini:disabled { opacity:.35; cursor:default; }
.sg-tools .accent { border-color:#414b50; background:#262e31; }
.sg-tools .accent :deep(svg) { color:#63bf7e; }
.tool-symbol { font-size:16px; line-height:1; }
.tool-separator { height:24px; width:1px; background:#41484c; flex:none; }
.sg-search-trigger { display:flex; flex:1; align-items:center; gap:8px; height:27px; min-width:75px; max-width:430px; padding:3px 8px; border:1px solid #444d52; border-radius:2px; background:#181d20; color:#929da5; text-align:left; font:12px var(--font); }
.sg-search-trigger span:nth-child(2) { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.search-symbol { font-size:18px; }
.sg-search-trigger kbd { margin-left:auto; font:9px var(--font); color:#707b83; }
.sg-quick-tools { margin-left:auto; }
.sg-tools .icon-action { width:28px; padding:0; font-size:16px; }
.sg-tools .dock-action { border-color:#495258; }
.sg-tools-target { flex:none; font-size:11px; color:#a9b3ba; border-left:1px solid #41494e; padding:0 9px; }
.sg-more-wrap { position:relative; }
.sg-more-menu { position:absolute; z-index:40; right:0; top:30px; display:flex; flex-direction:column; min-width:175px; padding:4px; border:1px solid #4e585e; border-radius:3px; background:#252c30; box-shadow:0 8px 24px #0009; }
.sg-more-menu button { border:0; background:transparent; color:#d6dbde; text-align:left; min-height:28px; padding:5px 10px; }
.sg-more-menu button:hover:not(:disabled) { background:#354d5d; }
.sg-more-menu button:disabled { opacity:.35; }
.grow { flex:1; }
.sg-workspace { display:grid; flex:1; min-width:0; min-height:0; overflow:hidden; grid-template-columns:minmax(0,1fr) clamp(285px,27%,410px); }
.sg-graph-pane { display:flex; flex-direction:column; min-width:0; min-height:0; overflow:hidden; }
.sg-canvas { position:relative; flex:1; min-width:0; min-height:0; overflow:hidden; background:#1c2225; cursor:grab; }
.sg-canvas-title { position:absolute; bottom:12px; right:15px; z-index:3; color:#899196; font-size:12px; pointer-events:none; }
.grid { position:absolute; inset:0; pointer-events:none; background-color:#1d2326; background-image:linear-gradient(#9eacb309 1px,transparent 1px),linear-gradient(90deg,#9eacb309 1px,transparent 1px),linear-gradient(#9eacb313 1px,transparent 1px),linear-gradient(90deg,#9eacb313 1px,transparent 1px); }
.world { position:absolute; left:0; top:0; transform-origin:0 0; }
.edges { position:absolute; left:0; top:0; pointer-events:none; }
.sg-wire { opacity:.95; stroke-linecap:round; filter:drop-shadow(0 1px 1px #0008); }
.node { position:absolute; background:linear-gradient(145deg,#252b2e,#191e21); border:1px solid #4e585c; border-radius:6px; box-shadow:0 3px 5px #0009; cursor:move; user-select:none; }
.node:hover { border-color:#7d898e; }
.node.sel { border-color:#38b4ed; box-shadow:0 0 0 1px #2896d2,0 3px 7px #000a; }
.node.bad { border-color:#df7770; }
.nh { display:flex; align-items:center; height:32px; padding:0 13px; color:#e9edf0; font-size:13px; font-weight:600; background:linear-gradient(105deg,#2b5573,#263f53); border-radius:5px 5px 0 0; border-bottom:1px solid #ffffff12; }
.nh-sub { margin-left:auto; color:#b5c7d2; font-size:9px; font-weight:400; }
.c-Texture,.c-Input { background:linear-gradient(105deg,#285876,#233f59); }
.c-Math,.c-Trigonometry { background:linear-gradient(105deg,#315d45,#234639); }
.c-Vector { background:linear-gradient(105deg,#465879,#343f59); }
.c-Procedural { background:linear-gradient(105deg,#69513b,#493c2f); }
.c-Utility,.c-Screen { background:linear-gradient(105deg,#635275,#403c59); }
.node.master .nh,.c-Output { background:linear-gradient(105deg,#77543f,#524036); }
.nrow { position:absolute; left:0; right:0; display:flex; align-items:center; gap:5px; padding:0 12px; }
.lbl { font-size:12px; white-space:nowrap; color:#d4dade; }
.lbl.r { text-align:right; }
.off { font-size:10px; color:#76848c; font-style:italic; }
.port { position:absolute; z-index:2; width:11px; height:11px; border-radius:50%; border:1px solid #152026; box-shadow:0 0 0 1px #8b96984d; cursor:crosshair; }
.port.in { left:-6px; } .port.out { right:-6px; }
.port:hover { box-shadow:0 0 0 3px #70c8f766; }
.iv { width:52px; min-width:0; height:21px; padding:1px 4px; font:11px var(--font); }
.iv.s { width:32px; }
.nparam { position:absolute; left:0; right:0; display:flex; align-items:center; gap:7px; padding:2px 10px; }
.nparam-label { flex:none; font-size:11px; color:#bfc7cb; max-width:70px; overflow:hidden; text-overflow:ellipsis; }
.nparam input,.nparam select { flex:1; min-width:0; width:100%; height:24px; padding:2px 5px; font:11px var(--font); }
.nparam :deep(.lf-color-input) { flex:1; min-width:0; }
.node input,.node select { background:#1a2227; border:1px solid #465259; border-radius:2px; color:#d9e1e5; }
.node input:focus,.node select:focus { outline:1px solid #53a9d7; }
.sg-texture-thumb { position:absolute; top:39px; left:12px; width:91px; height:88px; display:flex; justify-content:center; align-items:center; border:1px solid #505b60; background:#151b1e; color:#89959c; font-size:11px; }
.sg-texture-thumb img { width:100%; height:100%; object-fit:cover; }
.texture-row { padding-left:112px; }
.sg-color-chip { position:absolute; top:37px; left:11px; right:11px; height:19px; border:1px solid #ffffff25; border-radius:2px; }
.sg-marquee { position:absolute; z-index:5; pointer-events:none; background:#3d9ace24; border:1px solid #68b9e0; }
.sg-search { position:absolute; z-index:25; width:265px; max-width:100%; max-height:300px; display:flex; flex-direction:column; padding:6px; background:#242c31; border:1px solid #53636c; border-radius:3px; box-shadow:0 10px 30px #000b; cursor:default; }
.sg-search input { flex:none; width:100%; height:28px; font-size:12px; }
.sg-search .list { overflow:auto; min-height:0; }
.sg-search .cat { padding:8px 7px 3px; color:#849aa8; font-size:10px; text-transform:uppercase; letter-spacing:.6px; }
.sg-search button { display:block; width:100%; padding:5px 8px; border:0; background:transparent; text-align:left; font:12px var(--font); }
.sg-search button:hover { background:#345367; }
.sg-inspector { display:flex; flex-direction:column; min-width:0; min-height:0; overflow:hidden; background:#252a2d; border-left:1px solid #111719; }
.sg-detail-tabs { display:flex; flex:none; height:33px; border-bottom:1px solid #111719; background:#202629; }
.sg-detail-tabs button { flex:1; min-width:0; padding:4px 7px; border:0; border-bottom:2px solid transparent; border-radius:0; font:11px var(--font); color:#abb4ba; background:transparent; }
.sg-detail-tabs button.active { color:#e3e6e8; border-bottom-color:#389bcc; background:#2c3337; }
.sg-palette input { width:100%; margin-bottom:8px; }
.sg-palette-node { display:flex; width:100%; gap:8px; align-items:center; text-align:left; margin:3px 0; padding:6px 8px; cursor:grab; }
.sg-palette-node:active { cursor:grabbing; }
.sg-board { flex:1; min-height:0; overflow:auto; padding:12px; }
.sg-node-title { display:flex; flex-direction:column; gap:5px; padding:0 2px 10px; border-bottom:1px solid #3d4549; margin-bottom:10px; }
.sg-node-title strong { font-size:15px; font-weight:600; color:#e4e7e9; }
.sg-node-title small { font-size:10px; color:#909ca4; }
.sg-detail-type { display:flex; align-items:center; gap:7px; }
.sg-type-mark { width:3px; height:15px; border-radius:1px; }
.sg-detail-group { margin-bottom:10px; }
.sg-detail-group .bh,.bh { font-size:11px; font-weight:500; color:#c9d0d5; padding:6px 2px; border-bottom:1px solid #3a4247; }
.sg-detail-field { display:grid; grid-template-columns:minmax(75px,.8fr) minmax(0,1.2fr); gap:8px; align-items:center; min-width:0; padding:5px 2px; border-bottom:1px solid #ffffff05; font-size:11px; }
.sg-detail-field label { display:flex; align-items:center; gap:5px; color:#b6c0c7; }
.sg-detail-field input,.sg-detail-field select { min-width:0; width:100%; height:25px; padding:2px 6px; background:#191f22; border:1px solid #3e484e; border-radius:2px; color:#dce2e6; font:11px var(--font); }
.sg-vector-fields { display:flex; gap:4px; min-width:0; }
.sg-detail-color { display:flex; align-items:center; gap:7px; min-width:0; }
.sg-detail-color code { font:10px ui-monospace,monospace; color:#9eacb5; }
.sg-detail-hint { grid-column:1/-1; color:#8998a2; font-size:10px; line-height:1.5; }
.sg-pin-mini { width:8px; height:8px; border-radius:50%; }
.sg-connected { color:#99c5ac; font-size:11px; }
.sg-detail-empty,.hint { color:#91a1aa; font-size:11px; line-height:1.5; }
.sg-texture-resource { display:flex; align-items:center; gap:9px; padding:8px 2px; }
.sg-resource-thumb { flex:none; width:44px; height:44px; display:flex; align-items:center; justify-content:center; border:1px solid #525b60; background:#1a2024; color:#87959d; font-size:9px; }
.sg-resource-thumb img { width:100%; height:100%; object-fit:cover; }
.sg-resource-info { display:flex; flex-direction:column; min-width:0; gap:3px; }
.sg-resource-info strong { font-size:11px; font-weight:500; overflow:hidden; text-overflow:ellipsis; }
.sg-resource-info small { font-size:10px; color:#8b9aa3; }
.prop { padding:7px 0; border-bottom:1px solid #3c454a; }
.prow { display:flex; align-items:center; gap:5px; min-width:0; } .prow.sub { margin-top:5px; }
.prow input { min-width:0; width:100%; height:24px; font-size:11px; background:#1a2024; border:1px solid #424c52; border-radius:2px; }
.pname { flex:1; } .ptype { flex:none; font-size:10px; color:#9eacb5; }
.x { padding:0 3px; background:transparent; border:0; color:#acb7bf; }
.addrow { display:flex; flex-wrap:wrap; gap:4px; padding-top:9px; }
.addrow button { font-size:10px; padding:4px 6px; }
.sg-preview-panel { flex:0 0 46%; display:flex; flex-direction:column; min-height:205px; min-width:0; overflow:hidden; border-top:1px solid #111719; }
.sg-panel-heading { display:flex; flex:none; align-items:center; justify-content:space-between; gap:6px; min-height:29px; padding:0 10px; background:#2c3236; border-bottom:1px solid #161d20; font-size:11px; }
.sg-panel-heading .meta { font-size:9px; color:#8c9aa4; }
.sg-material-picker { display:flex; flex:none; align-items:center; gap:8px; padding:3px 8px; font-size:10px; color:#a2afb7; background:#252b2f; }
.sg-material-picker select { flex:1; min-width:0; height:22px; padding:2px 5px; font:10px var(--font); background:#1a2024; border:1px solid #414b51; border-radius:2px; }
.sg-preview-stage { display:flex; flex:1; min-height:0; overflow:hidden; }
.sg-output { display:flex; flex:none; flex-direction:column; height:clamp(82px,16%,128px); min-height:0; border-top:1px solid #101719; background:#1b2023; }
.sg-output-tabs { display:flex; flex:none; align-items:center; height:30px; padding:0 4px; border-bottom:1px solid #3b444a; background:#252c30; }
.sg-output-tabs button { height:29px; padding:3px 13px; border:0; border-bottom:2px solid transparent; border-radius:0; color:#aebac3; background:transparent; font:11px var(--font); }
.sg-output-tabs button.active { border-bottom-color:#369dcc; background:#30393e; color:#e2e8ec; }
.output-count { padding-right:8px; font-size:10px; color:#9eafb9; }
.sg-messages { flex:1; min-height:0; overflow:auto; padding:10px 14px; font:11px/1.5 var(--font); }
.sg-result { margin-bottom:5px; } .sg-error { color:#e7a09b; white-space:pre-wrap; }
.sg-output-note { color:#8f9aa3; font-size:10px; }
.sg-code { flex:1; min-height:0; width:100%; margin:0; padding:10px 14px; overflow:auto; color:#b8cbd8; font:11px/1.5 ui-monospace,monospace; background:#191f22; user-select:text; }
.sg-status { display:flex; flex:none; align-items:center; gap:12px; height:25px; min-width:0; padding:0 10px; border-top:1px solid #41494e; background:#292f33; font-size:10px; }
.sg-status > span:first-child { max-width:35%; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.ok { color:#77c49b; } .bad { color:#ef9a91; }
.sg-count { white-space:nowrap; color:#aab6be; }
.sg-hint { max-width:44%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:#83939e; font-size:9px; }
.sg-zoom { flex:none; height:20px; padding:1px 6px; border:1px solid #465159; border-radius:2px; font-size:10px; background:#20272b; }
@container (max-width:1100px) { .sg-tools .mini { padding:3px 7px; } .history-actions span,.add-node span,.sg-search-trigger kbd,.sg-hint { display:none; } }
@container (max-width:850px) { .sg-workspace { grid-template-columns:minmax(0,1fr) 265px; } .primary-actions .mini span,.sg-tools-target,.sg-search-trigger span:nth-child(2) { display:none; } .sg-search-trigger { flex:1; min-width:28px; } .sg-tools { gap:4px; } .sg-preview-panel { min-height:155px; } .sg-board { padding:9px; } .sg-count { font-size:9px; } }
@container (max-width:620px) { .sg-workspace { grid-template-columns:minmax(0,1fr) 220px; } .sg-quick-tools .icon-action { display:none; } .sg-tools .mini { padding:3px 5px; } .sg-status .sg-count { display:none; } .sg-detail-tabs button { font-size:10px; } }
@container (max-height:540px) { .sg-preview-panel { flex-basis:49%; min-height:140px; } .sg-output { height:73px; } .sg-output-note { display:none; } .sg-panel-heading { min-height:25px; } .sg-board { padding:8px; } }

/* Unity Shader Graph prototype skin. The graph model and Century interactions remain native. */
.edwin.sg {
  --unity-bg:#1f1f1f; --unity-panel:#292929; --unity-panel-hi:#353535; --unity-border:#141414;
  --unity-line:#464646; --unity-text:#c8c8c8; --unity-muted:#858585; --unity-blue:#3d86c6;
  color:var(--unity-text); background:var(--unity-bg); border-color:#4a4a4a;
  font:12px/1.35 Arial, var(--font,'IBM Plex Sans',sans-serif);
}
.edwin.sg .sg-header {
  height:27px; min-height:27px; gap:6px; padding:0 88px 0 7px;
  color:#d3d3d3; background:#3b3b3b; border-bottom:1px solid #1b1b1b;
  font:400 12px Arial,var(--font);
}
.sg-header img { width:16px; height:16px; object-fit:contain; image-rendering:auto; }
.sg-tools {
  height:29px; gap:2px; padding:0 4px; overflow:visible;
  color:#161616; background:#b7b7b7; border-top:1px solid #d2d2d2; border-bottom:1px solid #5e5e5e;
}
.unity-file-actions { height:100%; }
.unity-menu-button,.unity-panel-toggle,.unity-icon-button {
  height:24px; min-width:24px; margin:0; padding:0 7px; border:1px solid transparent; border-radius:1px;
  color:#181818; background:transparent; font:11px Arial,var(--font); white-space:nowrap;
}
.unity-menu-button:hover,.unity-panel-toggle:hover,.unity-icon-button:hover:not(:disabled) { background:#c9c9c9; border-color:#8b8b8b; }
.unity-panel-toggle.active { background:#d1d1d1; border-color:#858585; box-shadow:inset 0 1px #eee; }
.unity-panel-toggle img { width:11px; height:11px; margin-right:5px; vertical-align:-1px; filter:brightness(.25); }
.unity-icon-button { padding:0 5px; font-size:14px; }
.unity-icon-button:disabled { opacity:.35; }
.sg-graph-actions { height:20px; margin-left:4px; padding-left:4px; border-left:1px solid #858585; }
.sg-color-mode { display:flex; align-items:center; gap:5px; height:24px; padding:0 5px; font:11px Arial,var(--font); color:#191919; }
.sg-color-mode select { width:98px; height:20px; padding:0 18px 0 5px; color:#191919; background:#d1d1d1; border:1px solid #898989; border-radius:1px; font:11px Arial,var(--font); }
.sg-tools .dock-action { border-left:1px solid #858585; border-radius:0; }
.sg-tools .dock-action :deep(svg) { color:#222; }
.sg-more-menu { top:25px; min-width:170px; border-color:#111; border-radius:1px; background:#3a3a3a; box-shadow:0 8px 18px #000b; }
.sg-more-menu button { min-height:24px; color:#ddd; font:11px Arial,var(--font); }
.sg-more-menu button:hover:not(:disabled) { background:#3e77a8; }

.sg-workspace { position:relative; grid-template-columns:208px minmax(0,1fr) 300px; background:var(--unity-bg); }
.sg-workspace.no-blackboard { grid-template-columns:minmax(0,1fr) 300px; }
.sg-workspace.no-inspector { grid-template-columns:208px minmax(0,1fr); }
.sg-workspace.no-blackboard.no-inspector { grid-template-columns:minmax(0,1fr); }
.sg-blackboard,.sg-inspector { min-width:0; min-height:0; background:var(--unity-panel); border-color:var(--unity-border); }
.sg-blackboard { display:flex; flex-direction:column; border-right:1px solid #111; box-shadow:2px 0 4px #0004; z-index:4; }
.sg-subwindow-title { display:flex; flex:none; align-items:center; justify-content:space-between; height:35px; padding:0 8px; color:#c9c9c9; background:#3b3b3b; border-bottom:1px solid #202020; font:400 14px Arial,var(--font); }
.sg-subwindow-title img { width:14px; height:14px; object-fit:contain; opacity:.75; }
.sg-blackboard-kind { height:21px; padding:4px 8px; color:#5f5f5f; border-bottom:1px solid #242424; font-size:10px; }
.sg-blackboard-section { padding:4px 0 7px; border-bottom:1px solid #222; }
.sg-blackboard-section.keywords { flex:1; }
.sg-blackboard-label { padding:3px 8px; color:#707070; font-size:11px; }
.sg-blackboard-empty { padding:5px 10px; color:#6e6e6e; font-size:10px; font-style:italic; }
.sg-blackboard-property { display:flex; align-items:center; gap:6px; width:100%; min-height:27px; padding:3px 8px; border:0; border-radius:0; color:#bdbdbd; background:transparent; text-align:left; font:11px Arial,var(--font); }
.sg-blackboard-property:hover { background:#353535; }
.sg-blackboard-property small { margin-left:auto; color:#7d7d7d; font-size:10px; }
.sg-property-dot { width:7px; height:7px; flex:none; border-radius:50%; box-shadow:0 0 0 1px #111; }
.sg-blackboard-add { position:relative; }
.sg-blackboard-add > summary { width:24px; height:24px; display:grid; place-items:center; cursor:pointer; list-style:none; border-radius:2px; font-size:18px; }
.sg-blackboard-add > summary:hover { background:#4a4a4a; }
.sg-blackboard-add-menu { position:absolute; z-index:40; right:-2px; top:26px; min-width:140px; padding:3px; border:1px solid #111; background:#3b3b3b; box-shadow:0 6px 18px #000a; }
.sg-blackboard-add-menu button { display:block; width:100%; min-height:24px; padding:3px 8px; border:0; border-radius:0; color:#ddd; background:transparent; text-align:left; font:11px Arial,var(--font); }
.sg-blackboard-add-menu button:hover { background:#3e77a8; }

.sg-canvas { background:var(--unity-bg); }
.grid { background-color:var(--unity-bg); background-image:linear-gradient(#ffffff07 1px,transparent 1px),linear-gradient(90deg,#ffffff07 1px,transparent 1px),linear-gradient(#ffffff0b 1px,transparent 1px),linear-gradient(90deg,#ffffff0b 1px,transparent 1px); }
.sg-canvas-title { color:#545454; }
.node { background:#1f1f1f; border:1px solid #414141; border-radius:8px; box-shadow:0 2px 5px #000b; }
.node:hover { border-color:#676767; }
.node.sel { border-color:#3d8dd1; box-shadow:0 0 0 1px #3d8dd1,0 2px 6px #000c; }
.nh,.c-Texture,.c-Input,.c-Math,.c-Trigonometry,.c-Vector,.c-Procedural,.c-Utility,.c-Screen,.node.master .nh,.c-Output {
  height:31px; padding:0 12px; color:#d4d4d4; background:#3b3b3b; border-bottom:1px solid #1b1b1b; border-radius:7px 7px 0 0;
  font:400 13px Arial,var(--font);
}
.node.master { background:#1d1d1d; border-color:#444; }
.node.master .nh { background:#202020; font-size:15px; }
.nrow { padding:0 12px; }
.lbl { color:#bfbfbf; font:11px Arial,var(--font); }
.off { color:#696969; }
.port { width:10px; height:10px; border:2px solid #1e1e1e; box-shadow:0 0 0 1px currentColor; }
.node input,.node select { color:#c8c8c8; background:#292929; border-color:#111; }
.sg-wire { stroke-width:2.1px; filter:none; }

.sg-inspector { display:flex; flex-direction:column; overflow:hidden; border-left:1px solid #111; box-shadow:-2px 0 4px #0004; z-index:4; }
.sg-inspector-title { height:36px; }
.sg-detail-tabs { height:25px; background:#292929; border-bottom:1px solid #171717; }
.sg-detail-tabs button { height:25px; padding:2px 8px; color:#ababab; font:11px Arial,var(--font); }
.sg-detail-tabs button.active { color:#d4d4d4; background:#333; border-bottom-color:#3e8fd1; }
.sg-board { padding:8px 10px; }
.sg-node-title { gap:3px; margin-bottom:7px; padding:2px 1px 7px; border-color:#3a3a3a; }
.sg-node-title strong { color:#d0d0d0; font-size:13px; font-weight:400; }
.sg-detail-group .bh,.bh { padding:7px 2px 4px; color:#bdbdbd; border-color:#3a3a3a; font-size:11px; }
.sg-detail-field { padding:4px 1px; border:0; }
.sg-detail-field input,.sg-detail-field select,.prow input { height:20px; color:#c7c7c7; background:#3d3d3d; border:1px solid #222; border-radius:1px; font:11px Arial,var(--font); }

.sg-preview-panel {
  position:absolute; right:312px; bottom:12px; z-index:18; width:254px; height:254px; min-width:0; min-height:0;
  display:flex; flex-direction:column; overflow:hidden; border:1px solid #151515; border-radius:6px;
  background:#303030; box-shadow:0 5px 16px #000a;
}
.sg-workspace.no-inspector .sg-preview-panel { right:12px; }
.sg-panel-heading { min-height:35px; height:35px; padding:0 8px; color:#c8c8c8; background:#3d3d3d; border-bottom-color:#242424; font:12px Arial,var(--font); }
.sg-panel-heading button { width:23px; height:23px; padding:0; border:0; background:transparent; }
.sg-panel-heading button:hover { background:#4b4b4b; }
.sg-panel-heading img { width:13px; height:13px; }
.sg-material-picker { padding:3px 6px; background:#323232; }
.sg-material-picker select { height:20px; color:#c8c8c8; background:#424242; border-color:#1b1b1b; }
.sg-preview-stage { background:#303030; }

.sg-output { height:128px; background:#202020; border-color:#111; }
.sg-output-tabs { height:25px; background:#303030; border-color:#111; }
.sg-output-tabs button { height:25px; font:11px Arial,var(--font); }
.sg-status { height:22px; gap:8px; padding:0 7px; color:#bcbcbc; background:#3a3a3a; border-top:1px solid #171717; font:10px Arial,var(--font); }
.sg-zoom { height:18px; color:#ddd; background:#303030; border-color:#1c1c1c; }

@container (max-width:1000px) {
  .sg-workspace { grid-template-columns:180px minmax(0,1fr) 260px; }
  .sg-workspace.no-blackboard { grid-template-columns:minmax(0,1fr) 260px; }
  .sg-workspace.no-inspector { grid-template-columns:180px minmax(0,1fr); }
  .sg-workspace.no-blackboard.no-inspector { grid-template-columns:minmax(0,1fr); }
  .sg-preview-panel { right:272px; width:220px; height:220px; }
  .sg-workspace.no-inspector .sg-preview-panel { right:10px; }
  .sg-color-mode { display:none; }
}
@container (max-width:760px) {
  .sg-blackboard { display:none; }
  .sg-workspace,.sg-workspace.no-blackboard,.sg-workspace.no-inspector { grid-template-columns:minmax(0,1fr) 230px; }
  .sg-workspace.no-inspector,.sg-workspace.no-blackboard.no-inspector { grid-template-columns:minmax(0,1fr); }
  .sg-preview-panel { right:240px; width:190px; height:190px; }
  .sg-workspace.no-inspector .sg-preview-panel { right:8px; }
  .unity-file-actions .unity-menu-button:nth-child(2),.unity-file-actions .unity-menu-button:nth-child(3) { display:none; }
}

/* Unreal-style graph navigation and contextual action menu. */
.sg-canvas { cursor:default; touch-action:none; user-select:none; }
.sg-canvas.is-panning { cursor:grabbing; }
.sg-canvas.is-box-selecting { cursor:crosshair; }
.sg-canvas.is-routing { cursor:crosshair; }
.node { cursor:default; }
.sg-canvas.is-node-dragging .node.sel { cursor:grabbing; }

.sg-search {
  width:340px; max-width:calc(100% - 8px); height:min(400px,calc(100% - 8px)); max-height:400px; padding:0;
  overflow:hidden; color:#d8d8d8; background:#202326; border:1px solid #080a0b; border-radius:3px;
  box-shadow:0 12px 36px #000d,0 0 0 1px #596066;
}
.sg-search-heading { display:flex; flex:none; align-items:center; justify-content:space-between; height:31px; padding:0 10px; background:#303438; border-bottom:1px solid #111; }
.sg-search-heading span { font:600 12px Arial,var(--font); color:#eee; }
.sg-search-heading small { font:10px Arial,var(--font); color:#88b9dc; text-transform:uppercase; letter-spacing:.35px; }
.sg-search > input { flex:none; width:calc(100% - 12px); height:29px; margin:6px; padding:0 9px; color:#e6e6e6; background:#111416; border:1px solid #4e555a; border-radius:2px; font:11px Arial,var(--font); }
.sg-search > input:focus { outline:1px solid #3f87bd; border-color:#3f87bd; }
.sg-search .list { flex:1; min-height:0; overflow-x:hidden; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:#5f656a #1b1e20; }
.sg-search .cat { position:sticky; top:0; z-index:1; display:flex; align-items:center; justify-content:space-between; min-height:24px; padding:5px 9px; color:#aeb6bc; background:#292d30; border-top:1px solid #3b4044; border-bottom:1px solid #17191b; font:600 10px Arial,var(--font); text-transform:none; letter-spacing:.15px; }
.sg-search .cat small { color:#747d84; font-size:9px; font-weight:400; }
.sg-search button { display:grid; grid-template-columns:4px minmax(0,1fr) auto; align-items:center; gap:8px; width:100%; min-height:27px; padding:4px 9px; border:0; border-radius:0; color:#c9cdd0; background:transparent; text-align:left; font:11px Arial,var(--font); }
.sg-search button > span:nth-child(2) { overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.sg-search button small { color:#70787e; font-size:9px; }
.sg-search button:hover,.sg-search button.active { color:#fff; background:#315f83; }
.sg-search button.active small { color:#b9d2e5; }
.sg-search-node-mark { width:3px; height:16px; border-radius:1px; background:#79838a; }
.sg-search-node-mark.cat-Input,.sg-search-node-mark.cat-Screen { background:#4f91bf; }
.sg-search-node-mark.cat-Texture { background:#55a6cf; }
.sg-search-node-mark.cat-Math,.sg-search-node-mark.cat-Trigonometry { background:#62a774; }
.sg-search-node-mark.cat-Vector { background:#778bbd; }
.sg-search-node-mark.cat-Procedural { background:#ba8755; }
.sg-search-node-mark.cat-Utility { background:#9474b1; }
.sg-search-empty { padding:24px 12px; color:#7d858a; text-align:center; font-size:11px; }
.sg-search-footer { display:flex; flex:none; align-items:center; gap:12px; min-height:24px; padding:0 9px; color:#737b80; background:#181b1d; border-top:1px solid #0f1112; font:9px Arial,var(--font); }
</style>
