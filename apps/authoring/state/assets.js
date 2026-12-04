// Archivos del proyecto como datos: bytes, imagen decodificada, URL de objeto y desvincular texturas.
import * as db from '../db.js'
import { forgetLayerTexture } from '../../../engine/runtime/geometry/terrain.js'
import { store } from './state.js'
import { assetUrl, urlCache } from './files.js'
import { beginAuthoringWrite } from '../editor/play-world.js'
import { commit } from './history.js'
import { findAssetUsage } from './filesystem.js'
import { normalizeTextureImport, textureImportKey, prepareTextureImage, requiresTexturePreparation } from '../../../engine/runtime/render/texture-import.js'
import { ENVIRONMENT_MAPPINGS, textureEnvironmentMapping } from '../../../engine/runtime/render/environment-texture.js'
import { decodeEnvironmentAsset } from '../../../engine/integrations/radiance/environment-session.js'

/** Imagen decodificada de un archivo del proyecto (para las capas de pintura del terreno). */
/** Bytes y nombre de un archivo del proyecto (para cargadores especiales: HDR, EXR…). */
export async function assetData(id, projectId = store.project.id) {
  const a = await db.getAsset(projectId, id)
  return a ? { name: a.name, bytes: a.bytes } : null
}
export const audioAssetSource = id => db.assetVersion(store.project?.id, id)
export async function assetImage(id, projectId) {
  const url = await assetUrl(id, projectId)
  if (!url) return null
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}
/** Las capas de terreno que usaban esa textura vuelven a su color plano. */
export function unlinkTexture(id) {
  for (const l of store.project.terrain?.layers || []) if (l.texture === id) l.texture = null
  forgetLayerTexture(id)
}
export function dropUrl(id) {
  const u = urlCache.get(id)
  if (u) { URL.revokeObjectURL(u); urlCache.delete(id) }
}

export async function applyTextureEnvironment(id, mapping, settings) {
  if (store.locked || (mapping !== '' && !ENVIRONMENT_MAPPINGS.includes(mapping))) throw Error('Invalid texture import settings')
  const project = store.project, asset = project?.assets?.find(item => item.id === id && item.kind === 'texture')
  if (!asset) throw Error('Texture is unavailable')
  const previous = textureEnvironmentMapping(asset)
  const oldSettings = textureImportKey(asset), nextSettings = settings === undefined ? normalizeTextureImport(asset.textureImport) : normalizeTextureImport(settings)
  const settingsChanged = JSON.stringify(nextSettings) !== oldSettings
  if (mapping && nextSettings.type !== 'default') throw Error('Cube import currently requires Default texture type')
  if (previous === mapping && !settingsChanged) return true
  const finish = beginAuthoringWrite()
  try {
    const removed = (normalizeTextureImport(asset.textureImport).regions || []).filter(region => !nextSettings.regions?.some(next=>next.id===region.id)).map(region=>region.id)
    if (removed.length) {
      const uses = await findAssetUsage('texture',id,{spriteRegionIds:removed})
      if (uses.length) throw Error('Remove sprite region references before changing the import: ' + uses.join(', '))
    }
    if (mapping && mapping !== previous) {
      if (!textureEnvironmentMapping({ ...asset, environmentMapping: mapping })) throw Error('Unsupported texture format')
      const data = await assetData(id, project.id)
      const api = await import('../../../engine/integrations/radiance/public-api.ts')
      await decodeEnvironmentAsset(data, api, mapping)
    } else if (!mapping && previous) {
      const uses = await findAssetUsage('texture', id, { environmentOnly: true })
      if (uses.length) throw Error('Remove environment references before changing the texture shape: ' + uses.join(', '))
    }
    if (!mapping && settingsChanged && requiresTexturePreparation({textureImport:nextSettings})) {
      const image = await assetImage(id,project.id)
      if (!image) throw Error('Texture source unavailable')
      const prepared = prepareTextureImage(image,{textureImport:nextSettings})
      if (prepared.image && prepared.image !== image) prepared.image.width=prepared.image.height=0
    }
    if (store.project !== project || project.assets.find(item => item.id === id) !== asset || textureEnvironmentMapping(asset) !== previous || textureImportKey(asset) !== oldSettings) throw Error('Texture changed during import')
    if (mapping) asset.environmentMapping = mapping
    else delete asset.environmentMapping
    if (settingsChanged) {
      asset.textureImport = nextSettings
      store.editor?.forgetMaterialTexture?.(id)
      store.editor?.forgetRoadTexture?.(id)
      store.editor?.forgetSpriteTexture?.(id)
      store.assetRev = (store.assetRev || 0) + 1
    }
    store.editor?.radiance?.markSpatialDirty()
    store.editor?.vp?.requestRender()
    commit('Apply texture import settings')
    return true
  } finally { finish() }
}
