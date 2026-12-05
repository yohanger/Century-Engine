import { make, MESH_KINDS, fromPrimitive } from './generators.js'
import { PRIMITIVES } from '../geometry/primitives.js'

// Un solo nodo Mesh; la forma inicial es una propiedad de su geometría.
export const MESH_FILTERS = Object.freeze({
  ...MESH_KINDS,
  ramp: { label: PRIMITIVES.ramp.label, icon: PRIMITIVES.ramp.icon },
  stairs: { label: PRIMITIVES.stairs.label, icon: PRIMITIVES.stairs.icon },
})

export function meshFilterKind(obj) {
  if (obj?.type === 'primitive') return obj.kind === 'box' ? 'cube' : obj.kind
  return obj?.props?.meshFilter || (Object.hasOwn(MESH_FILTERS, obj?.kind) ? obj.kind : 'cube')
}

export function createMeshFilter(kind = 'cube') {
  if (!Object.hasOwn(MESH_FILTERS, kind)) kind = 'cube'
  const primitive = ['ramp', 'stairs'].includes(kind) ? PRIMITIVES[kind] : null
  const poly = primitive ? fromPrimitive(kind, [1, 1, 1], primitive.defaults.props) : make(kind)
  return {
    kind,
    scale: primitive ? [...primitive.defaults.scale] : [1, 1, 1],
    props: { ...(primitive?.defaults.props || {}), meshFilter: kind, mesh: poly.toJSON(), collider: 'trimesh' },
  }
}

/** Geometría local: los parámetros de la escalera se expresan en metros reales. */
export function stairFilterMesh(scale, props) {
  const poly = fromPrimitive('stairs', scale, props)
  for (const vertex of poly.v) for (let axis = 0; axis < 3; axis++) vertex[axis] /= scale[axis]
  return poly.toJSON()
}
