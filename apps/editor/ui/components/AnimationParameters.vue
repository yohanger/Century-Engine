<script setup>
import { computed, nextTick, ref } from 'vue'
import { BLEND_PARAMETER_TYPES, blendParameterDefault, graphParameterValue } from '../../../../engine/runtime/anim/blend-tree.js'
import AnimationMotionInput from './AnimationMotionInput.vue'
import AnimationValueField from './AnimationValueField.vue'

const props = defineProps({
  parameters: Array, values: Object, nodes: Array, writable: Boolean, valueWritable: Boolean, instanceWritable: Boolean, preview: Boolean,
})
const emit = defineEmits(['create', 'edit', 'remove', 'value'])
const dialog = ref(null), nameField = ref(null), error = ref('')
const search = ref('')
const draft = ref({ name: '', type: 'number', default: 0 })
const groups = computed(() => Object.entries(BLEND_PARAMETER_TYPES).map(([type, label]) => ({
  type, label, items: props.parameters.filter(item => (item.type || 'number') === type && `${item.name} ${type} ${label}`.toLowerCase().includes(search.value.trim().toLowerCase())),
})).filter(group => group.items.length))
function create() {
  draft.value = { name: '', type: 'number', default: 0 }
  error.value = ''
  dialog.value.showModal()
  nextTick(() => nameField.value?.focus())
}
defineExpose({ create })
function submit() {
  if (dialog.value.contains(document.activeElement)) document.activeElement.blur()
  const name = draft.value.name.trim()
  if (!name || name.includes('/')) { error.value = 'Escribe un nombre sin barras.'; return }
  if (props.parameters.some(item => item.name.toLowerCase() === name.toLowerCase())) {
    error.value = 'Ya existe un parámetro con ese nombre.'
    return
  }
  emit('create', { ...draft.value, name })
  dialog.value.close()
}
function rename(item, event) {
  const name = event.target.value.trim()
  if (name && !name.includes('/') && !props.parameters.some(p => p.id !== item.id && p.name.toLowerCase() === name.toLowerCase())) {
    emit('edit', item.id, { name })
  }
  const input = event.target
  nextTick(() => { input.value = props.parameters.find(p => p.id === item.id)?.name ?? item.name })
}
</script>
<template>
  <div class="animation-parameters">
    <header><strong>Parámetros</strong><button type="button" :disabled="!writable || parameters.length >= 64" @click="create">Crear variable</button></header>
    <input v-model="search" type="search" aria-label="Buscar parámetro" placeholder="Buscar parámetro…">
    <div class="parameter-list">
      <p v-if="!groups.length" class="empty">{{ parameters.length ? 'Sin resultados' : 'Sin variables' }}</p>
      <details v-for="group in groups" :key="group.type" open>
        <summary>{{ group.label }} <small>{{ group.items.length }}</small></summary>
        <section v-for="item in group.items" :key="item.id" class="parameter">
          <div class="parameter-name">
            <input :value="item.name" maxlength="80" :readonly="!writable" aria-label="Nombre del parámetro" @change="rename(item, $event)">
            <button type="button" :disabled="!writable" :aria-label="'Quitar ' + item.name" @click="$emit('remove', item.id)">×</button>
          </div>
          <label v-if="group.type !== 'trigger'">Valor por defecto
            <AnimationValueField :type="group.type" :value="item.default" :nodes="nodes" label="Valor por defecto" :disabled="!writable"
              @change="$emit('edit', item.id, { default: $event })" />
          </label>
          <AnimationMotionInput :target="{ id:item.id, type:group.type, kind:'parameter' }" :source="item.motionSource" :binding="item.motionBinding" automatic :disabled="!writable" @change="$emit('edit', item.id, $event)" />
          <label v-if="valueWritable && group.type !== 'trigger'">{{ instanceWritable ? 'Instancia' : 'Vista previa' }}
            <AnimationValueField :type="group.type" :value="graphParameterValue({ ...item, type: group.type, min: -100000, max: 100000 }, values)"
              :nodes="nodes" :label="'Valor de ' + item.name" @change="$emit('value', item.id, $event)" />
          </label>
          <template v-if="group.type === 'trigger' && preview">
            <button type="button" @click="$emit('value', item.id, true)">Activar Trigger</button>
            <button type="button" @click="$emit('value', item.id, false)">Restablecer Trigger</button>
          </template>
        </section>
      </details>
    </div>
    <dialog ref="dialog" class="variable-modal" aria-labelledby="animation-variable-title" @keydown.esc.stop>
      <form @submit.prevent="submit">
        <h3 id="animation-variable-title">Crear variable</h3>
        <label>Nombre de variable <input ref="nameField" v-model="draft.name" maxlength="80" required></label>
        <label>Tipo
          <select v-model="draft.type" @change="draft.default = blendParameterDefault(draft.type)">
            <option v-for="(label, type) in BLEND_PARAMETER_TYPES" :key="type" :value="type">{{ label }}</option>
          </select>
        </label>
        <label v-if="draft.type !== 'trigger'">Valor por defecto
          <AnimationValueField :type="draft.type" :value="draft.default" :nodes="nodes" label="Valor por defecto"
            @change="draft.default = $event" />
        </label>
        <p v-if="error" role="alert">{{ error }}</p>
        <footer><button type="button" @click="dialog.close()">Cancelar</button><button type="submit">Crear</button></footer>
      </form>
    </dialog>
  </div>
</template>
<style scoped>
.animation-parameters { display:flex; min-height:0; flex-direction:column; gap:8px; width:100%; min-width:0; }
.animation-parameters header,.parameter-name,.variable-modal footer { display:flex; align-items:center; justify-content:space-between; gap:6px; }
.parameter-list { overflow:auto; min-height:0; flex:1; }
.parameter-list details { border:1px solid var(--hair); border-radius:4px; margin-bottom:5px; }
.parameter-list summary { padding:5px 7px; cursor:pointer; }
.parameter-list small,.empty { color:var(--text-3); }
.parameter { display:grid; gap:7px; padding:7px; border-top:1px solid var(--hair); }
.parameter label,.variable-modal label { display:grid; gap:4px; min-width:0; }
.parameter-name input { flex:1; width:0; min-width:0; }
.variable-modal { width:min(355px, calc(100vw - 28px)); padding:0; color:var(--text-1); background:var(--g-900); border:1px solid var(--hair); border-radius:8px; }
.variable-modal::backdrop { background:#090d16a0; }
.variable-modal form { display:grid; gap:13px; padding:16px; }
.variable-modal h3,.variable-modal p { margin:0; }
.variable-modal footer { justify-content:flex-end; margin-top:4px; }
</style>
