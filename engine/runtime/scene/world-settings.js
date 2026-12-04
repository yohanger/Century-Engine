// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Configuración del mundo y selección del recurso de reglas de juego aplicable a la escena.

export const SHADOW_PROFILES = Object.freeze(['Compatibility', 'Balanced', 'Quality'])

import { bakePresets, lightingRequestLimits, lightingRequest, isLightingRequestValue } from '../../../modules/century-radiance/src/lightmass/WorkPolicy.ts'

export const LIGHTING_QUALITIES = Object.freeze(Object.keys(bakePresets))
export const LIGHTING_LIMITS = lightingRequestLimits
export const lightingSettings = lightingRequest
export { isLightingRequestValue }

export function normalizeWorldSettings(value = {}) {
  return {
    ...(value?.lighting ? { lighting:lightingSettings(value.lighting) } : {}),
    ...(SHADOW_PROFILES.includes(value?.shadowProfile) ? { shadowProfile: value.shadowProfile } : {}),
    gameManagerId: typeof value?.gameManagerId === 'string' ? value.gameManagerId : '',
    ...(LIGHTING_QUALITIES.includes(value?.lightingQuality) ? { lightingQuality: value.lightingQuality } : {}),
  }
}

export function normalizeSceneWorldSettings(scene) {
  scene.worldSettings = normalizeWorldSettings(scene.worldSettings ?? { gameManagerId: scene.gameManagerId })
  delete scene.gameManagerId
  return scene.worldSettings
}

export function worldGameManagerSelection(project, sceneId = project?.activeSceneId) {
  const scene = project?.scenes?.find(s => s.id === sceneId)
  const id = normalizeWorldSettings(scene?.worldSettings).gameManagerId
  const matches = id ? (project?.gameManagers || []).filter(m => m.id === id) : []
  const status = !scene ? 'missing-scene' : !id ? 'unassigned' : matches.length === 0 ? 'missing' : matches.length > 1 ? 'ambiguous' : 'valid'
  return { id, status, resource: status === 'valid' ? matches[0] : null }
}

export function requireSceneGameManager(project, sceneId = project?.activeSceneId) {
  const selection = worldGameManagerSelection(project, sceneId)
  if (selection.status === 'unassigned') return null
  if (selection.status !== 'valid') {
    const name = project?.scenes?.find(s => s.id === sceneId)?.name || sceneId || 'Escena'
    throw new Error(`World Settings: «${name}» necesita un GameMode válido (${selection.status}${selection.id ? ': ' + selection.id : ''}).`)
  }
  return selection.resource
}
