<script setup>
// Vista previa del material y su grafo real; solo el escenario de luz es editorial.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { configurePreviewRenderer, createPreviewStudio } from '../../../authoring/editor/material-preview-studio.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { compileGraph } from '../../../../engine/shared/shader-graph/compile.js'
import { makePbrMaterial, syncPbrMaterial } from '../../../../engine/runtime/render/pbr.js'
import { store, assetImage } from '../../../authoring/store.js'
import { releaseNativeMapViews } from '../../../../engine/runtime/render/native-maps.js'
import { createImportedTexture } from '../../../../engine/runtime/render/texture-import.js'

const props = defineProps({ code: { type: String, default: '' }, size: { type: Number, default: 300 },
  target: { type: String, default: 'material' }, graph: { type: Object, default: null }, shaderId: { type: String, default: '' }, materialId: { type: String, default: '' }, active: { type: Boolean, default: true }, materialPreview: { type: Boolean, default: false } })
const emit = defineEmits(['error'])
const previewState = ref('loading')
const host = ref(null), canvasSlot = ref(null), shape = ref('sphere'), spin = ref(false)
const linkedMaterial = computed(() => (store.project?.materials || []).find((m) => !!props.materialId && m.id === props.materialId && (props.materialPreview || m.mat?.shader === props.shaderId)) || null)
const materialParams = computed(() => JSON.stringify(linkedMaterial.value || {}))
const materialShaderSource = computed(() => {
  if (!props.materialPreview) return ''
  const render = store.project?.render, shader = linkedMaterial.value?.mat?.shader || render?.shader
  return JSON.stringify([store.project?.id, render?.look, shader, store.project?.shaders?.find(item => item.id === shader)?.code])
})
let renderer, scene, camera, mesh, mat, composer, shaderPass, raf = 0, alive = true, rot = 0, resizeObserver, controls, studioMap, floor, grid, lastFrame = 0
const textures = new Map(), loading = new Map(), failedMaps = new Map(), usedMaps = new Set(), shaderTime = { value: 0 }
let renderWidth = 300, renderHeight = 260, renderError = false
const base = { color: '#ffffff', roughness: 0.5, metallic: 0, opacity: 1, mat: { shader: '__preview__', params: {}, mapping: 'object' } }

function geometry() {
  if (shape.value === 'cube') return new THREE.BoxGeometry(1.5, 1.5, 1.5, 24, 24, 24)
  if (shape.value === 'plane') return new THREE.PlaneGeometry(1.95, 1.95, 48, 48)
  return new THREE.SphereGeometry(0.93, 96, 64)
}
function getMap(id, srgb = true) {
  if (!id) return null
  const key = `${id}|${srgb ? 's' : 'l'}`
  if (props.materialPreview) usedMaps.add(key)
  if (textures.has(key)) return textures.get(key)
  if (!loading.has(key) && !failedMaps.has(key)) {
    const token = {}, projectId = store.project?.id
    loading.set(key, token)
    const current = () => alive && store.project?.id === projectId && loading.get(key) === token
    assetImage(id, projectId).then((image) => {
      if (!current()) return
      if (!image) throw Error(`Texture unavailable: ${id}`)
      const texture = createImportedTexture(image, THREE, store.project?.assets?.find(a => a.id === id), { srgb, anisotropy: props.materialPreview ? 2 : 8 })
      textures.set(key, texture)
    }).catch(error => {
      if (current()) {
        failedMaps.set(key, String(error?.message || error))
        if (!props.materialPreview) emit('error', String(error?.message || error))
      }
    }).finally(() => {
      if (!current()) return
      loading.delete(key)
      apply()
    })
  }
  return null
}
function disposeComposer() {
  if (!composer) return
  for (const pass of composer.passes) pass.dispose?.()
  composer.dispose(); composer = null; shaderPass = null
}
function resetCamera() {
  if (!camera) return
  const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
  const angle = Math.atan(Math.tan(halfFov) * Math.min(1, camera.aspect))
  mesh?.geometry.computeBoundingSphere()
  const radius = mesh?.geometry.boundingSphere?.radius || .93
  const distance = (props.materialPreview ? radius * 1.12 : 1.12) / Math.sin(angle)
  camera.position.set(0, 0.95 + distance * 0.16, distance)
  controls?.target.set(0, props.materialPreview ? 0 : 0.95, 0); controls?.update()
  if (props.materialPreview) { camera.position.set(0, distance * 0.16, distance); controls?.update() }
  requestPreview()
}
function resize() {
  if (!renderer || !canvasSlot.value) return
  const rect = canvasSlot.value.getBoundingClientRect()
  renderWidth = Math.max(1, Math.floor(rect.width || props.size))
  renderHeight = Math.max(1, Math.floor(rect.height || props.size))
  renderer.setSize(renderWidth, renderHeight)
  camera.aspect = renderWidth / renderHeight
  camera.updateProjectionMatrix()
  resetCamera()
  composer?.setSize(renderWidth, renderHeight)
}
function apply() {
  if (!mat || !renderer) return
  disposeComposer()
  if (props.materialPreview) {
    const src = linkedMaterial.value
    if (!src) { previewState.value = 'empty'; return }
    try {
      renderError = false
      usedMaps.clear()
      const previousShader = mat.userData.rt
      syncPbrMaterial(mat, src, { look:store.project?.render?.look, defaultShader:store.project?.render?.shader, shaders:store.project?.shaders || [], getMap, time:shaderTime, releaseMapView: view => view.dispose() })
      if (previousShader && !mat.userData.rt) { previousShader.depthMat?.dispose(); previousShader.distMat?.dispose() }
      for (const [key, texture] of textures) if (!usedMaps.has(key)) { texture.dispose(); textures.delete(key) }
      for (const key of loading.keys()) if (!usedMaps.has(key)) loading.delete(key)
      for (const key of failedMaps.keys()) if (!usedMaps.has(key)) failedMaps.delete(key)
      const failure = failedMaps.values().next().value
      previewState.value = failure ? 'error' : 'loading'
      emit('error', failure || '')
      requestPreview()
    }
    catch (error) { renderError = true; previewState.value = 'error'; emit('error', error.message) }
    return
  }
  if (props.target === 'post') {
    syncPbrMaterial(mat, { ...base, mat: { shader: '', params: {} } }, { look: 'realista', defaultShader: '', shaders: [], getMap: null })
    const result = compileGraph(props.graph || {}, 'Vista previa')
    if (result.errors.length) { emit('error', result.errors[0].message); return }
    const uniforms = { tDiffuse: { value: null }, uTime: { value: 0 }, uIntensity: { value: 1 } }
    for (const p of result.graph.props) {
      if (p.type === 'texture') continue
      uniforms['u' + p.name] = { value: p.type === 'color' ? new THREE.Color(p.def) : p.type === 'vec3' ? new THREE.Vector3(...p.def) : p.def }
    }
    shaderPass = new ShaderPass({ uniforms,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: result.code })
    composer = new EffectComposer(renderer)
    composer.setPixelRatio(1); composer.setSize(renderWidth, renderHeight)
    composer.addPass(new RenderPass(scene, camera))
    composer.addPass(new OutputPass())
    composer.addPass(shaderPass)
    return
  }
  const src = linkedMaterial.value
  const obj = src ? { ...base, ...src, mat: { ...base.mat, ...(src.mat || {}), shader: '__preview__' } } : base
  try { syncPbrMaterial(mat, obj, { look: 'realista', defaultShader: '', shaders: [{ id: '__preview__', name: 'preview', code: props.code }], getMap, time: shaderTime }) }
  catch (error) { emit('error', 'Vista previa: ' + error.message) }
}
function setShape() {
  if (!mesh) return
  mesh.geometry.dispose()
  mesh.geometry = geometry()
  mesh.rotation.set(shape.value === 'plane' ? -0.3 : 0.18, 0, 0)
  if (props.materialPreview) resetCamera()
  requestPreview()
}
function requestPreview() { if (alive && renderer && props.active && !raf) raf = requestAnimationFrame(frame) }
function frame(t) {
  raf = 0
  if (!alive || !renderer || !props.active) return
  if (!props.materialPreview || spin.value) requestPreview()
  if (!canvasSlot.value?.getClientRects().length) return
  if (t - lastFrame < 33) { requestPreview(); return }
  lastFrame = t
  shaderTime.value = t / 1000
  controls?.update()
  if (spin.value) { rot += 0.012; mesh.rotation.y = rot }
  if (composer) { shaderPass.uniforms.uTime.value = t / 1000; composer.render() }
  else {
    renderer.render(scene, camera)
    if (props.materialPreview && !renderError && !failedMaps.size && !loading.size && previewState.value !== 'empty') previewState.value = 'ready'
  }
}
onMounted(() => {
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) }
  catch (error) { previewState.value = 'error'; emit('error', error.message); return }
  renderer.setPixelRatio(props.materialPreview ? 1 : Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    renderError = true; previewState.value = 'error'
    emit('error', [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n') || 'Shader compilation failed')
  }
  renderer.shadowMap.enabled = !props.materialPreview
  renderer.shadowMap.type = THREE.PCFShadowMap
  configurePreviewRenderer(renderer)
  canvasSlot.value.appendChild(renderer.domElement)
  scene = new THREE.Scene()
  studioMap = createPreviewStudio(renderer,scene,{background:props.materialPreview ? '#27292d' : '#60686c',shadows:!props.materialPreview})
  if (!props.materialPreview) scene.fog = new THREE.Fog('#60686c', 6, 18)
  if (!props.materialPreview) {
    floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#62686b', roughness: 0.85 }))
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor)
    grid = new THREE.GridHelper(60, 60, '#434a4e', '#535b60'); grid.position.y = 0.002; scene.add(grid)
  }
  camera = new THREE.PerspectiveCamera(39, 1, 0.1, 25)
  controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false; controls.enableDamping = !props.materialPreview; controls.minDistance = 1.8; controls.maxDistance = 10
  controls.maxPolarAngle = props.materialPreview ? Math.PI : Math.PI * 0.49
  if (props.materialPreview) controls.addEventListener('change', requestPreview)
  mat = makePbrMaterial(THREE.DoubleSide)
  mesh = new THREE.Mesh(geometry(), mat); mesh.position.y = props.materialPreview ? 0 : 0.95; mesh.castShadow = !props.materialPreview; scene.add(mesh)
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvasSlot.value)
  resize(); apply()
  requestPreview()
})
watch(() => props.active, active => {
  if (!active) { cancelAnimationFrame(raf); raf = 0 }
  else requestPreview()
})
watch(() => [props.code, props.target, materialParams.value, materialShaderSource.value, props.shaderId, props.materialId], apply)
watch(() => [store.project?.id, store.assetRev], () => {
  loading.clear(); failedMaps.clear()
  for (const texture of textures.values()) texture.dispose()
  textures.clear()
  apply()
})
watch(shape, setShape)
watch(spin, requestPreview)
onBeforeUnmount(() => {
  alive = false; cancelAnimationFrame(raf); resizeObserver?.disconnect()
  controls?.removeEventListener('change', requestPreview); controls?.dispose(); mesh?.geometry.dispose(); if (mat) { releaseNativeMapViews(mat); mat.userData.rt?.depthMat?.dispose(); mat.userData.rt?.distMat?.dispose(); mat.dispose() }; disposeComposer()
  scene?.traverse((object) => object.shadow?.dispose())
  floor?.geometry.dispose(); floor?.material.dispose(); grid?.geometry.dispose(); grid?.material.dispose(); studioMap?.dispose()
  for (const texture of textures.values()) texture.dispose()
  textures.clear(); loading.clear(); failedMaps.clear()
  renderer?.dispose(); renderer?.forceContextLoss?.()
})
</script>
<template>
  <div ref="host" class="sp" :data-preview-state="materialPreview ? previewState : undefined" @pointerdown.stop>
    <div class="bar">
      <select v-model="shape" aria-label="Preview Mesh"><option value="sphere">Sphere</option><option value="cube">Cube</option><option value="plane">Plane</option></select>
      <span class="preview-lighting">Lit</span>
      <button :class="{ on: spin }" aria-label="Toggle Rotation" @click="spin = !spin">⟳</button>
      <button aria-label="Frame Preview" @click="resetCamera">⊞</button>
    </div>
    <div ref="canvasSlot" class="sp-viewport" aria-label="3D Studio Preview"></div>

  </div>
</template>
<style scoped>
.sp { display:flex; flex-direction:column; width:100%; min-width:0; min-height:0; height:100%; overflow:hidden; background:#60686c; }
.sp-viewport { flex:1; min-height:0; overflow:hidden; }
.sp-viewport :deep(canvas) { display:block; width:100%; height:100%; }
.bar { display:flex; flex:none; align-items:center; gap:5px; height:31px; padding:3px 7px; background:#262b2e; border-bottom:1px solid #111719; }
.bar select,.bar button { height:24px; min-height:0; padding:2px 7px; font:11px var(--font); border:1px solid #42494d; border-radius:2px; background:#1c2225; color:#d7dcdf; }
.bar button { width:27px; }
.bar button.on { border-color:#3d91bd; color:#88cfff; }
.bar button:hover { background:#3b454c; }
.preview-lighting { flex:1; color:#aeb8bf; font-size:11px; }
</style>
