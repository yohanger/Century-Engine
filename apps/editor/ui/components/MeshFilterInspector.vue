<script setup>
import { computed } from 'vue'
import { store, setMeshFilter, getObject } from '../../../authoring/store.js'
import { MESH_FILTERS, meshFilterKind } from '../../../../engine/runtime/mesh/mesh-filter.js'
import Icon from './Icon.vue'

const props = defineProps({ obj: { type: Object, required: true } })
const value = computed(() => meshFilterKind(props.obj))
const disabled = computed(() => {
  if (store.locked || store.play.on || store.playPreparing || store.edit.on || props.obj.sceneInstanceOwner) return true
  for (let node = props.obj; node; node = getObject(node.parentId)) if (node.locked) return true
  return false
})
</script>

<template>
  <section class="sect" data-fold-id="mesh-filter" data-primitive-section="mesh-filter">
    <header><Icon name="mesh" :size="13" /> Mesh Filter</header>
    <div class="body">
      <div class="field">
        <label for="node-mesh-filter">Forma</label>
        <select id="node-mesh-filter" data-testid="mesh-filter" :value="value" :disabled="disabled" @change="setMeshFilter(obj.id, $event.target.value)">
          <option v-for="(filter, kind) in MESH_FILTERS" :key="kind" :value="kind">{{ filter.label }}</option>
        </select>
      </div>
      <button class="wide" type="button" :disabled="disabled" @click="setMeshFilter(obj.id, value)">Restablecer forma</button>
      <p class="hint lf-help">Cambiar o restablecer la forma reinicia su posición, rotación, escala y ediciones de malla. Puedes deshacer con Ctrl+Z.</p>
    </div>
  </section>
</template>
