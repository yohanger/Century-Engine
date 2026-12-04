<script setup>
import { computed } from 'vue'
import MaterialSection from './MaterialSection.vue'
import MaterialThumbnail from './MaterialThumbnail.vue'
import { store, renameEntry } from '../../../authoring/store.js'
const props = defineProps({ materialId: { type: String, required: true } })
const material = computed(() => store.project?.materials?.find(m => m.id === props.materialId))
const changeName = name => { if (material.value) renameEntry('material', material.value.id, name.trim() || material.value.name) }
</script>
<template>
  <div v-if="material" class="mat-editor" data-testid="material-inspector">
    <header class="mat-heading"><MaterialThumbnail :material="material" class="mat-icon" /><input aria-label="Material name" :title="`${material.folder}/${material.name}`" :value="material.name" @change="changeName($event.target.value)" /></header>
    <MaterialSection :resource-id="material.id" />
  </div>
</template>
<style scoped>
.mat-editor { display:flex; flex-direction:column; gap:5px; padding:6px 8px; min-width:0; }
.mat-heading { display:flex; align-items:center; gap:6px; min-width:0; }
.mat-heading .mat-icon { width:24px; height:24px; object-fit:contain; flex:none; }
.mat-heading input { min-width:0; width:100%; font-weight:600; }
</style>
