<script setup>
import { store, commit, bakeSceneTerrain, clearSceneTerrainBake, cancelSceneTerrainBake } from '../../../authoring/store.js'
import { ref } from 'vue'
import NumberField from './NumberField.vue'
import Icon from './Icon.vue'
import ParamForm from './ParamForm.vue'
import SceneStreaming from './SceneStreaming.vue'
import { LEVEL_PARAMS } from '../../../../engine/runtime/scene/level-settings.js'
import { SCENE_FADE_DEFAULTS, normalizeSceneTransitions } from '../../../../engine/runtime/events/scene-transitions.js'
import { activeScene } from '../../../authoring/store.js'
// Presentación y referencias del nivel.

const env = () => store.project.environment
const transitions = () => normalizeSceneTransitions(activeScene()?.transitions)
const changeTransition = (patch, save = true) => {
  const scene = activeScene()
  if (!scene) return
  scene.transitions = { ...transitions(), ...patch }
  if (save) commit('Transiciones de escena')
}
const finishTransition = () => commit('Transiciones de escena')
// Las secciones de Escena usan <details> nativo y la preferencia de plegado ya existente.
// La clave depende del apartado, nunca del título ni del identificador de la escena.
const sceneFoldKey = (id) => `fold:scene:${id}`
const sceneFoldOpen = (id, initiallyOpen = false) => {
  const folds = store.prefs.inspFold || {}
  const key = sceneFoldKey(id)
  return Object.prototype.hasOwnProperty.call(folds, key) ? !folds[key] : initiallyOpen
}
const rememberSceneFold = (event) => {
  const el = event.target
  if (!el?.matches?.('details[data-scene-fold]') || el.dataset.sceneSearch === 'true') return
  const id = el.dataset.sceneFold
  if (el.open === sceneFoldOpen(id, el.dataset.foldDefault === 'open')) return
  store.prefs.inspFold = { ...(store.prefs.inspFold || {}), [sceneFoldKey(id)]: !el.open }
}
const terrainHeightError = ref(0.08)
const terrainPaintError = ref(0.06)
const terrainBakeTotals = () => {
  const list = store.pieces?.filter(p => p.enabled !== false) || []
  const meshPlans=(store.project?.objects||[]).flatMap(o=>o.triangHorBake||[])
  return { total: meshPlans.reduce((n,p)=>n+p.sourceTriangles,0)+list.reduce((v,p)=>v+(p.bakeInfo?.sourceTriangles || 2*p.segments*p.segmentsZ),0),
    baked: meshPlans.reduce((n,p)=>n+p.triangles,0)+list.reduce((v,p)=>v+(p.bakeInfo?.triangles || 2*p.segments*p.segmentsZ),0),
    count: meshPlans.length+list.filter(p => p.terrainBake).length,
    blocked: list.filter(p => p.terrainBake && p.bakeInfo && p.bakeInfo.triangles >= p.bakeInfo.sourceTriangles).length,
    patches: list.reduce((n,p) => n + (p.bakeInfo?.patches || 0), 0) }
}
const doBakeTerrain = () => bakeSceneTerrain({ heightError: terrainHeightError.value, paintError: terrainPaintError.value })
</script>

<template>
  <div class="sp" data-scene-inspector @toggle.capture="rememberSceneFold">
    <details class="ownership-group" data-owner-group="scene" data-scene-fold="group-scene" data-fold-default="open" :open="sceneFoldOpen('group-scene', true)">
      <summary class="owner-heading"><Icon name="scene" :size="13" aria-hidden="true" /><strong>Escena</strong></summary>
    <details class="gm-section scene-section" data-scene-fold="streaming" :open="sceneFoldOpen('streaming')">
      <summary><Icon name="layers" :size="13" aria-hidden="true" />Streaming de escenas</summary>
      <SceneStreaming />
    </details>
    <details class="gm-section scene-section" data-scene-fold="scene-transitions" data-fold-default="open" :open="sceneFoldOpen('scene-transitions', true)">
      <summary><Icon name="play" :size="13" aria-hidden="true" />Transiciones de pantalla</summary>
      <div class="section-actions"><button class="small-reset" @click="changeTransition({ ...SCENE_FADE_DEFAULTS })">Restablecer</button></div>
      <div class="row"><span>Fade In al entrar</span><input type="checkbox" :checked="transitions().enter" @change="changeTransition({ enter: $event.target.checked })" /></div>
      <div class="row"><span>Duración de entrada (s)</span><NumberField :modelValue="transitions().inSeconds" :min="0" :max="60" :step="0.1" :disabled="!transitions().enter" @update:modelValue="changeTransition({ inSeconds: +$event }, false)" @commit="finishTransition" /></div>
      <div class="row"><span>Espera inicial (s)</span><NumberField :modelValue="transitions().delay" :min="0" :max="60" :step="0.1" :disabled="!transitions().enter" @update:modelValue="changeTransition({ delay: +$event }, false)" @commit="finishTransition" /></div>
      <div class="row"><span>Fade Out al salir</span><input type="checkbox" :checked="transitions().exit" @change="changeTransition({ exit: $event.target.checked })" /></div>
      <div class="row"><span>Duración de salida (s)</span><NumberField :modelValue="transitions().outSeconds" :min="0" :max="60" :step="0.1" :disabled="!transitions().exit" @update:modelValue="changeTransition({ outSeconds: +$event }, false)" @commit="finishTransition" /></div>
      <div class="row"><span>Color</span><ColorInput :value="transitions().color" @input="changeTransition({ color: $event.target.value }, false)" @change="finishTransition" /></div>
      <div class="row"><span>Ritmo</span><select :value="transitions().curve" @change="changeTransition({ curve: $event.target.value })">
        <option value="linear">Lineal</option><option value="ease-in-out">Suave · entrada y salida</option><option value="ease-in">Aceleración</option><option value="ease-out">Desaceleración</option>
      </select></div>
    </details>
    <details class="fold" data-scene-fold="scene-terrain-bake" :open="sceneFoldOpen('scene-terrain-bake')">
      <summary><Icon name="terrain" :size="13" aria-hidden="true" />Hornear Mapa · geometría <small style="opacity:.7">TriangHor</small></summary>
      <div class="row"><span>Error altura (m)</span><input type="number" min="0" max="10" step="0.01" v-model.number="terrainHeightError" /></div>
      <div class="row"><span>Error pintura (0–1)</span><input type="number" min="0" max="1" step="0.01" v-model.number="terrainPaintError" /></div>
      <div class="terrain-bake-actions">
        <button type="button" class="primary terrain-bake-action" :disabled="!store.project || store.locked || store.play.on || store.edit.on || store.paint.on || store.terrainBakeProgress?.active" @click="doBakeTerrain">{{ store.terrainBakeProgress?.active ? 'TriangHor…' : 'Hornear mapa' }}</button>
        <button v-if="store.terrainBakeProgress?.active" type="button" class="terrain-bake-action" @click="cancelSceneTerrainBake">Cancelar</button>
        <button v-else-if="terrainBakeTotals().count" type="button" class="terrain-bake-action" data-tooltip="Restaurar índices originales" aria-label="Restaurar índices originales" @click="clearSceneTerrainBake">Restaurar</button>
      </div>
      <div v-if="store.terrainBakeProgress?.active" class="terrain-bake-stats" role="status"><span>Procesando</span><b>{{ store.terrainBakeProgress.done }}/{{ store.terrainBakeProgress.total }}</b></div>
      <div v-if="terrainBakeTotals().count" class="terrain-bake-stats" aria-label="Resultado de horneado">
        <span>Resultados <b>{{ terrainBakeTotals().count }}</b></span>
        <span>Triángulos <b>{{ terrainBakeTotals().baked.toLocaleString('es') }} / {{ terrainBakeTotals().total.toLocaleString('es') }}</b></span>
        <span>Reducción <b>{{ Math.round(100 * (1 - terrainBakeTotals().baked / Math.max(1, terrainBakeTotals().total))) }} %</b></span>
      </div>
      <div v-if="terrainBakeTotals().blocked" class="terrain-bake-warning" role="status">Sin reducción: {{ terrainBakeTotals().blocked }} pieza(s)</div>
    </details>
    </details>
    <details class="ownership-group" data-owner-group="world" data-scene-fold="group-world" data-fold-default="open" :open="sceneFoldOpen('group-world', true)">
      <summary class="owner-heading"><Icon name="globe" :size="13" aria-hidden="true" /><strong>Presentación del nivel</strong></summary>
    <details class="fold" data-scene-fold="world-level" :open="sceneFoldOpen('world-level')"><summary><Icon name="sliders" :size="13" aria-hidden="true" />Nivel</summary>
      <ParamForm :params="LEVEL_PARAMS" :values="env().level" @commit="commit('Presentación del nivel')" />
    </details>


    </details>
  </div>
</template>

<style scoped>
.terrain-bake-actions { display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap:6px; margin:9px 0 6px; }
.terrain-bake-actions > :only-child { grid-column:1 / -1; }
.terrain-bake-action { min-width:0; width:100%; white-space:normal; overflow-wrap:anywhere; min-height:30px; padding:5px 7px; cursor:pointer; transition:background-color 110ms ease, border-color 110ms ease, filter 110ms ease; }
.terrain-bake-action:hover:not(:disabled) { filter:brightness(1.12); }
.terrain-bake-action:active:not(:disabled) { filter:brightness(.86); }
.terrain-bake-action:focus-visible { outline:2px solid var(--blue); outline-offset:2px; }
.terrain-bake-action:disabled { cursor:not-allowed; opacity:.48; }
.terrain-bake-stats { display:grid; grid-template-columns: 1fr auto; gap:3px 10px; margin-top:8px; color:var(--text-3); font-size:11px; }
.terrain-bake-stats span { display:contents; }
.terrain-bake-stats b { color:var(--text); font-variant-numeric:tabular-nums; text-align:right; white-space:nowrap; }
.terrain-bake-warning { margin-top:5px; color:var(--amber); font-size:11px; }
@media (max-width:300px) { .terrain-bake-actions { grid-template-columns:minmax(0,1fr); } }
.ownership-group { margin: 8px 8px 10px; border: 1px solid var(--hair); border-radius: 4px; overflow: hidden; min-width: 0; }
.owner-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 8px; padding: 8px 10px; background: var(--g-800); border-bottom: 1px solid var(--hair); cursor: pointer; }
.owner-heading strong { font-size: 12px; color: var(--text); }
.owner-heading span { font-size: 10px; color: var(--text-3); }
.owner-note { padding: 6px 8px; margin: 2px 0 8px; border-left: 2px solid var(--hair); background: var(--g-800); color: var(--text-3); font-size: 11px; line-height: 1.45; }
.sp { min-width: 0; overflow-wrap: anywhere; }
.sp :deep(select), .sp :deep(input) { min-width: 0; max-width: 100%; }
@media (max-width: 450px) { .row { grid-template-columns: minmax(0, 96px) minmax(0, 1fr); } }
.section-actions { display: flex; justify-content: flex-end; margin: 2px 0 8px; }
.small-reset { font-size: 10px; padding: 3px 7px; opacity: 0.85; }
.fold, .scene-section { padding: 8px 10px; border-bottom: 1px solid var(--hair); }
.fold > summary, .subfold > summary, .scene-section > summary { cursor: pointer; font-size: 12px; color: var(--text-2); font-weight: 600; padding: 4px 0; }
.subfold { margin-top: 7px; margin-bottom: 8px; padding: 4px 0; }
section { padding: 8px 10px 10px; border-bottom: 1px solid var(--hair); }
h4 { margin: 2px 0 8px; font-size: 12px; font-weight: 600; color: var(--text-3); }
.sp details > summary { list-style: none; display: flex; align-items: center; gap: 7px; min-width: 0; }
.sp details > summary::-webkit-details-marker { display: none; }
.sp details > summary::before { content: ''; display: inline-block; width: 6px; height: 6px; flex: none; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(-45deg); transition: transform 100ms ease; }
.sp details[open] > summary::before { transform: rotate(45deg); }
.sp details > summary:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
.fold-status { margin-left: auto; font-size: 10px; font-weight: 500; color: var(--text-3); }
.fold-status.warn { color: var(--text); }
.sp output { font-size: 11px; color: var(--text-2); min-width: 0; overflow-wrap: anywhere; }

.row { display: grid; grid-template-columns: minmax(0, 96px) minmax(0, 1fr); align-items: center; gap: 8px; margin-bottom: 6px; }
.row > span { color: var(--text-3); font-size: 12px; }
.row input[type='text'], .row select { width: 100%; }
.hint { margin: 4px 0 0; font-size: 11px; color: var(--text-3); }

.sp { container: scene-inspector / inline-size; }
.sp details[hidden] { display: none !important; }
.ownership-group { margin: 5px 5px 10px; border-color: transparent; }
.owner-heading { background: transparent; border-bottom-color: var(--hair); padding: 5px 3px; }
.owner-heading strong { font-size: 11px; text-transform: uppercase; letter-spacing: .035em; color: var(--text-3); }
.fold, .scene-section { margin: 3px 0; padding: 0 4px 4px; border: 0; }
.fold > summary, .scene-section > summary { background: var(--g-800); border-radius: 4px; padding: 6px; margin-bottom: 5px; color: var(--text); }
.subfold { border-top: 1px solid var(--hair); padding: 4px 0; margin: 5px 0; }
.subfold > summary { padding: 5px 2px; font-size: 11px; }
.sp details > summary > svg { flex: none; color: var(--text-3); }
.row { grid-template-columns: minmax(0, var(--lf-property-label-width, 112px)) minmax(0, 1fr); gap: 6px; min-height: 25px; margin-bottom: 3px; }
.row > span { overflow-wrap: anywhere; line-height: 1.25; }
.row select { text-overflow: ellipsis; }
.scene-range { display: grid; grid-template-columns: minmax(0, 1fr) minmax(44px, 64px); align-items: center; gap: 4px; min-width: 0; }
.scene-range > input { width: 100%; min-width: 0; }
.scene-range :deep(.nf) { min-width: 0; }
.scene-range :deep(.nf input) { padding: 3px 4px; font-variant-numeric: tabular-nums; }
.scene-clock { background: var(--g-900); border: 1px solid var(--hair); border-radius: 4px; padding: 7px; margin-bottom: 6px; }
.clock-head, .clock-ticks { display: flex; justify-content: space-between; gap: 3px; color: var(--text-3); font-size: 10px; font-variant-numeric: tabular-nums; }
.clock-head { margin-bottom: 6px; }
.clock-band { position: relative; margin: 0 3px; height: 25px; border-radius: 3px; background: linear-gradient(90deg,#29334e 0%,#29334e 14%,#c38d71 25%,#82b3d5 50%,#ba886a 75%,#29334e 86%); }
.clock-band i { position: absolute; top: -2px; bottom: -2px; width: 2px; transform: translateX(-50%); background: white; box-shadow: 0 0 2px #111; }
.clock-ticks { margin: 4px 0 5px; }
.section-actions { margin: 2px 0 5px; }
.small-reset { padding: 3px 6px; }
.owner-note { background: transparent; border-left: 2px solid var(--hair); padding: 3px 5px; margin: 2px 0 5px; }
.bkbtns, .btns { display: flex; flex-wrap: wrap; gap: 4px; min-width: 0; }
.bkbtns > button, .btns > button { flex: 1; min-width: 0; white-space: normal; }
@container scene-inspector (max-width: 260px) {
  .row { grid-template-columns: minmax(0, 1fr); gap: 3px; }
  .row > input[type='checkbox'] { justify-self: start; }
  .terrain-bake-actions { grid-template-columns: minmax(0, 1fr); }
  .owner-heading { flex-wrap: wrap; }
}
</style>
