// Entrada y ciclo de simulación de PlayMode.
import { physicsStep } from '../templates/gameParams.js'
import { refreshCameraFov } from '../render/camera-fov.js'
import { normalizeTextureImport, requiresTexturePreparation, prepareTextureImage, importedTextureCanvas } from '../render/texture-import.js'

export function simulationAdvances(play) { return !play.paused && !play.ui?.modalOpen && !play._restoringPhysical }

export const controlsMethods = {
  _clearInput() {
    this.keys.clear()
    this.input?.clear()
  },

  _refreshInputFocus() {
    const owner = this.dom.ownerDocument
    const focused = !!(this.on && owner && !this._sceneTransitioning && !this._restoringPhysical && this._inputDocument === owner && !owner.hidden && owner.hasFocus() &&
      (owner.activeElement === this.dom || owner.pointerLockElement === this.dom) && !this.paused && !this.ui.modalOpen)
    if (this.state.focus && !focused) this._clearInput()
    this.state.focus = focused
    return focused
  },

  _releasePointerLock(owner = this.dom.ownerDocument) {
    if (owner?.pointerLockElement === this.dom) owner.exitPointerLock()
  },

  _detachInputDocument() {
    const owner = this._inputDocument
    if (!owner) return
    const view = owner.defaultView
    view?.removeEventListener('keydown', this._onKey, { capture: true })
    view?.removeEventListener('keyup', this._onKeyUp, { capture: true })
    view?.removeEventListener('blur', this._onBlur)
    view?.removeEventListener('focus', this._onInputFocus)
    view?.removeEventListener('mouseup', this._onUp)
    owner.removeEventListener('mousemove', this._onMove)
    owner.removeEventListener('pointerlockchange', this._onLock)
    owner.removeEventListener('visibilitychange', this._onInputFocus)
    this._inputDocument = null
    this._clearInput()
    this.state.focus = false
    this._releasePointerLock(owner)
  },

  _syncInputDocument() {
    const owner = this.dom.ownerDocument
    if (!this._inputListening || this._inputDocument === owner) return
    this._detachInputDocument()
    const view = owner?.defaultView
    if (!view) return
    this._inputDocument = owner
    view.addEventListener('keydown', this._onKey, { capture: true })
    view.addEventListener('keyup', this._onKeyUp, { capture: true })
    view.addEventListener('blur', this._onBlur)
    view.addEventListener('focus', this._onInputFocus)
    view.addEventListener('mouseup', this._onUp)
    owner.addEventListener('mousemove', this._onMove)
    owner.addEventListener('pointerlockchange', this._onLock)
    owner.addEventListener('visibilitychange', this._onInputFocus)
    this._refreshInputFocus()
  },

  _startInputEvents() {
    if (this._inputListening) return
    this._inputListening = true
    this.dom.addEventListener('focus', this._onInputFocus)
    this.dom.addEventListener('blur', this._onBlur)
    this.dom.addEventListener('mousedown', this._onDown)
    this.dom.addEventListener('wheel', this._onWheel, { passive: true })
    this.dom.addEventListener('contextmenu', this._onMenu)
    this._syncInputDocument()
  },

  _stopInputEvents() {
    this._pointerOwners?.clear()
    this._capturePointer = false
    this._inputListening = false
    this._detachInputDocument()
    this.dom.removeEventListener('focus', this._onInputFocus)
    this.dom.removeEventListener('blur', this._onBlur)
    this.dom.removeEventListener('mousedown', this._onDown)
    this.dom.removeEventListener('wheel', this._onWheel)
    this.dom.removeEventListener('contextmenu', this._onMenu)
    this._clearInput()
  },

  /** La captura es una política explícita del juego; nunca un requisito de simulación. */
  _setPointerLock(enabled = true, owner = this) {
    const owners = this._pointerOwners ??= new Set()
    if (enabled) owners.add(owner)
    else owners.delete(owner)
    this._capturePointer = owners.size > 0
    if (!this._capturePointer) this._releasePointerLock()
    else if (this._inputListening) this._lock()
  },

  _lock() {
    const owner = this.dom.ownerDocument
    if (!this.on || !this._capturePointer || this._inputDocument !== owner || this.paused || this.ui.modalOpen ||
      !this._refreshInputFocus() || owner.pointerLockElement || owner.defaultView?.navigator?.userActivation?.isActive === false ||
      this._pointerRequest) return
    const request = { owner, session: this._referenceSession }
    const current = () => this.on && this._capturePointer && this._referenceSession === request.session &&
      this._inputDocument === owner && !this.paused && !this.ui.modalOpen
    const done = () => {
      if (this._pointerRequest !== request) return
      this._pointerRequest = null
      if (!current()) this._releasePointerLock(owner)
    }
    const fail = err => {
      if (current() && owner.pointerLockElement !== this.dom) {
        console.warn('No se pudo capturar el ratón', err)
        if (!this._lockWarned) {
          this._lockWarned = true
          this.rt.toast('No se pudo capturar el ratón. Haz clic en la vista del juego para volver a intentarlo.', 'error', 6000)
        }
      }
      if (this._pointerRequest === request) this._pointerRequest = null
    }
    this._pointerRequest = request
    try {
      const result = this.dom.requestPointerLock()
      if (result?.then) result.then(done, fail)
      else this._pointerRequest = null
    } catch (error) { fail(error) }
  },

  _resumeInput() {
    if (!this.on) return
    if (this.paused) this.pause()
    this.dom.focus({ preventScroll: true })
    this._syncInputDocument()
    this._refreshInputFocus()
    this._lock()
  },

  /** URLs de las imágenes del proyecto, para `asset("nombre.png")` dentro de las interfaces. */
  _releaseImportedAssetUrls() {
    for (const url of this.importedAssetUrls || []) URL.revokeObjectURL(url)
    this.importedAssetUrls?.clear()
    this.importedAssetLayouts?.clear()
  },
  async _loadAssetUrls() {
    this._releaseImportedAssetUrls()
    this.assetUrls = new Map()
    this.assetUrlsById = new Map()
    this.importedAssetUrls = new Set()
    this.importedAssetLayouts = new Map()
    for (const a of this.project.assets || []) {
      if (a.kind !== 'texture' && a.kind !== 'font') continue
      let u
      try { u = await this.rt.assetUrl(a.id) } catch { continue }
      if (!u) continue
      if (a.kind === 'texture' && !a.environmentMapping && requiresTexturePreparation(a)) {
        const image = await this.rt.assetImage(a.id)
        if (!image) throw new Error(`Texture source unavailable: ${a.name}`)
        const prepared = prepareTextureImage(image,a)
        this.importedAssetLayouts.set(a.id,{...prepared.layout,settings:normalizeTextureImport(a.textureImport)})
        if (prepared.image !== image) {
          const surface = importedTextureCanvas(prepared)
          try {
            const blob = await new Promise((resolve,reject)=>surface.toBlob(value=>value ? resolve(value) : reject(new Error('Could not encode imported texture')),'image/png'))
            u=URL.createObjectURL(blob)
            this.importedAssetUrls.add(u)
          } finally { surface.width=surface.height=0 }
        }
      }
      this.assetUrls.set(a.name.toLowerCase(),u); this.assetUrlsById.set(a.id,u)
    }
  },

  /** Una interfaz modal pausa explícitamente la simulación y suspende la entrada del mundo. */
  _modalChanged() {
    if (!this.on) return
    this._clearInput()
    if (this.ui.modalOpen) this._releasePointerLock()
    else this.dom.focus({ preventScroll: true })
    this._refreshInputFocus()
    if (!this.ui.modalOpen) this._lock()
  },

  _pick(i) {
    const c = this.state.choices
    if (!c || !(i >= 0 && i < c.options.length)) return
    c.index = i
    this._press(true)
  },

  _lockChanged() {
    const owner = this.dom.ownerDocument
    if (owner.pointerLockElement === this.dom && (!this._capturePointer || this.paused || this.ui.modalOpen)) this._releasePointerLock(owner)
    this._clearInput()
    this._lockAt = performance.now()
    this._refreshInputFocus()
    this.vp.requestRender()
  },

  /** Modo del jugador: lo marca el evento en curso (opción «Jugador durante el evento») o game.control. */
  _controlMode() {
    if (this.main) return this.main.mode || 'locked'
    if (!this.control) return this.lookControl === false ? 'frozen' : 'locked'
    return 'free'
  },

  _look(e) {
    if (!this._refreshInputFocus() || this.dom.ownerDocument.pointerLockElement !== this.dom) return
    if (performance.now() - (this._lockAt || 0) < 150) return // el salto inicial del puntero al capturarlo no debe girar la cámara
    if (this.paused || ['frozen', 'face'].includes(this._controlMode())) return
    this.input?.movePointer(e.movementX || 0, e.movementY || 0)
  },

  _mouse(e) {
    if (!this.on || this.ui.modalOpen || this.paused) return
    this.dom.focus({ preventScroll: true })
    this._syncInputDocument()
    if (!this._refreshInputFocus()) return
    e.preventDefault()
    if (this._capturePointer && this.dom.ownerDocument.pointerLockElement !== this.dom && e.button === 0) { this._lock(); return }
    const code = 'Mouse' + e.button
    this.input?.set(code, 1)
    if (this.input?.bound('interact', code)) this._press()
  },

  _key(e, down) {
    if (!this.on) return
    const focused = this._refreshInputFocus()
    if (!down) { this.keys.delete(e.code); this.input?.set(e.code, 0) }
    const t = e.target
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
    if (e.metaKey || e.altKey) return
    const controlKey = ['ControlLeft', 'ControlRight'].find(code => code === e.code || this.keys.has(code))
    const gameplayControl = controlKey && this.input?.map?.actions?.some(action => action.bindings.includes(controlKey))
    if (e.ctrlKey && (!focused || !gameplayControl)) return
    if (focused && e.ctrlKey) e.preventDefault()
    if (!this.runtime && e.code === 'F3') return
    if (this.ui.modalOpen && down && !e.repeat && this.dom.ownerDocument.hasFocus()) {
      if (this._inCapture) { const resolve = this._inCapture; this._inCapture = null; resolve(e.code); e.preventDefault(); e.stopPropagation() }
      else if (e.code === 'Escape') { this.ui.close(); e.preventDefault(); e.stopPropagation() }
      return
    }
    if (!focused) return
    if (down) { this.keys.add(e.code); this.input?.set(e.code, 1) }
    e.stopPropagation()
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault()
    if (!down || e.repeat) return
    if (e.code === 'F5' && !this.runtime) { e.preventDefault(); this.stop(); return }
    if (e.code === 'Backspace' && !this.state.choices && this.tls?.length && this.timelineSkip()) return
    const ch = this.state.choices
    if (ch) {
      const inp = this.input
      if (inp.bound('ui_up', e.code)) ch.index = (ch.index + ch.options.length - 1) % ch.options.length
      else if (inp.bound('ui_down', e.code)) ch.index = (ch.index + 1) % ch.options.length
      else if (/^(Digit|Numpad)[1-9]$/.test(e.code)) { const n = +e.code.slice(-1) - 1; if (n < ch.options.length) { ch.index = n; this._press() } } else if (inp.bound('ui_cancel', e.code)) { if (ch.cancel >= 0) { ch.index = Math.min(ch.cancel, ch.options.length - 1); this._press() } }
    }
    if (this.input.bound('interact', e.code)) this._press()
  },

  /** Botón de acción: avanza el texto, confirma una opción o activa el evento que se tiene delante. */
  _press(fromUi = false) {
    if (this.ui.modalOpen && !fromUi) return
    const pl = this.state
    if (pl.dialog) {
      const d = pl.dialog
      if (d.waitInput) { d.waitInput = false; return }
      if (!d.done) { d.shown = d.text.length; d.done = true; return }
      if (d.age < 0.12) return
      pl.dialog = null
      this._endDialog(d)
      return
    }
    if (pl.choices) { const c = pl.choices; pl.choices = null; c.resolve(c.index); return }
  },

  // =================== bucle ===================
  frame(dt) {
    if (!this.on) return false
    if (this._sceneTransitioning || this._restoringPhysical || (this.starting && !this._sceneSignalReady)) return true
    const cam = this.cam, c = this.vp.container
    this._shakeRestore(cam) // los sistemas del juego leen la pose sin desplazamiento visual
    const aspect = Math.max(1, c.clientWidth) / Math.max(1, c.clientHeight)
    if (Math.abs(cam.aspect - aspect) > 1e-4) { cam.aspect = aspect; refreshCameraFov(cam) }
    if (!this.film && this._inputListening) { this._syncInputDocument(); this._refreshInputFocus() }
    this._inputFrame(dt)
    if (this.game) this.ui.sync(this.game.rev, this.game.time, Math.min(dt, 0.05))
    const stepping = !!this._stepN
    if (this.film && this.game) {
      // paso fijo: la misma secuencia de pasos da el mismo clima, los mismos rayos y los mismos movimientos
      const f = this.film
      f.acc = stepping ? 1 / 60 : this.paused ? 0 : Math.min(f.acc + dt, 15 / 60) // se pone al día hasta 0,25 s por fotograma
      this._stepN = 0; this._alpha = 1
      while (f.acc >= 1 / 60 - 1e-9) { f.acc -= 1 / 60; f.time += 1 / 60; f.steps++; this._simStep(1 / 60, 1, 1 / 60) } // un paso de física por paso (determinista)
    } else if (this.game && (simulationAdvances(this) || stepping)) {
      // Paso de física FIJO (Ajustes del juego ▸ Tasa de física): el fotograma consume el tiempo acumulado en pasos de `fdt`
      // (el sobrante pasa al siguiente fotograma y la cámara se interpola con `_alpha`). Se acotan los pasos por fotograma.
      let fdt = physicsStep(this.g), n
      if (stepping) { dt = 1 / 60; fdt = 1 / 60; n = 1; this._pacc = 0; this._alpha = 1 }
      else {
        dt = Math.min(dt, 0.05)
        this._pacc = Math.min((this._pacc || 0) + dt, 0.05 + fdt)
        n = Math.floor(this._pacc / fdt + 1e-9); this._pacc -= n * fdt
        this._alpha = Math.min(1, Math.max(0, this._pacc / fdt))
      }
      this._stepN = 0
      this._simStep(dt, n, fdt)
    }
    if (this.film?.onFrame) this.film.onFrame(this.film.time) // primero se actualiza el mundo de la película
    this._cameraDelta = stepping ? 1 / 60 : ((this.film ? !this.paused : simulationAdvances(this)) ? Math.max(0, dt) : 0)
    this._cameraFrame(cam)
    this.audio?.update(cam)
    this._profVolumesTick(dt)
    this._interactionFrame?.(dt)
    this._updateInteractionIndicator()
    this._updateHeldActions()
    this.lod?.update(this.cam)
    if (this._worldStreamer) {
      const now = performance.now() / 1000
      if (now >= this._nextStreamCheck) {
        this._nextStreamCheck = now + 0.1
        this._worldStreamer.update(cam.position, now)
      }
    }
    this._shakeFrame(cam, dt, stepping) // solo afecta el fotograma renderizado, después de interacción y cinemáticas
    try { this.ed.resources?.captureScriptResources() } catch (error) {
      this.rt.log?.(String(error), 'error', 'Recursos de gameplay')
      console.error(error)
      void this.stop().catch(failure => { console.error(failure); this.rt.log?.(String(failure), 'error', 'Stop Play') })
      return false
    }
    return true // siempre se redibuja
  },

  /**
   * Nether Film Maker: pone el clima y la hora como estaban en el segundo `t` desde el inicio (misma semilla, mismos pasos),
   * sin volver a arrancar el juego. Lo usa el montaje al pasar de un plano a otro.
   */
  filmJump(t) {
    if (!this.film) return
    const steps = Math.max(0, Math.round(t * 60))
    this._filmJumping = true
    try {
      if ((this._waterConnection || this._liquidViews?.length) && this._waterFilmInitial) this.water.restore(this._waterFilmInitial)
      // Repetición sincronizada: cada paso meteorológico alimenta exactamente un paso de agua.
      for (let i = 0; i < steps; i++) {
        this._waterConnection?.step(1 / 60)
        if (!this._waterConnection && this._liquidViews?.length) this.water.step(1 / 60)
      }
    } finally { this._filmJumping = false }
    if (this._waterConnection) this.ed.updatePhysicalWater(this.water)
    this._liquidRender?.()
    this.film.time = steps / 60; this.film.acc = 0
    this.vp.requestRender()
  },

  /**
   * Un paso de simulación del juego. `dt` = tiempo del fotograma; `n` pasos de física de `fdt` segundos (puede ser 0 si el
   * fotograma es más corto que el paso). Orden: timers → timeline → game.update → mundo → [fixedUpdate → Jolt → jugador] × n →
   * perfiles/luces/animación → eventos → disparadores de entrada → game.lateUpdate.
   */
  _simStep(dt, n = 1, fdt = dt) {
    {
      this._timers(dt)
      this._tlUpdate(dt)
      this._tlSyncBrushes()
      this.game.update(dt)
      this.ed.nodeLifecycle?.process(dt)
      const pl = this.state
      if (pl.dialog) this._typeDialog(pl.dialog, dt)
      if (pl.levelTitle) this._levelTitleTick(pl.levelTitle, dt)
      for (let i = 0; i < n; i++) { // pasos de física a tasa fija
        // WaterWorld publica el estado antes de los consumidores físicos del mismo paso.
        // Los aportes pedidos en fixedUpdate se aplican en el siguiente paso.
        this._liquidPoseSync?.()
        this._waterDisplacementSync?.()
        this._waterConnection?.step(fdt)
        if (!this._waterConnection && this._liquidViews?.length) this.water.step(fdt)
        this.game.fixedUpdate(fdt)
        this.ed.nodeLifecycle?.physicsProcess(fdt)
        // Un paso Jolt por intervalo fijo, haya o no CharacterBody3D controlado.
        // NodeSpatialRuntime avanza desde JoltWorld.step, sin un segundo bucle.
        this.phys?.step(fdt)
      }
      this._profTick(dt)
      this._lightTick(dt)
      this._animTick(dt)
      this._events(dt)
      this._inputTriggers()
      this._bodiesTick(dt)
      if (this._waterConnection) {
        this._waterViewTime = (this._waterViewTime || 0) + dt
        if (this._waterViewTime >= 0.1) { this.ed.updatePhysicalWater(this.water); this._waterViewTime = 0 }
      }
      this._liquidRender?.()
      this._waterFxTick(dt)
      this._senseTick(dt)
      this.game.lateUpdate(dt) // el jugador y los eventos ya están al día en este fotograma
      this._tlBakeHold?.() // el Timeline conserva el control final de los cuerpos horneados
    }
  },
}
