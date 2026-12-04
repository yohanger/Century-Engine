<!--
@author: ArielByx
Fecha: 30/11/2026
Descripcion del archivo: Inspector contextual de activos con información de importación y vistas previas de recursos.
-->
<script setup>
import { computed, ref, shallowRef, watch, onBeforeUnmount } from 'vue'
import { store, assetData, applyTextureEnvironment, openScriptEditor, openUiEditor, openTimelineEditor } from '../../../authoring/store.js'
import { MIME } from '../../../authoring/state/files.js'
import { uid } from '../../../../engine/runtime/util.js'
import { assetIcon } from '../../../authoring/editor/asset-icon.js'
import { ENVIRONMENT_MAPPINGS, textureEnvironmentMapping, environmentPreviewUrl } from '../../../../engine/runtime/render/environment-texture.js'
import { normalizeTextureImport, importedTextureLayout, prepareTextureImage, importedTextureCanvas, requiresTexturePreparation } from '../../../../engine/runtime/render/texture-import.js'
import { decodeEnvironmentAsset } from '../../../../engine/integrations/radiance/environment-session.js'

const props = defineProps({ entry: { type: Object, required: true } })
const resource = computed(() => props.entry.ref)
const extension = computed(() => props.entry.name.split('.').pop().toLowerCase())
const texture = computed(() => props.entry.kind === 'texture')
const nativeEnvironment = computed(() => props.entry.kind === 'file' && ['hdr','exr','json'].includes(extension.value))
const mapping = ref(''), busy = ref(false), importError = ref(''), previewError = ref('')
const committedMapping = computed(() => textureEnvironmentMapping(resource.value))
const preview = ref(''), skyPreview = ref(''), size = ref(''), duration = ref(null), font = ref('')
const committedSettings = computed(() => normalizeTextureImport(resource.value.textureImport))
const settings = ref(normalizeTextureImport())
const sourceImage = shallowRef(null), channel = ref('rgb'), preparedPreview = ref(''), previewBusy = ref(false)
const sourceSize = computed(() => sourceImage.value ? [sourceImage.value.naturalWidth,sourceImage.value.naturalHeight] : null)
const importLayout = computed(() => sourceSize.value ? importedTextureLayout(...sourceSize.value,committedSettings.value) : null)
const importedInfo = computed(() => {
  const l = importLayout.value
  if (!l || committedMapping.value) return ''
  const bytes = l.width*l.height*4
  return `${l.width} × ${l.height} px · RGBA8 · ${(bytes/1048576).toFixed(2)} MiB (base level)`
})
const changed = computed(() => mapping.value !== committedMapping.value || JSON.stringify(settings.value) !== JSON.stringify(committedSettings.value))
watch(committedSettings, value => { settings.value = normalizeTextureImport(value) }, { immediate:true })
function revert() { mapping.value = committedMapping.value; settings.value = normalizeTextureImport(committedSettings.value); importError.value = '' }
const locked = computed(() => busy.value || store.locked)
const setType = value => { settings.value = {...normalizeTextureImport({...settings.value,type:value,colorSpace:['normal','single-channel'].includes(value)?'linear':'auto'})}; if(value!=='default')mapping.value='' }
function addRegion() {
  settings.value.regions ??= []
  settings.value.regions.push({id:uid('sprite'),name:`Sprite ${settings.value.regions.length+1}`,region:[0,0,1,1],pivot:[.5,.5]})
}
function setSpriteMode(mode) {
  if (mode === 'multiple') { settings.value.spriteMode = mode; if (!settings.value.regions?.length) addRegion() }
  else { delete settings.value.spriteMode; delete settings.value.regions }
}
const samplerFields = [ ['wrap','Wrap Mode',[['auto','Consumer Default'],['repeat','Repeat'],['clamp','Clamp'],['mirror','Mirror']]], ['filter','Filter Mode',[['auto','Consumer Default'],['point','Point'],['bilinear','Bilinear'],['trilinear','Trilinear']]], ['mipmaps','Generate Mip Maps',[['auto','Consumer Default'],['enabled','Enabled'],['disabled','Disabled']]] ]
const mappingLabels = { 'cross-horizontal': 'Horizontal Cross (4 × 3)', 'cross-vertical': 'Vertical Cross (3 × 4)', panoramic: 'Equirectangular (2:1)' }
const kindLabel = computed(() => ({texture:'Texture',model:'Model',audio:'Audio Clip',font:'Font',script:'Script',ui:'UI',scene:'Scene',prefab:'Prefab',timeline:'Timeline',animation:'Animation',file:'File'}[props.entry.kind] || props.entry.kind))
const lines = computed(() => typeof resource.value.code === 'string' ? resource.value.code.split('\n').length : null)
watch([committedMapping, () => props.entry.id, () => store.project?.id], ([value]) => { mapping.value = value; settings.value = normalizeTextureImport(committedSettings.value); skyPreview.value = '' }, { immediate:true })
watch(() => [store.project?.id, props.entry.id, props.entry.kind], async ([projectId,id,kind], _, cleanup) => {
  preview.value = ''; sourceImage.value = null; channel.value = 'rgb'; skyPreview.value = ''; size.value = ''; duration.value = null; font.value = ''; previewError.value = ''
  if (!['texture','audio','font'].includes(kind)) return
  let active = true, url = null, face = null
  cleanup(() => { active = false; if (url) URL.revokeObjectURL(url); if (face) document.fonts.delete(face) })
  try {
    const data = await assetData(id, projectId)
    if (!active) return
    if (!data) throw Error('Resource bytes unavailable')
    if (kind === 'font') {
      const family = `InspectorAssetFont-${crypto.randomUUID()}`
      const bytes = data.bytes instanceof ArrayBuffer ? data.bytes : await new Blob([data.bytes]).arrayBuffer()
      const loaded = await new FontFace(family, bytes).load()
      if (!active) return
      face = loaded; document.fonts.add(face); font.value = family
    } else {
      url = URL.createObjectURL(new Blob([data.bytes], { type: MIME[extension.value] || '' }))
      preview.value = url
      if (kind === 'texture') {
        const image = new Image(); image.src = url; await image.decode()
        if (active) { sourceImage.value=image; size.value=`${image.naturalWidth} × ${image.naturalHeight} px` }
      }
    }
  } catch (error) { if (active) previewError.value = String(error.message || error) }
}, { immediate:true })
watch([sourceImage, committedSettings, committedMapping, channel], async ([image,config,cube,display],_,cleanup) => {
  preparedPreview.value=''; previewBusy.value=false
  if (image) previewError.value = ''
  if (!image || cube || (!requiresTexturePreparation({textureImport:config}) && display === 'rgb')) return
  let active=true, url=null, canvas=null
  cleanup(()=>{active=false; if(url) URL.revokeObjectURL(url)})
  previewBusy.value=true
  try {
    const prepared = prepareTextureImage(image,{textureImport:config})
    const imported = importedTextureCanvas(prepared)
    canvas = document.createElement('canvas')
    const ratio = Math.min(1,512/Math.max(prepared.layout.width,prepared.layout.height))
    canvas.width=Math.max(1,Math.round(prepared.layout.width*ratio)); canvas.height=Math.max(1,Math.round(prepared.layout.height*ratio))
    const ctx=canvas.getContext('2d',{willReadFrequently:display !== 'rgb'})
    ctx.drawImage(imported,0,0,canvas.width,canvas.height)
    if (imported !== image) imported.width=imported.height=0
    if(display !== 'rgb') {
      const data=ctx.getImageData(0,0,canvas.width,canvas.height), c=['r','g','b','a'].indexOf(display)
      for(let i=0;i<data.data.length;i+=4) { const v=data.data[i+c]; data.data[i]=data.data[i+1]=data.data[i+2]=v; data.data[i+3]=255 }
      ctx.putImageData(data,0,0)
    }
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(Error('Preview encoding failed')),'image/png'))
    if(active) {url=URL.createObjectURL(blob);preparedPreview.value=url}
  } catch(error) {if(active)previewError.value=String(error.message||error)}
  finally {if(canvas)canvas.width=canvas.height=0;if(active)previewBusy.value=false}
},{immediate:true})
let skyRevision = 0
onBeforeUnmount(() => { skyRevision++ })
watch([committedMapping, () => props.entry.id, () => store.project?.id], () => { skyRevision++; skyPreview.value = '' })
watch(() => props.entry, () => { if (!busy.value) importError.value = '' })
async function loadSkyPreview() {
  const id = props.entry.id, projectId = store.project.id, revision = ++skyRevision
  previewError.value = ''
  try {
    const data = await assetData(id, projectId)
    const api = await import('../../../../engine/integrations/radiance/public-api.ts')
    const cube = await decodeEnvironmentAsset(data, api, committedMapping.value)
    if (skyRevision === revision && store.project?.id === projectId && props.entry.id === id) skyPreview.value = environmentPreviewUrl(cube, api)
  } catch (error) { if (skyRevision === revision) previewError.value = String(error.message || error) }
}
async function apply() {
  if (busy.value || !changed.value || store.locked) return
  busy.value = true; importError.value = ''
  try { await applyTextureEnvironment(props.entry.id, mapping.value, settings.value) }
  catch (error) { importError.value = String(error.message || error) }
  finally { busy.value = false }
}
</script>
<template>
  <div class="asset-inspector" data-testid="asset-inspector">
    <div class="asset-heading"><img :src="assetIcon(entry)" alt=""/><strong :title="entry.name">{{ entry.name }}</strong></div>
    <section v-if="!texture" class="sect" data-fold-id="asset-basic"><header>Basic</header><div class="fields">
      <div class="field"><label>Type</label><span>{{ kindLabel }}</span></div>
      <div class="field"><label>Path</label><span>{{ entry.folder }}/{{ entry.file }}</span></div>
      <div v-if="resource.bytes != null" class="field"><label>File Size</label><span>{{ resource.bytes.toLocaleString() }} B</span></div>
      <div v-if="size" class="field"><label>Dimensions</label><span>{{ size }}</span></div>
      <div v-if="duration != null" class="field"><label>Duration</label><span>{{ duration.toFixed(2) }} s</span></div>
      <div v-if="lines != null" class="field"><label>Lines</label><span>{{ lines }}</span></div>
      <div v-if="resource.execution" class="field"><label>Execution</label><span>{{ resource.execution }}</span></div>
      <div v-if="resource.objects || resource.count != null" class="field"><label>Nodes</label><span>{{ resource.objects?.length ?? resource.count }}</span></div>
      <div v-if="entry.kind === 'model' && resource.size" class="field"><label>Bounds</label><span>{{ resource.size.map(value=>Number(value).toFixed(2)).join(' × ') }} m</span></div>
      <div v-if="resource.duration != null && entry.kind !== 'audio'" class="field"><label>Duration</label><span>{{ resource.duration }} s</span></div>
      <button v-if="entry.kind === 'script'" type="button" @click="openScriptEditor(entry.id)">Open Script</button>
      <button v-if="entry.kind === 'ui'" type="button" @click="openUiEditor(entry.id)">Open UI</button>
      <button v-if="entry.kind === 'timeline'" type="button" @click="openTimelineEditor(entry.id)">Open Timeline</button>
    </div></section>
    <section v-if="texture" class="texture-settings" data-fold-id="texture-import">
      <div class="fields">
        <div class="field"><label>Texture Type</label><select :value="settings.type" aria-label="Texture type" :disabled="locked || !!mapping" @change="setType($event.target.value)"><option value="default">Default</option><option value="normal">Normal Map</option><option value="sprite">Sprite (2D and UI)</option><option value="single-channel">Single Channel</option></select></div>
        <div class="field"><label>Texture Shape</label><select :value="mapping ? 'cube' : '2d'" aria-label="Texture shape" :disabled="locked || settings.type !== 'default'" @change="mapping = $event.target.value === 'cube' ? 'cross-horizontal' : ''"><option value="2d">2D</option><option value="cube">Cube</option></select></div>
        <div v-if="mapping" class="field"><label>Mapping</label><select v-model="mapping" aria-label="Cubemap mapping" :disabled="locked"><option v-for="value in ENVIRONMENT_MAPPINGS" :key="value" :value="value">{{ mappingLabels[value] }}</option></select></div>
        <template v-if="settings.type === 'sprite' && !mapping">
          <div class="field"><label>Sprite Mode</label><select :value="settings.spriteMode || 'single'" aria-label="Sprite Mode" :disabled="locked" @change="setSpriteMode($event.target.value)"><option value="single">Single</option><option value="multiple">Multiple</option></select></div>
          <div class="field"><label>Pixels Per Unit</label><input type="number" min="1" max="100000" step="1" v-model.number="settings.pixelsPerUnit" aria-label="Pixels Per Unit" :disabled="locked" /></div>
          <div class="field"><label>Pivot</label><div class="vector-fields"><label v-for="(axis,index) in ['X','Y']" :key="axis">{{ axis }}<input v-model.number="settings.pivot[index]" type="number" min="0" max="1" step="0.01" :aria-label="'Pivot '+axis" :disabled="locked" /></label></div></div>
          <details v-if="settings.spriteMode !== 'multiple'" class="import-group"><summary>Sprite Region</summary><div class="field" v-for="(axis,index) in ['X','Y','Width','Height']" :key="axis"><label>{{ axis }}</label><input type="number" min="0" max="1" step="0.01" v-model.number="settings.region[index]" :aria-label="'Region '+axis" :disabled="locked" /></div></details>
          <details v-else class="import-group" open><summary>Sprite Regions</summary>
            <details v-for="(region,index) in settings.regions" :key="region.id" class="import-group"><summary>{{ region.name }}</summary>
              <div class="field"><label>Name</label><input v-model="region.name" :aria-label="'Region name '+(index+1)" :disabled="locked" /></div>
              <div v-for="(axis,i) in ['X','Y','Width','Height']" :key="axis" class="field"><label>{{ axis }}</label><input v-model.number="region.region[i]" :aria-label="'Region '+(index+1)+' '+axis" type="number" min="0" max="1" step=".01" :disabled="locked" /></div>
              <div v-for="(axis,i) in ['X','Y']" :key="axis" class="field"><label>Pivot {{ axis }}</label><input v-model.number="region.pivot[i]" :aria-label="'Region '+(index+1)+' Pivot '+axis" type="number" min="0" max="1" step=".01" :disabled="locked" /></div>
              <button type="button" :disabled="locked || settings.regions.length<=1" @click="settings.regions.splice(index,1)">Remove Region</button>
            </details>
            <button type="button" :disabled="locked || settings.regions.length>=1024" @click="addRegion">Add Region</button>
          </details>
        </template>
        <div v-if="settings.type === 'single-channel' && !mapping" class="field"><label>Channel</label><select v-model="settings.channel" aria-label="Channel" :disabled="locked"><option v-for="c in ['red','green','blue','alpha','grayscale']" :key="c" :value="c">{{ c[0].toUpperCase()+c.slice(1) }}</option></select></div>
        <template v-if="!mapping">
          <details class="import-group" open><summary>Advanced</summary>
            <div class="field"><label>Color Space</label><select v-model="settings.colorSpace" aria-label="Color space" :disabled="locked || ['normal','single-channel'].includes(settings.type)"><option value="auto">Consumer Default</option><option value="srgb">sRGB</option><option value="linear">Linear</option></select></div>
            <div v-if="settings.type !== 'single-channel'" class="field"><label>Alpha Source</label><select v-model="settings.alphaSource" @change="settings.alphaIsTransparency = settings.alphaSource === 'none' ? false : settings.alphaIsTransparency" aria-label="Alpha Source" :disabled="locked"><option value="input">Input Texture Alpha</option><option value="none">None</option><option value="grayscale">From Grayscale</option></select></div>
            <div v-if="['default','sprite'].includes(settings.type) && settings.alphaSource !== 'none'" class="field"><label>Alpha Is Transparency</label><input v-model="settings.alphaIsTransparency" type="checkbox" aria-label="Alpha Is Transparency" :disabled="locked" /></div>
            <div class="field"><label>Generate Mip Maps</label><select v-model="settings.mipmaps" aria-label="Generate Mip Maps" :disabled="locked"><option value="auto">Consumer Default</option><option value="enabled">Enabled</option><option value="disabled">Disabled</option></select></div>
          </details>
          <div v-for="[key,label,options] in samplerFields.filter(f=>f[0]!=='mipmaps')" :key="key" class="field"><label>{{ label }}</label><select v-model="settings[key]" :aria-label="label" :disabled="locked"><option v-for="[value,name] in options" :key="value" :value="value">{{ name }}</option></select></div>
          <div class="field"><label>Aniso Level</label><select v-model.number="settings.anisotropy" aria-label="Aniso Level" :disabled="locked"><option :value="0">Consumer Default</option><option v-for="n in [1,2,4,8,16]" :key="n" :value="n">{{ n }}</option></select></div>
          <div class="import-platform">Default</div>
          <div class="field"><label>Max Size</label><select v-model.number="settings.maxSize" aria-label="Max Size" :disabled="locked"><option :value="0">Original</option><option v-for="n in [32,64,128,256,512,1024,2048,4096,8192]" :key="n" :value="n">{{ n }}</option></select></div>
          <div class="field"><label>Format</label><select v-model="settings.format" aria-label="Format" :disabled="locked"><option value="auto">Automatic (RGBA8)</option><option value="rgba8">RGBA 32 bit</option></select></div>
        </template>
        <div class="actions"><button type="button" :disabled="!changed || busy" @click="revert">Revert</button><button type="button" :disabled="!changed || locked" @click="apply">{{ busy ? 'Applying…' : 'Apply' }}</button></div>
        <p v-if="importError" class="error" role="alert">{{ importError }}</p>
      </div>
    </section>
    <section v-if="entry.kind === 'model' && resource.clips?.length" class="sect" data-fold-id="model-clips"><header>Animation Clips</header><div class="fields"><div v-for="(clip,i) in resource.clips" :key="i" class="field"><label>{{ clip.name || clip }}</label><span v-if="clip.duration != null">{{ clip.duration }} s</span></div></div></section>
    <section v-if="texture || nativeEnvironment || entry.kind === 'audio' || entry.kind === 'font'" class="sect" data-fold-id="asset-preview"><header>Preview</header><div class="fields">
      <template v-if="texture && preview">
        <div v-if="!committedMapping" class="preview-tools"><span>Preview</span><button v-for="c in ['rgb','r','g','b','a']" :key="c" type="button" :aria-pressed="channel===c" :class="{selected:channel===c}" @click="channel=c">{{ c.toUpperCase() }}</button></div>
        <img v-if="!previewBusy" class="image-preview" :src="preparedPreview || preview" :alt="entry.name" @error="previewError = 'Could not decode image'" />
        <div v-else class="hint">Preparing preview…</div>
        <div class="import-info">{{ size }} · Source {{ extension.toUpperCase() }}<br v-if="importedInfo" />{{ importedInfo }}</div>
      </template>
      <audio v-if="entry.kind === 'audio' && preview" controls preload="metadata" :src="preview" @loadedmetadata="duration = Number.isFinite($event.target.duration) ? $event.target.duration : null" @error="previewError = 'Could not decode audio'" />
      <div v-if="font" class="font-preview" :style="{fontFamily:font}">Aa Bb Cc<br/>0123456789</div>
      <button v-if="committedMapping || nativeEnvironment" type="button" @click="loadSkyPreview">Preview Environment</button>
      <img v-if="skyPreview" class="image-preview" :src="skyPreview" alt="Environment panorama" />
      <p v-if="previewError" class="error" role="alert">{{ previewError }}</p>
    </div></section>
  </div>
</template>
<style scoped>
.asset-inspector { padding:5px 8px; display:flex; flex-direction:column; gap:4px; font-size:12px; min-width:0; }
.asset-heading { display:flex; align-items:center; gap:6px; min-width:0; }
.asset-heading img { width:24px; height:24px; object-fit:contain; }
.asset-heading strong { flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.sect > header { background:var(--g-800); padding:4px 5px; font-weight:600; cursor:pointer; }
.fields { display:flex; flex-direction:column; gap:5px; padding:5px; }
.field { display:grid; grid-template-columns:minmax(0,43%) minmax(0,1fr); align-items:center; gap:6px; min-height:22px; }
.field label { color:var(--text-2); overflow-wrap:anywhere; }
.field span { overflow-wrap:anywhere; }
.field select,.field input:not([type=checkbox]) { min-width:0; max-width:100%; width:100%; height:23px; padding:2px 5px; }
.field input[type=checkbox] { justify-self:start; }
.texture-settings .fields { padding:3px 0 6px; gap:3px; }
.import-group { border-top:1px solid var(--hair); padding-top:4px; min-width:0; }
.import-group summary { cursor:pointer; font-weight:600; padding:4px 0; }
.import-group .field { margin:3px 0; }
.vector-fields { display:flex; gap:4px; min-width:0; }
.vector-fields label { display:flex; align-items:center; gap:3px; flex:1; min-width:0; }
.import-platform { border-bottom:1px solid var(--hair); padding:5px 0 3px; font-weight:600; }
.preview-tools { display:flex; align-items:center; gap:3px; }
.preview-tools span { flex:1; font-size:11px; }
.preview-tools button { padding:2px 6px; min-width:0; height:23px; font-size:10px; }
.preview-tools button.selected { border-color:var(--blue-hi); color:var(--blue-hi); }
.import-info { color:var(--text-2); font-size:11px; line-height:1.45; overflow-wrap:anywhere; }
.actions { display:flex; justify-content:flex-end; gap:4px; }
.hint, .error { font-size:11px; margin:0; overflow-wrap:anywhere; }
.hint { color:var(--text-3); }.error { color:#f18c8c; }
.image-preview { max-width:100%; width:100%; max-height:260px; object-fit:contain; background:var(--g-900); }
audio { width:100%; height:32px; }
.font-preview { font-size:24px; text-align:center; padding:8px; overflow-wrap:anywhere; }
.sect.closed > :not(header) { display:none; }
</style>
