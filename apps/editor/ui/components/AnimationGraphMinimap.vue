<script setup>
import { computed, ref } from 'vue'
import { graphBounds } from '../../../authoring/anim/graph-authoring.js'
import { acquirePointer } from '../../../../engine/runtime/input/pointer-capture.js'

const props = defineProps({ boxes: Array, viewport: Object, selection: Object })
const emit = defineEmits(['focus'])
const map = ref(null)
let pointer = null
let basis = null
const bounds = computed(() => {
  const box = graphBounds(props.boxes)
  if (!box) return null
  const inset = Math.max(box.width, box.height) * .08
  const zoom = Math.min(148 / (box.width + 2 * inset), 90 / (box.height + 2 * inset))
  return { x: box.x - (148 / zoom - box.width) / 2, y: box.y - (90 / zoom - box.height) / 2, zoom }
})
const drawnBounds = computed(() => basis || bounds.value)
function rect(item) {
  const { x, y, zoom } = drawnBounds.value
  return { x: (item.x - x) * zoom, y: (item.y - y) * zoom, width: item.width * zoom, height: item.height * zoom }
}
function move(event) {
  if (event.pointerId !== pointer) return
  const frame = map.value.getBoundingClientRect()
  emit('focus', { x: basis.x + (event.clientX - frame.left) * 148 / frame.width / basis.zoom,
    y: basis.y + (event.clientY - frame.top) * 90 / frame.height / basis.zoom })
}
function start(event) {
  if (event.button !== 0 || !acquirePointer(map.value, event, 'AnimationGraphMinimap')) return
  basis = bounds.value
  pointer = event.pointerId
  move(event)
}
function end(event) {
  if (event.pointerId !== pointer) return
  if (event.type === 'pointerup') move(event)
  pointer = null
  basis = null
}
</script>

<template>
  <svg v-if="bounds" ref="map" class="animation-minimap" viewBox="0 0 148 90" role="img" aria-label="Minimapa del grafo"
    @pointerdown.stop.prevent="start" @pointermove.stop="move" @pointerup.stop="end" @pointercancel.stop="end" @lostpointercapture.stop="end" @contextmenu.stop.prevent>
    <rect v-for="box in boxes" :key="box.id" v-bind="rect(box)" rx="1" class="overview-node" :class="{ selected: selection?.has(box.id), group: box.kind === 'group' }" />
    <rect v-bind="rect(viewport)" class="overview-viewport" />
  </svg>
</template>

<style scoped>
.animation-minimap { position:absolute; bottom:26px; right:10px; z-index:5; width:148px; height:90px; border:1px solid var(--hair); border-radius:5px; overflow:hidden; background:var(--g-950); cursor:crosshair; touch-action:none; }
.overview-node { fill:var(--g-700); }.overview-node.group { opacity:.4; }.overview-node.selected { fill:var(--blue-hi); }
.overview-viewport { fill:transparent; stroke:var(--text-2); stroke-width:1; }
</style>
