import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { clamp } from '../util.js'
import { createInfiniteGrid } from './infinite-grid.js'
import { ViewDiagnostics } from './view-diagnostics.js'
import { setWind, makeWindUniforms } from '../render/windlib.js'
import { setCameraFov, refreshCameraFov } from '../render/camera-fov.js'
import { navMethods } from './viewport-nav.js'
import { Renderer } from '../render/renderer.js'
import { applyShowFlags, SHOW_FLAGS } from './view-settings.js'


/** Renderer, cámara, controles de navegación estilo Unreal, rejilla y luces de editor. */
export class Viewport {
  constructor(container) {
    this.container = container
    this.pipeline = new Renderer()
    this.dom = this.pipeline.canvas
    this.dom.style.cssText = 'display:block;width:100%;height:100%;outline:none'
    this.dom.tabIndex = 0
    container.appendChild(this.dom)

    this.viewOptions = {}
    this.gameplayView = false
    const vp = this
    this.pipeline.attach(Object.freeze({
      get scene() { return vp.scene }, get camera() { return vp.camera },
      get playing() { return vp.playing }, get overlay() { return vp.overlay }, get grid() { return vp.grid },
      get radiance() { return vp.radiance },
      get directLightingEnabled() { return vp.gameplayView || vp.viewOptions.lights !== false },
      get drawEditorPreview() { return vp.drawEditorPreview }, get vmView() { return vp.vmView },
      get geometryDetail() { return vp.geometryDetail }, get psxUniforms() { return vp.psxUniforms },
      requestRender: () => vp.requestRender(), syncPsx: () => vp._syncPsx(),
      resolveConfig: cfg => applyShowFlags(cfg, vp.viewOptions, vp.gameplayView),
    }))
    this.shaderTime = { value: 0 }
    this.windUniforms = makeWindUniforms()
    // Uniformes compartidos por las primitivas y mallas editables. No se cambian sus geometrías.
    this.psxUniforms = { size: { value: new THREE.Vector2(1, 1) }, step: { value: 0 }, phase: { value: new THREE.Vector2(0, 0) } }
    this.scene = new THREE.Scene()
    this.persp = new THREE.PerspectiveCamera(60, 1, 0.1, 2000)
    this.persp.position.set(0, 10, 10) // posición inicial de autoría; no depende del tamaño del terreno
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000)
    this.camera = this.persp // la activa; cambia con setOrtho()
    this._camSubs = new Set()
    this._orthoH = 10 // semialtura del frustum ortográfico con zoom = 1

    // grupos
    this.world = new THREE.Group() // terreno + objetos
    this.overlay = new THREE.Group() // gizmos, brush, helpers (no se exporta ni se selecciona)
    this.scene.add(this.world, this.overlay)

    this.viewMode = 'lit'
    this.viewDiagnostics = new ViewDiagnostics(this)

    this.editorSun = new THREE.DirectionalLight('#ffffff', Math.PI * 0.8)
    this.editorSun.position.set(0.5, 1, 0.35)
    this.scene.add(this.editorSun)

    // rejilla
    this.grid = null
    this.setGrid(1, 64)


    // Navegación: clic central = orbitar (Shift: desplazar), rueda = zoom, clic derecho + WASD = vuelo, Shift + clic derecho = desplazar.
    // Sin ratón de tres botones: Alt + clic izq. = orbitar, Alt + Shift + clic izq. o Espacio + clic izq. = desplazar.
    this._space = false
    this.nav = 'mouse'
    this.isNavigating = false
    this.playing = false // modo Jugar: la cámara la lleva el jugador
    // Shift + clic derecho arrastrando = desplazar (sin Shift, el clic derecho es el modo vuelo)
    this.dom.addEventListener('pointerdown', (e) => {
      if (this.playing || this._guardEditorPointerDown(e)) return
      // OrbitControls invierte con Mayús (ROTATE + Mayús = desplazar), así que se pide ROTATE para obtener el desplazamiento
      if (e.button === 2) { this.controls.mouseButtons.RIGHT = e.shiftKey ? THREE.MOUSE.ROTATE : -1; return }
      if (e.button !== 0) return
      this.controls.mouseButtons.LEFT = this._space ? THREE.MOUSE.PAN : e.altKey ? THREE.MOUSE.ROTATE : -1
    }, { capture: true })
    this.controls = new OrbitControls(this.camera, this.dom)
    this.controls.mouseButtons = { LEFT: -1, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: -1 }
    // Selección como centro de órbita, pero solo al iniciar una órbita real (nunca al seleccionar ni desplazar).
    this.orbitAroundSelection = true
    this.orbitSelectionPoint = null // el Editor provee el centro; el Player no conoce selección
    this.dom.addEventListener('pointerdown', (e) => {
      if (this.playing || this._flying) return
      if ((e.button === 1 && !e.shiftKey) || (e.button === 0 && e.altKey && !e.shiftKey && !this._space)) this._prepareSelectionOrbit()
    }, { capture: true })
    this.controls.addEventListener('start', () => { this.isNavigating = true; if (this.currentView) { this.currentView = null; this._viewChanged() } })
    this.controls.addEventListener('end', () => { this.isNavigating = false })
    this.controls.enableDamping = false
    this.controls.zoomToCursor = true
    this.controls.maxPolarAngle = Math.PI // sin tope: tras mirar hacia arriba con el vuelo el objetivo queda sobre la cámara y un tope de 90° la subía (el tope al orbitar está en _orbitBy)
    this.controls.target.set(0, 0, 0)
    this.controls.addEventListener('change', () => this.requestRender())

    this._needs = true
    this._raf = 0
    this._flying = false
    this._keys = new Set()
    this._flySpeed = 14
    this._last = performance.now()
    this._onFrame = []
    // gestos del trackpad: se acumulan por evento y se aplican (suavizados) una vez por fotograma
    this._padState = { ox: 0, oy: 0, px: 0, py: 0, z: 0, zx: 0, zy: 0, zoomUntil: 0, lastEv: 0, holdUntil: 0 }
    this._bindFly()
    this._bindContinuousNavigation()

    this._ro = new ResizeObserver(() => this.resize())
    this._ro.observe(container)
    this.resize()
    this._loop = this._loop.bind(this)
    this._raf = requestAnimationFrame(this._loop)
  }

  setViewOptions(view, gameplay = false) {
    const next = !!gameplay
    const changed = this.gameplayView !== next || (!next && ['fx', ...SHOW_FLAGS.map(([k]) => k)].some(k => (this.viewOptions[k] !== false) !== (view[k] !== false)))
    this.viewOptions = { ...view }; this.gameplayView = next
    if (changed || !this.pipeline.config) this.pipeline.applyViewPolicy(next || view.fx !== false)
  }

  // ---------- render ----------
  requestRender() { this._needs = true }
  onFrame(fn) {
    this._onFrame.push(fn)
    return () => { const i = this._onFrame.indexOf(fn); if (i !== -1) this._onFrame.splice(i, 1) }
  }

  _loop(now) {
    this.step(now)
    this._raf = requestAnimationFrame(this._loop)
  }
  /** Un fotograma sin programar el siguiente (lo usa el rastreo AR de Nether Film Maker, que marca su propio ritmo). */
  step(now = performance.now()) {
    const started = performance.now(), frameMs = now - this._last
    this.pipeline.beginFrame(started, frameMs, !document.hidden)
    const dt = Math.min(0.1, (now - this._last) / 1000)
    this._last = now
    if (this._flying) this._flyStep(dt)
    this._padStep(dt, now)
    for (const fn of this._onFrame) if (fn(dt)) this._needs = true
    const logicMs = performance.now() - started
    if (this._psxTemporalActive() && !this.dom.ownerDocument.hidden) this._needs = true
    const drew = this._needs && this.pipeline.available
    if (this._needs) this._render()
    this.pipeline.endFrame(started, frameMs, logicMs, drew)
  }

  invalidateShadows() { this.pipeline.invalidateShadows() }

  _render() {
    if (!this.pipeline.available) { this._needs = true; return } // contexto perdido (el evento llega después): se reintenta al volver
    this._needs = false
    this._advancePsxFrame()
    if (!this.playing && this.drawMeshLocal) {
      const drawn = this.pipeline.drawLocal(() => this.drawMeshLocal())
      if (drawn) { this._notifyCameraOrientation(); return }
    }
    if (this.drawEditorPreview && !this.playing) this.drawEditorPreview(() => this._draw())
    else this._draw()
  }

  drawEditorOverlay(visibility = null) { return this.pipeline.drawEditorOverlay(visibility) }

  _draw() {
    this.shaderTime.value = performance.now() / 1000
    const pdt = this._pfT ? Math.min(0.1, this.shaderTime.value - this._pfT) : 0.016
    this._pfT = this.shaderTime.value
    setWind({ time: this.shaderTime.value, x: this.playing ? 1.2 : 0, on: this.playing, gust: 0.4 }, this.windUniforms)
    if (this.leaves?.update(this.camera, this.playing ? pdt : 0, this.leafTerrains?.(), this.playing, { x: this.playing ? 1.2 : 0, z: 0 })) this._needs = true
    if (this.critters?.update(this.camera, pdt, this.pipeline.pixelHeight, this.playing)) this._needs = true
    if (this.playing) { const t = performance.now(); if (this._lastDraw) this.pipeline.tick(t - this._lastDraw); this._lastDraw = t } else this._lastDraw = 0
    if (this._editorDiagnosticLod) this._editorDiagnosticLod.update(this.camera)
    const diagnostic = !this.playing && !this.drawEditorPreview && this.viewMode !== 'lit' ? () => {
      const drawn = this.viewDiagnostics.draw(this.viewMode)
      return { drawn, metrics: this.viewDiagnostics.last }
    } : null
    this.pipeline.draw({ time: this.playing ? this.shaderTime.value : 0, diagnostic, diagnosticMode: diagnostic ? this.viewMode : null })
    this._notifyCameraOrientation()
  }

  _notifyCameraOrientation() {
    if (this.onCamQuat && !this.drawEditorPreview) { const q = this.camera.quaternion; const k = q.x + ':' + q.y + ':' + q.z + ':' + q.w + this.isOrtho; if (k !== this._qk) { this._qk = k; this.onCamQuat([q.x, q.y, q.z, q.w]) } }
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight)
    // setSize vacía el canvas. El ResizeObserver corre DESPUÉS de los rAF y justo antes de pintar, así que
    // si repintáramos en el siguiente frame, el navegador mostraría un frame vacío en cada paso del arrastre.
    // Por eso se repinta aquí mismo, de forma síncrona.
    this.pipeline.resize(w, h)
    this._syncPsx()
    this._fitCameras(w, h)
    // ResizeObserver puede dibujar antes del siguiente frame de Play Mode.
    // La cámara activa debe usar el mismo aspecto que el framebuffer ya redimensionado.
    if (this.playing && this.camera.isPerspectiveCamera && this.camera !== this.persp) {
      this.camera.aspect = w / h
      refreshCameraFov(this.camera)
    }
    this._render()
  }

  _fitCameras(w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight)) {
    this.persp.aspect = w / h
    refreshCameraFov(this.persp)
    const hh = this._orthoH, a = w / h
    this.ortho.left = -hh * a; this.ortho.right = hh * a; this.ortho.top = hh; this.ortho.bottom = -hh
    this.ortho.updateProjectionMatrix()
  }

  _viewChanged() {
    const names = { top: 'Superior', bottom: 'Inferior', front: 'Frontal', back: 'Trasera', right: 'Derecha', left: 'Izquierda' }
    this.onViewChange?.({ name: names[this.currentView] || '', ortho: this.isOrtho })
  }

  /** Plano lejano acorde al tamaño del mundo (terrenos de varios km). */
  setFar(far) {
    this.persp.far = this.ortho.far = far
    this.persp.updateProjectionMatrix(); this.ortho.updateProjectionMatrix()
  }

  /** Snapshot exclusivamente del visor de autoría; no altera la cámara del Player. */
  saveEditorView() {
    const pose = (cam) => ({ pos: cam.position.clone(), quat: cam.quaternion.clone(), zoom: cam.zoom, fov: cam.fov,
      fovSpec: cam.userData?.lfFov ? { ...cam.userData.lfFov } : null })
    return {
      isOrtho: this.isOrtho, currentView: this.currentView, target: this.controls.target.clone(),
      persp: pose(this.persp), ortho: pose(this.ortho), orthoH: this._orthoH,
      minPolarAngle: this.controls.minPolarAngle, maxPolarAngle: this.controls.maxPolarAngle,
    }
  }

  /** Vuelve al estado exacto, incluida la cámara ortográfica y los controles enlazados. */
  restoreEditorView(s) {
    if (!s) return
    for (const [cam, saved] of [[this.persp, s.persp], [this.ortho, s.ortho]]) {
      cam.position.copy(saved.pos); cam.quaternion.copy(saved.quat); cam.zoom = saved.zoom
      if (saved.fovSpec && cam.isPerspectiveCamera) setCameraFov(cam, saved.fovSpec.value, saved.fovSpec.axis)
      else { if (saved.fov != null) cam.fov = saved.fov; cam.updateProjectionMatrix() }
    }
    this._orthoH = s.orthoH
    this._fitCameras()
    this.camera = s.isOrtho ? this.ortho : this.persp
    this.controls.object = this.camera
    this.controls.target.copy(s.target)
    this.controls.minPolarAngle = s.minPolarAngle
    this.controls.maxPolarAngle = s.maxPolarAngle
    this.currentView = s.currentView
    this.controls.update()
    for (const fn of this._camSubs) fn(this.camera)
    this._viewChanged()
    this.requestRender()
  }

  get isOrtho() { return this.camera === this.ortho }

  /** Suscripción a cambios de cámara activa (los TransformControls necesitan la nueva). Devuelve la función para cancelar. */
  onCamera(fn) { this._camSubs.add(fn); return () => this._camSubs.delete(fn) }

  /** Alterna perspectiva / ortográfica conservando encuadre (misma dirección, misma altura visible en el objetivo). */
  setOrtho(on) {
    if (on === this.isOrtho) return
    const t = this.controls.target
    const from = this.camera, to = on ? this.ortho : this.persp
    const dist = Math.max(0.5, from.position.distanceTo(t))
    if (on) {
      this._orthoH = Math.max(0.5, dist * Math.tan(THREE.MathUtils.degToRad(this.persp.fov / 2)))
      to.zoom = 1
    } else {
      // distancia perspectiva equivalente a lo que se veía en ortográfica
      const d = this._orthoH / to.zoom / Math.tan(THREE.MathUtils.degToRad(this.persp.fov / 2))
      this.persp.position.copy(t).addScaledVector(from.position.clone().sub(t).normalize(), clamp(d, 0.6, 600))
    }
    if (on) to.position.copy(from.position)
    to.quaternion.copy(from.quaternion)
    this.camera = to
    this.controls.object = to
    this._fitCameras()
    to.updateProjectionMatrix()
    this.controls.update()
    for (const fn of this._camSubs) fn(to)
    this._viewChanged()
    this.requestRender()
  }

  // ---------- look (Ajustes → Render) ----------
  /** El grid de vértices usa el tamaño real de dibujo (PSX o resolución nativa), incluso al cambiar el tamaño de ventana. */
  _syncPsx() {
    this.pipeline.syncPsx(this.psxUniforms)
    if (!this._psxTemporalActive()) this.psxUniforms.phase.value.set(0, 0)
  }

  _psxTemporalActive() {
    return this.pipeline.config?.psx === true && this.pipeline.config.psxContinuous === true && this.psxUniforms.step.value > 0
  }

  _advancePsxFrame() {
    if (!this._psxTemporalActive()) return
    const phase = this.psxUniforms.phase.value
    // Desplazar el origen de cuantización, no la cámara ni la geometría.
    phase.set((phase.x + 0.61803398875) % 1, (phase.y + 0.41421356237) % 1)
  }


  recompileMaterials() {
    this.scene.traverse((o) => { const m = o.material; if (m) for (const x of Array.isArray(m) ? m : [m]) x.needsUpdate = true })
  }

  setUnderwater(value) {
    this.scene.fog = value ? new THREE.FogExp2(value.color, value.density) : null
    this.requestRender()
  }

  setLightPreview(on) {
    this.editorSun.visible = !on
    this.requestRender()
  }

  setGrid(cell, extent = 64) {
    if (!this.grid) {
      this.grid = createInfiniteGrid(cell)
      this.scene.add(this.grid)
    } else this.grid.setCellSize(cell)
    this.requestRender()
  }

  // ---------- navegación ----------
  wantsNav(e) { return e.button === 0 && (e.altKey || this._space) }

  /** 'mouse': rueda = zoom. 'trackpad': dos dedos = orbitar, pellizco = zoom, Shift + dos dedos = desplazar. */
  setNavigation(mode) {
    this.nav = mode
    this.controls.enableZoom = mode === 'mouse'
  }

  /** Sensibilidades y velocidades (Preferencias). */
  applyPrefs(p) {
    // La preferencia usa grados horizontales; no cambia las cámaras de escena.
    setCameraFov(this.persp, p.editorFov ?? 90)
    const c = this.controls
    c.rotateSpeed = p.mouseOrbit ?? 1
    c.panSpeed = p.mousePan ?? 1
    c.zoomSpeed = (p.mouseZoom ?? 1) * (p.mouseInvertZoom ? -1 : 1)
    // Sentido por defecto = «arrastrar la escena» con los dedos (igual que arrastrar con el ratón). `padInvert` lo invierte todo; `padInvertY` solo el eje vertical.
    const sx = p.padInvert ? 1 : -1
    this._pad = { orbit: p.padOrbit ?? 1, pan: p.padPan ?? 1, zoom: p.padZoom ?? 1, sx, sy: sx * (p.padInvertY ? -1 : 1), zoomCursor: p.padZoomCursor !== false }
    this._flyLook = p.flyLook ?? 1
    this._flySprint = p.flySprint ?? 3
    if (p.flySpeed !== this._flySpeedPref) { this._flySpeedPref = p.flySpeed; this._flySpeed = p.flySpeed ?? 14 }
  }

  get isFlying() { return this._flying }

  dispose() {
    this._disposed = true
    cancelAnimationFrame(this._raf)
    this.leaves?.dispose()
    this.critters?.dispose()
    this.viewDiagnostics.dispose()
    this._ro.disconnect()
    this._stopContinuousNavigation(true)
    this._continuousNavigationCleanup?.()
    this._flyCleanup?.()
    this.controls.dispose()
    this.pipeline.dispose()
    this.dom.remove()
  }
}
Object.assign(Viewport.prototype, navMethods) // navMethods: ./viewport-nav.js
