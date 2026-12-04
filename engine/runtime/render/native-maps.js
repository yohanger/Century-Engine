import { normalizeMaterialMapFactors } from './material-resource.js'
export const MODEL_MAPS = Object.freeze([
  { key:'albedo', label:'Textura Albedo', property:'map', srgb:true },
  { key:'normal', label:'Normal Map', property:'normalMap', srgb:false },
  { key:'roughness', label:'Roughness Map', property:'roughnessMap', srgb:false },
  { key:'metallic', label:'Metallic Map', property:'metalnessMap', srgb:false },
  { key:'ao', label:'Ambient Occlusion Map', property:'aoMap', srgb:false },
  { key:'emission', label:'Emission Map', property:'emissiveMap', srgb:true },
])
// Una vista conserva el Source y sampler del mapa original; su matriz pertenece al material.
const views = new WeakMap()
const identityUV = uv => !uv || (uv.tiling[0] === 1 && uv.tiling[1] === 1 && uv.offset[0] === 0 && uv.offset[1] === 0)

export function syncNativeMap(material, property, source, uv = null, releaseView) {
  const current = material[property]
  const previous = current && typeof current === 'object' ? views.get(current) : null
  let texture = source
  if (source && !identityUV(uv)) {
    let record = previous
    if (record?.source === source) texture = current
    else {
      texture = source.clone()
      texture.matrixAutoUpdate = false
      record = { source, transform: source.matrix.clone() }
      views.set(texture, record)
    }
    const { tiling, offset } = uv
    record.transform.setUvTransform(offset[0], offset[1], tiling[0], tiling[1], 0, 0, 0)
    if (source.matrixAutoUpdate) texture.matrix.setUvTransform(source.offset.x, source.offset.y, source.repeat.x, source.repeat.y, source.rotation, source.center.x, source.center.y)
    else texture.matrix.copy(source.matrix)
    texture.matrix.multiply(record.transform)
  }
  if (current === texture) return
  material[property] = texture
  material.needsUpdate = true
  // En escena, SceneResources libera el mapa cuando deja de estar referenciado.
  if (previous) releaseView?.(current)
}

export function releaseNativeMapViews(material) {
  for (const property of [...MODEL_MAPS.map(map => map.property), 'bumpMap']) {
    const texture = material[property]
    if (texture && typeof texture === 'object' && views.has(texture)) syncNativeMap(material, property, null, null, view => view.dispose())
  }
}

export function applyNativeMapFactors(material, object, standard=true, original=null) {
  const f=standard ? normalizeMaterialMapFactors(object.mat?.mapFactors) : {}
  const inherited=!!object.inheritImportedMaps && !object.materialId && !!original
  const owns=key=>Object.hasOwn(object.mat?.maps||{},key)
  material.aoMapIntensity=f.occlusion ?? (inherited&&!owns('ao') ? original.aoMapIntensity??1 : 1)
  material.emissiveIntensity=f.emissionIntensity ?? (inherited&&!owns('emission') ? original.emissiveIntensity??1 : 1)
  if (f.emissionColor!==undefined) material.emissive?.set(f.emissionColor)
  else if(inherited&&!owns('emission')&&original.emissive) material.emissive?.copy(original.emissive)
  else material.emissive?.set(object.mat?.maps?.emission ? '#ffffff' : '#000000')
}
export function syncNativeMaps(material, maps, getMap, { uv = null, inheritedMap, releaseView } = {}) {
  if (!maps && !material.userData.centuryNativeMaps && !inheritedMap) return
  material.userData.centuryNativeMaps = true
  for (const f of MODEL_MAPS) {
    if (f.key === 'normal') continue // El detalle de superficie y el normal UV comparten el mismo canal PBR.
    const texture = maps?.[f.key] ? getMap?.(maps[f.key], f.srgb) || null : inheritedMap?.(f.key) || null
    syncNativeMap(material, f.property, texture, uv, releaseView)
  }
  if (maps?.emission) material.emissive?.set('#ffffff')
  else material.emissive?.set('#000000')
}
