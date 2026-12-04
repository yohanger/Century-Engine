<script setup>
// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Autoría visual y previsualización del comportamiento temporal de PostProcessVolume.
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import VisualRange from './VisualRange.vue'
import NumberField from './NumberField.vue'
import PropertyKey from './PropertyKey.vue'
import { POST_BEHAVIORS, POST_BEHAVIOR_DEFAULTS, POST_BEHAVIOR_FIELDS, postBehaviorType, postBehaviorValue, postBehaviorPreset, randomPostBehavior, postBehaviorMultiplier } from '../../../../engine/runtime/render/postvolume-behavior.js'
const props = defineProps({ nodeId: { type: String, required: true }, values: { type: Object, required: true }, keyable: Function, marked: Function })
const emit = defineEmits(['patch', 'commit', 'preview', 'insert-key'])
const type = computed(() => postBehaviorType(props.values))
const preview = ref(true), plot = ref(null), visible = ref(false)
const weight = computed(() => Math.max(0, Math.min(1, Number.isFinite(props.values.weight) ? props.values.weight : 1)))
const fields = computed(() => type.value === 'steady' ? [] : POST_BEHAVIOR_FIELDS.filter(([key]) => type.value === 'custom' || ['behaviorMin','behaviorMax','behaviorSpeed'].includes(key)))
const low = computed(() => Math.min(postBehaviorValue(props.values,'behaviorMin'), postBehaviorValue(props.values,'behaviorMax')))
const high = computed(() => Math.max(postBehaviorValue(props.values,'behaviorMin'), postBehaviorValue(props.values,'behaviorMax')))
const read = key => key === 'behaviorMin' ? low.value : key === 'behaviorMax' ? high.value : postBehaviorValue(props.values,key)
function update(key, value) {
  if (key === 'behaviorMin') value = Math.min(value, high.value)
  if (key === 'behaviorMax') value = Math.max(value, low.value)
  if (key === 'behaviorSeed') value = Math.round(value)
  const patch = key === 'behaviorMin' ? { behaviorMin:value, behaviorMax:high.value } : key === 'behaviorMax' ? { behaviorMin:low.value, behaviorMax:value } : { [key]: value }
  emit('patch', patch, false)
}
function select(value) { emit('patch', postBehaviorPreset(value), true) }
function randomize() { emit('patch', randomPostBehavior(), true) }
function reset() { emit('patch', { weight:1, ...POST_BEHAVIOR_DEFAULTS, ...postBehaviorPreset(type.value) }, true) }
function toggle(value) { preview.value = value; emit('preview',props.nodeId,value) }
const path = computed(() => {
  if (!visible.value || type.value === 'steady') return ''
  // La gráfica usa exactamente el mismo evaluador que volumeRender, con el peso espacial máximo.
  const points = []
  for (let i=0; i<=160; i++) {
    const x = 30 + i / 160 * 300
    const y = 100 - weight.value * postBehaviorMultiplier(props.values, i / 160 * 6) * 90
    points.push(`${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`)
  }
  return points.join(' ')
})
let observer
onMounted(() => {
  if (typeof IntersectionObserver !== 'function') { visible.value = true; return }
  observer = new IntersectionObserver(entries => { visible.value = !!entries[0]?.isIntersecting })
  observer.observe(plot.value)
})
onBeforeUnmount(() => { observer?.disconnect(); emit('preview',props.nodeId,true) })
</script>
<template>
  <div class="post-behavior" data-testid="post-behavior">
    <div class="control-row"><label>Peso</label><VisualRange :model-value="weight" :min="0" :max="1" :step=".01" label="Peso" test-id="post-weight" @update:model-value="emit('patch',{weight:$event},false)" @commit="emit('commit')" />
      <PropertyKey v-if="keyable?.('post.weight')" label="Peso" :available="true" :marked="marked?.('post.weight')" @insert="emit('insert-key','post.weight')" />
    </div>
    <div class="behavior-heading">Comportamiento</div>
    <div class="control-row"><label for="post-behavior-type">Tipo</label><select id="post-behavior-type" :value="type" data-testid="post-behavior-type" @change="select($event.target.value)"><option v-for="(label,id) in POST_BEHAVIORS" :key="id" :value="id">{{label}}</option></select>
      <PropertyKey v-if="keyable?.('post.behavior')" label="Comportamiento" :available="true" :marked="marked?.('post.behavior')" @insert="emit('insert-key','post.behavior')" />
    </div>
    <div ref="plot" v-show="type !== 'steady'" class="curve" data-testid="post-behavior-curve">
      <div class="curve-title"><span>Curva de intensidad</span><span>0–6 s</span></div>
      <svg viewBox="0 0 340 124" role="img" aria-label="Peso temporal en la región de influencia completa">
        <g v-for="v in [0,.25,.5,.75,1]" :key="v"><line x1="30" x2="330" :y1="100-v*90" :y2="100-v*90" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="3 3"/><text x="23" :y="104-v*90" text-anchor="end">{{v.toFixed(2)}}</text></g>
        <g v-for="t in [0,1,2,3,4,5,6]" :key="t"><line :x1="30+t*50" :x2="30+t*50" y1="10" y2="100" stroke="currentColor" stroke-opacity=".13"/><text :x="30+t*50" y="117" text-anchor="middle">{{t}}s</text></g>
        <path v-if="path" :d="`M30 100 ${path.replace(/^M/,'L')} L330 100 Z`" class="curve-area"/>
        <path v-if="path" :d="path" class="curve-line" data-testid="post-curve-path"/>
      </svg>
      <small>Peso máximo × modulación. La cámara y la mezcla espacial determinan la influencia real.</small>
    </div>
    <template v-for="([key,label,kind,def,limits],index) in fields" :key="key">
      <div v-if="type === 'custom' && index === 3" class="custom-heading"><span>Personalización</span><button type="button" data-testid="post-behavior-random" @click="randomize">⤨ Random</button></div>
      <div class="control-row" :data-testid="'post-field-' + key"><label>{{label}}</label>
        <NumberField v-if="key === 'behaviorSeed'" :model-value="read(key)" :min="limits.min" :max="limits.max" :step="1" :decimals="0" @update:model-value="update(key,$event)" @commit="emit('commit')" />
        <VisualRange v-else :model-value="read(key)" :min="limits.min" :max="limits.max" :step="limits.step" :label="label" :test-id="'post-range-' + key" @update:model-value="update(key,$event)" @commit="emit('commit')" />
        <PropertyKey v-if="keyable?.('post.' + key)" :label="label" :available="true" :marked="marked?.('post.' + key)" @insert="emit('insert-key','post.' + key)" />
      </div>
    </template>
    <div class="behavior-footer"><label><input type="checkbox" :checked="preview" data-testid="post-behavior-preview" @change="toggle($event.target.checked)"/> Previsualizar en editor</label><button type="button" @click="reset">↺ Restablecer</button></div>
    <small v-if="!preview">La vista editorial usa el peso sin modulación. El juego no cambia.</small>
  </div>
</template>
<style scoped>
.post-behavior { display:flex; flex-direction:column; gap:7px; padding:9px 0; min-width:0; container-type:inline-size; }
.control-row { display:grid; grid-template-columns:minmax(80px, .9fr) minmax(0,1.3fr); gap:6px; align-items:center; min-width:0; }
.control-row:has(> .property-key) { grid-template-columns:minmax(74px,.9fr) minmax(0,1.3fr) 22px; }
.control-row > label { color:var(--text-2); font-size:11px; overflow-wrap:anywhere; }
.control-row > select { min-width:0; width:100%; }
.behavior-heading,.custom-heading { border-top:1px solid var(--hair); padding-top:8px; display:flex; align-items:center; justify-content:space-between; font-weight:600; }
.custom-heading button,.behavior-footer button { font-size:11px; white-space:nowrap; }
.curve { background:var(--g-950); border:1px solid var(--hair); border-radius:4px; padding:7px; color:var(--text-3); }
.curve-title { display:flex; justify-content:space-between; font-size:11px; }
.curve svg { width:100%; display:block; overflow:visible; }
.curve svg text { font-size:10px; fill:currentColor; }
.curve-line { stroke:var(--accent,var(--blue)); stroke-width:1.7; fill:none; }
.curve-area { fill:var(--accent,var(--blue)); opacity:.1; }
.post-behavior small { font-size:10px; color:var(--text-3); line-height:1.4; }
.behavior-footer { display:flex; justify-content:space-between; flex-wrap:wrap; gap:5px; align-items:center; border-top:1px solid var(--hair); padding-top:8px; }
.behavior-footer label { display:flex; align-items:center; gap:4px; font-size:11px; }
@container (max-width:230px) { .control-row { grid-template-columns:minmax(0,1fr) 22px; } .control-row > label { grid-column:1 / -1; } .control-row > :nth-child(2) { grid-column:1; } .control-row:not(:has(> .property-key)) > :nth-child(2) { grid-column:1 / -1; } }
</style>
