// Influencia local de perfiles sobre la CÁMARA activa. No usa Jolt ni crea otro compositor.
import { findProfile, applyProfile, lerpRender, PROFILE_KEYS } from './profiles.js'
import * as THREE from 'three'
import { postBehaviorMultiplier } from './postvolume-behavior.js'
import { postVolumeSpace, postVolumeInfluence } from './postvolume-space.js'

const clamp = (v, min, max) => Math.min(max, Math.max(min, Number.isFinite(+v) ? +v : min))

/** Peso 0–1 en una caja orientada o esfera expresada en metros mundiales. */
export function influence(point, center, rotation, size, props = {}) {
  const visual = new THREE.Object3D()
  visual.position.set(center.x,center.y,center.z)
  visual.quaternion.set(rotation.x,rotation.y,rotation.z,rotation.w)
  visual.scale.set(size.x,size.y,size.z)
  return postVolumeInfluence(new THREE.Vector3(point.x,point.y,point.z), postVolumeSpace(visual, { props }, props), props)
}

/** Devuelve el render deseado y la duración del volumen dominante. No modifica base ni perfiles. */
export function volumeRender(base, objects, nodes, camera, profiles, temporal = null, dt = 0, time = 0, previewDisabled = null, seedWeights = false) {
  const list = [], seen = new Set()
  if (!camera || !nodes || !objects?.length) { temporal?.clear(); return { render: base, active: false, duration: 0 } }
  const point = camera.getWorldPosition ? camera.getWorldPosition(camera.position.clone()) : camera.position.clone()
  for (const obj of objects) {
    if (obj.type !== 'postvolume' || obj.visible === false) continue
    const root = nodes.get(obj.id)
    if (!root || !root.parent) continue
    const props = root.userData.timelinePostProps ? { ...(obj.props || {}), ...root.userData.timelinePostProps } : obj.props || {}
    if (props.enabled === false) continue
    const profile = findProfile(profiles, props.profile)
    if (!profile) continue
    let visible = true
    for (let parent = root; parent; parent = parent.parent) if (parent.visible === false) { visible = false; break }
    if (!visible) continue
    const visual = root.userData.visual || root
    const space = postVolumeSpace(visual, obj, props)
    const target = postVolumeInfluence(point, space, props)
    const duration = clamp(props.blendTime ?? 0, 0, 10), id = String(obj.id)
    let w = target
    if (temporal) {
      seen.add(id)
      const prior = temporal.get(id) || 0
      w = duration > 0 && !seedWeights ? target + (prior-target)*Math.exp(-5*Math.max(0,dt)/duration) : target
      if (Math.abs(w-target) < .00001) w = target
      if (w > 0) temporal.set(id,w); else temporal.delete(id)
    }
    if (w > 0 && !previewDisabled?.has(id)) w *= postBehaviorMultiplier(props, time)
    if (w > 0) list.push({ id, priority: clamp(props.priority ?? 0, -100, 100), weight: w, duration, profile })
  }
  if (temporal) for (const id of temporal.keys()) if (!seen.has(id)) temporal.delete(id)
  // Los volúmenes altos se aplican al final. Empates: orden estable por identidad, no por posición en el array.
  list.sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id))
  let render = base
  for (const v of list) render = lerpRender(render, applyProfile(render, v.profile), v.weight)
  return { render, active: !!list.length, duration: list.at(-1)?.duration ?? 0 }
}

/** Evita escrituras de GPU si la configuración ya es perceptualmente idéntica. */
export function renderChanged(a, b) {
  if (!a || !!a.postProfile !== !!b.postProfile) return true
  for (const k of PROFILE_KEYS) {
    if (typeof b[k] === 'number') { if (Math.abs(b[k] - a[k]) > 0.0005) return true }
    else if (a[k] !== b[k]) return true
  }
  if ((a.postShader || '') !== (b.postShader || '') || Math.abs((a.postMix || 0) - (b.postMix || 0)) > 0.0005) return true
  if (a.postShader && JSON.stringify(a.postParams || {}) !== JSON.stringify(b.postParams || {})) return true
  return false
}
