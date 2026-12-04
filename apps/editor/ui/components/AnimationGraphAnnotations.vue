<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { acquirePointer } from '../../../../engine/runtime/input/pointer-capture.js'
const props = defineProps({ items: Array, zoom: Number, writable: Boolean, selectedIds: Object })
const emit = defineEmits(['patch', 'remove', 'select', 'context'])
const gesture = ref(null)
const display = item => gesture.value?.id === item.id ? gesture.value : item
function start(event, item, resize = false) {
  if (event.button !== 0 || event.altKey || event.target.closest('input,button:not(.resize)')) return
  if (!resize) { emit('select', event, item.id); return }
  if (!props.writable) return
  event.preventDefault()
  event.stopPropagation()
  if (!acquirePointer(event.currentTarget, event, 'AnimationGraphAnnotation')) return
  gesture.value = { ...item, owner: event.currentTarget, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, original: item }
}
function move(event) {
  const active = gesture.value
  if (active?.pointer !== event.pointerId) return
  const dx = Math.round((event.clientX - active.startX) / props.zoom)
  const dy = Math.round((event.clientY - active.startY) / props.zoom)
  active.width = Math.min(2400, Math.max(150, active.original.width + dx))
  active.height = Math.min(1600, Math.max(76, active.original.height + dy))
}
function end(event) {
  const active = gesture.value
  if (active?.pointer !== event.pointerId) return
  if (event.type === 'pointerup') move(event)
  gesture.value = null
  if (event.type !== 'pointerup') return
  const initial = active.original
  if (active.width !== initial.width || active.height !== initial.height) {
    emit('patch', active.id, { width: active.width, height: active.height })
  }
}
function cancel() {
  const active = gesture.value; gesture.value = null
  if (active?.owner.hasPointerCapture(active.pointer)) active.owner.releasePointerCapture(active.pointer)
}
const ownerWindow = ref(null)
function mountHeader(el) { if (!ownerWindow.value && el) { ownerWindow.value = el.ownerDocument.defaultView; ownerWindow.value.addEventListener('blur', cancel) } }
onBeforeUnmount(() => { cancel(); ownerWindow.value?.removeEventListener('blur', cancel) })
</script>
<template>
  <article v-for="item in items" :key="item.id" class="graph-annotation" :class="[item.kind, { chosen: selectedIds?.has(item.id) }]"
    :style="{ '--annotation': item.color, left: display(item).x + 'px', top: display(item).y + 'px',
      width: display(item).width + 'px', height: display(item).height + 'px' }">
    <header :ref="mountHeader" @contextmenu.stop.prevent="$emit('context', $event, item.id)" @pointerdown="start($event, item)" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
      <span aria-hidden="true">{{ item.kind === 'group' ? '▦' : '≡' }}</span>
      <input :aria-label="item.kind === 'group' ? 'Nombre del grupo' : 'Título del comentario'" :value="item.title"
        :readonly="!writable" maxlength="80" @change="$emit('patch', item.id, { title: $event.target.value })">
      <input v-if="writable" type="color" aria-label="Color de anotación" :value="item.color"
        @change="$emit('patch', item.id, { color: $event.target.value })">
      <button v-if="writable" type="button" aria-label="Quitar anotación" @click="$emit('remove', item.id)">×</button>
    </header>
    <textarea v-if="item.kind === 'comment'" aria-label="Comentario" placeholder="Escribe un comentario…"
      maxlength="3000" :value="item.text" :readonly="!writable" @change="$emit('patch', item.id, { text: $event.target.value })"></textarea>
    <button v-if="writable" type="button" class="resize" aria-label="Redimensionar anotación"
      @pointerdown="start($event, item, true)" @pointermove="move" @pointerup="end" @pointercancel="end" @lostpointercapture="end">◢</button>
  </article>
</template>
<style scoped>
.graph-annotation { position:absolute; display:flex; flex-direction:column; border-radius:6px; border:1px solid var(--annotation); color:var(--text-1); }
.graph-annotation.chosen { outline:2px solid var(--blue-hi); }
.graph-annotation.group { pointer-events:none; border-style:dashed; background:color-mix(in srgb, var(--annotation) 9%, transparent); }
.graph-annotation.comment { z-index:3; background:color-mix(in srgb, var(--annotation) 13%, var(--g-900)); }
.graph-annotation header { display:flex; gap:4px; align-items:center; height:30px; padding:0 5px; background:color-mix(in srgb, var(--annotation) 24%, var(--g-850)); pointer-events:auto; cursor:move; }
.graph-annotation header input:first-of-type { flex:1; min-width:0; background:transparent; border:0; font-weight:600; }
.graph-annotation header input[type=color] { width:24px; height:22px; padding:1px; }
.graph-annotation header button,.resize { padding:0 4px; }
.graph-annotation textarea { flex:1; width:100%; min-height:0; resize:none; padding:8px 9px 13px; background:transparent; border:0; color:inherit; }
.resize { position:absolute; bottom:0; right:0; pointer-events:auto; background:transparent; border:0; cursor:nwse-resize; color:var(--annotation); }
</style>
