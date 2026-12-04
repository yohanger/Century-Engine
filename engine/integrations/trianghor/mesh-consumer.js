// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Adapta mallas rígidas al contrato TriangHor y administra sus índices de dibujo.
import { BufferGeometry, BufferAttribute } from 'three'

const types = new Set(['primitive','mesh','model','road','text'])
const fields = new Set(['position','normal','uv','uv1','uv2','uv3','color','tangent'])
const drawing = new WeakMap()
export const sourceGeometryDuringTriangHorDraw = mesh => drawing.get(mesh) || mesh.geometry
export function meshHasTriangHorPlan(mesh) {
  for (let n=mesh;n;n=n.parent) if(n._lfNodeOwner) return !!n._lfNodeOwner.triangHorBake?.length
  return false
}
function materialSafe(m) {
  return !!m && (m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial) &&
    !m.transparent && !m.alphaTest && !m.displacementMap && !m.lightMap && !m.wireframe && !m.userData?.rtShArr && !m.userData?.shaderGraph && !m.userData?.rt && !m.userData?.rtPsxAffine
}
function eligible(mesh) {
  const g=mesh?.geometry, mats=Array.isArray(mesh?.material)?mesh.material:[mesh?.material]
  return !!(mesh?.isMesh && !mesh.isSkinnedMesh && !mesh.isInstancedMesh && !mesh.isBatchedMesh && !mesh.userData?.helper && !mesh.userData?.isHelper && !mesh.userData?.pickProxy &&
    !mesh.customDepthMaterial && !mesh.customDistanceMaterial && !mesh.morphTargetInfluences?.length && !g?.isInstancedBufferGeometry && !Object.keys(g?.morphAttributes||{}).length &&
    g?.index?.count>=3 && g.index.count%3===0 && g.attributes.position?.itemSize===3 && g.drawRange.start===0 && g.drawRange.count>=g.index.count && mats.length && mats.every(materialSafe) &&
    Object.entries(g.attributes).every(([name,a])=>fields.has(name)&&!a.isInterleavedBufferAttribute&&!a.normalized&&a.array&&a.count===g.attributes.position.count))
}
function groupMaterials(mesh) {
  if (!Array.isArray(mesh.material)) return null
  const g=mesh.geometry, out=new Uint32Array(g.index.count/3)
  let end=0
  for(const group of g.groups){
    if(group.start!==end||group.start%3||group.count%3||group.count<=0||!Number.isInteger(group.materialIndex)||group.materialIndex<0||group.materialIndex>=mesh.material.length||group.start+group.count>g.index.count) return undefined
    out.fill(group.materialIndex,group.start/3,(group.start+group.count)/3);end+=group.count
  }
  return end===g.index.count?out:undefined
}
// Dos acumuladores de 32 bits para detectar cambios accidentales de datos; no son una firma criptográfica.
function fingerprint(parts) {
  let a=2166136261,b=0x9e3779b9
  const mix=v=>{a=Math.imul(a^v,16777619)>>>0;b=Math.imul(b^v,2246822519)>>>0}
  for(const part of parts){
    if(ArrayBuffer.isView(part)) {const bytes=new Uint8Array(part.buffer,part.byteOffset,part.byteLength);mix(bytes.length);for(const v of bytes)mix(v)}
    else {const text=JSON.stringify(part);mix(text.length);for(let i=0;i<text.length;i++)mix(text.charCodeAt(i))}
  }
  return `${a.toString(16)}:${b.toString(16)}`
}
export function meshInput(mesh) {
  if(!eligible(mesh))return null
  const g=mesh.geometry, materials=groupMaterials(mesh)
  if(materials===undefined)return null
  const attributes={}
  for(const name of Object.keys(g.attributes).sort()) if(name!=='position')attributes[name]={size:g.attributes[name].itemSize,data:g.attributes[name].array}
  const positions=g.attributes.position.array,index=g.index.array
  const signature=fingerprint([positions.constructor.name,positions,index.constructor.name,index,...Object.entries(attributes).flatMap(([name,a])=>[name,a.size,a.data.constructor.name,a.data]),materials||null,Array.isArray(mesh.material)])
  return {signature,input:{kind:'mesh',positions,index,attributes,materials,settings:{targetReduction:0.9}}}
}
function recordChecksum(r){return fingerprint([r.signature,r.sourceTriangles,r.triangles,r.index,r.groups])}
export function meshBakeRecord(path, snapshot, plan) {
  if(!plan?.index || plan.triangles>=plan.sourceTriangles)return null
  const groups=[]
  if(snapshot.input.materials){
    if(plan.materials?.length!==plan.triangles)throw Error('TriangHor: materiales de salida incompatibles')
    for(let i=0;i<plan.materials.length;i++){
      const materialIndex=plan.materials[i],previous=groups.at(-1)
      if(previous?.materialIndex===materialIndex)previous.count+=3
      else groups.push({start:i*3,count:3,materialIndex})
    }
  }
  const record={path:[...path],signature:snapshot.signature,sourceTriangles:plan.sourceTriangles,triangles:plan.triangles,index:Array.from(plan.index),groups}
  record.checksum=recordChecksum(record)
  return record
}
function validRecord(mesh,r,snapshot) {
  if(!snapshot||r.signature!==snapshot.signature||r.sourceTriangles!==mesh.geometry.index.count/3||!Number.isInteger(r.triangles)||r.triangles<=0||r.triangles>=r.sourceTriangles||!Array.isArray(r.index)||r.index.length!==3*r.triangles||!Array.isArray(r.groups)||r.checksum!==recordChecksum(r))return false
  const n=mesh.geometry.attributes.position.count
  if(r.index.some(i=>!Number.isInteger(i)||i<0||i>=n))return false
  let end=0
  if(Array.isArray(mesh.material)){
    for(const group of r.groups){if(!group||group.start!==end||!Number.isInteger(group.count)||group.count<=0||group.count%3||!Number.isInteger(group.materialIndex)||group.materialIndex<0||group.materialIndex>=mesh.material.length)return false;end+=group.count}
    if(end!==r.index.length)return false
  }else if(r.groups.length)return false
  return true
}
function resolve(root,path){let mesh=root.userData.visual;for(const i of path||[])mesh=mesh?.children[i];return mesh}
export function meshBakeCandidates(graph){
  const result=[]
  for(const root of graph.nodes.values()){
    const obj=root._lfNodeOwner
    if(!types.has(obj?.type)||obj.sceneInstanceOwner||obj.sceneRuntimeOnly||obj.active===false||obj.type==='model'&&!root.userData.modelRoot)continue
    const visit=(mesh,path)=>{
      if(mesh._lfNodeOwner)return
      if(eligible(mesh)&&groupMaterials(mesh)!==undefined)result.push({obj,root,mesh,path})
      mesh.children.forEach((child,i)=>visit(child,[...path,i]))
    }
    if(root.userData.visual)visit(root.userData.visual,[])
  }
  return result
}
export function meshCandidateCurrent(graph,candidate,signature){return graph.nodes.get(candidate.obj.id)===candidate.root&&candidate.root._lfNodeOwner===candidate.obj&&resolve(candidate.root,candidate.path)===candidate.mesh&&meshInput(candidate.mesh)?.signature===signature}
function revision(mesh){const g=mesh.geometry;return [g.uuid,g.index?.id,g.index?.version,g.index?.count,...Object.entries(g.attributes).flatMap(([n,a])=>[n,a.id,a.version,a.count,a.array?.byteLength]),...g.groups.flatMap(x=>[x.start,x.count,x.materialIndex]),g.drawRange.start,g.drawRange.count,Array.isArray(mesh.material),...(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>m?.uuid)].join('|')}
function disposeEntry(entry){
  if(entry.lease&&--entry.lease.refs===0){entry.lease.geometry.dispose();entry.lease.pool.delete(entry.lease.key)}
  entry.lease=null;entry.geometry=null
}
function cache(graph){return graph.resources.state('trianghor:mesh-render',()=>({revision:null,entries:[],shared:new WeakMap(),stats:{sourceTriangles:0,triangles:0,meshes:0}}),state=>state.entries.forEach(disposeEntry))}
function refresh(graph,state){
  const rev=graph._clusterGraphRevision||0
  if(state.revision===rev)return
  state.revision=rev
  const previous=new Map(state.entries.map(e=>[e.mesh,e])),entries=[],seen=new Set(),duplicates=new Set()
  graph.vp.world.traverse(root=>{
    for(const record of Array.isArray(root._lfNodeOwner?.triangHorBake)?root._lfNodeOwner.triangHorBake:[]){
      if(!record||!Array.isArray(record.path)||record.path.some(i=>!Number.isInteger(i)||i<0))continue
      const mesh=resolve(root,record.path);if(!mesh?.isMesh)continue
      if(seen.has(mesh)){duplicates.add(mesh);continue}seen.add(mesh)
      const old=previous.get(mesh)
      if(old&&old.record===record){entries.push(old);previous.delete(mesh)}else entries.push({mesh,root,record})
    }
  })
  previous.forEach(disposeEntry);state.entries=entries.filter(entry=>{if(duplicates.has(entry.mesh)){disposeEntry(entry);return false}return true})
}
function drawable(entry,state){
  const {mesh,record}=entry
  if(!eligible(mesh)){disposeEntry(entry);entry.source=null;return null}
  const rev=revision(mesh)
  if(entry.source!==mesh.geometry||entry.revision!==rev||entry.sourceIndex!==mesh.geometry.index||Object.entries(mesh.geometry.attributes).some(([n,a])=>entry.attributes?.[n]!==a)){
    disposeEntry(entry);entry.source=mesh.geometry;entry.sourceIndex=mesh.geometry.index;entry.attributes={...mesh.geometry.attributes};entry.revision=rev
    if(!validRecord(mesh,record,meshInput(mesh)))return null
    const src=mesh.geometry
    let pool=state.shared.get(src);if(!pool){pool=new Map();state.shared.set(src,pool)}
    const key=record.checksum+'|'+rev
    const existing=pool.get(key)
    if(existing){existing.refs++;entry.lease=existing;return entry.geometry=existing.geometry}
    const g=new BufferGeometry()
    // Los atributos se clonan: liberar el índice de dibujo no libera buffers GPU de autoría compartidos.
    for(const [name,a] of Object.entries(src.attributes))g.setAttribute(name,a.clone())
    const Index=src.attributes.position.count<=65536?Uint16Array:Uint32Array
    g.setIndex(new BufferAttribute(new Index(record.index),1));for(const group of record.groups)g.addGroup(group.start,group.count,group.materialIndex)
    g.boundingBox=src.boundingBox?.clone()||null;g.boundingSphere=src.boundingSphere?.clone()||null
    const lease={geometry:g,refs:1,pool,key};pool.set(key,lease);entry.lease=lease;entry.geometry=g
  }
  return entry.geometry
}
export function withTriangHorDraw(graph,draw){
  if(!graph?.resources||graph.resources.closed)return draw()
  const state=cache(graph);refresh(graph,state)
  const swapped=[];let sourceTriangles=0,triangles=0
  try{
    if(!graph.vp.psxUniforms?.step?.value&&!graph.edit)for(const entry of state.entries){
      if(entry.root.userData.liveEdit||!entry.mesh.visible||!entry.root.visible)continue
      const g=drawable(entry,state);if(!g)continue
      const mesh=entry.mesh;drawing.set(mesh,mesh.geometry);swapped.push(mesh);mesh.geometry=g;sourceTriangles+=entry.record.sourceTriangles;triangles+=entry.record.triangles
    }
    state.stats={sourceTriangles,triangles,meshes:swapped.length}
    return draw()
  }finally{for(const mesh of swapped){mesh.geometry=drawing.get(mesh);drawing.delete(mesh)}}
}
export function triangHorDrawStats(graph){return graph?.resources&&!graph.resources.closed?cache(graph).stats:{sourceTriangles:0,triangles:0,meshes:0}}
