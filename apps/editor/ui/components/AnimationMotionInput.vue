<!-- @author: ArielByx
Fecha: 03/12/2026
Descripcion del archivo: Autoría de fuentes de movimiento de parámetros y entradas de animación. -->
<script setup>
import { computed } from 'vue'
import { MOTION_SOURCES, motionBindingCompatible, normalizeMotionBinding } from '../../../../engine/runtime/events/graphic-motion.js'
const props = defineProps({ target: Object, source: String, binding: Object, automatic: Boolean, disabled: Boolean })
const emit = defineEmits(['change'])
const options = computed(() => Object.entries(MOTION_SOURCES).flatMap(([source, info]) => ['', 'x', 'y', 'z'].filter(component => motionBindingCompatible({ source, component, kind: props.target.kind }, props.target)).map(component => ({ value: source + ':' + component, label: info.label + (component ? ' · ' + component.toUpperCase() : '') }))))
const choice = computed(() => props.binding ? props.binding.source + ':' + (props.binding.component || '') : props.source ? props.source + ':' : props.automatic && props.source === undefined ? '__auto' : '')
function choose(value) {
  if (!value || value === '__auto') { emit('change', { motionBinding: undefined, motionSource: value === '__auto' ? undefined : '' }); return }
  const [source, component] = value.split(':')
  emit('change', { motionSource: '', motionBinding: { source, component, scale: 1, min: null, max: null } })
}
function change(key, value) {
  const b = { ...props.binding, [key]: value, kind: props.target.kind }
  const valid = normalizeMotionBinding(b, props.target)
  if (valid) emit('change', { motionSource: '', motionBinding: { source: valid.source, component: valid.component, scale: valid.scale, min: valid.min, max: valid.max } })
}
</script>
<template>
  <div v-if="options.length" class="motion-input">
    <label>Entrada de movimiento <select :value="choice" :disabled="disabled" @change="choose($event.target.value)">
      <option v-if="automatic" value="__auto">Automática por nombre</option><option value="">Manual</option>
      <option v-for="item in options" :key="item.value" :value="item.value">{{ item.label }}</option>
    </select></label>
    <template v-if="binding && target.kind === 'parameter' && target.type !== 'bool'">
      <label>Escala <input type="number" step="0.01" :disabled="disabled" :value="binding.scale ?? 1" @change="change('scale', $event.target.valueAsNumber)"></label>
      <label>Mín. <input type="number" step="0.01" placeholder="Sin límite" :disabled="disabled" :value="binding.min ?? ''" @change="change('min', $event.target.value === '' ? null : $event.target.valueAsNumber)"></label>
      <label>Máx. <input type="number" step="0.01" placeholder="Sin límite" :disabled="disabled" :value="binding.max ?? ''" @change="change('max', $event.target.value === '' ? null : $event.target.valueAsNumber)"></label>
    </template>
  </div>
</template>
<style scoped>
.motion-input,.motion-input label { display:grid; gap:4px; min-width:0; }
.motion-input select,.motion-input input { min-width:0; width:100%; }
</style>
