import { requireSceneGameManager, worldGameManagerSelection } from './scene/world-settings.js'

export const LEVEL_RULE_PARAMS = [
  { key: 'canRun', label: 'Puede correr', type: 'bool', def: true },
  { key: 'canCrouch', label: 'Puede agacharse', type: 'bool', def: true, hint: 'La aplica el script que gestiona la locomoción.' },
  { key: 'canJump', label: 'Puede saltar', type: 'bool', def: true },
  { key: 'canSwim', label: 'Permitir nadar (scripts)', type: 'bool', def: true, hint: 'Disponible para scripts mediante game.level.' },
  { key: 'canDive', label: 'Permitir bucear (scripts)', type: 'bool', def: true, hint: 'Disponible para scripts mediante game.level.' },
  { key: 'speedScale', label: 'Velocidad (×)', type: 'number', min: 0.1, max: 4, step: 0.05, def: 1 },
  { key: 'gravityScale', label: 'Gravedad de locomoción (×)', type: 'number', min: 0.1, max: 3, step: 0.05, def: 1 },
]
export const LEVEL_RULE_KEYS = LEVEL_RULE_PARAMS.map(p => p.key)
export const LEVEL_RULE_DEFAULTS = Object.fromEntries(LEVEL_RULE_PARAMS.map(p => [p.key, p.def]))
export function normalizeLevelRules(value) {
  return Object.fromEntries(LEVEL_RULE_PARAMS.map(p => {
    const v = value?.[p.key]
    return [p.key, p.type === 'bool' ? v !== false : (v !== '' && v != null && Number.isFinite(+v) ? Math.min(p.max, Math.max(p.min, +v)) : p.def)]
  }))
}


export const MANAGER_FOLDER = 'Assets/GameManagers'
export const MANAGER_EXT = '.gamemanager'

export function normalizeGameManager(data = {}) {
  const archive = { ...data.legacyGameplay }
  if (data.player !== undefined && archive.player === undefined) archive.player = data.player
  return {
    id: data.id || '', name: data.name || 'GameManager.gamemanager',
    folder: data.folder || MANAGER_FOLDER,
    camera: typeof data.camera === 'string' ? data.camera : '',
    profile: typeof data.profile === 'string' ? data.profile : '',
    rules: normalizeLevelRules(data.rules ?? data.playerRules),
    ...(Object.keys(archive).length ? { legacyGameplay: archive } : {}),
  }
}

export function sceneGameManager(project, sceneId = project?.activeSceneId) {
  const { resource } = worldGameManagerSelection(project, sceneId)
  if (!resource) return null
  const manager = normalizeGameManager(resource)
  if (manager.profile && !project.profiles?.some(p => p.id === manager.profile)) manager.profile = ''
  return manager
}

export function normalizeGameSettings(value = {}) {
  const { player, playerRules, ...settings } = value || {}
  return settings
}

export function normalizeGameManagerResources(project) {
  const previous = project.game || {}
  project.gameManagers = (Array.isArray(project.gameManagers) ? project.gameManagers : []).map(manager =>
    normalizeGameManager({ ...manager, rules: manager.rules ?? manager.playerRules ?? previous.playerRules }))
  if (previous.player !== undefined || previous.playerRules !== undefined) {
    project.legacyGameplay = { ...project.legacyGameplay, settings: {
      ...(previous.player !== undefined ? { player: previous.player } : {}),
      ...(previous.playerRules !== undefined ? { playerRules: previous.playerRules } : {}),
    } }
  }
  project.game = normalizeGameSettings(previous)
  delete project.defaultGameManagerId
  return project
}

export function sceneGameConfig(project, sceneId = project?.activeSceneId) {
  const selection = worldGameManagerSelection(project, sceneId)
  const manager = sceneGameManager(project, sceneId)
  const config = normalizeGameSettings(project?.game)
  return { manager, config, rules: manager?.rules ?? (selection.status === 'unassigned' ? normalizeLevelRules() : null), selection }
}

export function scenePlayRules(project) {
  return sceneGameConfig(project).rules
}

/** Reglas de la escena en ejecución. El recurso de autoría permanece separado. */
export class GameMode {
  constructor(project, sceneId = project?.activeSceneId) {
    requireSceneGameManager(project, sceneId)
    const { manager, rules, config } = sceneGameConfig(project, sceneId)
    Object.assign(this, { sceneId, resource: manager, rules, config })
  }

  setRule(key, value) {
    if (!LEVEL_RULE_KEYS.includes(key)) throw new Error('Regla de escena desconocida: ' + key)
    if (typeof this.rules[key] === 'boolean') this.rules[key] = !!value
    else {
      if (!Number.isFinite(+value)) throw new TypeError('Valor de regla inválido: ' + key)
      this.rules[key] = Math.min(10, Math.max(0, +value))
    }
  }
}
