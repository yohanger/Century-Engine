<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { configurePreviewRenderer } from '../../../authoring/editor/material-preview-studio.js'

const props = defineProps({ model: Object, paused: Boolean, weights: Map, active: String, message: String, nodes: Map })
const emit = defineEmits(['close', 'pause', 'restart', 'step'])
const host = ref(null), error = ref('')
let scene, camera, renderer, controls, grid, model, observer, frame
function resize() {
  const { clientWidth, clientHeight } = host.value
  if (!clientWidth || !clientHeight) return
  renderer.setSize(clientWidth, clientHeight, false)
  camera.aspect = clientWidth / clientHeight
  camera.updateProjectionMatrix()
}
function setModel(next) {
  if (!scene) return
  if (model) scene.remove(model)
  model = next
  if (!next) return
  scene.add(next)
  const box = new THREE.Box3().setFromObject(next)
  if (box.isEmpty()) box.setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(1, 1, 1))
  const sphere = box.getBoundingSphere(new THREE.Sphere())
  const distance = Math.max(sphere.radius, .15) * 3.55
  grid.position.set(sphere.center.x, box.min.y, sphere.center.z)
  grid.scale.setScalar(distance)
  camera.near = Math.max(.001, distance / 100)
  camera.far = Math.max(100, distance * 30)
  camera.updateProjectionMatrix()
  camera.position.copy(sphere.center).addScaledVector(new THREE.Vector3(.55, .28, 1).normalize(), distance)
  controls.target.copy(sphere.center)
  controls.update()
}
function draw() {
  frame = requestAnimationFrame(draw)
  if (model) renderer.render(scene, camera)
}
onMounted(() => {
  try {
    scene = new THREE.Scene()
    scene.background = new THREE.Color('#171c26')
    camera = new THREE.PerspectiveCamera(39, 1, .01, 1000)
    renderer = new THREE.WebGLRenderer({ antialias: true })
    configurePreviewRenderer(renderer)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    host.value.append(renderer.domElement)
    controls = new OrbitControls(camera, renderer.domElement)
    scene.add(new THREE.HemisphereLight(0xe4edff, 0x677081, 2.05))
    const light = new THREE.DirectionalLight(0xffe8cb, 2.35)
    light.position.set(4, 6, 4)
    scene.add(light)
    grid = new THREE.GridHelper(2.5, 14, 0x52647e, 0x303b4e)
    scene.add(grid)
    observer = new ResizeObserver(resize)
    observer.observe(host.value)
    resize()
    setModel(props.model)
    draw()
  } catch { error.value = 'No se pudo iniciar la vista 3D.' }
})
watch(() => props.model, setModel)
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  controls?.dispose()
  grid?.dispose()
  renderer?.dispose()
  renderer?.forceContextLoss()
})
</script>
<template>
  <aside class="animation-preview" aria-label="Vista previa de animación">
    <header>
      <strong>Vista previa</strong>
      <div>
        <button type="button" :disabled="!props.model" :aria-label="paused ? 'Reproducir' : 'Pausar'" @click="emit('pause')">{{ paused ? '▶' : 'Ⅱ' }}</button>
        <button type="button" :disabled="!props.model || !paused" aria-label="Avanzar un fotograma" @click="emit('step')">▸▏</button>
        <button type="button" :disabled="!props.model" aria-label="Reiniciar vista previa" @click="emit('restart')">↺</button>
        <button type="button" aria-label="Cerrar vista previa" @click="emit('close')">×</button>
      </div>
    </header>
    <slot />
    <div class="preview-stage">
      <div ref="host" class="preview-canvas"></div>
      <p v-if="error || message" role="status">{{ error || message }}</p>
    </div>
    <footer v-if="active || weights?.size">
      <strong v-if="active">{{ active }}</strong>
      <div v-for="[id, entry] in weights" :key="id">
        <span>{{ nodes?.get(id)?.clip || id }}</span><progress max="1" :value="entry.weight" :aria-label="nodes?.get(id)?.clip || id"></progress>
      </div>
    </footer>
  </aside>
</template>
<style scoped>
.animation-preview { position:absolute; right:12px; bottom:12px; z-index:12; width:min(290px, calc(100% - 24px)); display:flex; flex-direction:column; border-radius:7px; overflow:hidden; border:1px solid var(--hair); background:var(--g-900); box-shadow:0 8px 28px #0009; }
.animation-preview header,.animation-preview footer { display:flex; gap:5px; justify-content:space-between; align-items:center; padding:5px 7px; }
.animation-preview header > div { display:flex; gap:3px; }
.animation-preview header button { min-width:22px; padding:2px; }
.animation-preview footer { flex-direction:column; align-items:stretch; max-height:72px; overflow:auto; }
.animation-preview footer div { display:grid; grid-template-columns:minmax(0,1fr) 70px; gap:7px; align-items:center; }
.animation-preview footer span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.animation-preview progress { width:100%; height:7px; accent-color:var(--blue-hi); }
.preview-stage { position:relative; height:clamp(82px, 26vh, 186px); background:var(--g-950); }
.preview-canvas { width:100%; height:100%; }
.preview-canvas :deep(canvas) { display:block; width:100%; height:100%; touch-action:none; }
.preview-stage p { position:absolute; inset:0; display:grid; place-items:center; padding:10px; text-align:center; margin:0; color:var(--text-2); }
</style>
