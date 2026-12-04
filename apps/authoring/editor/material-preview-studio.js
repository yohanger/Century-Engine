// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Configura el estudio de iluminación compartido por las vistas previas editoriales de materiales.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export function configurePreviewRenderer(renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = .95
}
export function createPreviewStudio(renderer, scene, { background = '#27292d', shadows = false } = {}) {
  const studio = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(renderer)
  let map
  try { map = pmrem.fromScene(studio,.06,.1,100,{size:128}) }
  finally { studio.dispose(); pmrem.dispose() }
  scene.environment = map.texture; scene.environmentIntensity = .65; scene.background = new THREE.Color(background)
  scene.add(new THREE.HemisphereLight(0xe4eef8,0x383c48,1.1))
  const key = new THREE.DirectionalLight(0xffe9d2,2.1)
  key.position.set(-2,4,4);key.castShadow=shadows;key.shadow.mapSize.set(512,512);key.shadow.camera.left=key.shadow.camera.bottom=-3;key.shadow.camera.right=key.shadow.camera.top=3;key.shadow.bias=-.001;scene.add(key)
  const rim=new THREE.DirectionalLight(0x9bc4ff,1.65);rim.position.set(2.5,1.8,-2);scene.add(rim)
  const fill=new THREE.DirectionalLight(0xffffff,.4);fill.position.set(3,-.2,2);scene.add(fill)
  return map
}
