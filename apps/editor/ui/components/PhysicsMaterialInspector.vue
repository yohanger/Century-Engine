<!--
@author: ArielByx
Fecha: 01/12/2026
Descripcion del archivo: Inspector contextual de las propiedades de contacto de un Physics Material.
-->
<script setup>
import { computed } from 'vue'
import { store, updatePhysicsMaterial, commit } from '../../../authoring/store.js'
import NumberField from './NumberField.vue'
import Icon from './Icon.vue'
const props = defineProps({ resourceId: { type: String, required: true } })
const material = computed(() => store.project?.physicsMaterials?.find(m => m.id === props.resourceId))
const locked = computed(() => store.locked || store.play?.on)
function edit(key, value) { updatePhysicsMaterial(props.resourceId, { [key]: value }, false) }
function finish() { if (!locked.value) commit('Editar Physics Material') }
</script>
<template>
  <div v-if="material" class="insp" data-testid="physics-material-inspector">
    <section class="sect" data-fold-id="physics-material">
      <header><Icon name="sphere" :size="14" /> {{ material.name }}</header>
      <div class="body">
        <div class="field"><label>Friction</label><NumberField :model-value="material.friction" :disabled="locked" :min="0" :max="1" :step="0.05" @update:model-value="edit('friction', $event)" @commit="finish" /></div>
        <div class="field"><label>Restitution</label><NumberField :model-value="material.restitution" :disabled="locked" :min="0" :max="1" :step="0.05" @update:model-value="edit('restitution', $event)" @commit="finish" /></div>
      </div>
    </section>
  </div>
</template>
