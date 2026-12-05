import { normalizeLight } from '../../runtime/render/lightlib.js'

import { mobilityResolver } from '../../runtime/nodes/mobility.js'
import { runtimeLightPropertyAllowed } from '../../../modules/century-radiance/dist/index.js'

export function effectiveLightMobility(obj, root, resolve) {
  return root?.userData?.skyControlled ? 'Movable' : resolve(obj)
}
export function assertHostLightRuntimeEdit(obj, root, objects, property, resolve = mobilityResolver(objects)) {
  if (obj.type !== 'light') return
  const mode = effectiveLightMobility(obj, root, resolve)
  if (!runtimeLightPropertyAllowed(mode, property)) throw Error(`${mode} light runtime edit cannot change ${property}: ${obj.id}`)
}

const runtimeAnimationLightFields = Object.freeze({
  position:'position', rotation:'direction', scale:'position', active:'enabled', visible:'enabled',
  'light.energy':'intensity', 'light.color':'color', 'light.temperature':'color', 'light.range':'range',
  'light.spotAngle':'outerAngle', 'light.penumbra':'innerAngle', 'light.shadowDistance':'shadowExtent',
  'light.shadowBias':'shadowBias', 'light.shadowNormalBias':'shadowNormalBias',
  'light.style':'intensity', 'light.speed':'intensity', 'light.amount':'intensity',
})
export function assertHostLightAnimationEdit(obj, root, objects, channel) {
  const field = runtimeAnimationLightFields[channel]
  if (obj?.type === 'light' && field) assertHostLightRuntimeEdit(obj, root, objects, field)
}
const kind = Object.freeze({ omni: 'Point', spot: 'Spot', directional: 'Directional' })
const visible = object => {
  for (let current = object; current; current = current.parent) if (current.visible === false) return false
  return true
}
const vector = (matrix) => matrix.elements.slice(12, 15)
const finiteVector = values => values.length === 3 && values.every(Number.isFinite)

export function isRadianceEmitter(light) {
  return !!(light?.isDirectionalLight || light?.isPointLight || light?.isSpotLight)
}

/** Read effective native values without modifying the emitter, scene, authoring record or shadow settings. */
export function captureHostLights(graph, members = null, mobility = mobilityResolver(graph.host.project?.objects || [])) {
  const descriptors = [], exclusions = [], blockers = [], owned = new Set(), ids = new Set()
  const issue = (id, code, detail) => blockers.push({ id, code, detail })
  for (const obj of members ? members.values() : graph.host.project?.objects || []) {
    if (obj.type !== 'light') continue
    const root = graph.nodes.get(obj.id), light = root?.userData.light
    if (!light) { issue(obj.id, 'unmounted', 'Light node has no native emitter'); continue }
    owned.add(light)
    if (ids.has(obj.id)) { issue(obj.id, 'duplicate-id', 'Light identity is not unique'); continue }
    ids.add(obj.id)
    const p = normalizeLight({ ...(obj.light || {}), ...(root.userData.timelineLight || {}) }), type = p.type
    if (type === 'area' && light.isRectAreaLight) { exclusions.push({ id: obj.id, code: 'complementary-area' }); continue }
    const expected = { omni: 'isPointLight', spot: 'isSpotLight', directional: 'isDirectionalLight' }[type]
    if (!expected || !light[expected]) { issue(obj.id, 'kind-mismatch', 'Unsupported or mismatched native emitter'); continue }
    if (type !== 'directional' && ![1, 2].includes(light.decay)) { issue(obj.id, 'attenuation', `Native decay ${light.decay} is not represented by Radiance`); continue }
    if (type !== 'directional' && !(Number.isFinite(light.distance) && light.distance >= 0)) { issue(obj.id, 'range', 'Invalid native influence range'); continue }
    if (light.map) {
      issue(obj.id, 'cookie', 'Lightmass cannot sample the texture of this emitter')
      if (!members) continue
    }
    light.updateWorldMatrix(true, false)
    const position = vector(light.matrixWorld)
    let direction = [0, 0, -1]
    if (light.target) {
      light.target.updateWorldMatrix(true, false)
      const delta = vector(light.target.matrixWorld).map((value, i) => value - position[i]), length = Math.hypot(...delta)
      if (!(length > 0 && Number.isFinite(length))) { issue(obj.id, 'direction', 'Degenerate target'); continue }
      direction = delta.map(value => value / length)
    }
    const color = [light.color.r, light.color.g, light.color.b]
    const outerAngle = type === 'spot' ? light.angle : Math.PI / 4
    const innerAngle = type === 'spot' ? outerAngle * (1 - light.penumbra) : outerAngle / 2
    const near = p.shadowNear, far = p.shadowFar ?? (type !== 'directional' && light.distance === 0 ? p.shadowDistance : undefined)
    if ((near !== undefined && (!Number.isFinite(near) || near <= 0)) ||
        (far !== undefined && (!Number.isFinite(far) || far <= (near ?? 0))) ||
        (type !== 'directional' && light.distance === 0 && far === undefined)) {
      issue(obj.id, 'shadow-clip', 'Native shadow clipping planes outside the lighting contract'); continue
    }
    const descriptor = {
      id: obj.id, kind: kind[type], mobility: effectiveLightMobility(obj, root, mobility), color, intensity: light.intensity,
      ...(root.userData.fx?.style ? { bakeIntensity: root.userData.fx.base } : {}),
      position, direction, range: type === 'directional' ? 1 : light.distance,
      ...(type !== 'directional' && light.decay === 1 ? { decay: 1 } : {}),
      ...(near !== undefined ? { shadowNear: near } : {}), ...(far !== undefined ? { shadowFar: far } : {}),
      innerAngle, outerAngle, enabled: visible(light) && !root.userData.rtOff,
      castShadow: root.userData.rtShadow ?? !!p.shadow, shadowResolution: p.shadowRes, shadowExtent: p.shadowDistance,
      shadowBias: -p.shadowBias, shadowNormalBias: p.shadowNormalBias,
      priority: p.shadowPriority,
      ...(light.map ? { rasterOnly: true } : {}),
    }
    if (!finiteVector(position) || !finiteVector(color) || color.some(value => value < 0) ||
        ![descriptor.intensity, innerAngle, outerAngle, descriptor.shadowExtent, descriptor.shadowBias, descriptor.shadowNormalBias].every(Number.isFinite) ||
        descriptor.intensity < 0 || innerAngle < 0 || innerAngle > outerAngle || outerAngle <= 0 || outerAngle >= Math.PI / 2 || descriptor.shadowExtent <= 0 || descriptor.shadowNormalBias < 0) {
      issue(obj.id, 'invalid-descriptor', 'Native values outside the public lighting contract'); continue
    }
    descriptors.push(descriptor)
  }
  // Auxiliary lights are not node-authored emitters. Their ownership must be resolved before switching contributions.
  if (!members) graph.vp.scene.traverse(object => {
    if (!object.isLight || owned.has(object)) return
    exclusions.push({ id: object.uuid, code: 'auxiliary-light', type: object.type, visible: visible(object) })
  })
  return { descriptors, exclusions, blockers }
}

// Play Mode also moves native nodes through physics and animation. Compare the
// effective inputs before normalizing a descriptor and reconciling its registry entry.
export function liveLightInputs(root) {
  const data = root?.userData, light = data?.light
  if (!light) return []
  light.updateWorldMatrix(true, false)
  light.target?.updateWorldMatrix(true, false)
  const position = light.matrixWorld.elements, target = light.target?.matrixWorld.elements
  return [
    light, position[12], position[13], position[14], target?.[12], target?.[13], target?.[14],
    light.color.r, light.color.g, light.color.b, light.intensity, visible(light),
    light.distance, light.decay, light.angle, light.penumbra, light.map,
    data.rtOff, data.rtShadow, data.fx?.base, data.skyControlled,
    data.timelineLight && JSON.stringify(data.timelineLight),
  ]
}
