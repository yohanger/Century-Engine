// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Adaptación restringida de caras rectangulares al sistema de edición de mallas.
import * as THREE from 'three'
import { cube } from '../../../engine/runtime/mesh/generators.js'
import { localBoxBounds,validBoxBounds,validateBoxEditTransform } from '../../../engine/runtime/nodes/box-volume.js'
export function boxPoly(obj) {
  const b=localBoxBounds(obj),p=cube(...b.slice(0,3).map((v,i)=>b[i+3]-v))
  for(const v of p.v)for(let i=0;i<3;i++)v[i]+=(b[i]+b[i+3])/2
  return p
}
// El orden canónico de los ocho vértices distingue cada cara de la opuesta incluso si se intenta invertir el volumen.
const corners=cube().v.map(v=>v.map(n=>n>0))
const faces=cube().f
export function boundsFromBoxPoly(p) {
  if(p.v.length!==8||p.f.length!==6||p.f.some((f,i)=>f.length!==4||f.some((v,j)=>v!==faces[i][j])))return null
  const b=[...p.v[0],...p.v[6]]
  if(!validBoxBounds(b)||p.v.some((v,j)=>v.some((n,i)=>Math.abs(n-b[i+(corners[j][i]?3:0)])>1e-9)))return null
  return b
}
export function attachVolumeEditBody(session) {
  validateBoxEditTransform(session.visual,session.obj)
  const body=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:session.obj.color||'#92b8dc',transparent:true,opacity:.16,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}))
  body.userData.helper=true
  session._volumeParts=session.visual.children.filter(p=>p.isLineSegments||session.node.userData.postVisual?.includes(p)).map(p=>[p,p.visible])
  for(const [part] of session._volumeParts)part.visible=false
  session.visual.add(body)
  return body
}
export function releaseVolumeEditBody(session) {
  session.body?.removeFromParent();session.body?.geometry.dispose();session.body?.material.dispose()
  for(const [part,visible] of session._volumeParts||[])part.visible=visible
  session._volumeParts=[]
}
export function boxFaceNormal(session) {
  if(session.sel.f.size!==1)return null
  const f=session.sel.f.values().next().value
  const n=session.poly.faceNormal(f),axis=n.findIndex(v=>Math.abs(v)>.99999)
  return axis<0?null:[0,1,2].map(i=>i===axis?Math.sign(n[i]):0)
}
export function moveVolumeFace(session,delta) {
  const n=boxFaceNormal(session),base=session.xf.base
  if(!delta||!n){session._invalidXform=true;return false}
  const axis=n.findIndex(v=>v!==0),M=session.visual.matrixWorld,inv=new THREE.Matrix3().setFromMatrix4(M).invert(),offset=delta.clone().applyMatrix3(inv).getComponent(axis)
  const candidate=session.poly.clone()
  candidate.v=base.map((v,i)=>v.map((x,k)=>k===axis&&session.sel.v.has(i)?x+offset:x))
  if(!boundsFromBoxPoly(candidate)){session._invalidXform=true;return false}
  session.poly.v=candidate.v;session._invalidXform=false;return true
}
