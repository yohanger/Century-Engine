// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Registro y ciclo de vida del nodo AnimationTree.
import { registerNode } from './registry.js'
import mesh from './mesh.js'
import model from './model.js'

export default registerNode({
  type: 'animationtree', base: 'mesh', label: 'AnimationTree', category: 'Animación', icon: 'network',
  kinds: undefined,
  create(kind) {
    const defaults = mesh.create(kind)
    return {
      ...defaults,
      name: 'AnimationTree',
      props: { ...defaults.props, meshFilter: 'cube', blendTreeIds: [], blendTreeId: null, modelPath: '..', playing: true, parameters: {} },
    }
  },
  build(obj, context) {
    return obj.props?.meshFilter === 'resource' && obj.modelId
      ? model.build(obj, context) : mesh.build(obj, context)
  },
  update(root, obj) {
    if (obj.props?.meshFilter === 'resource' && obj.modelId) model.update(root, obj)
    else mesh.update(root, obj)
  },
  onEnterTree(obj, scene) { scene.player?._registerSceneAnimationTree(obj) },
  onExitTree(obj, scene) { scene.player?._removeAnimationTree(obj.id) },
})
