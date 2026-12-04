import { normalizeLight, kelvinToRgb } from '../render/lightlib.js'
import * as THREE from 'three'
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js'
import { RectAreaLightHelper } from 'three/addons/helpers/RectAreaLightHelper.js'
import { registerNode } from './registry.js'
import { makeRoot, applyBase, iconMat, arrowToward } from './three-helpers.js'
import { DEG } from '../util.js'
import { LIGHT_STYLES } from '../render/lightfx.js'

/** Luces prediseñadas: son luces normales con un estilo de animación y valores ya ajustados. */
const PRESETS = {
  candle: { label: 'Vela', name: 'Vela', icon: 'light-candle', type: 'omni', color: '#ffb04a', energy: 0.9, range: 5, style: 'candle', speed: 1, amount: 0.5 },
  torch: { label: 'Antorcha / fuego', name: 'Antorcha', icon: 'light-torch', type: 'omni', color: '#ff8a2a', energy: 1.8, range: 11, style: 'torch', speed: 1, amount: 0.6, shadow: true },
  phosphor: { label: 'Fosforescente', name: 'Fosforescente', icon: 'light-neon', type: 'omni', color: '#78ffb4', energy: 1.0, range: 8, style: 'pulse', speed: 0.5, amount: 0.55 },
  neon: { label: 'Neón con fallos', name: 'Neón', icon: 'light-neon', type: 'omni', color: '#ff4fd8', energy: 1.4, range: 9, style: 'neon', speed: 1, amount: 0.85 },
  strobe: { label: 'Estrobo / alarma', name: 'Estrobo', icon: 'light-strobe', type: 'spot', color: '#ff3030', energy: 3, range: 14, spotAngle: 50, style: 'strobe', speed: 2, amount: 1, position: [0, 3, 0] },
  lamp: { label: 'Lámpara cálida', name: 'Lámpara', icon: 'light', type: 'omni', color: '#ffd9a0', energy: 1.3, range: 9, style: 'steady', speed: 1, amount: 0, shadow: true, position: [0, 2.5, 0] },
  moon: { label: 'Luz de luna', name: 'Luna', icon: 'sun', type: 'directional', color: '#8fb0ff', energy: 0.25, range: 0, style: 'steady', speed: 1, amount: 0, shadow: true, position: [0, 20, 0], rotation: [-40, -60, 0] },
}

export const LIGHT_TYPES = { omni: 'Punto', spot: 'Foco', directional: 'Direccional', area: 'Área rectangular' }

const flareLayers = [
  { mask: 'halo', size: 2.55, distance: 0, strength: .63, tint: 0xffeddd, optical: .14 },
  { mask: 'star', size: 1.22, distance: 0, strength: 1.25, tint: 0xfffaf0, optical: .65 },
  { mask: 'streak', size: 4.3, distance: 0, strength: .48, tint: 0x91caff, optical: .30 },
  { mask: 'iris', size: .54, distance: .32, strength: .42, tint: 0xbe94ff, optical: .38 },
  { mask: 'ghost', size: .25, distance: .57, strength: .49, tint: 0x86eecb, optical: .48 },
  { mask: 'iris', size: .71, distance: .89, strength: .28, tint: 0x80c7ff, optical: .55 },
  { mask: 'ghost', size: .32, distance: 1.28, strength: .33, tint: 0xffb890, optical: .40 },
].map(layer => ({ ...layer, tint: new THREE.Color(layer.tint) }))
const localFlareLayers = [
  { mask: 'scatter', size: 1.28, distance: 0, strength: .42, tint: 0xffefd8, optical: .10 },
  { mask: 'softReflection', size: .74, distance: .30, strength: .39, tint: 0xffc291, optical: .54 },
  { mask: 'aperture', size: .56, distance: .76, strength: .59, tint: 0x8addce, optical: .72 },
  { mask: 'reflectionRing', size: .92, distance: 1.08, strength: .36, tint: 0x9cadf8, optical: .73 },
].map(layer => ({ ...layer, tint: new THREE.Color(layer.tint) }))
const flareLayersFor = light => light.isPointLight || light.isSpotLight ? localFlareLayers : flareLayers
const flarePixels = new Map()
const gaussian = (x, width) => Math.exp(-((x / width) ** 2))
function opticalMask(kind, x, y) {
  const r = Math.hypot(x, y)
  if (kind === 'scatter') return .38 * gaussian(r, .23) + .22 * gaussian(r, .53)
  if (kind === 'softReflection') return .34 * gaussian(r, .48) + .12 * gaussian(r - .57, .20)
  if (kind === 'reflectionRing') return .25 * gaussian(r - .61, .12) + .08 * gaussian(r - .46, .27)
  if (kind === 'halo') return .54 * gaussian(r, .39) + .12 * gaussian(r, .72)
  if (kind === 'streak') return gaussian(x, .60) * (.63 * gaussian(y, .018) + .12 * gaussian(y, .052))
  if (kind === 'star') {
    const angle = Math.atan2(y, x)
    const aperture = Math.abs(Math.cos(angle * 3)) ** 26
    return .86 * gaussian(r, .145) + .29 * gaussian(r, .50) * aperture + .16 * gaussian(r, .36)
  }
  const angle = Math.atan2(y, x)
  const aperture = Math.cos(Math.PI / 6) / Math.cos(((angle + 2 * Math.PI) % (Math.PI / 3)) - Math.PI / 6)
  const blade = r / aperture
  if (kind === 'aperture') {
    const rounded = r / (1 + .52 * (aperture - 1))
    return .32 * gaussian(rounded - .50, .16) + .28 * gaussian(rounded, .56)
  }
  if (kind === 'iris') return .44 * gaussian(blade - .67, .06) + .12 * gaussian(blade - .58, .21)
  return .38 * gaussian(blade - .52, .09) + .32 * gaussian(blade, .56)
}

// Cada destello posee sus texturas GPU. Las máscaras de apertura se comparten en CPU.
function flareTexture(kind) {
  const size = 192
  if (!flarePixels.has(kind)) {
    const pixels = new Uint8Array(size * size * 4)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = (x + .5) * 2 / size - 1
      const v = (y + .5) * 2 / size - 1
      const edge = THREE.MathUtils.smoothstep(1 - Math.max(Math.abs(u), Math.abs(v)), 0, .18)
      const i = (y * size + x) * 4
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 255
      pixels[i + 3] = Math.round(255 * Math.min(1, opticalMask(kind, u, v) * edge))
    }
    flarePixels.set(kind, pixels)
  }
  const texture = new THREE.DataTexture(flarePixels.get(kind), size, size, THREE.RGBAFormat)
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function disposeFlare(root) {
  const u = root.userData
  if (!u.flare) return
  u.flare.parent?.remove(u.flare)
  u.flare.dispose()
  u.flare = null
  u.flareElements = null
}

function updateLocalFlareForCamera(effect, elements, light) {
  const render = effect.onBeforeRender
  const source = new THREE.Vector3()
  const toCamera = new THREE.Vector3()
  const screen = new THREE.Vector3()
  const beam = new THREE.Vector3()
  const saved = elements.map(() => ({ size: 0, color: new THREE.Color() }))
  const { smoothstep } = THREE.MathUtils

  effect.onBeforeRender = function (renderer, scene, camera) {
    source.setFromMatrixPosition(this.matrixWorld)
    screen.copy(source).applyMatrix4(camera.matrixWorldInverse)
    if (screen.z >= 0) return
    screen.applyMatrix4(camera.projectionMatrix)
    if (screen.z < -1 || screen.z > 1 || Math.abs(screen.x) >= 1 || Math.abs(screen.y) >= 1) return

    toCamera.setFromMatrixPosition(camera.matrixWorld).sub(source)
    const falloff = camera.isPerspectiveCamera ? 1 + toCamera.lengthSq() / 8 ** 2 : 1
    const energy = light.intensity / (1.5 * Math.PI * falloff)
    let response = 1 - 1 / (1 + energy)
    if (light.isSpotLight) {
      // Atenúa el flare al mirar el foco desde fuera de su haz.
      light.target.getWorldPosition(beam).sub(source).normalize()
      const facing = beam.dot(toCamera.normalize())
      response *= smoothstep(facing, Math.cos(light.angle + .40), Math.cos(light.angle * .55))
    }
    if (response <= .001) return

    const offset = Math.hypot(screen.x, screen.y)
    // Los reflejos internos se abren sobre el eje óptico al salir del centro.
    const ghostVisibility = smoothstep(offset, .025, .24)
    const ghostScale = .90 + .20 * smoothstep(offset, 0, 1)
    elements.forEach((element, i) => {
      const state = saved[i]
      state.size = element.size
      state.color.copy(element.color)
      const reflection = element.distance !== 0
      element.size *= reflection ? ghostScale : 1 / Math.sqrt(falloff)
      element.color.multiplyScalar(response * (reflection ? ghostVisibility : 1))
    })
    try {
      render.call(this, renderer, scene, camera)
    } finally {
      elements.forEach((element, i) => {
        element.size = saved[i].size
        element.color.copy(saved[i].color)
      })
    }
  }
}

function syncFlare(root, q, light) {
  const u = root.userData
  if (!q.flareOn) { disposeFlare(root); return }
  const layers = flareLayersFor(light)
  if (!u.flare) {
    const effect = new Lensflare()
    // El destello se proyecta en pantalla. Su quad y su ancla óptica carecen de extensión seleccionable en el mundo.
    effect.boundingBox = new THREE.Box3()
    u.flareElements = layers.map(layer => {
      const element = new LensflareElement(flareTexture(layer.mask), q.flareSize * layer.size, layer.distance)
      effect.addElement(element)
      return element
    })
    if (layers === localFlareLayers) updateLocalFlareForCamera(effect, u.flareElements, light)
    light.add(effect) // la fuente óptica comparte visibilidad, color y ciclo de vida con la luz
    // Dirección de fuente óptica: se actualiza frente a la cámara para evitar paralaje y clip lejano.
    // Área: el destello procede del centro del emisor (no de su marco editorial).
    u.flare = effect
  }
  u.flareIntensity = q.flareIntensity
  u.flareElements.forEach((element, i) => { element.size = q.flareSize * layers[i].size })
  u.refreshLightEffects?.()
}


const temperatureTint = new THREE.Color()

function syncLightColor(root, obj) {
  const u = root.userData, light = u.light
  light.color.set(u.rtColor ?? obj.color)
  const base = u.lightTemperature
  const kelvin = base
  if (kelvin) light.color.multiply(temperatureTint.setRGB(...kelvinToRgb(kelvin), THREE.SRGBColorSpace))
}

function syncLightEnergy(root, obj) {
  const u = root.userData
  const raw = (u.rtEnergy ?? obj.light.energy) * Math.PI
  u.light.intensity = raw
  if (u.fx) u.fx.base = u.light.intensity
}

// Las opciones ópticas temporales se aplican sobre los valores base del nodo.
function syncTemporalLight(root, obj) {
  const u = root.userData, l = u.light
  if (!l || !obj?.light) return
  const p = obj.light, q = normalizeLight({ ...p, ...(u.timelineLight || {}) })
  u.lightTemperature = q.temperature
  syncLightColor(root, obj)
  if (u.fx) u.fx.style = LIGHT_STYLES[q.style]?.id || 0
  syncFlare(root, { ...q, flareIntensity: u.flareIntensity ?? q.flareIntensity }, l)
}

function animatedLightSetting({ label, key, kind = 'number', def, min, max, options, available }) {
  return {
    label, kind, def, scriptName: key, ...(options ? { options } : {}), ...(Number.isFinite(min) ? { min } : {}), ...(Number.isFinite(max) ? { max } : {}),
    available,
    read: obj => normalizeLight(obj.light || {})[key] ?? obj.light?.[key] ?? def,
    runtimeRead: (root, obj) => root.userData.timelineLight?.[key] ?? normalizeLight(obj.light || {})[key] ?? obj.light?.[key] ?? def,
    capture: root => ({ had: Object.hasOwn(root.userData.timelineLight || {}, key), value: root.userData.timelineLight?.[key] }),
    apply: (root, value) => {
      ;(root.userData.timelineLight ??= {})[key] = value
      root.userData.refreshLightTemporal?.()
    },
    restore: (root, saved) => {
      if (saved?.had) (root.userData.timelineLight ??= {})[key] = saved.value
      else if (root.userData.timelineLight) {
        delete root.userData.timelineLight[key]
        if (!Object.keys(root.userData.timelineLight).length) delete root.userData.timelineLight
      }
      root.userData.refreshLightTemporal?.()
    },
  }
}


// Cada canal de iluminación conserva al propietario Three.js y evita mutar los datos autorales.
// La disponibilidad sigue la condición del Inspector; un tipo de luz no recibe controles ajenos.
function animatedLightNumber({ label, key, def, min = 0, max, available, get, set }) {
  return {
    label, kind: 'number', def, min, scriptName: key, ...(Number.isFinite(max) ? { max } : {}),
    available,
    read: obj => normalizeLight(obj.light || {})[key],
    runtimeRead: (root, obj) => get(root) ?? normalizeLight(obj.light || {})[key],
    apply: (root, value) => set(root, value),
    capture: root => get(root),
    restore: (root, snapshot, obj) => set(root, snapshot ?? normalizeLight(obj.light || {})[key]),
  }
}
const dynamicLight = type => type !== 'area' && type !== 'directional'
const lightOptions = {
  'light.temperature': animatedLightSetting({ label: 'Temperatura K', key: 'temperature', def: 0, min: 0, max: 20000 }),
  'light.flareOn': animatedLightSetting({ label: 'Lensflare', key: 'flareOn', kind: 'bool', def: false,
    available: obj => ['omni', 'spot', 'directional', 'area'].includes(obj.light?.type) }),
  'light.flareSize': animatedLightSetting({ label: 'Tamaño flare (px)', key: 'flareSize', def: 72, min: 16, max: 256,
    available: obj => normalizeLight(obj.light || {}).flareOn }),
  'light.shadowDistance': animatedLightSetting({ label: 'Distancia (m)', key: 'shadowDistance', def: normalizeLight({}).shadowDistance, min: 5, max: 500,
    available: obj => obj.light?.type === 'directional' && obj.light.shadow === true }),
  'light.style': animatedLightSetting({ label: 'Animación', key: 'style', kind: 'enum', def: 'steady',
    options: Object.keys(LIGHT_STYLES) }),
  'light.range': animatedLightNumber({ label: 'Rango', key: 'range', def: 12, min: 0.1,
    available: obj => dynamicLight(obj.light?.type),
    get: root => root.userData.light?.distance,
    set: (root, value) => { if (root.userData.light) root.userData.light.distance = value },
  }),
  'light.spotAngle': animatedLightNumber({ label: 'Ángulo °', key: 'spotAngle', def: 45, min: 1, max: 89,
    available: obj => obj.light?.type === 'spot',
    get: root => root.userData.light?.angle / DEG,
    set: (root, value) => { if (root.userData.light?.isSpotLight) root.userData.light.angle = value * DEG },
  }),
  'light.penumbra': animatedLightNumber({ label: 'Penumbra', key: 'penumbra', def: 1, min: 0, max: 1,
    available: obj => obj.light?.type === 'spot',
    get: root => root.userData.light?.penumbra,
    set: (root, value) => { if (root.userData.light?.isSpotLight) root.userData.light.penumbra = value },
  }),
  'light.areaWidth': animatedLightNumber({ label: 'Ancho (m)', key: 'areaWidth', def: 2, min: 0.05, max: 100,
    available: obj => obj.light?.type === 'area',
    get: root => root.userData.light?.width,
    set: (root, value) => { if (root.userData.light?.isRectAreaLight) { root.userData.light.width = value } },
  }),
  'light.areaHeight': animatedLightNumber({ label: 'Alto (m)', key: 'areaHeight', def: 1, min: 0.05, max: 100,
    available: obj => obj.light?.type === 'area',
    get: root => root.userData.light?.height,
    set: (root, value) => { if (root.userData.light?.isRectAreaLight) { root.userData.light.height = value } },
  }),
  'light.speed': animatedLightNumber({ label: 'Velocidad', key: 'speed', def: 1, min: 0,
    available: obj => obj.light?.style && obj.light.style !== 'steady',
    get: root => root.userData.fx?.speed,
    set: (root, value) => { if (root.userData.fx) root.userData.fx.speed = value },
  }),
  'light.amount': animatedLightNumber({ label: 'Intensidad fx', key: 'amount', def: 0.5, min: 0, max: 1,
    available: obj => obj.light?.style && obj.light.style !== 'steady',
    get: root => root.userData.fx?.amount,
    set: (root, value) => { if (root.userData.fx) root.userData.fx.amount = value },
  }),
  'light.flareIntensity': animatedLightNumber({ label: 'Intensidad flare', key: 'flareIntensity', def: 1, min: 0, max: 2,
    available: obj => obj.light?.flareOn === true,
    get: root => root.userData.flareIntensity,
    set: (root, value) => { root.userData.flareIntensity = value; root.userData.refreshLightEffects?.() },
  }),
  'light.shadowBias': animatedLightSetting({ label: 'Sesgo', key: 'shadowBias', def: normalizeLight({}).shadowBias, min: 0, max: 0.05,
    available: obj => obj.light?.type !== 'area' && obj.light?.shadow === true,
  }),
  'light.shadowNormalBias': animatedLightSetting({ label: 'Sesgo normal', key: 'shadowNormalBias', def: normalizeLight({}).shadowNormalBias, min: 0, max: 1,
    available: obj => obj.light?.type !== 'area' && obj.light?.shadow === true,
  }),
}

export default registerNode({
  type: 'light',
  label: 'Luz',
  icon: 'light',
  category: 'Iluminación',
  scalable: false,
  animation: lightOptions,
  kinds: {
    omni: { label: 'Luz de punto', icon: 'light' }, spot: { label: 'Foco', icon: 'spot' }, directional: { label: 'Sol (direccional)', icon: 'sun' }, area: { label: 'Luz rectangular', icon: 'light-area' },
    ...Object.fromEntries(Object.entries(PRESETS).map(([k, p]) => [k, { label: p.label, icon: p.icon }])),
  },
  create(kind = 'omni') {
    const pr = PRESETS[kind]
    if (pr) {
      return {
        name: pr.name, collision: false, color: pr.color, position: pr.position || [0, 1.2, 0], ...(pr.rotation ? { rotation: pr.rotation } : {}),
        light: { type: pr.type, ...(kind === 'moon' ? { celestialRole: 'moon' } : {}), energy: pr.energy, range: pr.range, spotAngle: pr.spotAngle || 45, shadow: !!pr.shadow, style: pr.style, speed: pr.speed, amount: pr.amount, phase: Math.random() * 100 },
      }
    }
    const o = {
      name: kind === 'directional' ? 'Sol' : kind === 'spot' ? 'Foco' : kind === 'area' ? 'Luz rectangular' : 'Luz',
      collision: false, color: '#fff1d6', position: [0, 4, 0],
      light: { type: kind, decay: 2, energy: 1.5, range: 12, spotAngle: 45, areaWidth: 2, areaHeight: 1, flareOn: false, flareSize: 72, flareIntensity: 1, shadow: false, style: 'steady', speed: 1, amount: 0.5, phase: 0 },
    }
    if (kind === 'directional') { o.rotation = [-50, 30, 0]; o.light.energy = 1; o.light.shadow = true; o.light.celestialRole = 'sun' }
    return o
  },

  build(obj) {
    const { root, visual } = makeRoot(obj)
    const icon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), iconMat(obj.color))
    root.userData.iconMat = icon.material
    root.userData.editorOnlyVisual = visual
    root.userData.disposeLightEffects = () => { disposeFlare(root); root.userData.areaFrame?.dispose?.() }
    root.userData.updateFlareCamera = (camera) => {
      const u = root.userData
      if (!u.flare || !u.light?.isDirectionalLight || !camera) return
      const v = u.flareCameraPos || (u.flareCameraPos = new THREE.Vector3())
      const dir = u.flareCameraDir || (u.flareCameraDir = new THREE.Vector3())
      // Siempre dentro del far plane; se calcula en espacio mundial y vuelve a coordenadas locales.
      u.light.getWorldPosition(dir).sub(u.light.target.getWorldPosition(v)).normalize()
      camera.getWorldPosition(v).addScaledVector(dir, Math.min(1000, camera.far * 0.6))
      u.flare.position.copy(u.light.worldToLocal(v))
    }
    root.userData.refreshLightEffects = () => {
      const u = root.userData, l = u.light
      if (!u.flare || !l) return
      u.flare.visible = l.intensity > 0.001 && u.flareIntensity > 0
      const layers = flareLayersFor(l)
      const brightness = u.flareIntensity * (layers === localFlareLayers
        ? Math.max(l.color.r, l.color.g, l.color.b)
        : Math.min(1, l.intensity / (1.5 * Math.PI)))
      u.flareElements.forEach((element, i) => {
        const layer = layers[i]
        element.color.copy(l.color).lerp(layer.tint, layer.optical).multiplyScalar(brightness * layer.strength)
      })
    }
    visual.add(icon)
    root.userData.editorGizmos = []
    const lt = obj.light.type
    let light
    if (lt === 'directional') {
      light = new THREE.DirectionalLight(obj.color, 1)
      light.target.position.set(0, 0, -1)
      root.add(light.target)
      const aim = arrowToward(1.6, '#ffd36a')
      visual.add(aim); root.userData.editorGizmos.push(aim)
    } else if (lt === 'spot') {
      light = new THREE.SpotLight(obj.color, 1)
      light.target.position.set(0, 0, -1)
      root.add(light.target)
      const aim = arrowToward(1.4, '#ffd36a')
      visual.add(aim); root.userData.editorGizmos.push(aim)
    } else if (lt === 'area') {
      light = new THREE.RectAreaLight(obj.color, 1, 2, 1)
      // El integrador LTC emite hacia -Z local, igual que las luces dirigidas de Century.
      // El helper oficial comparte pivote y orientación con el emisor, sin segunda rotación independiente.
      const frame = new RectAreaLightHelper(light, '#ffd36a')
      frame.userData.helper = true
      frame.visible = false // fuera de la jerarquía visual editorial: oculto por defecto, incluso en Player
      light.add(frame)
      root.userData.areaFrame = frame
      const aim = arrowToward(0.9, '#ffd36a')
      visual.add(aim); root.userData.editorGizmos.push(frame, aim)
    } else {
      light = new THREE.PointLight(obj.color, 1)
    }
    light.position.set(0, 0, 0) // three pone (0,1,0) por defecto en Directional/Spot
    root.userData.light = light
    root.userData.lightAuthored = obj
    root.userData.refreshLightAppearance = () => {
      const authored = root.userData.lightAuthored
      syncLightColor(root, authored)
      syncLightEnergy(root, authored)
      root.userData.refreshLightEffects()
    }
    root.userData.refreshLightColor = () => {
      const authored = root.userData.lightAuthored
      if (authored) syncTemporalLight(root, authored)
    }
    root.userData.refreshLightTemporal = root.userData.refreshLightColor
    root.add(light)
    return root
  },

  update(root, obj) {
    applyBase(root, obj, false)
    const u = root.userData, l = u.light, p = obj.light
    u.lightAuthored = obj
    const q = normalizeLight({ ...p, ...(u.timelineLight || {}) })
    u.iconMat.color.set(obj.color)
    // Unidades de energía: radiancia = albedo · energía · cosθ  ⇒ en three intensidad = π · energía
    u.fx = { style: LIGHT_STYLES[p.style]?.id || 0, speed: p.speed ?? 1, amount: p.amount ?? 0.5, phase: p.phase || 0 }
    syncLightEnergy(root, obj)
    l.castShadow = p.type !== 'area' && (u.rtShadow ?? !!p.shadow)
    if (l.shadow) l.shadow.autoUpdate = false
    if (p.type === 'area') {
      l.width = q.areaWidth; l.height = q.areaHeight
      // El helper oficial refleja ancho y alto al actualizar sus matrices; no escalar dos veces.
    } else if (p.type !== 'directional') {
      l.distance = p.range
      l.decay = q.decay
      if (p.type === 'spot') { l.angle = Math.min(89, p.spotAngle) * DEG; l.penumbra = q.penumbra }
    }
    u.flareIntensity = q.flareIntensity
    syncTemporalLight(root, obj)
  },

})
