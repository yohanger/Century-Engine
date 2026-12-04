// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Genera miniaturas bajo demanda con una cola de render y caché acotada por documento.
import * as THREE from 'three'
import { makePbrMaterial, syncPbrMaterial } from '../../../engine/runtime/render/pbr.js'
import { releaseNativeMapViews, MODEL_MAPS } from '../../../engine/runtime/render/native-maps.js'
import { inheritedModelMap, syncInheritedModelMaps } from '../../../engine/runtime/render/model-material.js'
import { createImportedTexture } from '../../../engine/runtime/render/texture-import.js'
import { normalizeMaterial, isEnvironmentMaterial } from '../../../engine/runtime/render/material-resource.js'
import { environmentPreviewUrl, materialEnvironmentMapping } from '../../../engine/runtime/render/environment-texture.js'
import { decodeEnvironmentAsset } from '../../../engine/integrations/radiance/environment-session.js'
import { configurePreviewRenderer, createPreviewStudio } from './material-preview-studio.js'

const services = new WeakMap()
const SIZE = 96, CACHE_LIMIT = 64
export function materialThumbnailKey({project,material,original,inheritImported,assetRevision}) {
  const m=normalizeMaterial(material), shader=m.mat.shader || project.render?.shader
  const doc=project.shaders?.find(s=>s.id===shader)
  const inherits=inheritImported===true
  const mapping=isEnvironmentMaterial(m)?materialEnvironmentMapping(project.assets?.find(a=>a.id===m.mat.environment?.assetId),m.mat.environment?.mapping):null
  const inherited=inherits && original ? MODEL_MAPS.map(f=>[original[f.property]?.uuid,original[f.property]?.version]) : null
  return JSON.stringify([project.id,assetRevision,m,project.render?.look,shader,doc?.code,mapping,inherited,inherits?original?.uuid:null,inherits?original?.version:null])
}
function createService(owner) {
  const cache=new Map();let users=0,pending=0,tail=Promise.resolve(),renderer,scene,camera,geometry,studio
  function destroy() {
    if (users || pending) return
    geometry?.dispose();studio?.dispose();renderer?.dispose();renderer?.forceContextLoss?.()
    renderer=scene=camera=geometry=studio=null;cache.clear();services.delete(owner)
  }
  function setup() {
    if (renderer) return
    renderer=new THREE.WebGLRenderer({canvas:owner.createElement('canvas'),antialias:true,alpha:true})
    try {
      renderer.setPixelRatio(1);renderer.setSize(SIZE,SIZE,false);configurePreviewRenderer(renderer)
      scene=new THREE.Scene();studio=createPreviewStudio(renderer,scene);scene.background=null
      camera=new THREE.PerspectiveCamera(39,1,.1,25);camera.position.set(0,.35,3.25);camera.lookAt(0,0,0)
      geometry=new THREE.SphereGeometry(.93,32,24)
    } catch (error) {geometry?.dispose();studio?.dispose();renderer.dispose();renderer.forceContextLoss?.();renderer=scene=camera=geometry=studio=null;throw error}
  }
  async function render(request,active) {
    const {project,material,original,inheritImported,assetImage,assetData}=request
    if (isEnvironmentMaterial(material)) {
      const id=material.mat.environment?.assetId
      if (!id) throw Error('No environment texture assigned')
      const mapping=materialEnvironmentMapping(project.assets?.find(a=>a.id===id),material.mat.environment?.mapping)
      const data=await assetData(id,project.id)
      if (!active()) return null
      if (!data) throw Error('Environment texture unavailable')
      const api=await import('../../../engine/integrations/radiance/public-api.ts')
      if (!active()) return null
      const cube=await decodeEnvironmentAsset(data,api,mapping)
      return active()?{thumbnail:environmentPreviewUrl(cube,api,'sphere',owner),panorama:environmentPreviewUrl(cube,api,'panorama',owner)}:null
    }
    const state={...normalizeMaterial(material),inheritImportedMaps:inheritImported===true}
    const mat=makePbrMaterial(THREE.DoubleSide),textures=new Map(),requests=new Map()
    const env={look:original?'clasico':project.render?.look,defaultShader:project.render?.shader,shaders:project.shaders||[],getMap:(id,srgb=true)=>{const key=JSON.stringify([id,srgb]);if(!textures.has(key))requests.set(key,[id,srgb]);return textures.get(key)||null},releaseMapView:view=>view.dispose(),time:{value:0},inheritedMap:inheritImported?key=>inheritedModelMap(state,original,key):undefined}
    let mesh
    try {
      syncPbrMaterial(mat,state,env)
      for (const [key,[id,srgb]] of requests) {
        if (!active()) return ''
        const image=await assetImage(id,project.id)
        if (!active()) return ''
        if (!image) throw Error(`Texture unavailable: ${id}`)
        textures.set(key,createImportedTexture(image,THREE,project.assets?.find(a=>a.id===id),{srgb,anisotropy:1}))
      }
      if (!active()) return ''
      setup();syncPbrMaterial(mat,state,env)
      if (inheritImported && original) syncInheritedModelMaps(mat,state,original)
      mesh=new THREE.Mesh(geometry,mat);scene.add(mesh)
      let error=''
      renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{error=[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n')||'Shader compilation failed'}
      renderer.render(scene,camera)
      if (error) throw Error(error)
      return {thumbnail:renderer.domElement.toDataURL('image/png')}
    } finally {
      if(mesh)scene.remove(mesh)
      releaseNativeMapViews(mat);mat.userData.rt?.depthMat?.dispose();mat.userData.rt?.distMat?.dispose();mat.dispose()
      for(const texture of textures.values())texture.dispose()
    }
  }
  return {
    acquire() { users++;let released=false;return ()=>{if(!released){released=true;users--;destroy()}} },
    request(request,active,projection='thumbnail') {
      if (!['thumbnail','panorama'].includes(projection)) throw new RangeError('Invalid material preview projection')
      const key=materialThumbnailKey(request);request={...request,material:normalizeMaterial(request.material)};pending++
      const run=tail.then(async()=>{
        if (!active()) return ''
        if(cache.has(key)){const value=cache.get(key);cache.delete(key);cache.set(key,value);return value[projection]||''}
        const value=await render(request,active)
        if(value && active()){cache.set(key,value);if(cache.size>CACHE_LIMIT)cache.delete(cache.keys().next().value)}
        return value?.[projection]||''
      }).finally(()=>{pending--;destroy()})
      tail=run.catch(()=>{});return run
    },
  }
}
export function materialThumbnailService(owner) {
  let service=services.get(owner)
  if(!service){service=createService(owner);services.set(owner,service)}
  return service
}
