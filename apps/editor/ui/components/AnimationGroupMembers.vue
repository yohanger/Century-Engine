<script setup>
import { computed } from 'vue'
import { selectedGraphBoxes } from '../../../authoring/anim/graph-authoring.js'

const props = defineProps({ group: Object, boxes: Array, choices: Array, writable: Boolean })
const emit = defineEmits(['change'])
const members = computed(() => new Set(props.group.members || selectedGraphBoxes(props.boxes, [props.group.id]).map(item => item.id)))
function toggle(id) {
  const next = new Set(members.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  emit('change', props.choices.map(item => item.id).filter(key => next.has(key)))
}
</script>

<template>
  <details class="group-members" open>
    <summary>Miembros de {{ group.title }}</summary>
    <label v-for="item in choices" :key="item.id">
      <input type="checkbox" :checked="members.has(item.id)" :disabled="!writable" @change="toggle(item.id)">
      <span>{{ item.name }}</span>
    </label>
  </details>
</template>

<style scoped>
.group-members { display:grid; gap:4px; min-width:0; }
.group-members summary { cursor:pointer; margin-bottom:4px; }
.group-members label { display:flex; align-items:center; gap:6px; overflow-wrap:anywhere; }
</style>
