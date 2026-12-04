import { isEnvironmentMaterial, isSkyboxTexture } from './material-resource.js'

export const wrapSkyAngle = angle => ((angle % 360) + 360) % 360
const unit = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback

export function defaultCelestialLevels(angle) {
  const day = (1 + Math.cos(wrapSkyAngle(angle) * Math.PI / 180)) / 2
  return { sun: day, moon: 1 - day }
}

function isSkyPhaseMaterial(project, material) {
  return isEnvironmentMaterial(material) && (project?.assets || []).some(asset =>
    asset.id === material.mat.environment?.assetId && isSkyboxTexture(asset))
}

export function sampleSkyCycle(project, obj, rotationY = obj?.rotation?.[1] ?? 0) {
  const angle = wrapSkyAngle(Number.isFinite(rotationY) ? rotationY : 0)
  const source = obj?.props?.skyPhases
  const phases = new Map()
  for (const phase of Array.isArray(source) ? source : []) {
    if (!Number.isFinite(phase?.angle)) continue
    const heading = wrapSkyAngle(phase.angle)
    const material = project?.materials?.find(item => item.id === phase.materialId)
    if (!isSkyPhaseMaterial(project, material)) continue
    const levels = defaultCelestialLevels(heading)
    phases.set(heading, { materialId: material.id, angle: heading, sun: unit(phase.sun, levels.sun), moon: unit(phase.moon, levels.moon) })
  }
  const sorted = [...phases.values()].sort((a, b) => a.angle - b.angle)
  if (sorted.length === 0) return { angle, materialId: obj?.materialId || '', dynamic: false, ...defaultCelestialLevels(angle) }
  if (sorted.length === 1) return { ...sorted[0], phaseAngle: sorted[0].angle, angle, dynamic: false }
  const next = sorted.findIndex(phase => phase.angle > angle)
  const right = next < 0 ? 0 : next
  const a = sorted[(right + sorted.length - 1) % sorted.length], b = sorted[right]
  const t = wrapSkyAngle(angle - a.angle) / wrapSkyAngle(b.angle - a.angle)
  const mix = t * t * (3 - 2 * t)
  const selected = t < 0.5 ? a : b
  return { angle, materialId: selected.materialId, phaseAngle: selected.angle, dynamic: true,
    sun: a.sun + (b.sun - a.sun) * mix, moon: a.moon + (b.moon - a.moon) * mix }
}

export function celestialRole(obj) {
  if (obj?.type !== 'light' || obj.light?.type !== 'directional') return ''
  const role = obj.light.celestialRole
  if (role === 'sun' || role === 'moon') return role
  if (role === 'none') return ''
  const name = (obj.name || '').trim().toLowerCase()
  if (obj.kind === 'moon' || name === 'luna' || name === 'moon') return 'moon'
  return name === 'sol' || name === 'sun' ? 'sun' : ''
}
