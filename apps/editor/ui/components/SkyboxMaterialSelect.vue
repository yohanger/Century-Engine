<script setup>
import { computed } from 'vue'
import ResourceDropSlot from './ResourceDropSlot.vue'

const props = defineProps({
  id: { type: String, required: true },
  materials: { type: Array, required: true },
  modelValue: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])
const acceptedIds = computed(() => props.materials.map(material => material.id))
</script>

<template>
  <ResourceDropSlot :kinds="['material']" :accepted-ids="acceptedIds" @assign="emit('update:modelValue', $event)">
    <select :id="id" :value="modelValue" @change="emit('update:modelValue', $event.target.value)">
      <option value="">Sin asignar</option>
      <option v-for="material in materials" :key="material.id" :value="material.id">{{ material.name }}</option>
    </select>
  </ResourceDropSlot>
</template>

<style scoped>
select { box-sizing: border-box; width: 100%; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
</style>
