// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Límites mundiales y distancia interior compartidos por evaluación y guías de postproceso.
import * as THREE from 'three'
import { boxWorldMatrix } from '../nodes/box-volume.js'
import { visualVolumeWeight } from '../../../modules/century-radiance/src/visual/VisualComposition.ts'

const finite = (v, fallback) => Number.isFinite(Number(v)) ? Number(v) : fallback
export const spatialBlend = props => props.blendMode !== 'instant' && finite(props.blendDistance, 2) > 0

// La norma de cada fila de la inversa convierte la distancia a un plano local en metros mundiales.
export function postVolumeSpace(visual, obj, props = obj.props || {}) {
  visual.updateWorldMatrix(true, false)
  const sphere = props.shape === 'sphere'
  let matrix = sphere ? visual.matrixWorld.clone() : boxWorldMatrix(visual, obj).clone()
  if (sphere) {
    const diameter = Math.max(...[0, 1, 2].map(i => new THREE.Vector3().setFromMatrixColumn(matrix, i).length()))
    matrix = new THREE.Matrix4().compose(new THREE.Vector3().setFromMatrixPosition(matrix), new THREE.Quaternion(), new THREE.Vector3().setScalar(diameter))
  }
  if (!matrix.elements.every(Number.isFinite) || Math.abs(matrix.determinant()) < 1e-15) return null
  const inverse = matrix.clone().invert(), m = inverse.elements
  const norms = [0, 1, 2].map(i => Math.hypot(m[i], m[4+i], m[8+i]))
  const half = norms.map(n => .5 / n)
  // Se reserva una región interior positiva incluso cuando se reduce el volumen después de configurar la distancia.
  const maxDistance = Math.min(...half) * .999
  const distance = spatialBlend(props) ? Math.min(Math.max(0, finite(props.blendDistance, 2)), maxDistance) : 0
  const innerScale = norms.map(n => 1 - 2 * distance * n)
  return { matrix, inverse, norms, sphere, distance, maxDistance, innerScale }
}

export function postVolumeInfluence(point, space, props = {}) {
  const weight = Math.min(1, Math.max(0, finite(props.weight, 1)))
  if (props.unbound === true) return weight
  if (!space) return 0
  const p = point.clone().applyMatrix4(space.inverse)
  const depth = space.sphere ? (.5 - p.length()) / space.norms[0] : Math.min(...[p.x,p.y,p.z].map((v,i)=>(.5-Math.abs(v))/space.norms[i]))
  if (depth < -1e-9 || (space.distance > 0 && depth <= 1e-9)) return 0
  return visualVolumeWeight(Math.max(0, space.distance - depth), space.distance, weight, true)
}

export function createPostInnerGuide(color, shape = 'box') {
  const solid = shape === 'sphere' ? new THREE.SphereGeometry(.5, 20, 12) : new THREE.BoxGeometry(1,1,1)
  const edges = new THREE.EdgesGeometry(solid); solid.dispose()
  const guide = new THREE.LineSegments(edges, new THREE.LineDashedMaterial({ color, dashSize:.2, gapSize:.12, depthTest:false, depthWrite:false, toneMapped:false, transparent:true, opacity:.95 }))
  guide.computeLineDistances(); guide.matrixAutoUpdate = false; guide.userData.helper = true; guide.renderOrder = 12
  guide.raycast = () => {}
  return guide
}

export function syncPostGuide(guide, parent, space, props) {
  guide.visible = !!space && space.distance > 0 && props.unbound !== true && props.enabled !== false
  if (!guide.visible) return
  parent.updateWorldMatrix(true,false)
  guide.matrix.copy(parent.matrixWorld).invert().multiply(space.matrix).multiply(new THREE.Matrix4().makeScale(...space.innerScale))
  guide.matrixWorldNeedsUpdate = true
}
