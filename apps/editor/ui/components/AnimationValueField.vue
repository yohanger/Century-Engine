<script setup>
defineProps({ type: { type: String, default: 'number' }, value: [Number, Boolean, String, Array], label: String, disabled: Boolean, nodes: { type: Array, default: () => [] } })
const emit = defineEmits(['change'])
function vector(event, value, axis) {
  if (!Number.isFinite(event.target.valueAsNumber)) { event.target.value = value[axis]; return }
  const next = [...value]
  next[axis] = event.target.valueAsNumber
  emit('change', next)
}
function numeric(event, value) {
  if (!Number.isFinite(event.target.valueAsNumber)) { event.target.value = value; return }
  emit('change', event.target.valueAsNumber)
}
</script>
<template>
  <input v-if="type === 'bool' || type === 'trigger'" type="checkbox" :aria-label="label" :disabled="disabled" :checked="value" @change="$emit('change', $event.target.checked)">
  <input v-else-if="type === 'string'" type="text" :aria-label="label" :disabled="disabled" :value="value" maxlength="500" @change="$emit('change', $event.target.value)">
  <select v-else-if="type === 'node'" :aria-label="label" :disabled="disabled" :value="value" @change="$emit('change', $event.target.value)">
    <option value="">Sin nodo</option>
    <option v-if="value && !nodes.some(node => node.id === value)" :value="value">{{ value }}</option>
    <option v-for="node in nodes" :key="node.id" :value="node.id">{{ node.name }}</option>
  </select>
  <span v-else-if="Array.isArray(value)" class="vector-fields">
    <span v-for="(component, axis) in value" :key="axis" class="vector-axis" :data-axis="['x','y','z'][axis]"><small>{{ ['X','Y','Z'][axis] }}</small><input type="number" step="any" :disabled="disabled" :aria-label="label + ' ' + ['X', 'Y', 'Z'][axis]" :value="component" @change="vector($event, value, axis)"></span>
  </span>
  <input v-else type="number" :step="type === 'integer' ? 1 : 'any'" :aria-label="label" :disabled="disabled" :value="value"
    @change="numeric($event, value)">
</template>
<style scoped>
.vector-fields { display:flex; gap:4px; min-width:0; }
.vector-axis { flex:1; min-width:0; display:grid; gap:2px; }.vector-axis small {font-size:10px;}.vector-axis[data-axis=x] small{color:#d18c8c}.vector-axis[data-axis=y] small{color:#8bbd91}.vector-axis[data-axis=z] small{color:#89a9d5}
input:not([type=checkbox]),select,.vector-fields input { min-width:0; width:100%; }
input[type=checkbox] { justify-self:start; }
</style>
