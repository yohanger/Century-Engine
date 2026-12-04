<!--
@author: ArielByx
Fecha: 30/11/2026
Descripcion del archivo: Presenta la miniatura del material efectivo mediante el servicio editorial compartido.
-->
<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { store, assetImage, assetData } from '../../../authoring/store.js'
import { materialThumbnailService, materialThumbnailKey } from '../../../authoring/editor/material-thumbnails.js'
const props = defineProps({ material: { type: Object, required: true }, textureUrl: { type: String, default: '' }, original:{type:Object,default:null}, inheritImported:{type:Boolean,default:false} })
const sphereStyle = computed(() => ({ '--material-color': props.material.color || '#9aa4b5',
  '--material-shine': 0.2 + (1 - (props.material.roughness ?? 0.8)) * 0.6,
  '--material-opacity': props.material.opacity ?? 1,
  '--material-metal': 0.2 + (props.material.metallic ?? 0) * 0.4 }))
const host=ref(null),visible=ref(false),rendered=ref(''),error=ref('')
let observer,service,release,serial=0
const request=computed(()=>({project:store.project,material:props.material,original:props.original,inheritImported:props.inheritImported,assetRevision:store.assetRev,assetImage,assetData}))
const key=computed(()=>request.value.project?materialThumbnailKey(request.value):'')
async function refresh(){
  const revision=++serial;rendered.value='';error.value=''
  if(!visible.value||!service||!key.value)return
  const active=()=>revision===serial&&visible.value
  try {const value=await service.request(request.value,active);if(active())rendered.value=value}
  catch(e){if(active())error.value=String(e.message||e)}
}
onMounted(()=>{
  service=materialThumbnailService(host.value.ownerDocument);release=service.acquire()
  observer=new host.value.ownerDocument.defaultView.IntersectionObserver(entries=>{visible.value=entries.some(e=>e.isIntersecting)},{rootMargin:'24px'})
  observer.observe(host.value)
})
watch([key,visible],refresh)
onBeforeUnmount(()=>{serial++;observer?.disconnect();release?.()})
</script>
<template>
  <span ref="host" class="mr-sphere" :class="{rendered:!!rendered}" :style="sphereStyle" :title="rendered ? 'Rendered material thumbnail' : error ? 'Preview unavailable: '+error : 'Approximate material thumbnail (pending)'" :data-preview-state="rendered?'ready':error?'error':'pending'"><img v-if="rendered || textureUrl" :src="rendered || textureUrl" alt="" draggable="false" /><span v-if="error" class="preview-error" aria-label="Preview unavailable">!</span></span>
</template>
<style scoped>
.mr-sphere { position:relative; display:block; width:34px; height:34px; border-radius:50%; overflow:hidden; isolation:isolate; background:var(--material-color); opacity:var(--material-opacity); box-shadow:0 2px 3px #0008; }
.mr-sphere img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; mix-blend-mode:multiply; }
.mr-sphere::after { content:''; position:absolute; inset:0; border-radius:50%; background:radial-gradient(circle at 32% 24%,rgb(255 255 255 / var(--material-shine)),transparent 48%),radial-gradient(circle at 36% 32%,transparent 34%,rgb(0 0 0 / var(--material-metal)) 62%,#000d 100%); pointer-events:none; }
.mr-sphere.rendered { opacity:1; background:none; border-radius:0; box-shadow:none; overflow:visible; }
.mr-sphere.rendered img { mix-blend-mode:normal; object-fit:contain; }
.mr-sphere.rendered::after { display:none; }
.preview-error { position:absolute; bottom:0; right:0; color:#f3b35b; background:#202020; padding:0 3px; font-size:10px; z-index:1; }
</style>
