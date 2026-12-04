// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Publicación editorial de Lightmaps e iluminación indirecta Radiance en la escena.
import { reactive } from 'vue'
import { store, toast } from './state.js'
import { commit } from './history.js'
import { LIGHTING_QUALITIES, SHADOW_PROFILES, normalizeSceneWorldSettings, lightingSettings, LIGHTING_LIMITS, isLightingRequestValue } from '../../../engine/runtime/scene/world-settings.js'

export const lightingBuild = reactive({ running: false, progress: 0 })
let active = null

export function cancelLightingBuild() { active?.abort() }

export function setLightingQuality(quality) {
  if (!LIGHTING_QUALITIES.includes(quality) || active || store.locked || store.play.on) return
  const project = store.project
  const scene = project?.scenes.find(item => item.id === project.activeSceneId)
  if (!scene) return
  normalizeSceneWorldSettings(scene).lightingQuality = quality
  commit('Calidad de iluminación')
}

export function setShadowProfile(profile) {
  if (!SHADOW_PROFILES.includes(profile) || active || store.locked || store.play.on) return
  const project = store.project, scene = project?.scenes.find(item => item.id === project.activeSceneId)
  if (!scene) return
  normalizeSceneWorldSettings(scene).shadowProfile = profile
  commit('Perfil de sombras')
  store.editor?.vp.requestRender()
}

export function setLightingParameter(key, value) {
  if(!Object.hasOwn(LIGHTING_LIMITS,key)||active||store.locked||store.play.on)return
  if(!isLightingRequestValue(key,value)) { toast('Valor fuera de los límites de Century Radiance', 'error'); return }
  const scene=store.project?.scenes.find(s=>s.id===store.project.activeSceneId)
  if(!scene)return
  const world=normalizeSceneWorldSettings(scene)
  world.lighting=lightingSettings({...world.lighting,[key]:value})
  commit('Presupuesto de iluminación')
}

export async function buildSceneLighting(mode = 'lighting') {
  const project = store.project
  const environment = project?.environment
  const editor = store.editor
  if (!environment || !editor || active || store.locked || store.play.on || store.edit.on || store.paint.on) return

  const sceneId = project.activeSceneId
  const scene = project.scenes.find(item => item.id === sceneId)
  const quality = scene?.worldSettings?.lightingQuality ?? 'Preview'
  const session = editor.radiance
  const revision = store.pendingRevision
  const controller = new AbortController()
  active = controller
  lightingBuild.running = true
  lightingBuild.progress = 0
  try {
    let produced = false
    const publish = (payload, indirect, optical = undefined) => {
        produced = !!(payload || indirect || optical)
        if (controller.signal.aborted || store.editor !== editor || editor.radiance !== session ||
            store.project !== project || project.environment !== environment || project.activeSceneId !== sceneId ||
            store.pendingRevision !== revision || store.locked || store.play.on || store.edit.on || store.paint.on) {
          throw Error('La escena cambió durante el horneado')
        }
        const previous = environment.radianceLightmaps
        const previousIndirect = environment.radianceIndirect
        const previousOptical = environment.radianceEnvironment
        if (mode !== 'environment') { environment.radianceLightmaps = payload; environment.radianceIndirect = indirect }
        if (optical !== undefined) environment.radianceEnvironment = optical
        try { commit('Construir iluminación') }
        catch (error) {
          environment.radianceLightmaps = previous
          environment.radianceIndirect = previousIndirect
          environment.radianceEnvironment = previousOptical
          throw error
        }
    }
    const options = {signal:controller.signal,quality,onProgress:fraction=>{lightingBuild.progress=fraction}}
    if(mode==='all') await session.buildAll({...options,publish})
    else if(mode==='environment') await session.buildEnvironment({...options,publish:optical=>publish(undefined,undefined,optical)})
    else await session.buildLighting({...options,publish})
    toast(produced ? 'Iluminación guardada en la escena' : 'No hay superficies o recursos ópticos para construir', produced ? 'ok' : 'info')
  } catch (error) {
    if (!controller.signal.aborted) toast(error.message || 'No se pudo construir la iluminación', 'error', 6000)
  } finally {
    active = null
    lightingBuild.running = false
  }
}
