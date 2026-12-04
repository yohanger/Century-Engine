<script setup>
// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Deslizador acotado con edición numérica precisa y confirmación de gesto.
import { computed } from 'vue'
import NumberField from './NumberField.vue'
const props = defineProps({ modelValue: { type: Number, required: true }, min: { type: Number, required: true },
  max: { type: Number, required: true }, step: { type: Number, default: .01 }, label: String, gradient: String,
  disabled: Boolean, testId: String })
const emit = defineEmits(['update:modelValue', 'commit'])
const track = computed(() => {
  const percent = Math.max(0, Math.min(100, 100 * (props.modelValue - props.min) / (props.max - props.min)))
  return { '--range-gradient': props.gradient || `linear-gradient(90deg,var(--accent,var(--blue)) ${percent}%,var(--g-700) ${percent}%)` }
})
function change(value) {
  if (!props.disabled && Number.isFinite(value)) emit('update:modelValue', Math.min(props.max, Math.max(props.min, value)))
}
</script>
<template>
  <div class="visual-range" :style="track">
    <input type="range" :min="min" :max="max" :step="step" :value="modelValue" :disabled="disabled" :aria-label="label" :data-test="testId" :data-testid="testId"
      @input="change(+$event.target.value)" @change="emit('commit')" />
    <NumberField :model-value="modelValue" :min="min" :max="max" :step="step" :disabled="disabled" :decimals="Math.max(3, (String(step).split('.')[1] || '').length)" @update:model-value="change" @commit="emit('commit')" />
  </div>
</template>
<style scoped>
.visual-range { display:grid; grid-template-columns:minmax(0,1fr) minmax(48px,62px); align-items:center; gap:7px; min-width:0; width:100%; }
.visual-range input[type=range] { appearance:none; width:100%; min-width:0; height:16px; padding:0; border:0; background:transparent; cursor:pointer; }
.visual-range input[type=range]::-webkit-slider-runnable-track { height:5px; border-radius:3px; background:var(--range-gradient); }
.visual-range input[type=range]::-webkit-slider-thumb { appearance:none; width:11px; height:15px; margin-top:-5px; border:1px solid var(--g-500); border-radius:3px; background:var(--text-2); }
.visual-range input[type=range]:focus-visible { outline:1px solid var(--accent,var(--blue)); outline-offset:2px; }
.visual-range input[type=range]:disabled { cursor:default; opacity:.55; }
</style>
