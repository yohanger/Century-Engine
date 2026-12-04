// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Simplificación conservadora de mallas indexadas en coordenadas locales.
const invalid = message => { throw new RangeError(`TriangHor mesh: ${message}`) }
const numeric = value => ArrayBuffer.isView(value) && !(value instanceof DataView) && !(value instanceof BigInt64Array) && !(value instanceof BigUint64Array)
const validArray = (value, length) => numeric(value) && value.length === length && value.every(Number.isFinite)
const edgeKey = (a,b) => a < b ? `${a}:${b}` : `${b}:${a}`
const cross = (p,a,b,c) => {
  const x=p[3*b]-p[3*a], y=p[3*b+1]-p[3*a+1], z=p[3*b+2]-p[3*a+2]
  const u=p[3*c]-p[3*a], v=p[3*c+1]-p[3*a+1], w=p[3*c+2]-p[3*a+2]
  return [y*w-z*v,z*u-x*w,x*v-y*u]
}
const distance2 = (p,a,b) => (p[3*a]-p[3*b])**2+(p[3*a+1]-p[3*b+1])**2+(p[3*a+2]-p[3*b+2])**2
const quality = (p,a,b,c) => 2*Math.sqrt(3)*Math.hypot(...cross(p,a,b,c))/(distance2(p,a,b)+distance2(p,b,c)+distance2(p,c,a))
function options(settings={}) {
  if(!settings || typeof settings!=='object') invalid('configuración inválida')
  const {targetReduction=.9,minShapeQuality=.015,maxValence=32,maxPasses=24}=settings
  if(!Number.isFinite(targetReduction)||targetReduction<0||targetReduction>1||!Number.isFinite(minShapeQuality)||minShapeQuality<0||minShapeQuality>1||!Number.isInteger(maxValence)||maxValence<3||maxValence>64||!Number.isInteger(maxPasses)||maxPasses<1||maxPasses>128) invalid('configuración fuera de rango')
  return {targetReduction,minShapeQuality,maxValence,maxPasses}
}
export function meshInput(input) {
  const {positions,index,attributes={},materials=null}=input
  if(input.deformable||input.skinning||input.morphTargets||input.skinIndices||input.skinWeights) invalid('deformación animada no soportada')
  if(!numeric(positions)||positions.length%3||!positions.length||!positions.every(Number.isFinite)) invalid('posiciones inválidas')
  const vertices=positions.length/3
  if(vertices>0xffffffff||!numeric(index)||index.length%3||!index.every(v=>Number.isInteger(v)&&v>=0&&v<vertices)) invalid('índices inválidos')
  if(materials!==null&&(!validArray(materials,index.length/3)||!materials.every(v=>Number.isSafeInteger(v)&&v>=0))) invalid('materiales inválidos')
  if(!attributes||typeof attributes!=='object'||Array.isArray(attributes)) invalid('atributos inválidos')
  for(const [name,a] of Object.entries(attributes)){
    if(/skin|morph|joint|weight/i.test(name)) invalid('atributo deformable no soportado')
    if(!a||!Number.isSafeInteger(a.size)||a.size<1||a.size>16||!validArray(a.data,vertices*a.size)) invalid(`atributo inválido: ${name}`)
  }
  return {positions,index,attributes,materials,settings:options(input.settings),vertices}
}
function buildMesh(p,index,materials,vertices) {
  const faces=[],adj=Array.from({length:vertices},()=>new Set()),edges=new Map(),keys=new Set()
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2],n=cross(p,a,b,c),area=Math.hypot(...n)
    if(a===b||b===c||c===a||!Number.isFinite(area)||area===0) invalid('triángulo degenerado o no finito')
    const key=[a,b,c].sort((a,b)=>a-b).join(':');if(keys.has(key))invalid('triángulo duplicado');keys.add(key)
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      const k=edgeKey(u,v),dir=u<v?1:-1,prev=edges.get(k)
      if(prev===0||prev===dir)invalid('arista no manifold u orientación incoherente')
      edges.set(k,prev===undefined?dir:0)
    }
    const id=faces.length;faces.push({v:[a,b,c],material:materials?.[i/3]??0});adj[a].add(id);adj[b].add(id);adj[c].add(id)
  }
  return {faces,adj}
}
// La estrella debe ser un disco orientado y sin costuras; se conserva todo su anillo.
function candidate(center,p,attrs,faces,adj,cfg) {
  const ids=adj[center];if(ids.size<3||ids.size>cfg.maxValence)return null
  const next=new Map(),incoming=new Set();let material,first
  for(const id of ids){
    const face=faces[id],i=face.v.indexOf(center),a=face.v[(i+1)%3],b=face.v[(i+2)%3]
    if(next.has(a)||incoming.has(b)||material!==undefined&&face.material!==material)return null
    material=face.material;next.set(a,b);incoming.add(b);first??=a
  }
  const ring=[];let v=first
  do{if(v===undefined||ring.length>=next.size)return null;ring.push(v);v=next.get(v)}while(v!==first)
  if(ring.length!==ids.size)return null
  const a=ring[0],b=ring[1],normal=cross(p,center,a,b)
  let axis=0;for(let k=1;k<3;k++)if(Math.abs(normal[k])>Math.abs(normal[axis]))axis=k
  let x=(axis+1)%3,y=(axis+2)%3;if(normal[axis]<0)[x,y]=[y,x]
  const point=i=>[p[i*3+x]-p[center*3+x],p[i*3+y]-p[center*3+y]]
  const pts=new Map(ring.map(i=>[i,point(i)])), A=pts.get(a),B=pts.get(b),det=A[0]*B[1]-A[1]*B[0]
  if(!(det>0)||!Number.isFinite(det))return null
  // Igualdad afín conservadora: sin presupuesto de error acumulable entre eliminaciones.
  function affine(values,size,k,i,u,w){
    const base=values[center*size+k],left=det*(values[i*size+k]-base)
    const right=u*(values[a*size+k]-base)+w*(values[b*size+k]-base)
    return Number.isFinite(left)&&Number.isFinite(right)&&left===right
  }
  let angle=0
  for(let j=0;j<ring.length;j++){
    const i=ring[j],P=pts.get(i),Q=pts.get(ring[(j+1)%ring.length]),d=P[0]*Q[1]-P[1]*Q[0]
    if(!(d>0)||!Number.isFinite(d))return null
    angle+=Math.atan2(d,P[0]*Q[0]+P[1]*Q[1])
    const u=P[0]*B[1]-P[1]*B[0],w=A[0]*P[1]-A[1]*P[0]
    if(!affine(p,3,axis,i,u,w))return null
    for(const {size,data} of attrs)for(let k=0;k<size;k++)if(!affine(data,size,k,i,u,w))return null
  }
  if(Math.abs(angle-2*Math.PI)>1e-8)return null
  const orient=(a,b,c)=>{const A=pts.get(a),B=pts.get(b),C=pts.get(c);return (B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])}
  const externalEdge=(a,b)=>{for(const id of adj[a])if(!ids.has(id)&&faces[id].v.includes(b))return true;return false}
  const current=ring.slice(),tri=[]
  // Cada oreja debe quedar dentro del anillo; una diagonal existente fuera de la estrella no es admisible.
  while(current.length>3){
    let best=-1,score=-Infinity
    for(let i=0;i<current.length;i++){
      const a=current[(i+current.length-1)%current.length],b=current[i],c=current[(i+1)%current.length]
      if(!(orient(a,b,c)>0)||externalEdge(a,c))continue
      const q=quality(p,a,b,c);if(!Number.isFinite(q)||q<cfg.minShapeQuality||q<=score)continue
      if(current.some(d=>d!==a&&d!==b&&d!==c&&orient(a,b,d)>=0&&orient(b,c,d)>=0&&orient(c,a,d)>=0))continue
      best=i;score=q
    }
    if(best<0)return null
    tri.push([current[(best+current.length-1)%current.length],current[best],current[(best+1)%current.length]])
    current.splice(best,1)
  }
  const q=quality(p,...current);if(!(orient(...current)>0)||!Number.isFinite(q)||q<cfg.minShapeQuality)return null
  tri.push(current)
  return {tri,material}
}
export function computeMesh(input) {
  const started=performance.now(),{positions:p,index,attributes,materials,settings:cfg,vertices}=meshInput(input)
  const {faces,adj}=buildMesh(p,index,materials,vertices),attrs=Object.values(attributes)
  const sourceTriangles=faces.length,target=Math.ceil(sourceTriangles*(1-cfg.targetReduction));let count=sourceTriangles,removedVertices=0,passes=0
  for(;passes<cfg.maxPasses&&count-2>=target;passes++){
    let changed=false
    for(let v=0;v<vertices&&count-2>=target;v++){
      const patch=candidate(v,p,attrs,faces,adj,cfg);if(!patch)continue
      const ids=[...adj[v]]
      for(const id of ids){for(const n of faces[id].v)adj[n].delete(id);faces[id]=null}
      for(let j=0;j<patch.tri.length;j++){
        const id=ids[j],face={v:patch.tri[j],material:patch.material};faces[id]=face
        for(const n of face.v)adj[n].add(id)
      }
      count-=2;removedVertices++;changed=true
    }
    if(!changed){passes++;break}
  }
  const result={algorithm:'TriangHor · malla planar',index:null,materials:null,triangles:count,sourceTriangles,reduction:sourceTriangles?1-count/sourceTriangles:0,removedVertices,passes,bakeMs:0}
  if(removedVertices){
    result.index=new Uint32Array(count*3);if(materials)result.materials=new Float64Array(count)
    let i=0;for(const face of faces)if(face){result.index.set(face.v,3*i);if(materials)result.materials[i]=face.material;i++}
  }else result.reason='No se encontró una estrella interior certificable dentro de los criterios'
  result.bakeMs=performance.now()-started;return result
}
