// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Normalización de datos de autoría al cargar contenido de escena y referencias de juego.
import { normalizeSceneWorldSettings } from './world-settings.js'
import { normalizeScenePresentation } from './level-settings.js'
import { normalizeWaterCurrent } from '../geometry/water-settings.js'
import { normalizeGameManager, normalizeLevelRules, LEVEL_RULE_KEYS, sceneGameConfig, MANAGER_FOLDER, MANAGER_EXT } from '../game-manager.js'

// Traslada datos de autoría que de otro modo perderían reglas particulares al separar la escena.
// Un recurso solo se crea si la configuración efectiva difiere y no existe otro equivalente.
export function normalizeSceneAuthoringSettings(project, sceneId, content) {
  const scene = project.scenes?.find(s => s.id === sceneId)
  if (!scene || !content?.environment) return content
  const settings = normalizeSceneWorldSettings(scene)
  const env = content.environment
  const old = env.level
  if (old && LEVEL_RULE_KEYS.some(k => Object.hasOwn(old, k))) {
    const effective = sceneGameConfig(project, sceneId)
    const rules = normalizeLevelRules(old), defaults = normalizeLevelRules()
    if (effective.manager && LEVEL_RULE_KEYS.some(k => rules[k] !== defaults[k]) && LEVEL_RULE_KEYS.some(k => rules[k] !== effective.rules[k])) {
      const desired = normalizeGameManager({ ...effective.selection.resource, rules: rules })
      const same = m => {
        const n = normalizeGameManager(m)
        return n.camera === desired.camera && n.profile === desired.profile &&
          LEVEL_RULE_KEYS.every(k => n.rules?.[k] === rules[k])
      }
      project.gameManagers ||= []
      let resource = project.gameManagers.find(same)
      if (!resource) {
        const occupied = new Set(Object.values(project).filter(Array.isArray).flatMap(a => a.map(x => x?.id).filter(Boolean)))
        const names = new Set(Object.values(project).filter(Array.isArray).flatMap(a => a.filter(m => m?.folder === MANAGER_FOLDER && typeof m.name === 'string').map(m => m.name.toLowerCase())))
        let id = `${sceneId}-gamemode`, name = `${scene.name || 'Escena'} GameMode${MANAGER_EXT}`, n = 2
        while (occupied.has(id)) id = `${sceneId}-gamemode-${n++}`
        n = 2
        while (names.has(name.toLowerCase())) name = `${scene.name || 'Escena'} GameMode ${n++}${MANAGER_EXT}`
        resource = { ...desired, id, name, folder: MANAGER_FOLDER }
        project.gameManagers.push(resource)
        if (project.folders && !project.folders.includes(MANAGER_FOLDER)) project.folders.push(MANAGER_FOLDER)
      }
      settings.gameManagerId = resource.id
    }
  }
  env.waterCurrent = normalizeWaterCurrent(env.waterCurrent ?? old?.waterCurrent)
  env.level = normalizeScenePresentation(old)
  return content
}

