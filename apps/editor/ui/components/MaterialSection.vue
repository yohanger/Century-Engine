<script setup>
// Inspector estilo recurso: el objeto referencia un material; no duplica las propiedades compartidas.
import { computed, defineAsyncComponent, nextTick, ref, watch } from 'vue'
import { store, selectProjectResource, updateObject, createMaterial, assignMaterial, makeMaterialLocal, updateMaterial, openMaterialEditor, commit, assetUrl, assetData, assetImage } from '../../../authoring/store.js'
import { effectiveMaterialObject, isEnvironmentMaterial, STANDARD_SHADER_ID, normalizeMaterialUV } from '../../../../engine/runtime/render/material-resource.js'
import { normalizedRunoff } from '../../../../engine/runtime/render/material-resource.js'
import { allEntries } from '../../../authoring/project.js'
import { MODEL_MAPS } from '../../../../engine/runtime/render/native-maps.js'
import { inheritedModelMap } from '../../../../engine/runtime/render/model-material.js'
import { normalizeSurfaceDetail } from '../../../../engine/runtime/render/surface-detail.js'
import { PHYSICAL_DEFAULTS } from '../../../../engine/runtime/render/pbr.js'
import MaterialShader from './MaterialShader.vue'
import MaterialThumbnail from './MaterialThumbnail.vue'
import { materialThumbnailService, materialThumbnailKey } from '../../../authoring/editor/material-thumbnails.js'
import MaterialSurfaceDetail from './MaterialSurfaceDetail.vue'
import NumberField from './NumberField.vue'
import PropertyKey from './PropertyKey.vue'
import Icon from './Icon.vue'
import ResourceDropSlot from './ResourceDropSlot.vue'
const ShaderPreview = defineAsyncComponent(() => import('./ShaderPreview.vue'))

const props = defineProps({ obj: { type: Object, default: () => ({}) }, resourceId: { type: String, default: '' }, primitiveLayout: { type: Boolean, default: false }, slotEdit: { type: Function, default: null }, slotChoose: { type: Function, default: null }, slotOriginal: { type: Boolean, default: false }, slotName: { type: String, default: '' }, slotUv: { type: Boolean, default: true }, slotImported: { type: Object, default: null }, slotRestore: { type: Function, default: null }, keyable: { type: Function, default: null }, keyMarked: { type: Function, default: null } })
const nodeMaterial = computed(() => !props.resourceId && !props.slotEdit)
const emit = defineEmits(['insert-key'])
const keyId = key => `${props.obj?.type}.${key}`
const canKey = key => !props.resourceId && ['primitive','mesh'].includes(props.obj?.type) && props.keyable?.(keyId(key)) === true
const marked = key => props.keyMarked?.(keyId(key)) === true
const host = computed(() => props.resourceId ? { materialId: props.resourceId, mat: {} } : props.obj)
const materials = computed(() => (store.project?.materials || []).filter(m => !isEnvironmentMaterial(m)))
const resource = computed(() => (props.resourceId ? store.project?.materials || [] : materials.value).find(m => m.id === host.value.materialId) || null)
const effective = computed(() => props.resourceId && resource.value ? resource.value : effectiveMaterialObject(host.value, materials.value))
const standard = computed(() => effective.value.mat?.shader === STANDARD_SHADER_ID || (!effective.value.mat?.shader && (props.slotEdit || store.project?.render?.look === 'clasico')))
const skybox = computed(() => !!props.resourceId && isEnvironmentMaterial(resource.value))
const environmentAssetId = computed(() => effective.value.mat?.environment?.assetId || '')
const shared = computed(() => !!resource.value)
const textures = computed(() => allEntries(store.project).filter(a => a.kind === 'texture'))
function setMap(key, id) { set({ mat: { maps: { ...(effective.value.mat?.maps || {}), [key]: id } } }, 'Asignar textura') }
const materialUV = computed(() => normalizeMaterialUV(effective.value.mat?.uv))
function setUV(key, axis, value) {
  const next = [...materialUV.value[key]]
  next[axis] = value
  set({ mat: { uv: { ...materialUV.value, [key]: next } } }, 'Editar UV', false)
}
const mapFactors=computed(()=>effective.value.mat?.mapFactors || {})
const normalStrength=computed(()=>effective.value.mat?.surfaceDetail?.strength ?? (importedMap('normal') ? props.slotImported?.normalScale?.x ?? 1 : 1))
function setMapFactor(key,value) { set({mat:{mapFactors:{...mapFactors.value,[key]:value}}},'Material map factors',false) }
function setNormalStrength(value) { set({mat:{surfaceDetail:{...normalizeSurfaceDetail(effective.value.mat?.surfaceDetail || {}),strength:value}}},'Normal strength',false) }
const fields = [
  { key: 'clearcoat', label: 'Clear Coat', min: 0, max: 1, step: 0.01 },
  { key: 'clearcoatRoughness', label: 'Coat Roughness', min: 0, max: 1, step: 0.01 },
  { key: 'transmission', label: 'Transmission', min: 0, max: 1, step: 0.01 },
  { key: 'ior', label: 'Index of Refraction', min: 1, max: 2.333, step: 0.01 },
  { key: 'thickness', label: 'Thickness', min: 0, max: 100, step: 0.01 },
  { key: 'sheen', label: 'Sheen', min: 0, max: 1, step: 0.01 },
  { key: 'sheenRoughness', label: 'Sheen Roughness', min: 0, max: 1, step: 0.01 },
  { key: 'iridescence', label: 'Iridescence', min: 0, max: 1, step: 0.01 },
  { key: 'iridescenceIOR', label: 'Iridescence IOR', min: 1, max: 2.333, step: 0.01 },
  { key: 'anisotropy', label: 'Anisotropy', min: 0, max: 1, step: 0.01 },
]
const runoff = computed(() => normalizedRunoff(effective.value?.mat?.runoff))
function setRunoff(key, value, save=false) {
  set({ mat: { runoff: { ...runoff.value, [key]: value } } }, 'Escurrimiento superficial', save)
}
const physical = computed(() => ({ ...PHYSICAL_DEFAULTS, ...(effective.value?.mat?.physical || {}) }))
const title = computed(() => resource.value?.name || (props.slotOriginal ? 'Imported Material' : effective.value.mat?.shader === 'builtin:blockout' ? 'Grid (local)' : 'Local Material'))
function set(patch, label='Editar material', save=true) {
  if (shared.value) return updateMaterial(resource.value.id, patch, { commit: save })
  if (props.slotEdit) return props.slotEdit(patch, label, save)
  if (!props.resourceId) return updateObject(props.obj.id, patch, { label, commit: save })
  return false
}
function setField(key, value, save=false) { set({ [key]: value }, `Editar ${key}`, save) }
function setPhysical(key, value, save=false) {
  set({ mat: { physical: { [key]: value } } }, `Editar ${key}`, save)
}
function create() {
  const m = createMaterial(effective.value, 'Assets/Materials', props.obj.type === 'primitive' && effective.value.mat?.shader === 'builtin:blockout' ? 'Blockout.material' : 'Material.material')
  choose(m.id)
  selectProjectResource('material', m)
}
function choose(id) { if (props.slotChoose) return props.slotChoose(id); if (!id) makeMaterialLocal(props.obj.id); else assignMaterial(props.obj.id, id) }
const panel = ref(null), materialSelect = ref(null), texturePreview = ref('')
const importedMap = key => inheritedModelMap(props.slotOriginal ? { ...effective.value, inheritImportedMaps: true } : effective.value, props.slotImported, key)
const mapValue = key => effective.value.mat?.maps?.[key] || (importedMap(key) ? '__imported__' : '')
const orderedMaps = computed(() => (props.resourceId ? ['albedo','metallic','roughness','normal','ao','emission'] : ['albedo','roughness','metallic','normal','ao','emission']).map(key => MODEL_MAPS.find(map => map.key === key)))
const compactMapLabels = { albedo:'Albedo', normal:'Normal Map', roughness:'Roughness', metallic:'Metallic', ao:'Occlusion', emission:'Emission' }
watch([() => effective.value.mat?.maps?.albedo || '', () => store.project?.id, () => props.slotEdit ? importedMap('albedo')?.image?.src : '', skybox], async ([id, projectId, importedUrl, environmental], _, onCleanup) => {
  let valid = true
  onCleanup(() => { valid = false })
  texturePreview.value = ''
  if (environmental) return
  if (!id || !projectId) { if (typeof importedUrl === 'string') texturePreview.value = importedUrl; return }
  try { const url = await assetUrl(id, projectId); if (valid) texturePreview.value = url || '' } catch { /* La esfera conserva el color si no se puede leer la imagen. */ }
}, { immediate: true })
const mapPreviews = ref({})
const textureName = key => textures.value.find(t => t.id === effective.value.mat?.maps?.[key])?.name || 'None (Texture)'
watch([() => JSON.stringify(effective.value.mat?.maps || {}), () => store.project?.id, skybox], async ([serialized, projectId, environmental], _, onCleanup) => {
  let valid = true
  onCleanup(() => { valid = false })
  mapPreviews.value = {}
  if (!serialized || !projectId || environmental) return
  const maps = JSON.parse(serialized)
  for (const key of ['normal','roughness','metallic','ao','emission']) {
    const id = maps[key]
    if (!id) continue
    try { const url = await assetUrl(id, projectId); if (!valid) return; if (url) mapPreviews.value[key] = url }
    catch { if (!valid) return }
  }
}, { immediate: true })
const previewExpanded = ref(true), renderPreview = ref(true), previewError = ref('')
const environmentPreview = ref(''), environmentLoading = ref(false)
const environmentRequest = computed(() => ({ project:store.project, material:effective.value, assetRevision:store.assetRev, assetImage, assetData }))
const environmentKey = computed(() => skybox.value && store.project && environmentAssetId.value ? materialThumbnailKey(environmentRequest.value) : '')
watch([skybox, () => props.resourceId, () => store.project?.id], () => {
  previewError.value = ''; renderPreview.value = !skybox.value
})
watch(previewExpanded, open => { renderPreview.value = open && !skybox.value; if (!open) previewError.value = '' })
watch([environmentKey, previewExpanded, panel], async ([key, expanded, element], _, onCleanup) => {
  let active = true, release
  onCleanup(() => { active = false; release?.() })
  environmentPreview.value = ''; environmentLoading.value = false
  if (!skybox.value) return
  previewError.value = ''
  if (!key || !expanded || !element?.ownerDocument) return
  environmentLoading.value = true
  try {
    const service = materialThumbnailService(element.ownerDocument)
    release = service.acquire()
    const url = await service.request(environmentRequest.value, () => active, 'panorama')
    if (active) {
      if (!url) throw Error('Environment preview unavailable')
      environmentPreview.value = url
    }
  } catch (error) { if (active) previewError.value = String(error?.message || error) }
  finally { if (active) environmentLoading.value = false }
}, { immediate:true, flush:'post' })
const materialChoice = computed(() => props.slotOriginal ? '__original__' : resource.value?.id || '')
function selectMaterial(value) { if (value === '__original__') props.slotRestore?.(); else choose(value) }
async function focusMaterial() {
  if (props.slotEdit && panel.value) panel.value.open = true
  await nextTick()
  materialSelect.value?.focus()
  try { materialSelect.value?.showPicker?.() } catch { /* El selector sigue disponible mediante teclado. */ }
}
function openSlotMenu(event) {
  const button = event.currentTarget
  const r = button.getBoundingClientRect()
  store.menu = { x:r.left, y:r.bottom+2, returnFocus:button, items:[
    { label:'Asignar material…', icon:'sphere', run:focusMaterial },
    { label:'Hacer local', icon:'copy', disabled:!props.slotOriginal && !shared.value, run:() => choose('') },
    { label:'Guardar como recurso…', icon:'save', run:create },
    { label:'Editar recurso…', icon:'sliders', disabled:!shared.value, run:() => { if (resource.value) openMaterialEditor(resource.value.id) } },
    ...(props.slotEdit ? [{ sep:true },
      { label:'Restaurar original', icon:'refresh', disabled:props.slotOriginal, run:() => props.slotRestore?.() }] : []),
  ] }
}

</script>

<template>
  <component :is="slotEdit ? 'details' : 'div'" ref="panel" :open="slotEdit ? true : undefined" class="mr" :class="{ 'mr-primitive': primitiveLayout, 'mr-model': slotEdit, 'mr-node': nodeMaterial, 'mr-asset': resourceId }" data-testid="material-resource-panel">
    <component :is="slotEdit ? 'summary' : 'div'" v-if="slotEdit || nodeMaterial" :class="slotEdit ? 'mr-slot-heading' : 'mr-node-heading'" :data-testid="slotEdit ? 'model-material-heading' : 'node-material-heading'">
      <Icon v-if="slotEdit" name="chevron-right" :size="12" class="mr-slot-chevron" />
      <span class="mr-sphere-stage" data-tooltip="Miniatura del material">
        <MaterialThumbnail class="mr-sphere" :material="effective" :texture-url="texturePreview" :original="slotImported" :inherit-imported="slotOriginal || effective.inheritImportedMaps === true" />
      </span>
      <span class="mr-identity"><b :title="slotEdit ? slotName : title">{{ slotEdit ? slotName : title }}</b><small v-if="slotEdit || shared" :title="shared ? `${resource.name} · Los cambios afectan a todos sus usuarios` : ''">{{ shared ? 'Shared' : slotOriginal ? 'Imported' : 'Local' }}</small></span>
      <Icon v-if="slotEdit && !slotUv" name="help" :size="13" data-tooltip="Este slot no tiene coordenadas UV" />
      <button type="button" class="mr-more" :data-testid="slotEdit ? 'model-material-menu' : 'node-material-menu'" aria-label="Acciones del material" aria-haspopup="menu" data-tooltip="Acciones del material" @click.stop.prevent="openSlotMenu"><Icon name="more" :size="16" /></button>
    </component>
    <div v-if="slotEdit" class="field mr-slot-picker"><label>Material</label>
      <ResourceDropSlot :kinds="['material']" :accepted-ids="materials.map(m => m.id)" @assign="choose">
        <select ref="materialSelect" aria-label="Material del slot" :value="materialChoice" @change="selectMaterial($event.target.value)">
          <option value="__original__">{{ slotName }}</option><option value="">Local</option>
          <option v-for="m in materials" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
      </ResourceDropSlot>
    </div>
    <div v-if="!resourceId && !slotEdit" class="field"><label>Material</label>
      <ResourceDropSlot :kinds="['material']" :accepted-ids="materials.map(m => m.id)" @assign="choose">
        <select ref="materialSelect" aria-label="Recurso de material" :value="resource?.id || ''" @change="choose($event.target.value)">
          <option value="">{{ slotOriginal ? 'Original' : 'Local (no asset)' }}</option>
          <option v-for="m in materials" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
      </ResourceDropSlot>
    </div>
    <MaterialShader :obj="effective" :edit="set" :resource="!!resourceId" :shared-id="resource?.id || ''" />
    <template v-if="!skybox">
    <div v-if="standard" class="field mr-rendering-mode"><label>Rendering Mode</label>
      <select aria-label="Rendering Mode" :value="effective.mat?.renderingMode || 'auto'" @change="set({mat:{renderingMode:$event.target.value}},'Rendering mode')">
        <option value="auto">Auto</option><option value="opaque">Opaque</option><option value="cutout">Cutout</option><option value="fade">Fade</option><option value="transparent">Transparent (Premultiplied)</option>
      </select>
    </div>
    <div v-if="standard && effective.mat?.renderingMode === 'cutout'" class="field"><label>Alpha Cutoff</label><NumberField :model-value="effective.mat?.alphaCutoff ?? .5" :min="0" :max="1" :step=".01" @update:model-value="set({mat:{alphaCutoff:$event}},'Alpha cutoff',false)" @commit="commit('Alpha cutoff')" /></div>
    <component :is="slotEdit ? 'div' : 'details'" class="mr-group mr-properties" :open="slotEdit ? undefined : (!resourceId || standard)"><summary v-if="!slotEdit">{{ resourceId && !standard ? 'Base Surface' : 'Main Maps' }}</summary>
      <div v-for="map in orderedMaps" :key="map.key" class="field mr-map-row">
        <label :title="map.label">{{ compactMapLabels[map.key] }}</label>
        <div class="mr-map-controls">
          <div class="mr-map-slot">
            <ResourceDropSlot :kinds="['texture']" :accepted-ids="textures.map(t => t.id)" @assign="setMap(map.key,$event)" :title="textureName(map.key)">
              <span class="mr-map-thumbnail"><img v-if="map.key === 'albedo' ? texturePreview : mapPreviews[map.key]" :src="map.key === 'albedo' ? texturePreview : mapPreviews[map.key]" alt="" draggable="false" /><Icon v-else-if="effective.mat?.maps?.[map.key]" name="image" :size="13" /></span>
              <select :aria-label="resourceId ? compactMapLabels[map.key] + ' texture' : map.label" :value="slotEdit ? mapValue(map.key) : effective.mat?.maps?.[map.key] || ''" @change="setMap(map.key,$event.target.value)">
                <option v-if="slotEdit && importedMap(map.key)" value="__imported__" disabled>Imported</option>
                <option value="">None</option><option v-for="t in textures" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </ResourceDropSlot>
          </div>
          <div v-if="map.key === 'albedo'" class="mr-map-value">
            <ColorInput :value="effective.color" @input="setField('color',$event.target.value)" @change="commit('Color de material')" />
            <PropertyKey v-if="canKey('color')" label="Albedo" :available="true" :marked="marked('color')" @insert="emit('insert-key', keyId('color'))" />
          </div>
          <div v-else-if="map.key === 'roughness' || map.key === 'metallic'" class="mr-map-value">
            <input type="range" min="0" max="1" step="0.01" :aria-label="compactMapLabels[map.key] + ' slider'" :value="effective[map.key]" @input="setField(map.key,Number($event.target.value))" @change="commit('Material properties')" />
            <NumberField :model-value="effective[map.key] ?? 0" :min="0" :max="1" :step="0.01" @update:model-value="setField(map.key,$event)" @commit="commit('Propiedades del material')" />
            <PropertyKey v-if="canKey(map.key)" :label="compactMapLabels[map.key]" :available="true" :marked="marked(map.key)" @insert="emit('insert-key', keyId(map.key))" />
          </div>
          <small v-else-if="effective.mat?.maps?.[map.key]" class="mr-map-name" :title="textureName(map.key)">{{ textureName(map.key) }}</small>
        </div>
      </div>
      <template v-if="standard && (!slotEdit || slotUv)">
        <div v-if="effective.mat?.maps?.normal || importedMap('normal')" class="field"><label>Normal Strength</label><NumberField aria-label="Normal Strength" :model-value="normalStrength" :min="0" :max="4" :step=".05" @update:model-value="setNormalStrength" @commit="commit('Normal strength')" /></div>
        <div v-if="effective.mat?.maps?.ao || importedMap('ao')" class="field"><label>Occlusion Strength</label><NumberField aria-label="Occlusion Strength" :model-value="mapFactors.occlusion ?? (importedMap('ao') ? slotImported?.aoMapIntensity ?? 1 : 1)" :min="0" :max="1" :step=".05" @update:model-value="setMapFactor('occlusion',$event)" @commit="commit('Occlusion strength')" /></div>
        <div class="field"><label>Emission Color</label><ColorInput :value="mapFactors.emissionColor || (importedMap('emission') && slotImported?.emissive ? '#'+slotImported.emissive.getHexString() : effective.mat?.maps?.emission ? '#ffffff' : '#000000')" @input="setMapFactor('emissionColor',$event.target.value)" @change="commit('Emission color')" /></div>
        <div class="field"><label>Emission Intensity</label><NumberField aria-label="Emission Intensity" :model-value="mapFactors.emissionIntensity ?? (importedMap('emission') ? slotImported?.emissiveIntensity ?? 1 : 1)" :min="0" :max="100" :step=".1" @update:model-value="setMapFactor('emissionIntensity',$event)" @commit="commit('Emission intensity')" /></div>
      </template>
      <div v-if="standard && (!slotEdit || slotUv)" class="mr-uv-fields">
        <div v-for="key in ['tiling','offset']" :key="key" class="field mr-uv-row">
          <label>{{ key === 'tiling' ? 'Tiling' : 'Offset' }}</label>
          <div class="mr-uv-values">
            <NumberField v-for="(axis,index) in ['X','Y']" :key="axis" :label="axis" :aria-label="key + ' ' + axis" :model-value="materialUV[key][index]" :step="0.1" @update:model-value="setUV(key,index,$event)" @commit="commit('Material UV')" />
          </div>
        </div>
      </div>
      <div class="field"><label>Opacity</label><NumberField :model-value="effective.opacity ?? 1" :min="0.05" :max="1" :step="0.01" @update:model-value="setField('opacity',$event)" @commit="commit('Propiedades del material')" /><PropertyKey v-if="canKey('opacity')" label="Opacity" :available="true" :marked="marked('opacity')" @insert="emit('insert-key', keyId('opacity'))" /></div>
    </component>
    <details v-if="!slotEdit" class="mr-group"><summary>Secondary Maps · Surface Detail</summary>
      <MaterialSurfaceDetail :obj="effective" :edit="set" />
    </details>
    <details v-if="!slotEdit" class="mr-group"><summary>Rain Runoff</summary>
      <p class="hint">Static surfaces over physical water regions only.</p>
      <div class="field"><label>Enabled</label><input type="checkbox" :checked="runoff.enabled" @change="setRunoff('enabled',$event.target.checked,true)" /></div>
      <div class="field"><label>Retention (mm)</label><NumberField :model-value="runoff.retentionMm" :min="0" :max="1000" :step="1" @update:model-value="setRunoff('retentionMm',$event)" @commit="commit('Retención de lluvia')" /></div>
      <div class="field"><label>Runoff (m/s)</label><NumberField :model-value="runoff.runoffMps" :min="0" :max="20" :step="0.05" @update:model-value="setRunoff('runoffMps',$event)" @commit="commit('Velocidad de escurrimiento')" /></div>
    </details>
    <details class="mr-group"><summary>{{ slotEdit ? 'Advanced Properties' : 'Advanced Options' }}</summary>
      <div class="field" v-for="f in fields" :key="f.key"><label>{{ f.label }}</label>
        <NumberField :model-value="physical[f.key]" :min="f.min" :max="f.max" :step="f.step" @update:model-value="setPhysical(f.key,$event)" @commit="commit('Material físico')" />
      </div>
      <div class="field"><label>Sheen Color</label><ColorInput :value="physical.sheenColor" @input="setPhysical('sheenColor',$event.target.value)" @change="commit('Material físico')" /></div>
    </details>

    </template>
    <details v-if="resourceId" class="mr-group mr-preview-group" :open="previewExpanded" @toggle="previewExpanded = $event.target.open"><summary>Preview</summary>
      <div class="mr-preview-toolbar" v-if="previewExpanded">
        <span>{{ skybox ? 'Environment' : renderPreview ? 'Rendered material' : 'Material thumbnail' }}</span>
        <button v-if="!skybox && !store.ui?.shaderWorkspace" type="button" @click="renderPreview = !renderPreview; previewError = ''">{{ renderPreview ? 'Thumbnail' : 'Render Preview' }}</button>
      </div>
      <div v-if="previewExpanded" class="mr-large-preview">
        <template v-if="skybox"><img v-if="environmentPreview" class="mr-environment-preview" :src="environmentPreview" alt="Environment preview" data-preview-state="ready" /><span v-else class="hint" :data-preview-state="environmentLoading ? 'loading' : previewError ? 'error' : 'empty'">{{ environmentLoading ? 'Loading…' : previewError ? 'Preview unavailable' : 'No environment texture assigned' }}</span></template>
        <ShaderPreview v-else-if="renderPreview && !store.ui?.shaderWorkspace" :key="`${store.project?.id}:${resourceId}`" :material-id="resourceId" material-preview :size="220" @error="previewError = $event" />
        <MaterialThumbnail v-else class="mr-sphere" :material="effective" :texture-url="texturePreview" :original="slotImported" :inherit-imported="slotOriginal || effective.inheritImportedMaps === true" />
      </div>
      <small v-if="!skybox && (!renderPreview || store.ui?.shaderWorkspace)" class="hint">Thumbnail</small>
      <small v-if="previewError" class="hint" role="alert">{{ previewError }}</small>
    </details>
  </component>
</template>

<style scoped>
.mr { display:flex; flex-direction:column; gap:10px; }
.mr-identity { display:flex; flex-direction:column; min-width:0; gap:3px; }
.mr-identity b { font-size:12px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.mr-identity small { font-size:10px; color:var(--text-3); }
.mr .field { display:flex; align-items:center; gap:8px; margin-top:7px; }
.mr .field label { flex:0 0 95px; font-size:11px; color:var(--text-2); }
.mr .field select,.mr .field :deep(input) { min-width:0; flex:1; }
.mr-group { border-top:1px solid var(--hair); padding-top:8px; }
.mr-group summary { cursor:pointer; font-size:12px; font-weight:600; }
.mr-group > :not(summary) { margin-top:6px; }
/* S01: la variante solo afecta la presentación en el Inspector de primitivas. */
.mr.mr-primitive { gap: 8px; min-width: 0; }
.mr.mr-primitive .mr-identity { overflow: hidden; }
.mr.mr-primitive .mr-identity small { color: var(--text-2); line-height: 1.35; }
.mr.mr-primitive .mr-group { padding: 0; margin: 0; border: 1px solid var(--hair); border-radius: 3px; min-width: 0; }
.mr.mr-primitive .mr-group > summary { padding: 7px 9px; background: var(--g-700); color: var(--text); min-height: 27px; }
.mr.mr-primitive .mr-group[open] > summary { border-bottom: 1px solid var(--hair); }
.mr.mr-primitive .mr-group > :not(summary) { margin: 7px 9px; }
.mr.mr-primitive .mr-group summary:focus-visible { outline: 2px solid var(--blue-hi); outline-offset: -2px; }
.mr.mr-primitive .mr-group summary:hover { background: var(--g-600); }
.mr.mr-primitive .mr-group .field { min-width: 0; }
.hint { color:var(--text-3); font-size:11px; line-height:1.5; margin:0; }
/* La variante de slots mantiene los controles del Inspector y un único encabezado. */
.mr-large-preview { min-height:156px; display:grid; place-items:center; background:var(--g-850,#171a20); border:1px solid var(--hair); }
.mr-large-preview .mr-sphere { width:116px; height:116px; }
.mr-model { display:block; min-width:0; margin:5px 0; border:1px solid var(--hair); border-radius:4px; overflow:hidden; }
.mr-model > :not(summary) { margin:0 8px 7px; }
.mr-model:not([open]) > :not(summary) { display:none; }
.mr-slot-heading { display:flex; align-items:center; gap:7px; min-width:0; padding:6px; cursor:pointer; list-style:none; }
.mr-slot-heading::-webkit-details-marker { display:none; }
.mr-slot-heading:hover { background:var(--g-700); }
.mr-model[open] .mr-slot-heading { border-bottom:1px solid var(--hair); }
.mr-model[open] .mr-slot-chevron { transform:rotate(90deg); }
.mr-slot-chevron { flex:none; color:var(--text-3); }
.mr-sphere-stage { width:42px; height:42px; flex:none; display:grid; place-items:center; background:var(--g-850,#171a20); border-radius:3px; }
.mr-model .mr-identity { flex:1; gap:2px; }
.mr-model .mr-identity small { font-size:10px; color:var(--text-3); }
.mr-more { flex:none; display:grid; place-items:center; width:25px; height:25px; padding:0; background:transparent; border:1px solid transparent; color:var(--text-2); }
.mr-more:hover,.mr-more:focus-visible { background:var(--g-700); border-color:var(--hair); }
.mr-model .field { display:grid; grid-template-columns:minmax(0,42%) minmax(0,1fr); gap:6px; align-items:center; margin-top:5px; min-width:0; }
.mr-model .field > label { min-width:0; overflow-wrap:anywhere; }
.mr-model .field select { width:100%; min-width:0; }
.mr-model .mr-slot-picker { margin-top:7px; }
.mr-model .mr-properties { border:0; padding:0; }
.mr-model .mr-group:not(.mr-properties) { padding-top:6px; }
.mr-model .mr-group summary { font-size:11px; font-weight:600; }
.mr-model .mr-group > :not(summary) { margin-top:5px; }
.mr.mr-node { gap: 5px; }
.mr-node-heading { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 0 1px 3px; }
.mr-node-heading .mr-sphere-stage { width: 34px; height: 34px; background: transparent; }
.mr-node-heading .mr-sphere { width: 29px; height: 29px; }
.mr-node-heading .mr-identity { flex: 1; overflow: hidden; gap: 1px; }
.mr.mr-node .mr-group { border: 0; border-top: 1px solid var(--hair-soft); border-radius: 0; padding: 3px 0 0; margin: 0; min-width: 0; }
.mr.mr-node .mr-group > summary { padding: 5px 0; min-height: 23px; background: transparent; border: 0; font-size: 11px; }
.mr.mr-node .mr-group > :not(summary) { margin: 3px 0; }
.mr.mr-node .field { display: grid; grid-template-columns: minmax(0, var(--lf-property-label-width, 112px)) minmax(0, 1fr); gap: 5px; min-width: 0; }
.mr.mr-node .field:has(> .property-key) { grid-template-columns: minmax(0, var(--lf-property-label-width, 112px)) minmax(0, 1fr) 22px; }
.mr-node .field > label { overflow-wrap: anywhere; min-width: 0; }
@container insp (max-width: 260px) {
  .mr.mr-node .field { grid-template-columns: minmax(0, 1fr); }
  .mr.mr-node .field:has(> .property-key) { grid-template-columns: minmax(0, 1fr) 22px; }
  .mr.mr-node .field:has(> .property-key) > label { grid-column: 1 / -1; }
}
.mr-asset { gap:5px; min-width:0; }
.mr-asset .mr-group { padding-top:5px; }
.mr-asset .field { display:grid; grid-template-columns:minmax(0, 38%) minmax(0,1fr); gap:5px; margin:3px 0; }
.mr-asset .field label { min-width:0; overflow-wrap:anywhere; }
.mr-asset .field select { width:100%; }
.mr-asset .mr-group > :not(summary) { margin-top:3px; }
.mr-asset .mr-large-preview { min-height:140px; }
.mr-map-controls { min-width:0; display:flex; flex-direction:column; flex:1; gap:3px; }
.mr-map-slot,.mr-map-value { display:flex; align-items:center; min-width:0; gap:4px; }
.mr-map-slot :deep(.resource-drop-slot) { flex:1; min-width:0; }
.mr-map-slot select { width:100%; }
.mr-map-thumbnail { display:grid; place-items:center; flex:none; width:22px; height:22px; border:1px solid var(--hair); background:var(--g-850,#171a20); overflow:hidden; color:var(--text-3); }
.mr-map-thumbnail img { width:100%; height:100%; object-fit:cover; }
.mr-map-value input[type=range] { width:0; flex:1 1 64px; padding:0; }
.mr-map-value :deep(.nf) { flex:0 1 52px; min-width:0; }
.mr-model .mr-map-value :deep(.nf) { flex:1; }
.mr .field.mr-map-row { display:grid; grid-template-columns:25px minmax(40px,1fr) minmax(0,1.2fr); align-items:center; gap:5px; min-height:25px; }
.mr .mr-map-row > label { grid-column:2; grid-row:1; padding:0; }
.mr .mr-map-controls { display:contents; }
.mr .mr-map-slot { grid-column:1; grid-row:1; }
.mr .mr-map-slot :deep(.resource-drop-slot) { position:relative; width:25px; height:25px; }
.mr .mr-map-slot select { position:absolute; inset:0; width:100%; height:100%; appearance:none; background:transparent; color:transparent; border:0; padding:0; cursor:pointer; }
.mr .mr-map-slot :deep(.resource-drop-slot)::after { content:"▾"; position:absolute; right:0; bottom:0; pointer-events:none; font-size:9px; background:var(--g-800); color:var(--text-2); }
.mr .mr-map-slot select option { color:var(--text); background:var(--g-800); }
.mr .mr-map-slot :deep(.resource-drop-slot:focus-within) { outline:1px solid var(--blue-hi); }
.mr .mr-map-value,.mr .mr-map-name { grid-column:3; grid-row:1; min-width:0; }
.mr-map-name { color:var(--text-3); font-size:10px; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.mr-preview-toolbar { display:flex; align-items:center; justify-content:space-between; gap:4px; min-width:0; font-size:11px; color:var(--text-2); }
.mr-preview-toolbar span { min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.mr-preview-toolbar button { flex:none; font-size:10px; }
.mr-environment-preview { width:100%; max-width:100%; height:auto; display:block; }
.mr-preview-group .mr-large-preview:has(.sp) { height:220px; display:flex; }
.mr-preview-group .mr-large-preview > .hint { padding:8px; overflow-wrap:anywhere; text-align:center; }
.mr-uv-values { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; min-width:0; }
</style>
