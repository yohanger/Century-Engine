import { isDeformedReceiver, readReceiverPose } from './deformed-receiver.js'
import { mobilityResolver } from '../../runtime/nodes/mobility.js'
import { captureOpticalMaterial, captureOpticalAttributes, opticalDependencies } from './optical-material-snapshot.js'

const physical = new Set(['primitive', 'mesh', 'model', 'road', 'text'])
const rgb = color => [color.r, color.g, color.b]
const finite = values => values.every(Number.isFinite)
export const isLightingGeometry = obj => !!obj && (obj.type === 'terrain' || physical.has(obj.type))

export function createSpatialIdentity() {
  const geometries = new WeakMap(), materials = new WeakMap()
  let nextGeometry = 0, nextMaterial = 0
  return {
    geometry(value) { if (!geometries.has(value)) geometries.set(value, `geometry:${nextGeometry++}`); return geometries.get(value) },
    material(value) { if (!materials.has(value)) materials.set(value, `material:${nextMaterial++}`); return materials.get(value) },
  }
}

/** Captura espacial explícita, con identidad estable durante la vida de una escena. Las limitaciones ópticas siguen siendo explícitas. */
export function captureHostSpatial(graph, maxBytes = 32 * 1024 * 1024, identity = createSpatialIdentity()) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) throw RangeError('Invalid spatial inspection budget')
  const geometries = new Map(), materials = new Map(), primitives = [], omissions = [], opticalLimitations = []
  const receivers = new Map()
  const roots = new Set(graph.nodes.values()), seen = new Set()
  const objects = graph.host.project?.objects || [], mobility = mobilityResolver(objects)
  const byId = new Map(objects.map(obj => [obj.id, obj]))
  let bytes = 0
  const omit = (id, code) => omissions.push({ id, code })
  function add(mesh, id, mobility, receiveIndirect) {
    if (seen.has(mesh)) return
    seen.add(mesh)
    if (mesh.isInstancedMesh || mesh.isBatchedMesh) { omit(id, 'deformed-or-instanced'); return }
    const deformed=isDeformedReceiver(mesh)
    if(deformed&&mobility!=='Movable'){omit(id,'deformed-requires-movable');return}
    const geometry = mesh.geometry, material = mesh.material, position = geometry?.attributes?.position
    if (!position || position.itemSize !== 3 || position.count < 3 || position.count * 3 > 3000000) { omit(id, 'position-layout'); return }
    const slots=Array.isArray(material)?material:[material]
    if (!slots.length||slots.some(m=>!m?.color||!m.isMeshStandardMaterial)) { omit(id,'material-layout'); return }
    if(slots.every(m=>m.visible===false))return
    if(slots.some(m=>m.visible===false||m.wireframe||m.transparent||m.alphaHash)){omit(id,'non-opaque-surface');return}
    const count = geometry.index?.count ?? position.count
    const range = geometry.drawRange
    if (count < 3 || count % 3 || count > 3000000 || range?.start > 0 || (range?.count ?? Infinity) < count) { omit(id, 'triangle-range'); return }
    let groups=null
    if(Array.isArray(material)){
      groups=[...(geometry.groups??[])].sort((a,b)=>a.start-b.start);let end=0
      if(!groups.length||groups.some(g=>{const valid=Number.isSafeInteger(g.start)&&Number.isSafeInteger(g.count)&&g.start===end&&g.count>0&&g.count%3===0&&Number.isInteger(g.materialIndex)&&g.materialIndex>=0&&g.materialIndex<slots.length;end+=g.count;return !valid})||end!==count){omit(id,'material-layout');return}
    }
    let pose=null
    if(deformed){try{pose=readReceiverPose(mesh)}catch(error){omit(id,'deformed-pose');return}}
    mesh.updateWorldMatrix(true, false)
    const transform = mesh.matrixWorld.elements.slice()
    if (transform.length !== 16 || !finite(transform) || mesh.matrixWorld.determinant() === 0) { omit(id, 'transform'); return }
    const castShadow = mesh.castShadow !== false, receiveShadow = mesh.receiveShadow !== false
    let g=geometries.get(geometry),newMaterials=new Map(),newMaterialBytes=0,channels=new Set(),vertexColors=false,normalMap=false
    for(const m of new Set(slots)){
      const color=rgb(m.color),emissive=m.emissive?rgb(m.emissive).map(v=>v*m.emissiveIntensity):[0,0,0],opacity=m.opacity??1,alphaTest=m.alphaTest??0
      if(!finite([...color,...emissive,m.roughness,m.metalness,opacity,alphaTest])||[...color,...emissive].some(v=>v<0)||[m.roughness,m.metalness,opacity,alphaTest].some(v=>v<0||v>1)){omit(id,'material-values');return}
      const previous=materials.get(m),optical=previous?.optical??captureOpticalMaterial(m,maxBytes-bytes-newMaterialBytes,code=>opticalLimitations.push({id,code}))
      if(alphaTest>0&&optical.alphaUnsupported){omit(id,'unsupported-alpha-mask');return}
      for(const c of optical.uvs)channels.add(c);vertexColors||=optical.vertexColors;normalMap||=!!optical.maps.normal
      if(!previous){newMaterials.set(m,{id:identity.material(m),optical,descriptor:{color:optical.values.albedo??color,emissive:optical.values.emissive??emissive,roughness:optical.values.roughness?.[0]??m.roughness,metalness:optical.values.metallic?.[0]??m.metalness,opacity,...(Object.keys(optical.maps).length?{maps:optical.maps}:{}),...(optical.vertexColors?{vertexColors:true}:{}),...(alphaTest?{alphaTest}:{}),...(optical.roughnessMinimum?{roughnessMinimum:optical.roughnessMinimum}:{}),...(optical.maps.normal?{normalScale:optical.normalScale,normalSpace:optical.normalSpace}:{})}});newMaterialBytes+=optical.bytes}
    }
    if([...channels].some(channel=>{const a=geometry.attributes[channel===0?'uv':`uv${channel}`];return !a||a.count!==position.count||a.itemSize!==2})||vertexColors&&(!geometry.attributes.color||geometry.attributes.color.count!==position.count||![3,4].includes(geometry.attributes.color.itemSize))){omit(id,'optical-attribute-layout');return}
    const missing=new Set([...channels].filter(c=>!g?.uvs?.[c])),missingColors=vertexColors&&!g?.colors,missingNormals=normalMap&&!!geometry.attributes.normal&&!g?.normals,missingTangents=normalMap&&!!geometry.attributes.tangent&&!g?.tangents
    const attrBytes=position.count*(missing.size*8+(missingColors?16:0)+(missingNormals?12:0)+(missingTangents?16:0)),geometryBytes=g?0:position.count*3*8+count*4
    if(bytes+geometryBytes+attrBytes+newMaterialBytes>maxBytes){omit(id,'inspection-budget');return}
    let attributes
    try{attributes=captureOpticalAttributes(geometry,missing,missingColors,missingNormals,missingTangents)}catch(error){omit(id,'optical-attribute-values');return}
    if (!g) {
      const required = position.count * 3 * 8 + count * 4
      const positions = new Float64Array(position.count * 3), indices = new Uint32Array(count)
      for (let i = 0; i < position.count; i++) { positions[i * 3] = position.getX(i); positions[i * 3 + 1] = position.getY(i); positions[i * 3 + 2] = position.getZ(i) }
      if (!positions.every(Number.isFinite)) { omit(id, 'non-finite-geometry'); return }
      for (let i = 0; i < count; i++) {
        const value = geometry.index ? geometry.index.getX(i) : i
        if (!Number.isInteger(value) || value < 0 || value >= position.count) { omit(id, 'invalid-index'); return }
        indices[i] = value
      }
      g = { id: identity.geometry(geometry), positions, indices }
      geometries.set(geometry, g)
      bytes += required
    }
    if(attributes.uvs){g.uvs??=Array(4).fill(null);for(const c of missing)g.uvs[c]=attributes.uvs[c]}
    if(attributes.colors)g.colors=attributes.colors
    if(attributes.normals)g.normals=attributes.normals
    if(attributes.tangents)g.tangents=attributes.tangents
    bytes+=attrBytes
    for(const [m,record] of newMaterials)materials.set(m,record)
    bytes+=newMaterialBytes
    const materialId=materials.get(slots[0]).id
    const materialRanges=groups?.map(group=>({start:group.start/3,count:group.count/3,materialId:materials.get(slots[group.materialIndex]).id}))
    primitives.push({id,geometryId:g.id,materialId,...(materialRanges?{materialRanges}:{}),...(pose?{deformedBounds:pose.bounds}:{}),transform,mobility,...(receiveIndirect?{}:{receiveIndirect:false}),...(castShadow?{}:{castShadow:false}),...(receiveShadow?{}:{receiveShadow:false})})
    receivers.set(mesh, {
      id, transform, mobility, receiveIndirect, castShadow, receiveShadow, geometry, material, pose, positionVersion: position.version, indexVersion: geometry.index?.version, optical:opticalDependencies(mesh),
    })
  }
  function walk(root, id, mobility, receiveIndirect, node = root, path = '') {
    if (node !== root && roots.has(node)) return
    if (node.visible === false || node.userData?.helper || node.userData?.isMeshBody === false) return
    if (node.isMesh) add(node, `${id}:${path || 'root'}`, mobility, receiveIndirect)
    node.children.forEach((child, index) => walk(root, id, mobility, receiveIndirect, child, `${path}/${index}`))
  }
  for (const obj of objects) {
    if (!physical.has(obj.type) || obj.visible === false) continue
    const root = graph.nodes.get(obj.id)
    if (!root) { omit(obj.id, 'unmounted'); continue }
    let hidden = false
    for (let parent = root; parent; parent = parent.parent) if (parent.visible === false) hidden = true
    if (hidden) continue
    walk(root, `node:${obj.id}`, mobility(obj), obj.receiveIndirect !== false)
  }
  for (const terrain of graph.terrains || []) {
    if (!terrain.enabled || !terrain.mesh?.visible) continue
    walk(terrain.mesh, `terrain:${terrain.id}`, mobility(byId.get(terrain.id)) || 'Static', byId.get(terrain.id)?.receiveIndirect !== false)
  }
  return { geometries: [...geometries.values()], materials: [...materials.values()].map(({id,descriptor})=>({id,descriptor})), primitives, receivers, bytes, omissions, opticalLimitations }
}
