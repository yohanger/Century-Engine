/**
 * @author: ArielByx
 * Fecha: 30/11/2026
 * Descripcion del archivo: Verifica la independencia entre entrada, captura y avance temporal mediante los métodos del runtime.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { controlsMethods, simulationAdvances } from '../engine/runtime/events/play-controls.js'
import { inputMethods } from '../engine/runtime/events/play-input.js'
import { InputState } from '../engine/runtime/input/inputmap.js'

function documentBoundary() {
  const doc = Object.assign(new EventTarget(), {
    hidden: false, focused: true, activeElement: null, pointerLockElement: null,
    defaultView: Object.assign(new EventTarget(), { navigator: { userActivation: { isActive: true } } }),
    hasFocus() { return this.focused },
    exitPointerLock() { this.pointerLockElement = null; this.dispatchEvent(new Event('pointerlockchange')) },
  })
  return doc
}
function dispatch(target, type, props = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), props)
  target.dispatchEvent(event)
  return event
}
function context() {
  const owner = documentBoundary()
  let requested = 0
  const dom = Object.assign(new EventTarget(), {
    ownerDocument: owner,
    focus() { this.ownerDocument.activeElement = this },
    requestPointerLock() {
      requested++
      this.ownerDocument.pointerLockElement = this
      this.ownerDocument.dispatchEvent(new Event('pointerlockchange'))
      return Promise.resolve()
    },
  })
  const p = Object.assign({}, controlsMethods, inputMethods, {
    dom, on: true, paused: false, state: { focus: false }, ui: { modalOpen: false },
    vp: { requestRender() {} }, rt: { toast() {} }, keys: new Set(), input: new InputState(),
    _referenceSession: {}, _inputListening: false, _inputDocument: null, _capturePointer: false,
    _inWait: [], _inCapture: null,
  })
  p._onKey = e => p._key(e, true)
  p._onKeyUp = e => p._key(e, false)
  p._onMove = e => p._look(e)
  p._onDown = e => p._mouse(e)
  p._onLock = () => p._lockChanged()
  p._onBlur = () => { p._clearInput(); p.state.focus = false }
  p._onInputFocus = () => p._refreshInputFocus()
  p._onUp = e => p.input.set('Mouse' + e.button, 0)
  p._onWheel = () => {}
  p._onMenu = e => e.preventDefault()
  p._startInputEvents()
  dom.focus()
  p._refreshInputFocus()
  return { p, dom, owner, requested: () => requested }
}

test('El mapa de entrada funciona sin personaje ni GameManager ni Pointer Lock', () => {
  const { p, owner, requested } = context()
  dispatch(owner.defaultView, 'keydown', { code: 'KeyW' })
  p._inputFrame()
  const api = p._inputApi()
  assert.equal(api.pressed('move_forward'), true)
  assert.equal(api.axis('move_back', 'move_forward'), 1)
  assert.equal(api.pointerLocked, false)
  assert.equal(requested(), 0)
  dispatch(owner.defaultView, 'keyup', { code: 'KeyW' })
  p._inputFrame()
  assert.equal(api.justReleased('move_forward'), true)
  p._stopInputEvents()
})
test('El clic ordinario con cursor visible llega a InputState', () => {
  const { p, dom, owner, requested } = context()
  dispatch(dom, 'mousedown', { button: 0 })
  p._inputFrame()
  assert.equal(p._inputApi().pressed('Mouse0'), true)
  assert.equal(requested(), 0)
  dispatch(owner.defaultView, 'mouseup', { button: 0 })
  p._inputFrame()
  assert.equal(p._inputApi().pressed('Mouse0'), false)
  p._stopInputEvents()
})
test('Perder el foco limpia acciones y no detiene el reloj de simulación', () => {
  const { p, owner } = context()
  dispatch(owner.defaultView, 'keydown', { code: 'KeyW' })
  p._inputFrame()
  owner.activeElement = null
  p._refreshInputFocus()
  p._inputFrame()
  assert.equal(p.state.focus, false)
  assert.equal(p._inputApi().pressed('move_forward'), false)
  assert.equal(p._inputApi().justReleased('move_forward'), true)
  assert.equal(simulationAdvances(p), true)
  const key = dispatch(owner.defaultView, 'keydown', { code: 'Space' })
  assert.equal(key.defaultPrevented, false)
  assert.equal(p.input.held.size, 0)
  p._stopInputEvents()
})
test('Cambiar documento retira listeners anteriores y conserva una única entrada', () => {
  const { p, owner, dom } = context()
  dispatch(owner.defaultView, 'keydown', { code: 'KeyW' })
  const next = documentBoundary()
  dom.ownerDocument = next
  dom.focus()
  p._syncInputDocument()
  assert.equal(p.input.held.size, 0)
  dispatch(owner.defaultView, 'keydown', { code: 'KeyW' })
  assert.equal(p.input.held.size, 0)
  dispatch(next.defaultView, 'keydown', { code: 'KeyW' })
  p._inputFrame()
  assert.equal(p._inputApi().pressed('move_forward'), true)
  p._stopInputEvents()
  dispatch(next.defaultView, 'keydown', { code: 'KeyW' })
  assert.equal(p.input.held.size, 0)
})
test('Captura explícita: respeta activación, estado del documento y liberación', async () => {
  const { p, owner, requested } = context()
  const api = p._inputApi()
  owner.defaultView.navigator.userActivation.isActive = false
  api.setPointerLock(true)
  assert.equal(requested(), 0)
  owner.defaultView.navigator.userActivation.isActive = true
  p._lock()
  await Promise.resolve()
  assert.equal(requested(), 1)
  assert.equal(api.pointerLocked, true)
  assert.equal(simulationAdvances(p), true)
  api.setPointerLock(false)
  assert.equal(api.pointerLocked, false)
  assert.equal(simulationAdvances(p), true)
  p._stopInputEvents()
})
test('Una concesión tardía se libera tras finalizar la sesión', async () => {
  const { p, dom, owner } = context()
  let grant
  dom.requestPointerLock = () => new Promise(resolve => { grant = () => { owner.pointerLockElement = dom; resolve() } })
  p._setPointerLock(true)
  p.on = false
  p._referenceSession = null
  p._stopInputEvents()
  grant()
  await Promise.resolve()
  assert.equal(owner.pointerLockElement, null)
  assert.equal(p._pointerRequest, null)
})
test('Un handle de entrada anterior no modifica la política de una nueva sesión', () => {
  const { p, requested } = context()
  const old = p._inputApi()
  p._referenceSession = {}
  old.setPointerLock(true)
  assert.equal(requested(), 0)
  assert.equal(p._capturePointer, false)
  p._stopInputEvents()
})
test('Pausa explícita, modalidad UI y transición separadas de la captura', () => {
  const { p, owner } = context()
  p.paused = true
  assert.equal(simulationAdvances(p), false)
  p.paused = false
  p.ui.modalOpen = true
  p._modalChanged()
  assert.equal(p.state.focus, false)
  assert.equal(simulationAdvances(p), false)
  p.ui.modalOpen = false
  p._modalChanged()
  assert.equal(p.state.focus, true)
  p._sceneTransitioning = true
  dispatch(owner.defaultView, 'keydown', { code: 'KeyW' })
  assert.equal(p.input.held.size, 0)
  p._stopInputEvents()
})
test('frame productivo avanza sin foco, pausa y respeta el paso manual', () => {
  const { p, owner } = context()
  const steps = []
  Object.assign(p, {
    game: { rev: 0, time: 0 }, g: { physicsRate: 60 },
    cam: { aspect: 1 }, vp: { container: { clientWidth: 100, clientHeight: 100 } },
    ed: {}, film: null, _simStep(dt, n, fdt) { steps.push([dt, n, fdt]) },
    _shakeRestore() {}, _cameraFrame() {}, _profVolumesTick() {}, _thrownTick() {}, _vmFrame() {},
    _updateInteractionIndicator() {}, _updateHeldActions() {}, _shakeFrame() {},
  })
  p.ui.sync = () => {}
  owner.activeElement = null
  p.frame(1 / 60)
  assert.equal(p.state.focus, false)
  assert.deepEqual(steps, [[1/60, 1, 1/60]])
  p.paused = true
  p.frame(1 / 60)
  assert.equal(steps.length, 1)
  p._stepN = 1
  p.frame(1 / 60)
  assert.equal(steps.length, 2)
  p.paused = false
  p.ui.modalOpen = true
  p.frame(1 / 60)
  assert.equal(steps.length, 2)
  p._stopInputEvents()
})
