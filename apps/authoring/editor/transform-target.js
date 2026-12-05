import { isNodeType } from '../../../engine/runtime/nodes/registry.js'
import { finiteTuple } from '../../../engine/runtime/numeric-integrity.js'

/** Node lógico no tiene Transform; nunca crearle uno desde un gesto del visor. */
export function isTransformTarget(obj) {
  return !!obj && isNodeType(obj.type, 'Node3D') &&
    ['position', 'rotation', 'scale'].every(key => finiteTuple(obj[key], 3))
}
