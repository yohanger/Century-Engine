<!--
@author: ArielByx
Fecha: 30/11/2026
Descripcion del archivo: Inspector contextual del shader y sus propiedades GLSL, referencias de materiales y compilación.
-->
<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { EditorView } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { cpp } from '@codemirror/lang-cpp'
import { syntaxHighlighting } from '@codemirror/language'
import { darkPlus, darkPlusHighlight } from '../../../authoring/editor/theme.js'
import { store, selectProjectResource, openShaderEditor, createMaterial } from '../../../authoring/store.js'
import { parseShader, splitVertexStage } from '../../../../engine/runtime/render/shaderlib.js'
import { checkShader } from '../../../../engine/runtime/render/pbr.js'
import { compileGraph } from '../../../../engine/shared/shader-graph/compile.js'
import { assetIcon } from '../../../authoring/editor/asset-icon.js'

const props = defineProps({ entry: { type: Object, required: true } })
const doc = computed(() => props.entry.ref)
const graphResult = computed(() => doc.value.graph ? compileGraph(doc.value.graph, doc.value.name.replace(/\.glsl$/, '')) : null)
const code = computed(() => graphResult.value?.code ?? doc.value.code ?? '')
const info = computed(() => parseShader(code.value))
const target = computed(() => doc.value.graph?.target === 'post' || /^\s*\/\/\s*@post\b/m.test(code.value) ? 'Post Processing' : 'Surface')
const stages = computed(() => splitVertexStage(code.value))
const constants = computed(() => code.value.split('\n').filter(line => /^\s*const\s+\w+\s+\w+\s*=/.test(line)))
const materials = computed(() => (store.project?.materials || []).filter(material => material.mat?.shader === doc.value.id))
const compileStatus = ref('Not checked')
const codeOpen = ref(true), codeHost = ref(null)
let editor = null
const defaultValue = param => param.type === 'color' ? param.defHex : param.glsl === 'sampler2D' ? store.project?.assets?.find(a => a.id === param.def)?.name || param.def || 'None' : Array.isArray(param.def) ? param.def.join(', ') : String(param.def)
function releaseCode() { editor?.destroy(); editor = null }
function displayCode() {
  releaseCode()
  if (!codeOpen.value || !codeHost.value) return
  editor = new EditorView({parent: codeHost.value, state: EditorState.create({doc: code.value, extensions: [cpp(), darkPlus, syntaxHighlighting(darkPlusHighlight), EditorState.readOnly.of(true), EditorView.editable.of(false), EditorView.lineWrapping]})})
}
watch([code, codeHost, codeOpen], displayCode, { flush: 'post', immediate: true })
watch(code, () => { compileStatus.value = 'Not checked' })
onBeforeUnmount(releaseCode)
function compile() {
  if (graphResult.value?.errors.length) { compileStatus.value = graphResult.value.errors.map(error => error.message).join('\n'); return }
  if (target.value !== 'Surface') { compileStatus.value = 'Post-processing GPU validation is available in Shader Graph Preview; not checked here.'; return }
  const renderer = store.editor?.vp?.pipeline?.renderer
  if (!renderer) { compileStatus.value = 'Renderer unavailable — not checked'; return }
  try { compileStatus.value = checkShader(renderer, code.value) || 'Compiled successfully' }
  catch (error) { compileStatus.value = String(error.message || error) }
}
function makeMaterial() {
  if (target.value !== 'Surface' || store.locked) return
  const material = createMaterial({ mat: { shader: doc.value.id, mapping: 'object' } }, props.entry.folder, doc.value.name.replace(/\.[^.]+$/, '') + '.material')
  selectProjectResource('material', material)
}
function inspectMaterial(id) { store.projSel = { kind: 'material', id } }
</script>
<template>
  <div class="shader-inspector" data-testid="shader-resource-inspector">
    <div class="asset-heading"><img :src="assetIcon(entry)" alt=""/><strong :title="entry.name">{{ entry.name }}</strong><button type="button" @click="openShaderEditor(doc.id)">{{ doc.graph ? 'Open Shader Graph' : 'Open Shader' }}</button></div>
    <section class="sect" data-fold-id="shader-basic"><header>Basic</header><div class="fields">
      <div class="field"><label>Shader Name</label><span>{{ info.name || entry.name }}</span></div>
      <div class="field"><label>Source</label><span>{{ doc.graph ? 'Shader Graph' : 'GLSL' }}</span></div>
      <div class="field"><label>Target</label><span>{{ target }}</span></div>
      <div class="field"><label>Path</label><span>{{ entry.folder }}/{{ entry.file }}</span></div>
      <p v-if="info.description && !doc.graph" class="description">{{ info.description }}</p>
    </div></section>
    <section v-if="target === 'Surface'" class="sect" data-fold-id="shader-conditions"><header>Conditions</header><div class="fields">
      <div class="field"><label>Vertex Stage</label><span>{{ stages.vert ? 'Defined' : 'Default' }}</span></div>
      <div class="field"><label>Surface Stage</label><span>{{ /void\s+surface\s*\(/.test(stages.frag) ? 'Defined' : 'Missing' }}</span></div>
    </div></section>
    <section v-if="info.params.length" class="sect" data-fold-id="shader-properties"><header>Properties</header><div class="fields">
      <div v-for="param in info.params" :key="param.key" class="parameter"><label :title="param.key">{{ param.label }}</label><span class="type">{{ param.glsl }}</span><span :title="defaultValue(param)">{{ defaultValue(param) }}</span></div>
    </div></section>
    <section v-if="constants.length" class="sect" data-fold-id="shader-constants"><header>Constants</header><div class="fields"><code v-for="(line,index) in constants" :key="index">{{ line.trim() }}</code></div></section>
    <section v-if="info.params.length" class="sect" data-fold-id="shader-variables" data-fold-default="closed"><header>Variables</header><div class="fields"><div v-for="param in info.params" :key="param.key" class="field"><label>{{ param.uniform }}</label><span>{{ param.glsl }}</span></div></div></section>
    <section class="sect" data-fold-id="shader-source"><header>Source Code</header><div class="fields">
      <button type="button" @click="codeOpen = !codeOpen">{{ codeOpen ? 'Hide Code' : doc.graph ? 'View Generated Code' : 'View Source Code' }}</button>
      <div v-if="codeOpen" ref="codeHost" class="source-code" :aria-label="doc.graph ? 'Generated GLSL' : 'GLSL source'"></div>
      <small v-if="doc.graph">Generated GLSL · Read only</small>
    </div></section>
    <section class="sect" data-fold-id="shader-compile"><header>Compilation</header><div class="fields"><button type="button" @click="compile">Validate Shader</button><pre class="status">{{ compileStatus }}</pre></div></section>
    <section class="sect" data-fold-id="shader-references"><header>Material References</header><div class="fields"><span v-if="!materials.length">No shared material references</span><button v-for="material in materials" :key="material.id" type="button" @click="inspectMaterial(material.id)">{{ material.name }}</button></div></section>
    <div class="actions"><button v-if="target === 'Surface'" type="button" :disabled="store.locked" @click="makeMaterial">Create Material</button></div>
  </div>
</template>
<style scoped>
.shader-inspector { padding: 5px 8px; display:flex; flex-direction:column; gap:5px; min-width:0; font-size:12px; }
.asset-heading { display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap; }
.asset-heading img { width:24px; height:24px; object-fit:contain; }
.asset-heading strong { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.asset-heading button, .actions button, .fields button { min-height:23px; font-size:11px; }
.sect > header { background:var(--g-800); padding:4px 5px; font-weight:600; cursor:pointer; }
.fields { display:flex; flex-direction:column; gap:4px; padding:5px; }
.field { display:grid; grid-template-columns:minmax(72px, 40%) minmax(0,1fr); gap:6px; align-items:center; }
.field label,.parameter label { color:var(--text-2); overflow-wrap:anywhere; }
.field span,.parameter span { overflow-wrap:anywhere; }
.parameter { display:grid; grid-template-columns:minmax(0,1fr) minmax(44px,auto) minmax(0,1fr); gap:5px; align-items:center; }
.parameter .type { color:var(--text-3); font-size:10px; }
.source-code { height:190px; min-width:0; border:1px solid var(--hair); }
.source-code :deep(.cm-content) { padding:3px 0 8px; }
.source-code :deep(.cm-editor) { font-size:11px; }
.status, .fields code { white-space:pre-wrap; overflow-wrap:anywhere; margin:0; font-size:11px; }
.description { margin:0; color:var(--text-2); }
.actions { display:flex; justify-content:flex-end; }
.sect.closed > :not(header) { display:none; }
</style>
