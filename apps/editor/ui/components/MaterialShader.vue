<script setup>
// Shader del material de un objeto: elección de shader, mapeo de texturas y propiedades declaradas por el shader (formulario generado).
import { computed } from 'vue'
import { store, updateObject, openShaderEditor, changeMaterialShader } from '../../../authoring/store.js'
import { findShader, infoOf, listShaders } from '../../../../engine/runtime/render/pbr.js'
import { SKYBOX_SHADER_ID, STANDARD_SHADER_ID, isSkyboxTexture, compatibleMaterialParams } from '../../../../engine/runtime/render/material-resource.js'
import { isEnvironmentImage } from '../../../../engine/runtime/render/environment-texture.js'
import { DEFAULT_SHADER_ID } from '../../../../engine/runtime/render/shaderlib.js'
import ParamForm from './ParamForm.vue'
import ResourceDropSlot from './ResourceDropSlot.vue'

const props = defineProps({ obj: { type: Object, required: true }, edit: { type: Function, default: null }, resource: { type: Boolean, default: false }, sharedId: { type: String, default: "" } })
const patchMaterial = (patch, label) => props.edit ? props.edit(patch, label) : updateObject(props.obj.id, patch, { label })
const mat = computed(() => props.obj.mat || {})
const options = computed(() => listShaders(store.project?.shaders || []))
const effectiveId = computed(() => mat.value.shader || store.project?.render?.shader || DEFAULT_SHADER_ID)
const doc = computed(() => findShader(effectiveId.value, store.project?.shaders || []))
const classic = computed(() => mat.value.shader === STANDARD_SHADER_ID || (store.project?.render?.look === 'clasico' && !mat.value.shader))
const info = computed(() => (doc.value ? infoOf(doc.value.code) : { params: [], description: '' }))
const detailParams = new Set(['uNormal','uNormalStrength','uMicro','uMicroScale','uHeight','uBumpStrength'])
const params = computed(() => info.value.params.filter((p) => !(doc.value?.id === 'builtin:realista' && detailParams.has(p.key))).map((p) => ({ key: p.key, label: p.label, type: p.type, hint: p.hint, min: p.min, max: p.max, step: p.step })))
const values = computed(() => {
  const v = {}
  for (const p of info.value.params) v[p.key] = (p.type === 'sampler2D' || p.type === 'texture' ? Object.hasOwn(mat.value.params || {}, p.key) : mat.value.params?.[p.key] != null) ? mat.value.params[p.key] : (p.type === 'color' ? p.defHex : p.def)
  return v
})
const projectDoc = computed(() => (store.project?.shaders || []).find((s) => s.id === mat.value.shader))
const materialShaderIds = computed(() => (store.project?.shaders || []).filter(s => s.graph?.target !== 'post').map(s => s.id))
const skybox = computed(() => mat.value.shader === SKYBOX_SHADER_ID)
const environmentAssets = computed(() => (store.project?.assets || []).filter(isSkyboxTexture))
async function setShader(id, event) {
  const old = mat.value.shader || ''
  if (id === old) return
  const nextDoc = findShader(id, store.project?.shaders || [])
  const nextFields = id === STANDARD_SHADER_ID || !nextDoc ? [] : infoOf(nextDoc.code).params
  const accepted = props.resource || props.sharedId
    ? await changeMaterialShader(props.sharedId || props.obj.id, id)
    : patchMaterial({ mat: { ...mat.value, shader: id, params: compatibleMaterialParams(mat.value.params, classic.value ? [] : info.value.params, nextFields) } }, 'Change shader')
  if (accepted === false && event?.target) event.target.value = mat.value.shader || ''
}
const selectedEnvironmentImage = computed(() => isEnvironmentImage(environmentAssets.value.find(a => a.id === mat.value.environment?.assetId)))
const setEnvironment = assetId => patchMaterial({ mat: { environment: { assetId, mapping: mat.value.environment?.mapping || 'auto' } } }, 'Assign environment texture')
const setProjection = mapping => patchMaterial({ mat: { environment: { ...mat.value.environment, mapping } } }, 'Change environment projection')
const setMapping = (m) => patchMaterial({ mat: { ...mat.value, mapping: m } }, 'Mapeo de texturas')
function change(key) {
  patchMaterial({ mat: { ...mat.value, params: { ...(mat.value.params || {}), [key]: values.value[key] } } }, 'Propiedad del shader')
}
// ParamForm modifica `values` en sitio; usamos un objeto proxy que escribe directamente en el material del objeto
const proxy = computed(() => new Proxy({}, {
  get: (_, k) => values.value[k],
  set: (_, k, v) => { patchMaterial({ mat: { ...mat.value, params: { ...(mat.value.params || {}), [k]: v } } }, 'Propiedad del shader'); return true },
}))
void change
</script>

<template>
  <div class="ms">
    <div class="field"><label>Shader</label>
      <ResourceDropSlot :kinds="['shader']" :accepted-ids="materialShaderIds" @assign="setShader">
        <select aria-label="Shader" :value="mat.shader || ''" @change="setShader($event.target.value, $event)">
          <option v-if="!resource || !mat.shader" value="">Inherit Project Shader</option>
          <option :value="STANDARD_SHADER_ID">Standard</option>
          <option v-if="resource" :value="SKYBOX_SHADER_ID">Skybox / HDRI</option>
          <optgroup label="Specialized" v-if="options.some(o => o.builtin)"><option v-for="o in options.filter(x => x.builtin)" :key="o.id" :value="o.id">{{ o.name }}</option></optgroup>
          <optgroup label="Custom" v-if="options.some(o => !o.builtin)"><option v-for="o in options.filter(x => !x.builtin)" :key="o.id" :value="o.id">{{ o.name }}</option></optgroup>
        </select>
      </ResourceDropSlot>
    </div>
    <template v-if="skybox">
      <div class="field"><label>Texture</label>
        <ResourceDropSlot :kinds="['file','texture']" :accepted-ids="environmentAssets.map(a => a.id)" @assign="setEnvironment">
          <select aria-label="Environment texture" :value="mat.environment?.assetId || ''" @change="setEnvironment($event.target.value)">
            <option value="">None (Environment Texture)</option><option v-for="a in environmentAssets" :key="a.id" :value="a.id">{{ a.name }}</option>
          </select>
        </ResourceDropSlot>
      </div>
      <div v-if="selectedEnvironmentImage" class="field"><label>Mapping</label>
        <select aria-label="Environment projection" :value="mat.environment?.mapping || 'auto'" @change="setProjection($event.target.value)">
          <option value="auto">Auto</option><option value="panoramic">Equirectangular</option><option value="cross-horizontal">Horizontal Cross</option><option value="cross-vertical">Vertical Cross</option>
        </select>
      </div>
    </template>
    <details v-else-if="!classic" open class="shader-properties"><summary>Shader Properties</summary>
      <div class="field"><label>Mapping</label>
        <select :value="mat.mapping === 'object' ? 'object' : 'world'" @change="setMapping($event.target.value)">
          <option value="world">World</option>
          <option value="object">Object</option>
        </select>
      </div>
      <ParamForm v-if="params.length" :params="params" :values="proxy" />
      <p v-if="info.description" class="hint">{{ info.description }}</p>
      <button v-if="projectDoc" class="mini" @click="openShaderEditor(projectDoc.id)">{{ projectDoc.graph ? 'Open Shader Graph…' : 'Open Shader…' }}</button>
    </details>
  </div>
</template>

<style scoped>
.ms { display: flex; flex-direction: column; gap: 5px; }
.field { display: flex; align-items: center; gap: 8px; min-width: 0; }
.field label { flex: 0 0 78px; color: var(--text-2); font-size: 12px; }
.field select { flex: 1; min-width: 0; max-width: 100%; width: 100%; }
.field :deep(.resource-drop-slot) { flex: 1 1 0; min-width: 0; }
.hint { margin: 0; font-size: 11px; color: var(--text-2); }
.mini { align-self: flex-start; }
.shader-properties { border-top:1px solid var(--hair); padding-top:5px; }
.shader-properties > :not(summary) { margin-top:5px; }
</style>
