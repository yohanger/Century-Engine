// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Representación local y transformación de volúmenes ópticos rectangulares.
import * as THREE from 'three'
export const isEditableBoxVolume = obj => obj?.type === 'boxReflectionCapture' || obj?.type === 'lightmassImportanceVolume' || (obj?.type === 'postvolume' && (obj.props?.shape ?? 'box') === 'box' && obj.props?.unbound !== true)
export function validBoxBounds(bounds) {
  return Array.isArray(bounds) && bounds.length === 6 && bounds.every(n => Number.isFinite(n) && Number.isFinite(Math.fround(n))) && [0,1,2].every(i => bounds[i+3]-bounds[i] >= 1e-5)
}
export function localBoxBounds(obj) {
  const bounds = obj.props?.volumeBounds
  if (bounds === undefined) return [-.5,-.5,-.5,.5,.5,.5]
  if (!validBoxBounds(bounds)) throw Error('Límites de volumen inválidos')
  return [...bounds]
}
export function boxFrame(obj) {
  const b=localBoxBounds(obj)
  return {center:b.slice(0,3).map((v,i)=>(v+b[i+3])/2),size:b.slice(0,3).map((v,i)=>b[i+3]-v)}
}
export function applyBoxFrame(part,obj) {
  const {center,size}=boxFrame(obj)
  part.position.fromArray(center);part.scale.fromArray(size)
}
export function boxWorldMatrix(visual,obj) {
  visual.updateWorldMatrix(true,false)
  if (!obj?.props?.volumeBounds) return visual.matrixWorld
  const {center,size}=boxFrame(obj)
  return visual.matrixWorld.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...center),new THREE.Quaternion(),new THREE.Vector3(...size)))
}
export function validateBoxEditTransform(visual,obj) {
  visual.updateWorldMatrix(true,false)
  const m=visual.matrixWorld, axes=[0,1,2].map(i=>new THREE.Vector3().setFromMatrixColumn(m,i))
  if (!m.elements.every(Number.isFinite)||m.determinant()<=0||axes.some(a=>a.length()<1e-5)) throw Error('El volumen necesita una transformación no degenerada y sin reflexión')
  axes.forEach(a=>a.normalize())
  if (Math.abs(axes[0].dot(axes[1]))>1e-5||Math.abs(axes[0].dot(axes[2]))>1e-5||Math.abs(axes[1].dot(axes[2]))>1e-5) throw Error('El volumen no admite cizallamiento')
  if(obj.type==='lightmassImportanceVolume'&&axes.some(a=>Math.max(Math.abs(a.x),Math.abs(a.y),Math.abs(a.z))<1-1e-5)) throw Error('Lightmass usa AABB: alinea los ejes mundiales antes de editar sus caras')
}
