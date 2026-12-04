// Reglas del nivel y entorno de la escena desde los scripts. Se mezcla en PlayMode.prototype, como play-look.js.
//
//  · game.level.canRun / canJump / speedScale / gravityScale: lectura y escritura EN VIVO. Valen para la escena actual y vuelven a los
//    reglas del GameMode seleccionado al cambiar de escena. No tocan el proyecto guardado.
import { levelName } from '../scene/level-settings.js'

import { LEVEL_RULE_KEYS } from '../game-manager.js'

export const sceneMethods = {
  /** game.level: objeto vivo (cada asignación se aplica al momento). */
  _levelApi() {
    const self = this
    const rules = () => {
      if (!self.gameMode) throw new Error('World Settings: GameMode no disponible.')
      return self.gameMode.rules
    }
    const api = { get name() { return levelName(self.project.environment, self.project.scenes.find((x) => x.id === self.project.activeSceneId)?.name) } }
    for (const k of LEVEL_RULE_KEYS) {
      Object.defineProperty(api, k, {
        enumerable: true,
        get: () => rules()[k],
        set: (v) => {
          rules()
          self.gameMode.setRule(k, v)
        },
      })
    }
    return api
  },

  _sceneApi() {
    const self = this
    return { get name() { return levelName(self.project.environment, self.project.scenes.find(x => x.id === self.project.activeSceneId)?.name) } }
  },
}
