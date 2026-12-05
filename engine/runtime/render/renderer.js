// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Autoridad de creación, configuración, dibujo y liberación del pipeline WebGL2.
import * as THREE from 'three'
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js'
import { LookPipeline } from './look.js'
import { PerfMonitor } from './perf.js'
import { RuntimePerformanceController } from './performance-controller.js'
import { withTriangHorDraw, triangHorDrawStats } from '../../integrations/trianghor/mesh-consumer.js'
import { CameraOcclusion } from './camera-occlusion.js'

export class Renderer {
  constructor() {
    this.view = null
    this.contextLost = false
    this.contextGeneration = 0
    this.contextLosses = 0
    this.contextRestores = 0
    RectAreaLightUniformsLib.init() // tablas LTC oficiales; compartidas por Editor y Player.
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false })
    // Si el driver reinicia la GPU (p. ej. tras un horneado largo) el contexto se pierde: se pausa el dibujo y, al volver, se reconstruye lo que vivía en la GPU.
    const cv = this.renderer.domElement
    this.onContextLost = e => this.loseContext(e)
    this.onContextRestored = () => this.restoreContext()
    cv.addEventListener('webglcontextlost', this.onContextLost)
    cv.addEventListener('webglcontextrestored', this.onContextRestored)
    // En laptops con pantalla HiDPI limitar la densidad ahorra mucha GPU sin perder nitidez apreciable.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    // Sin tone mapping por defecto (Linear); el look del proyecto (Ajustes → Render) lo cambia.
    this.renderer.toneMapping = THREE.NoToneMapping
    this.renderer.shadowMap.enabled = false
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.shadowMap.needsUpdate = false
    // la comprobación de errores de shader fuerza una lectura síncrona tras cada compilación: solo en desarrollo
    this.renderer.debug.checkShaderErrors = !!import.meta.env?.DEV
  }
  attach(view) {
    if (this.view) throw new Error('Renderer ya tiene un contrato de vista')
    this.view = view
    this.perf = new PerfMonitor(this.renderer) // Stats detallado o muestreo ligero del presupuesto en Play
    this.occlusion = new CameraOcclusion(view, this) // una sola capacidad por cámara de render, Editor/Play/Player
    this.bindShadowMap()
    this.look = new LookPipeline(view, this)
    this.performanceController = new RuntimePerformanceController(view, this)
  }
  bindShadowMap() {
    const sm = this.renderer.shadowMap
    if (this.boundShadowMap === sm) return
    const renderShadows = sm.render.bind(sm)
    sm.render = (l, sc, c) => this.occlusion.withShadows(() => (this.perf.enabled ? this.perf.time('Sombras', () => renderShadows(l, sc, c)) : renderShadows(l, sc, c)))
    this.boundShadowMap = sm
  }
  get canvas() { return this.renderer.domElement }
  get available() { return !this.contextLost && !this.renderer.getContext().isContextLost() }
  invalidateShadows() {
    this.view.radiance?.markRasterCastersDirty()
    this.view.requestRender()
  }
  applyViewPolicy(fx) {
    this.look.setFx(fx)
    if (this.requestedConfig) this.configure(this.requestedConfig, true)
  }
  configureLive(cfg) { this.configure(cfg, true) }
  configure(cfg, live = false) {
    this.requestedConfig = cfg
    const effective = this.view.resolveConfig(cfg)
    this.config = effective
    this.performanceController.configure(effective)
    if (live) this.look.live(effective)
    else this.look.configure(effective)
    this.view.syncPsx()
    this.view.requestRender()
  }
  setShaderGraphDocs(shaders) {
    const prev = this._shaderSnapshot || ''
    this.shaderGraphDocs = Array.isArray(shaders) ? shaders : []
    const doc = this.look._postDoc()
    const next = doc ? doc.id + ':' + doc.code : ''
    this._shaderSnapshot = next
    if (prev !== next) this.look._dispose()
    this.view.requestRender()
  }
  loseContext(event) {
    event.preventDefault()
    if (this.contextLost) return
    this.contextLost = true
    this.contextLosses++
    console.info('[Renderer] WebGL2 perdido', this.contextDiagnostics())
    // Liberar los targets de la generación perdida antes de que Three.js reconstruya sus caches.
    try { this.look?._dispose() }
    catch (error) { console.error('[Renderer] Error al liberar el pipeline perdido', error) }
    this.perf?.contextLost()
    this.view?.requestRender()
  }
  restoreContext() {
    if (!this.contextLost || this.renderer.getContext().isContextLost()) return
    this.contextGeneration++
    this.contextRestores++
    this.contextLost = false
    console.info('[Renderer] WebGL2 restaurado', this.contextDiagnostics())
    if (!this.view) return
    this.perf.contextRestored()
    this.bindShadowMap()
    this.renderer.shadowMap.enabled = false
    this.renderer.shadowMap.autoUpdate = false
    this.renderer.shadowMap.needsUpdate = false
    this.look._applyRenderer()
    this.view.scene.traverse(o => {
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) if (mat) mat.needsUpdate = true
    })
    this.view.requestRender()
  }
  contextDiagnostics() {
    return { lost: !this.available, generation: this.contextGeneration, losses: this.contextLosses, restores: this.contextRestores }
  }
  sceneChanged() {
    this.look.setEditorOutline([], false)
    this.look.setLut(null)
    this.look._dispose()
    this.look.resetTemporal()
    this.view.requestRender()
  }
  resize(w, h) {
    const renderer = this.renderer
    if (renderer.domElement.width !== Math.round(w * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false)
    this.look.setSize(w, h)
  }
  beginFrame(now, frameMs, visible) {
    this.performanceController.sync(now, visible)
    this.perf.budgetStride = frameMs > 50 ? 2 : 8
  }
  endFrame(started, frameMs, logicMs, drew) {
    if (drew && this.performanceController.active) this.performanceController.sample({ frameMs, logicMs,
      cpuMs: performance.now() - started, gpuMs: this.perf.takeBudgetGpu(), calls: this.renderer.info.render.calls }, performance.now())
  }
  drawLocal(draw) {
    this.perf.frameStart()
    try { return this.perf.time('Modo Local', draw) }
    finally { this.perf.frameEnd() }
  }
  drawScene(time) {
    const render = () => withTriangHorDraw(this.occlusion.graph, () => this.look.render(time))
    return this.view.radiance ? this.view.radiance.drawDirect(this.view.directLightingEnabled, render) : render()
  }
  draw({ time = 0, diagnostic = null, diagnosticMode = null } = {}) {
    const pf = this.perf
    pf.frameStart()
    pf.begin('Fotograma (CPU)')
    try {
      if (diagnostic) {
        const render = () => withTriangHorDraw(this.occlusion.graph, diagnostic)
        // La composición óptica debe adquirir los recursos originales antes de seleccionar índices de dibujo.
        const optical = diagnosticMode === 'lighting' || diagnosticMode === 'indirect'
        const result = optical && this.view.radiance
          ? this.view.radiance.drawDirect(this.view.directLightingEnabled, render, { atlasMode: diagnosticMode === 'indirect' ? 'indirect' : 'hybrid' })
          : render()
        if (!result) return
        if (result.drawn) this.drawEditorOverlay()
        else this.drawScene(0)
        pf.stats.extra.viewDiagnostics = { ...result.metrics }
      } else {
        delete pf.stats.extra.viewDiagnostics
        this.drawScene(time)
      }
    } finally {
      pf.stats.extra.triangHor = triangHorDrawStats(this.occlusion.graph)
      pf.end('Fotograma (CPU)')
      pf.frameEnd()
    }
  }
  tick(deltaMs) { this.look.tick(deltaMs) }
  get pixelHeight() { return this.canvas.height }
  get scenePixelHeight() { return this.look?.scenePixelHeight || this.pixelHeight }
  get supportsMultiDraw() { return !!this.renderer.extensions?.has('WEBGL_multi_draw') }
  syncPsx(uniforms) {
    const cfg = this.config || this.look.cfg
    uniforms.size.value.set(cfg.psx ? this.look.psxW : this.look._outW, cfg.psx ? this.look.psxH : this.look._outH)
    uniforms.step.value = cfg.psx ? (cfg.psxSnap || 0) : 0
  }
  drawEditorOverlay(visibility = null) {
    const vp = this.view, scene = vp.scene, renderer = this.renderer
    const helpers = new Set([vp.overlay, vp.grid].filter(Boolean))
    const saved = visibility ?? scene.children.map(obj => [obj, obj.visible])
    if (!saved.some(([obj, visible]) => helpers.has(obj) && visible &&
      (obj !== vp.overlay || obj.children.length > 0))) return false

    const background = scene.background
    const autoClear = renderer.autoClear, toneMapping = renderer.toneMapping
    const target = renderer.getRenderTarget()
    try {
      for (const [obj, visible] of saved) obj.visible = helpers.has(obj) && visible
      scene.background = null
      renderer.autoClear = false
      renderer.toneMapping = THREE.NoToneMapping
      if (target !== null) renderer.setRenderTarget(null)
      renderer.clearDepth()
      renderer.render(scene, vp.camera)
      return true
    } finally {
      for (const [obj, visible] of saved) obj.visible = visible
      scene.background = background
      renderer.autoClear = autoClear
      renderer.toneMapping = toneMapping
      if (target !== null) renderer.setRenderTarget(target)
    }
  }

  dispose() {
    this.performanceController.dispose()
    this.look.dispose()
    this.occlusion.dispose()
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.view = null
  }
}
