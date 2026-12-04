// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Fuentes de locomoción y vínculos de los árboles de animación de gráficos de Events.
import { Vector3 } from 'three'
import { resolveGraphic } from '../database/models.js'
import { resolveBlendTree, ANIMATION_TREE_NODE, blendParameters, normalizeBlendTree } from '../anim/blend-tree.js'

// Las fuentes horizontales usan X/Z; las fuentes mundiales 3D usan X/Y/Z.
export const MOTION_SOURCES = Object.freeze({
  speed: { label: 'Velocidad (m/s)', type: 'number' },
  velocity: { label: 'Velocidad mundial (X, Z) · m/s', type: 'vec2' },
  worldVelocity: { label: 'Velocidad mundial (X, Y, Z) · m/s', type: 'vec3' },
  worldDirection: { label: 'Dirección mundial (X, Y, Z)', type: 'vec3' },
  worldDisplacement: { label: 'Desplazamiento mundial del paso (X, Y, Z) · m', type: 'vec3' },
  localVelocity: { label: 'Velocidad local (derecha, delante) · m/s', type: 'vec2' },
  direction: { label: 'Dirección mundial (X, Z)', type: 'vec2' },
  localDirection: { label: 'Dirección local (derecha, delante)', type: 'vec2' },
  moving: { label: 'En movimiento (0/1)', type: 'number' },
  angularVelocity: { label: 'Giro firmado (rad/s)', type: 'number' },
  turning: { label: 'Girando (0/1)', type: 'number' },
  jumpStarted: { label: 'Inicio de salto (pulso)', type: 'number', pulse: true },
  jumping: { label: 'Salto de ruta (0/1)', type: 'number' },
  verticalVelocity: { label: 'Velocidad vertical (m/s)', type: 'number' },
  landed: { label: 'Fin de salto de ruta (pulso)', type: 'number', pulse: true },
})

export function graphicAnimationTrees(graphic, project) {
  const resolved = resolveGraphic(graphic, project.database)
  if (resolved?.kind !== 'prefab') return []
  return (project.prefabs?.find(p => p.id === resolved.prefabId)?.objects || []).filter(o => o.type === ANIMATION_TREE_NODE)
}
export function motionGraphTargets(tree, project, activeId) {
  try {
    const normalized = normalizeBlendTree(resolveBlendTree(project, tree, activeId))
    const graph = new Map(normalized.nodes.map(n => [n.id, n]))
    return [...blendParameters(graph, normalized.parameters).filter(p => ['number', 'integer', 'vec2', 'vec3', 'bool'].includes(p.type) && graph.get(p.id)?.kind !== 'timeSeek').map(p => ({ ...p, kind: 'parameter' })),
      ...[...graph.values()].filter(n => n.kind === 'oneShot').map(n => ({ id: n.id, path: n.name, kind: 'oneShot' }))]
  } catch { return [] }
}
export function motionBindingCompatible(binding, target) {
  const source = Object.hasOwn(MOTION_SOURCES, binding?.source) ? MOTION_SOURCES[binding.source] : null
  if (!source || !target || binding.kind !== target.kind) return false
  if (target.kind === 'oneShot') return source.pulse === true
  const component = binding.component || ''
  if (source.type === 'vec2' && component && !['x', 'y'].includes(component)) return false
  if (source.type === 'vec3' && component && !['x', 'y', 'z'].includes(component)) return false
  if (source.type === 'number' && component) return false
  if (target.type === 'bool') return !component &&
    ['moving', 'turning', 'jumpStarted', 'jumping', 'landed'].includes(binding.source)
  const targetType = target.type === 'integer' ? 'number' : target.type
  return targetType === (component ? 'number' : source.type)
}
const standardMotionInputs = Object.freeze({
  speed: 'speed', velocidad: 'speed', moving: 'moving', caminando: 'moving',
  worldvelocity: 'worldVelocity', worlddirection: 'worldDirection', worlddisplacement: 'worldDisplacement',
  velocity: 'velocity', localvelocity: 'localVelocity', direction: 'direction',
  localdirection: 'localDirection', jumping: 'jumping', landed: 'landed',
})

export function compatibleMotionSources(type) {
  return Object.entries(MOTION_SOURCES).filter(([source]) => motionBindingCompatible(
    { source, kind: 'parameter' }, { type, kind: 'parameter' }))
}

export function treeMotionBinding(parameter) {
  const key = parameter.name.toLowerCase().replace(/[ _-]/g, '')
  const source = parameter.motionSource ?? (Object.hasOwn(standardMotionInputs, key) ? standardMotionInputs[key] : '')
  return normalizeMotionBinding({ source, kind: 'parameter', scale: 1, ...parameter.motionBinding }, { ...parameter, type: parameter.type ?? 'number', kind: 'parameter' })
}

export function normalizeMotionBinding(binding, target) {
  if (!motionBindingCompatible(binding, target)) return null
  const scale = binding.scale ?? 1, min = binding.min ?? null, max = binding.max ?? null
  if (!Number.isFinite(scale) || (min !== null && !Number.isFinite(min)) || (max !== null && !Number.isFinite(max)) || (min !== null && max !== null && min > max)) return null
  return { tree: String(binding.tree || ''), target: target.id, kind: target.kind, source: binding.source, component: binding.component || '', scale, min, max }
}
export function motionBindingValue(binding, motion) {
  let value = motion[binding.source]
  if (binding.component) value = value['xyz'.indexOf(binding.component)]
  const transform = v => Math.min(binding.max ?? Infinity, Math.max(binding.min ?? -Infinity, v * binding.scale))
  return Array.isArray(value) ? value.map(transform) : transform(value)
}

const EPS = 1e-5
const yawOf = (node, forward) => {
  node.updateWorldMatrix(true, false)
  forward.set(0, 0, -1).transformDirection(node.matrixWorld)
  return Math.atan2(-forward.x, -forward.z)
}
export class EventMotionSample {
  constructor(node) {
    this.node = node
    this.before = new Vector3(); this.after = new Vector3(); this.forward = new Vector3()
    this.delta = new Vector3(); this.angular = 0; this.epoch = 0
    this.values = { speed: 0, velocity: [0,0], localVelocity: [0,0], direction: [0,0], localDirection: [0,0], worldVelocity: [0,0,0], worldDirection: [0,0,0], worldDisplacement: [0,0,0], moving: 0, angularVelocity: 0, turning: 0, jumpStarted: 0, jumping: 0, verticalVelocity: 0, landed: 0 }
  }
  begin(dt) {
    this.dt = dt; this.epoch++; this.delta.set(0,0,0); this.angular = 0
    this.values.jumpStarted = this.values.jumping = this.values.landed = 0
  }
  capture() { this.node.getWorldPosition(this.before); this.yaw = yawOf(this.node, this.forward) }
  commit(tween, first) {
    if (!(this.dt > 0)) return
    this.delta.add(this.node.getWorldPosition(this.after).sub(this.before))
    const angle = yawOf(this.node, this.forward) - this.yaw
    this.angular += Math.atan2(Math.sin(angle), Math.cos(angle))
    if (tween.motion === 'jump') {
      if (first) this.values.jumpStarted = 1
      if (tween.t >= tween.dur) this.values.landed = 1
      else this.values.jumping = 1
    }
  }
  finish() {
    const dt = this.dt > 0 ? this.dt : 1, v = this.values
    let x = this.delta.x / dt, z = this.delta.z / dt, speed = Math.hypot(x,z)
    if (speed < EPS) { x = z = speed = 0 }
    const yaw = speed ? yawOf(this.node, this.forward) : 0
    const right = x * Math.cos(yaw) - z * Math.sin(yaw), forward = -x * Math.sin(yaw) - z * Math.cos(yaw)
    v.speed = speed; v.velocity[0] = x; v.velocity[1] = z; v.localVelocity[0] = right; v.localVelocity[1] = forward
    v.direction[0] = speed ? x/speed : 0; v.direction[1] = speed ? z/speed : 0
    v.localDirection[0] = speed ? right/speed : 0; v.localDirection[1] = speed ? forward/speed : 0
    v.moving = speed ? 1 : 0; v.verticalVelocity = Math.abs(this.delta.y/dt) < EPS ? 0 : this.delta.y/dt
    const y = v.verticalVelocity, length = Math.hypot(x,y,z)
    v.worldVelocity[0] = x; v.worldVelocity[1] = y; v.worldVelocity[2] = z
    v.worldDirection[0] = length ? x/length : 0; v.worldDirection[1] = length ? y/length : 0; v.worldDirection[2] = length ? z/length : 0
    v.worldDisplacement[0] = this.delta.x; v.worldDisplacement[1] = this.delta.y; v.worldDisplacement[2] = this.delta.z
    v.angularVelocity = Math.abs(this.angular/dt) < EPS ? 0 : this.angular/dt; v.turning = v.angularVelocity ? 1 : 0
  }
}
