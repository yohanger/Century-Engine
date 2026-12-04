import { computed, reactive, ref, shallowRef, watch, onBeforeUnmount } from 'vue'
import { acquirePointer } from '../../../engine/runtime/input/pointer-capture.js'
import { graphCableGeometry, fitGraphCamera } from './graph-geometry.js'
import { graphRect, intersectsGraphRect, graphSelectionMode, selectGraphIds, selectedGraphBoxes, translatedGraphPositions, graphWheelAllowed } from './graph-authoring.js'

export function useGraphCanvas(viewport, { x = 42, y = 44 } = {}) {
  const camera = reactive({ x, y, zoom: 1 })
  const size = reactive({ width: 1, height: 1 })
  let observer, detachViewport, frameSource = null, framePadding = 64, deferredFrame = false
  const activePointers = new Set()
  function flushFrame() {
    if (activePointers.size || !deferredFrame) return
    deferredFrame = false
    if (frameSource) fit(frameSource(), framePadding)
  }
  function forgetFrame() { frameSource = null; deferredFrame = false }
  function disconnectViewport() { observer?.disconnect(); detachViewport?.(); activePointers.clear(); deferredFrame = false }
  watch(viewport, el => {
    disconnectViewport()
    if (!el) return
    const win = el.ownerDocument.defaultView
    const measure = () => {
      const width = el.clientWidth, height = el.clientHeight
      if (!width || !height || (width === size.width && height === size.height)) return
      size.width = width; size.height = height
      if (frameSource) { deferredFrame = true; flushFrame() }
    }
    const down = event => activePointers.add(event.pointerId)
    let frameRequest = null
    const scheduleFrame = () => {
      if (frameRequest !== null) return
      frameRequest = win.requestAnimationFrame(() => { frameRequest = null; flushFrame() })
    }
    const up = event => { activePointers.delete(event.pointerId); scheduleFrame() }
    const blur = () => { activePointers.clear(); scheduleFrame() }
    el.addEventListener('pointerdown', down, true)
    win.addEventListener('pointerup', up, true); win.addEventListener('pointercancel', up, true); win.addEventListener('blur', blur)
    detachViewport = () => { el.removeEventListener('pointerdown', down, true); win.removeEventListener('pointerup', up, true); win.removeEventListener('pointercancel', up, true); win.removeEventListener('blur', blur); if (frameRequest !== null) win.cancelAnimationFrame(frameRequest) }
    measure()
    if (win.ResizeObserver) { observer = new win.ResizeObserver(measure); observer.observe(el) }
  }, { flush: 'post' })
  onBeforeUnmount(() => { forgetFrame(); disconnectViewport() })
  const svgFrame = computed(() => {
    const left = -camera.x / camera.zoom, top = -camera.y / camera.zoom
    const width = Math.max(1, size.width / camera.zoom), height = Math.max(1, size.height / camera.zoom)
    return { width, height, viewBox: `${left} ${top} ${width} ${height}`, style: { left: left + 'px', top: top + 'px' } }
  })
  const panning = ref(false)
  let drag = null
  const transform = computed(() => 'translate(' + camera.x + 'px, ' + camera.y + 'px) scale(' + camera.zoom + ')')
  const grid = computed(() => ({
    '--graph-grid': 20 * camera.zoom + 'px',
    '--graph-x': camera.x + 'px',
    '--graph-y': camera.y + 'px',
  }))
  function point(event) {
    const bounds = viewport.value.getBoundingClientRect()
    return {
      x: (event.clientX - bounds.left - camera.x) / camera.zoom,
      y: (event.clientY - bounds.top - camera.y) / camera.zoom,
    }
  }
  function zoomAt(event) {
    if (activePointers.size || !graphWheelAllowed(event, viewport.value)) return
    event.preventDefault()
    forgetFrame()
    const bounds = viewport.value.getBoundingClientRect()
    const x = event.clientX - bounds.left
    const y = event.clientY - bounds.top
    const zoom = Math.max(.18, Math.min(2.5, camera.zoom * Math.exp(-event.deltaY * .0015)))
    const ratio = zoom / camera.zoom
    camera.x = x - (x - camera.x) * ratio
    camera.y = y - (y - camera.y) * ratio
    camera.zoom = zoom
  }
  function beginPan(event) {
    if (event.button !== 1 && !(event.button === 0 && event.altKey)) return false
    event.preventDefault()
    viewport.value.focus({ preventScroll: true })
    if (!acquirePointer(viewport.value, event, 'AnimationGraphPan')) return false
    forgetFrame()
    drag = { pointer: event.pointerId, x: event.clientX - camera.x, y: event.clientY - camera.y }
    panning.value = true
    return true
  }
  function movePan(event) {
    if (drag?.pointer !== event.pointerId) return
    camera.x = event.clientX - drag.x
    camera.y = event.clientY - drag.y
  }
  function endPan(event) {
    if (drag?.pointer !== event.pointerId) return
    drag = null
    panning.value = false
  }
  function cancelPan() {
    const active = drag
    drag = null
    panning.value = false
    const el = viewport.value
    if (active && el?.hasPointerCapture(active.pointer)) el.releasePointerCapture(active.pointer)
  }
  function fit(boxes, padding = 64) {
    const el = viewport.value
    if (!el?.clientWidth || !el.clientHeight) return
    if (!boxes.length) { Object.assign(camera, { x, y, zoom: 1 }); return }
    const fitted = fitGraphCamera(boxes, el.clientWidth, el.clientHeight, padding)
    if (fitted) Object.assign(camera, fitted)
  }
  function frame(boxes, padding = 64) {
    const source = typeof boxes === 'function' ? boxes : () => boxes
    frameSource = source; framePadding = padding
    if (activePointers.size) deferredFrame = true
    else fit(source(), padding)
  }
  function restoreCamera(snapshot) { forgetFrame(); Object.assign(camera, snapshot) }
  const visibleBounds = computed(() => ({ x: -camera.x / camera.zoom, y: -camera.y / camera.zoom,
    width: size.width / camera.zoom, height: size.height / camera.zoom }))
  function focusAt(at) {
    forgetFrame()
    camera.x = size.width / 2 - at.x * camera.zoom
    camera.y = size.height / 2 - at.y * camera.zoom
  }
  return { camera, transform, grid, svgFrame, panning, point, zoomAt, beginPan, movePan, endPan, cancelPan, frame, restoreCamera, visibleBounds, focusAt }
}

export function graphCablePath(x1, y1, x2, y2, type = 'curve', direction = 1) {
  return graphCableGeometry({ x: x1, y: y1 }, { x: x2, y: y2 }, { type }, direction).path
}

export function graphMenuPosition(viewport, point, at) {
  const bounds = viewport.getBoundingClientRect()
  const pos = at || { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 }
  const x = pos.clientX ?? pos.x, y = pos.clientY ?? pos.y
  return { at: point({ clientX: x, clientY: y }), left: Math.max(0, Math.min(x - bounds.left, bounds.width - 260)), top: Math.max(0, Math.min(y - bounds.top, bounds.height - 320)) }
}

export function useGraphSelection(viewport, point, boxes, onSelect, onCommit) {
  const ids = shallowRef(new Set()), positions = shallowRef(new Map()), rectangle = ref(null)
  let gesture = null
  function update(next) { ids.value = next; if (gesture?.kind !== 'box') onSelect(next) }
  function clear() { update(new Set()) }
  function select(id, event = null, preserve = false) {
    const mode = event ? graphSelectionMode(event) : 'replace'
    if (mode === 'replace' && preserve && ids.value.has(id)) { onSelect(ids.value); return }
    update(selectGraphIds(ids.value, [id], mode))
  }
  function selectAll() { update(new Set(boxes().map(box => box.id))) }
  function begin(event, data) {
    if (event.button !== 0 || event.altKey || gesture) return false
    event.preventDefault()
    event.stopPropagation()
    viewport.value.focus({ preventScroll: true })
    const owner = data.kind === 'move' ? event.currentTarget : viewport.value
    if (!acquirePointer(owner, event, 'AnimationGraphSelection')) return false
    gesture = { ...data, owner, pointer: event.pointerId, start: point(event) }
    return true
  }
  function beginBox(event) {
    const mode = graphSelectionMode(event), base = new Set(ids.value)
    if (!begin(event, { kind: 'box', mode, base })) return
    rectangle.value = graphRect(gesture.start, gesture.start)
    if (mode === 'replace') clear()
  }
  function beginMove(event, id, writable) {
    if (event.button !== 0 || event.altKey) return
    select(id, event, true)
    if (!writable || !ids.value.has(id)) return
    const members = selectedGraphBoxes(boxes(), ids.value)
    if (begin(event, { kind: 'move', members })) positions.value = translatedGraphPositions(members, 0, 0)
  }
  function move(event) {
    if (gesture?.pointer !== event.pointerId) return
    const at = point(event)
    if (gesture.kind === 'box') {
      rectangle.value = graphRect(gesture.start, at)
      const hits = boxes().filter(box => intersectsGraphRect(box.kind === 'group' ? { ...box, height: 30 } : box, rectangle.value)).map(box => box.id)
      update(selectGraphIds(gesture.base, hits, gesture.mode))
    } else positions.value = translatedGraphPositions(gesture.members, at.x - gesture.start.x, at.y - gesture.start.y)
  }
  function end(event, commit = event?.type === 'pointerup') {
    if (!gesture || (event && gesture.pointer !== event.pointerId)) return
    if (event?.type === 'lostpointercapture') return
    if (commit && event) move(event)
    const active = gesture, next = positions.value
    gesture = null
    positions.value = new Map(); rectangle.value = null
    if (active.kind === 'box') { if (!commit) update(active.base); else onSelect(ids.value) }
    if (commit && active.kind === 'move' && active.members.some(box => next.get(box.id)?.x !== box.x || next.get(box.id)?.y !== box.y)) onCommit(next)
    const el = active.owner
    if (el?.hasPointerCapture(active.pointer)) el.releasePointerCapture(active.pointer)
  }
  return { ids, positions, rectangle, select, selectAll, clear, update, beginBox, beginMove, move, end, cancel: () => end(null, false) }
}
