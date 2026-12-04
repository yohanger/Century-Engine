// Instancias de escenas. La autoría vive en recursos Scene, no en los objetos derivados.
// Módulo del runtime: deliberadamente no importa nada de src/core/.
import { makeObject } from '../nodes/index.js'
import { SCENE_INSTANCE_TYPE } from './instance-tree.js'
export { SCENE_INSTANCE_TYPE, sceneSourceId, authoredSceneTree, readSceneSources, expandSceneInstances, includeInstancedSceneSources } from './instance-tree.js'

export function makeSceneInstance(scene, extra = {}) {
  if (!scene?.id) throw new Error('Escena fuente inválida')
  return makeObject(SCENE_INSTANCE_TYPE, SCENE_INSTANCE_TYPE, {
    name: scene.name || 'Escena', ...extra,
    props: { sceneId: scene.id },
  })
}

