<script setup>
// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Panel de configuración del mundo y selección de GameMode.
import { computed, shallowRef, watch } from 'vue'
import { store, selectProjectResource, activeScene, assignSceneGameManager, createGameManager, openGameManagerEditor } from '../../../authoring/store.js'
import { LIGHTING_QUALITIES, SHADOW_PROFILES, worldGameManagerSelection, lightingSettings, LIGHTING_LIMITS } from '../../../../engine/runtime/scene/world-settings.js'
import { buildSceneLighting, cancelLightingBuild, lightingBuild, setLightingQuality, setLightingParameter, setShadowProfile } from '../../../authoring/state/lighting-build.js'
import Icon from './Icon.vue'
const shadowLabels = {
  Compatibility: 'Bajo',
  Balanced: 'Medio',
  Quality: 'Alto',
}
const qualityLabels = {
  Preview: 'Rápida',
  Medium: 'Media',
  High: 'Alta',
  Production: 'Máxima',
}
const advancedGroups = [
  { title: 'Mapas de luz · mallas estáticas', fields: [
    ['texelsPerEdge', 'Resolución por triángulo'],
    ['maxAtlasSize', 'Lado máximo del atlas (px)'],
    ['maxTexels', 'Límite de texels'],
  ] },
  { title: 'Sondas de luz · mallas móviles', fields: [
    ['probeSpacing', 'Distancia entre sondas (m)'],
    ['maxProbes', 'Límite de sondas'],
    ['volumeBytes', 'Memoria máxima de sondas (bytes)'],
  ] },
]
const scene = computed(() => activeScene())
const selection = computed(() => worldGameManagerSelection(store.project))
const locked = computed(() => store.locked || store.play?.on)
const bakeDisabled = computed(() => locked.value || !store.editor || store.edit.on || store.paint.on)
const lighting = computed(() => lightingSettings(scene.value?.worldSettings?.lighting))
const diagnostics = shallowRef(null)
function refreshLightingInfo() { diagnostics.value = store.editor?.radiance?.diagnostics?.() ?? null }
watch([()=>scene.value?.id,()=>store.editor,()=>lightingBuild.running],refreshLightingInfo,{immediate:true})
const newManager = () => { const g = createGameManager(); assignSceneGameManager(g.id); selectProjectResource('gamemanager', g) }
</script>
<template>
  <div v-if="store.project && scene" class="sp world-settings" data-testid="world-settings-panel">
    <header class="world-head">
      <h4>World Settings</h4>
      <p>{{ scene.name }}</p>
    </header>
    <fieldset :disabled="locked" class="world-fields" aria-label="Ajustes de la escena">
      <details class="scene-section" open>
        <summary><Icon name="sun" :size="14" />Sombras <small class="when">Al instante</small> <Icon class="section-arrow" name="chevron-right" :size="12" /></summary>
        <div class="field">
          <label for="world-shadow-profile">Detalle de las sombras</label>
          <select id="world-shadow-profile" :value="scene.worldSettings?.shadowProfile || 'Compatibility'" :disabled="lightingBuild.running" @change="setShadowProfile($event.target.value)">
            <option v-for="profile in SHADOW_PROFILES" :key="profile" :value="profile">{{ shadowLabels[profile] }}</option>
          </select>
        </div>
        <p class="hint">La posición y el alcance de cada luz se ajustan en el Inspector.</p>
      </details>
      <details class="scene-section" open>
        <summary><Icon name="light" :size="14" />Luz que rebota <small class="when">Al construir</small> <Icon class="section-arrow" name="chevron-right" :size="12" /></summary>
        <div class="field">
          <label for="world-lighting-quality">Calidad del rebote</label>
          <select id="world-lighting-quality" :disabled="lightingBuild.running" :value="scene.worldSettings?.lightingQuality || 'Preview'" @change="setLightingQuality($event.target.value)">
            <option v-for="quality in LIGHTING_QUALITIES" :key="quality" :value="quality">{{ qualityLabels[quality] }}</option>
          </select>
        </div>
        <div class="bake-actions">
          <button v-if="!lightingBuild.running" type="button" class="build-button" :disabled="bakeDisabled" @click="buildSceneLighting('all')">Actualizar iluminación</button>
          <template v-else>
            <progress :value="lightingBuild.progress" max="1" aria-label="Progreso de iluminación"></progress>
            <button type="button" @click="cancelLightingBuild">Cancelar · {{ Math.round(lightingBuild.progress * 100) }}%</button>
          </template>
        </div>
        <details class="advanced" data-testid="world-lighting-advanced">
          <summary>Ajustes avanzados <Icon class="section-arrow" name="chevron-right" :size="12" /></summary>
          <div v-for="group in advancedGroups" :key="group.title" class="advanced-group">
            <h5>{{ group.title }}</h5>
            <div v-for="[key, label] in group.fields" :key="key" class="row">
              <label :for="'lighting-'+key">{{ label }}</label>
              <input :id="'lighting-'+key" type="number" :disabled="lightingBuild.running" :min="LIGHTING_LIMITS[key][0]" :max="Number.isFinite(LIGHTING_LIMITS[key][1]) ? LIGHTING_LIMITS[key][1] : undefined" :step="key==='probeSpacing'?0.05:1" :value="lighting[key]" @change="setLightingParameter(key,$event.target.valueAsNumber)">
            </div>
          </div>
        </details>
      </details>
      <details class="scene-section" data-testid="world-game-mode">
        <summary><Icon name="script" :size="13" />GameMode <Icon class="section-arrow" name="chevron-right" :size="12" /></summary>
        <div class="row"><span>GameMode</span><select aria-label="GameMode" :value="scene.worldSettings?.gameManagerId || ''" @change="assignSceneGameManager($event.target.value)">
          <option value="">Sin asignar</option>
          <option v-if="scene.worldSettings?.gameManagerId && !store.project.gameManagers.some(g => g.id === scene.worldSettings.gameManagerId)" :value="scene.worldSettings.gameManagerId">Referencia ausente</option>
          <option v-for="m in store.project.gameManagers" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select></div>
        <p v-if="selection.status !== 'valid' && selection.status !== 'unassigned'" class="hint" role="alert">GameMode no disponible: {{ selection.id }}. Corrige la referencia antes de jugar.</p>
        <p v-else-if="selection.status === 'unassigned'" class="hint">Sin GameManager: se utilizan las reglas nativas de la escena.</p>
        <p v-else class="hint">Activo: {{ selection.resource.name }}</p>
        <div class="btns"><button v-if="selection.resource" @click="openGameManagerEditor(selection.id)">Editar…</button><button @click="newManager">Nuevo…</button></div>
      </details>
    </fieldset>
    <details class="scene-section" data-testid="lighting-info" @toggle="$event.target.open && refreshLightingInfo()">
      <summary><Icon name="sliders" :size="14" />Diagnóstico de iluminación <Icon class="section-arrow" name="chevron-right" :size="12" /></summary>
      <div class="row"><span>Sesión</span><span>{{ diagnostics?.state ?? 'No disponible' }}</span></div>
      <div class="row"><span>Contexto WebGL2</span><span>{{ diagnostics?.context?.renderer ? (diagnostics.context.renderer.lost ? 'Perdido' : 'Disponible') : '—' }}</span></div>
      <div class="row"><span>Generación GPU</span><span>{{ diagnostics?.context?.renderer?.generation ?? '—' }} / {{ diagnostics?.module?.generation ?? '—' }}</span></div>
      <div class="row"><span>Pérdidas / recuperaciones</span><span>{{ diagnostics?.context?.renderer?.losses ?? '—' }} / {{ diagnostics?.context?.renderer?.restores ?? '—' }}</span></div>
      <div class="row"><span>Revisión espacial</span><span>{{ diagnostics?.context?.spatialEpoch ?? '—' }}</span></div>
      <div v-if="diagnostics?.environment" class="row"><span>Entorno / archivo</span><span>{{ diagnostics.environmentConfigured ? 'Configurado' : 'Pendiente' }} / {{ diagnostics.environmentArchivePresent ? (diagnostics.environmentArchiveRestored ? 'Restaurado' : 'No restaurado') : 'Sin archivo' }}</span></div>
      <div class="row"><span>Emisores activos</span><span>{{ diagnostics?.directEmitters ?? '—' }}</span></div>
      <div class="row"><span>Lightmaps · mallas</span><span>{{ diagnostics?.lightmaps?.boundMeshes ?? '—' }}</span></div>
      <div class="row"><span>ILC · mallas</span><span>{{ diagnostics?.indirect?.boundMeshes ?? '—' }}</span></div>
      <div class="row"><span>Capturas residentes</span><span>{{ diagnostics?.environment?.residentCaptures ?? '—' }}</span></div>
      <div class="row"><span>Sombras asignadas</span><span>{{ diagnostics?.shadows?.assigned ?? '—' }}</span></div>
      <div class="row"><span>Sombras residentes</span><span>{{ diagnostics?.shadowAdapter?.shadowTargets ?? '—' }}</span></div>
      <div class="row"><span>Vistas / texels</span><span>{{ diagnostics?.shadows?.faces ?? '—' }} / {{ diagnostics?.shadows?.reservedTexels ?? '—' }}</span></div>
      <div class="row"><span>Envíos de sombra</span><span>{{ diagnostics?.shadows?.submitted ?? '—' }}</span></div>
      <p v-if="diagnostics?.shadows?.denied?.length" class="hint">Fuera de presupuesto: {{ diagnostics.shadows.denied.join(', ') }}</p>
      <div class="row"><span>Targets ópticos propios</span><span>{{ diagnostics?.visual?.targets ?? '—' }}</span></div>
      <p v-if="diagnostics?.lightmapPending || diagnostics?.spatialInProgress" class="hint">Operación de iluminación en curso.</p>
      <p v-for="error in [diagnostics?.lastError,diagnostics?.lightmapError,diagnostics?.environmentError].filter(Boolean)" :key="error" class="hint" role="alert">{{ error }}</p>
      <div class="btns"><button type="button" @click="refreshLightingInfo">Actualizar diagnóstico</button></div>
    </details>
  </div>
</template>
<style scoped>
.world-settings { overflow:auto; padding:12px; min-width:0; }
.world-head { margin-bottom:12px; }
.world-head h4 { margin:0 0 3px; font-size:14px; }
.world-head p { margin:0; color:var(--text-3); font-size:12px; overflow-wrap:anywhere; }
.world-fields { border:0; padding:0; margin:0; min-width:0; }
.scene-section { margin-bottom:8px; border:1px solid var(--hair); border-radius:5px; padding:0 9px; min-width:0; }
.scene-section[open] { padding-bottom:9px; }
summary { display:flex; align-items:center; gap:6px; cursor:pointer; padding:9px; margin:0 -9px; background:var(--g-800); border-radius:4px; font-size:12px; font-weight:600; }
details[open] > summary { margin-bottom:8px; }
summary:focus-visible, button:focus-visible, select:focus-visible, input:focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
.when { margin-left:auto; color:var(--text-3); font-size:10px; font-weight:400; white-space:nowrap; }
.section-arrow { margin-left:auto; flex:none; }
.when + .section-arrow { margin-left:0; }
details[open] > summary .section-arrow { transform:rotate(90deg); }
.field { display:grid; gap:4px; font-size:12px; }
.field label { font-weight:600; }
.row { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr); align-items:center; gap:7px; margin-bottom:7px; font-size:12px; }
.row > span, .row > label { overflow-wrap:anywhere; }
.row > span:first-child { color:var(--text-3); }
select, input { width:100%; min-width:0; box-sizing:border-box; }
.field select { min-height:26px; }
.hint { margin:7px 0; font-size:12px; line-height:1.4; color:var(--text-3); overflow-wrap:anywhere; }
.hint strong { color:var(--text); }
.bake-actions { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:9px 0; }
.build-button { width:100%; min-height:30px; font-weight:600; }
.bake-actions progress { width:100%; }
.advanced { border-top:1px solid var(--hair); }
.advanced summary { margin:0; padding:8px 0 0; background:none; }
.advanced-group h5 { margin:10px 0 6px; font-size:11px; color:var(--text-3); }
.btns { display:flex; flex-wrap:wrap; gap:6px; }
</style>
