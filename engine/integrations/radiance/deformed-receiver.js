// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Obtiene límites reales de receptores animados sin duplicar ni reconstruir geometrías.
import { Box3, Vector3 } from 'three'
const version=a=>a?.version??a?.data?.version??0
export const isDeformedReceiver=mesh=>!!(mesh.isSkinnedMesh||mesh.morphTargetInfluences?.length)
export function readReceiverPose(mesh,previous=null){
  mesh.updateWorldMatrix(true,false)
  const geometry=mesh.geometry,signature=[geometry,version(geometry.attributes.position),...mesh.morphTargetInfluences??[]]
  for(const a of geometry.morphAttributes.position??[])signature.push(a,version(a))
  if(mesh.isSkinnedMesh){
    mesh.updateMatrixWorld(true)
    for(const a of [geometry.attributes.skinIndex,geometry.attributes.skinWeight])signature.push(a,version(a))
    for(const bone of mesh.skeleton.bones){bone.updateWorldMatrix(true,false);signature.push(...bone.matrixWorld.elements)}
    for(const inverse of mesh.skeleton.boneInverses)signature.push(...inverse.elements)
    signature.push(...mesh.bindMatrix.elements,...mesh.bindMatrixInverse.elements)
  }
  if(previous&&signature.length===previous.signature.length&&signature.every((v,i)=>Object.is(v,previous.signature[i])))return previous
  const box=new Box3(),point=new Vector3(),count=geometry.attributes.position.count
  for(let i=0;i<count;i++){mesh.getVertexPosition(i,point);if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||!Number.isFinite(point.z))throw Error('Posición deformada no finita');box.expandByPoint(point)}
  if(box.isEmpty())throw Error('Receptor deformado vacío')
  return {signature,bounds:[...box.min.toArray(),...box.max.toArray()]}
}
