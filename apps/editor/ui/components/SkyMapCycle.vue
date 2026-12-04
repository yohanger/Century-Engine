<script setup>
import { computed, useId } from 'vue'
import { defaultCelestialLevels, sampleSkyCycle, wrapSkyAngle } from '../../../../engine/runtime/render/sky-cycle.js'
import { isEnvironmentMaterial } from '../../../../engine/runtime/render/material-resource.js'
import NumberField from './NumberField.vue'
import SkyboxMaterialSelect from './SkyboxMaterialSelect.vue'
import Icon from './Icon.vue'

const props = defineProps({ object: { type: Object, required: true }, project: { type: Object, required: true } })
const emit = defineEmits(['base-material', 'phases', 'sync', 'rotation', 'commit'])
const id = useId()
const phases = computed(() => props.object.props?.skyPhases || [])
const materials = computed(() => (props.project.materials || []).filter(isEnvironmentMaterial))
const active = computed(() => sampleSkyCycle(props.project, props.object))

function addPhase() {
  const angles = new Set(phases.value.map(phase => wrapSkyAngle(phase.angle)))
  const ordered = [...angles].sort((a, b) => a - b)
  let angle = [0, 180, 90, 270].find(value => !angles.has(value))
  if (angle === undefined) {
    let largest = 0
    ordered.forEach((value, i) => {
      const gap = wrapSkyAngle(ordered[(i + 1) % ordered.length] - value)
      if (gap > largest) { largest = gap; angle = wrapSkyAngle(value + gap / 2) }
    })
  }
  const used = new Set(phases.value.map(phase => phase.materialId))
  const material = materials.value.find(item => !used.has(item.id)) || materials.value[0]
  emit('phases', [...phases.value, { angle, materialId: material?.id || '', ...defaultCelestialLevels(angle) }], true)
}

function updatePhase(index, patch, commit = false) {
  emit('phases', phases.value.map((phase, i) => i === index ? { ...phase, ...patch } : phase), commit)
}
</script>

<template>
  <div class="sky-map-inspector" data-test="sky-map-cycle">
    <div class="field">
      <label :for="id + '-base'">Material base</label>
      <SkyboxMaterialSelect :id="id + '-base'" :materials="materials" :model-value="object.materialId || ''" @update:model-value="emit('base-material', $event)" />
    </div>
    <NumberField class="field cycle-number" label="Giro Y (°)" :model-value="object.rotation?.[1] ?? 0" :step="1"
      data-tooltip="El giro en Y selecciona la fase más cercana" @update:model-value="emit('rotation', $event)" @commit="emit('commit')" />
    <div class="field" data-tooltip="Vincular las luces Sol y Luna al giro del SkyMap">
      <label :for="id + '-sync'">Sol y Luna</label>
      <input :id="id + '-sync'" type="checkbox" aria-label="Vincular Sol y Luna" :checked="object.props?.syncCelestial === true" @change="emit('sync', $event.target.checked)" />
    </div>

    <div class="phase-heading">
      <span>Fases</span>
      <button type="button" class="ghost add-phase" @click="addPhase"><Icon name="plus" :size="13" /> Añadir fase</button>
    </div>
    <div v-for="(phase, index) in phases" :key="index" class="sky-phase"
      :data-active="phase.materialId === active.materialId && wrapSkyAngle(phase.angle) === active.phaseAngle">
      <div class="field phase-material-row">
        <label :for="id + '-phase-' + index">Fase {{ index + 1 }}</label>
        <div class="phase-material">
          <SkyboxMaterialSelect :id="id + '-phase-' + index" :materials="materials" :model-value="phase.materialId"
            @update:model-value="updatePhase(index, { materialId: $event }, true)" />
          <button type="button" class="ghost icon phase-remove" :aria-label="'Quitar fase ' + (index + 1)"
            @click="emit('phases', phases.filter((_, i) => i !== index), true)"><Icon name="trash" :size="13" /></button>
        </div>
      </div>
      <NumberField class="field cycle-number" label="Ángulo (°)" :model-value="phase.angle" :step="1"
        @update:model-value="updatePhase(index, { angle: wrapSkyAngle($event) })" @commit="emit('commit')" />
      <div v-if="object.props?.syncCelestial" class="field">
        <label>Intensidad (%)</label>
        <div class="phase-levels">
          <NumberField class="cycle-number-inline" label="Sol" :min="0" :max="100"
            :model-value="(phase.sun ?? defaultCelestialLevels(phase.angle).sun) * 100"
            @update:model-value="updatePhase(index, { sun: $event / 100 })" @commit="emit('commit')" />
          <NumberField class="cycle-number-inline" label="Luna" :min="0" :max="100"
            :model-value="(phase.moon ?? defaultCelestialLevels(phase.angle).moon) * 100"
            @update:model-value="updatePhase(index, { moon: $event / 100 })" @commit="emit('commit')" />
        </div>
      </div>
    </div>
    <p v-if="!materials.length" class="hint keep">Crea un material Skybox en Assets para asignar el cielo.</p>
  </div>
</template>

<style scoped>
.sky-map-inspector { --sky-columns: minmax(0, min(var(--lf-property-label-width, 112px), 44%)) minmax(0, 1fr); }
.sky-map-inspector .field { grid-template-columns: var(--sky-columns); }
.sky-map-inspector input[type="checkbox"] { justify-self: start; }
.sky-map-inspector .cycle-number { display: grid; gap: 6px; align-items: center; }
.cycle-number :deep(.lbl), .cycle-number-inline :deep(.lbl) {
  background: transparent; color: var(--text-2); font: inherit; font-weight: 400;
  justify-content: flex-start; padding: 0; white-space: normal; line-height: 1.3;
}
.cycle-number.drag :deep(.lbl), .cycle-number-inline.drag :deep(.lbl) { background: transparent !important; color: var(--blue); }
.cycle-number :deep(input), .cycle-number-inline :deep(input) { box-sizing: border-box; border-left: 1px solid var(--hair); border-radius: 4px; }
.phase-heading {
  display: flex; align-items: center; justify-content: space-between; gap: 6px;
  margin-top: 10px; padding: 5px 0 3px; border-top: 1px solid var(--hair);
  color: var(--text-2); font-size: 11px; font-weight: 600;
}
.add-phase { display: inline-flex; align-items: center; gap: 4px; padding: 2px 5px; white-space: nowrap; }
.sky-phase { padding: 4px 0 5px; }
.sky-phase + .sky-phase { border-top: 1px solid var(--hair-soft); }
.sky-phase[data-active="true"] .phase-material-row > label { color: var(--blue); }
.phase-material, .phase-levels { display: grid; align-items: center; gap: 6px; min-width: 0; }
.phase-material { grid-template-columns: minmax(0, 1fr) auto; }
.phase-levels { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.phase-remove { color: var(--text-3); padding: 2px 4px; }
.phase-remove:hover { color: var(--text); }
.sky-map-inspector .cycle-number-inline { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 4px; }
@container insp (max-width: 260px) {
  .sky-map-inspector .field { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .sky-map-inspector .field:has(input[type="checkbox"]) { grid-template-columns: auto minmax(0, 1fr); gap: 8px; }
}
</style>
