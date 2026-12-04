// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Traducción de nodos ambientales nativos a las descripciones espaciales de Century Radiance.
import { environmentMaterialAsset, environmentMaterialProjection } from '../../runtime/render/material-resource.js'
import { sampleSkyCycle } from '../../runtime/render/sky-cycle.js'
import { boxWorldMatrix } from '../../runtime/nodes/box-volume.js'
import { mobilityResolver } from '../../runtime/nodes/mobility.js'
export const isEnvironmentNode = obj => ['skyMap','skyLight','sphereReflectionCapture','boxReflectionCapture','lightmassImportanceVolume'].includes(obj?.type)
export const environmentVisible = root => { for(let n=root;n;n=n.parent) if(n.visible===false)return false; return true }
const finite = values => values.every(Number.isFinite)
function dimensions(node, useVisual = true, obj = null) {
  const visual=useVisual ? node.userData.visual||node : node
  visual.updateWorldMatrix(true,false)
  const m=(obj?.props?.volumeBounds?boxWorldMatrix(visual,obj):visual.matrixWorld).elements, center=m.slice(12,15)
  const columns=[m.slice(0,3),m.slice(4,7),m.slice(8,11)]
  const scale=columns.map(v=>Math.hypot(...v))
  if(!finite([...center,...scale])||scale.some(v=>v<=0))throw Error('Transformación ambiental inválida')
  const axes=columns.map((v,i)=>v.map(n=>n/scale[i]))
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0)
  if(Math.abs(dot(axes[0],axes[1]))>1e-5||Math.abs(dot(axes[0],axes[2]))>1e-5||Math.abs(dot(axes[1],axes[2]))>1e-5)throw Error('El volumen ambiental no admite cizallamiento')
  const halfExtent=scale.map(v=>v/2), [x,y,z]=axes
  // Descomposición Rz·Ry·Rx del contrato de capturas orientadas.
  const ry=Math.asin(Math.max(-1,Math.min(1,-x[2])))
  const rotation=Math.abs(x[2])<0.999999?[Math.atan2(y[2],z[2]),ry,Math.atan2(x[1],x[0])]:[0,ry,Math.atan2(-y[0],y[1])]
  const extent=center.map((_,i)=>axes.reduce((sum,a,k)=>sum+Math.abs(a[i])*halfExtent[k],0))
  return {center,halfExtent,rotation,bounds:[...center.map((v,i)=>v-extent[i]),...center.map((v,i)=>v+extent[i])]}
}
export function captureSkyMap(project, obj, root) {
  const pose = dimensions(root, false).rotation
  const phase = sampleSkyCycle(project, obj, root.rotation ? root.rotation.y * 180 / Math.PI : obj.rotation?.[1])
  const material = { materialId: phase.materialId }
  return {
    id: obj.id, assetId: environmentMaterialAsset(project, material), mapping: environmentMaterialProjection(project, material),
    rotation: pose, syncCelestial: obj.props?.syncCelestial === true, ...phase,
  }
}

export function activeSkyMap(graph, members) {
  if (!members.size) return null
  const project = graph.host.project
  for (const id of members) {
    const root = graph.nodes.get(id), obj = root?._lfNodeOwner || project?.objects?.find(node => node.id === id)
    if (obj?.type === 'skyMap' && root && environmentVisible(root)) {
      try { return captureSkyMap(project, obj, root) }
      catch { return null } // La configuración ambiental informa el error con el contexto del recurso.
    }
  }
  return null
}

export function captureHostEnvironment(graph) {
  const objects=graph.host.project?.objects||[], mobility=mobilityResolver(objects)
  let skyMap=null,sky=null,importance=null
  const captures=[]
  for(const obj of objects){
    if(!isEnvironmentNode(obj))continue
    const root=graph.nodes.get(obj.id)
    if(!root||!environmentVisible(root))continue
    const p=obj.props||{}, mode=mobility(obj)
    if(obj.type==='skyMap'){
      if(skyMap)throw Error('Solo puede existir un SkyMap activo por escena')
      skyMap=captureSkyMap(graph.host.project,obj,root);continue
    }
    if(obj.type==='skyLight'){
      if(sky)throw Error('Solo puede existir un Sky Light activo por escena')
      root.updateWorldMatrix(true,false)
      sky={id:obj.id,source:p.source||'SpecifiedCubemap',assetId:p.assetId||'',skyMapId:p.skyMapId||'',intensity:p.intensity??1,lowerHemisphereBlack:p.lowerHemisphereBlack!==false,mobility:mode,center:root.matrixWorld.elements.slice(12,15),captureDistance:p.captureDistance??10,rotation:dimensions(root,false).rotation}
      continue
    }
    if(mode==='Movable')throw Error(`${obj.name||obj.id}: el volumen construido no puede depender de una jerarquía móvil`)
    const d=dimensions(root,true,obj)
    if(obj.type==='lightmassImportanceVolume'){
      if(importance)throw Error('El contrato Lightmass admite una región de importancia activa')
      importance={bounds:d.bounds,weight:p.weight??4};continue
    }
    const sphere=obj.type==='sphereReflectionCapture'
    captures.push({id:obj.id,center:d.center,priority:p.priority??0,blend:p.blend??1,...(sphere?{shape:'Sphere',radius:Math.max(...d.halfExtent)}:{shape:'Box',halfExtent:d.halfExtent,rotation:d.rotation})})
  }
  if (sky?.source === 'SpecifiedCubemap' && skyMap) {
    if (!sky.skyMapId && !sky.assetId && skyMap.syncCelestial) sky.skyMapId = skyMap.id
    if (sky.skyMapId === skyMap.id && (skyMap.dynamic || skyMap.syncCelestial)) sky.mobility = 'Movable'
  }
  return {skyMap,sky,importance,captures}
}
