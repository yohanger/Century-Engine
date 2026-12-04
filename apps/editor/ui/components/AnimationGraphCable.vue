<!-- @author: ArielByx
Fecha: 03/12/2026
Descripcion del archivo: Superficie interactiva y manipuladores de un cable de animación. -->
<script setup>
import { computed, ref, onBeforeUnmount, onMounted } from 'vue'
import { acquirePointer } from '../../../../engine/runtime/input/pointer-capture.js'
import { graphCableGeometry, moveCableBody, moveCableSegment } from '../../../authoring/anim/graph-geometry.js'
const props = defineProps({ start: Object, end: Object, cableStyle: Object, active: Boolean, direction: { type: Number, default: 1 }, selected: Boolean, writable: Boolean, zoom: Number, marker: String, label: String, hitClass: String, lineClass: String })
const emit = defineEmits(['select', 'context', 'reconnect', 'route'])
const gesture = ref(null), root = ref(null)
const geometry = computed(() => graphCableGeometry(props.start, props.end, { ...props.cableStyle, ...(gesture.value ? { points: gesture.value.points } : {}) }, props.direction))
function begin(event, kind, data) {
  if (!props.writable || event.button !== 0 || event.altKey) return
  event.preventDefault(); event.stopPropagation()
  root.value.focus({ preventScroll: true })
  if (!acquirePointer(root.value, event, 'AnimationGraphCable')) return
  const original = geometry.value
  gesture.value = { kind, data, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, zoom: props.zoom, original, points: original.points }
}
function beginPath(event) {
  emit('select')
  begin(event, 'path')
}
function move(event) {
  const g = gesture.value
  if (g?.pointer !== event.pointerId) return
  const dx = Math.round((event.clientX - g.startX) / g.zoom), dy = Math.round((event.clientY - g.startY) / g.zoom)
  if (g.kind === 'segment') g.points = moveCableSegment(g.original, g.data.index, g.data.axis, g.data.axis === 'x' ? dx : dy)
  else if (g.kind === 'path') g.points = Math.hypot(event.clientX - g.startX, event.clientY - g.startY) < 4
    ? g.original.points : moveCableBody(g.original, dx, dy)
  else g.points = g.original.points.map((point, i) => i === g.data ? { x: point.x + dx, y: point.y + dy } : point)
}
function end(event) {
  const g = gesture.value
  if (g?.pointer !== event.pointerId) return
  if (event.type === 'lostpointercapture') return
  if (event.type === 'pointerup') move(event)
  gesture.value = null
  if (event.type === 'pointerup' && JSON.stringify(g.points) !== JSON.stringify(g.original.points)) emit('route', g.points)
}
function removePoint(index) { if (props.writable) emit('route', geometry.value.points.filter((_, i) => i !== index)) }
function cancel(event) { if (event?.type === 'keydown' && event.key !== 'Escape') return; if (gesture.value) { event?.preventDefault(); event?.stopPropagation(); const pointer = gesture.value.pointer; gesture.value = null; if (root.value?.hasPointerCapture(pointer)) root.value.releasePointerCapture(pointer) } }
let ownerWindow
onMounted(() => {
  ownerWindow = root.value?.ownerDocument.defaultView
  ownerWindow?.addEventListener('blur', cancel)
  ownerWindow?.addEventListener('pointerup', end, true)
})
onBeforeUnmount(() => {
  cancel()
  ownerWindow?.removeEventListener('blur', cancel)
  ownerWindow?.removeEventListener('pointerup', end, true)
})
</script>
<template>
  <g ref="root" tabindex="0" class="animation-cable" :class="{ 'is-selected': selected, 'is-active': active }" :style="{ '--edge-color': cableStyle?.color, '--wire-color': cableStyle?.color }" @keydown="cancel" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
    <path :d="geometry.path" :class="[lineClass, { chosen: selected, selected }]" class="animation-cable-line"
      :marker-start="cableStyle?.head === 'both' ? marker : null" :marker-end="cableStyle?.head === 'none' ? null : marker" />
    <path :d="geometry.path" :class="hitClass" class="animation-cable-hit" @pointerdown.left.stop.prevent="beginPath" @click.stop="$emit('select')" @contextmenu.stop.prevent="$emit('context', $event, geometry)" />
    <text v-if="cableStyle?.label || label" class="transition-label animation-cable-label" :x="geometry.center.x" :y="geometry.center.y - 5" @pointerdown.left.stop.prevent="beginPath" @contextmenu.stop.prevent="$emit('context', $event, geometry)">{{ cableStyle?.label || label }}</text>
    <g v-if="selected && writable" class="animation-cable-handles">
      <circle v-for="[key, pt] in [['from', geometry.start], ['to', geometry.end]]" :key="key" :cx="pt.x" :cy="pt.y" :r="5 / zoom" class="cable-end-handle" :data-endpoint="key" @pointerdown.left.stop.prevent="$emit('reconnect', $event, key)"><title>{{ key === 'from' ? 'Reconectar origen' : 'Reconectar destino' }}</title></circle>
      <rect v-for="seg in geometry.segments" :key="'s'+seg.index" :x="seg.x - 4 / zoom" :y="seg.y - 4 / zoom" :width="8 / zoom" :height="8 / zoom" class="cable-segment-handle" :style="{ cursor: seg.axis === 'x' ? 'ew-resize' : 'ns-resize' }" tabindex="0" @pointerdown="begin($event, 'segment', seg)"><title>Mover segmento</title></rect>
      <circle v-for="(pt, i) in geometry.points" :key="'p'+i" :cx="pt.x" :cy="pt.y" :r="4.5 / zoom" class="cable-point-handle" tabindex="0" @pointerdown="begin($event, 'point', i)" @dblclick.stop="removePoint(i)" @contextmenu.prevent.stop="removePoint(i)"><title>Mover punto · doble clic para quitar</title></circle>
    </g>
  </g>
</template>
