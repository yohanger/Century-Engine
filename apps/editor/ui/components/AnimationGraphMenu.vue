<!-- @author: ArielByx
Fecha: 03/12/2026
Descripcion del archivo: Menú contextual buscable de autoría para grafos de animación. -->
<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
const props = defineProps({ items: { type: Array, required: true }, title: String, left: Number, top: Number })
const emit = defineEmits(['choose', 'close'])
const search = ref(''), focusIndex = ref(0), field = ref(null), list = ref(null)
const filtered = computed(() => props.items.filter(item => `${item.label} ${item.key} ${item.group || ''}`.toLowerCase().includes(search.value.trim().toLowerCase())))
watch(filtered, () => { focusIndex.value = 0 })
onMounted(() => nextTick(() => field.value?.focus()))
function choose(item) { if (item && !item.disabled) emit('choose', item.key) }
function keydown(event) {
  if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); emit('close'); return }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault(); event.stopPropagation()
    const dir = event.key === 'ArrowDown' ? 1 : -1
    if (filtered.value.length) focusIndex.value = (focusIndex.value + dir + filtered.value.length) % filtered.value.length
    nextTick(() => list.value?.querySelector('[data-current=true]')?.scrollIntoView({ block: 'nearest' }))
  } else if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); choose(filtered.value[focusIndex.value]) }
}
</script>
<template>
  <div class="blend-add-menu animation-context-menu" :style="{ left: left + 'px', top: top + 'px' }" data-graph-wheel="native" @wheel.stop @pointerdown.stop @contextmenu.prevent.stop @keydown="keydown">
    <header><strong>{{ title || 'Crear nodo' }}</strong><button type="button" aria-label="Cerrar menú" @click="$emit('close')">×</button></header>
    <input ref="field" v-model="search" type="search" aria-label="Buscar nodo de mezcla" placeholder="Buscar…" autocomplete="off">
    <div ref="list" class="animation-context-results">
      <template v-for="(item, i) in filtered" :key="item.key">
        <small v-if="item.group && (i === 0 || filtered[i-1].group !== item.group)">{{ item.group }}</small>
        <button type="button" :disabled="item.disabled" :data-current="focusIndex === i" @pointerenter="focusIndex = i" @click="choose(item)">{{ item.label }}</button>
      </template>
      <small v-if="!filtered.length">Sin resultados compatibles</small>
    </div>
    <footer>↑ ↓ Navegar · Enter Confirmar · Esc Cerrar</footer>
  </div>
</template>
