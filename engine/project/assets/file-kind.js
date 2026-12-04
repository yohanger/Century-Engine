export const MODEL_EXT = ['glb', 'gltf', 'obj', 'fbx']
export const IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']
export const SCRIPT_EXT = ['js', 'mjs']
export const UI_EXT = ['ui']
export const SHADER_EXT = ['glsl', 'frag']
export const FONT_EXT = ['ttf', 'otf', 'woff', 'woff2']
export const AUDIO_KIND_EXT = ['mp3', 'wav', 'ogg', 'oga', 'flac', 'm4a', 'aac', 'opus', 'weba']

export const extOf = (name) => (/\.([^.]+)$/.exec(name || '')?.[1] || '').toLowerCase()
export const baseName = (name) => String(name || '').replace(/\.[^.]+$/, '')

/** Tipo de archivo del proyecto según su extensión. */
export function fileKind(name) {
  const e = extOf(name)
  if (MODEL_EXT.includes(e)) return 'model'
  if (IMAGE_EXT.includes(e)) return 'texture'
  if (e === 'gamemanager') return 'gamemanager'
  if (e === 'physmaterial') return 'physicsmaterial'
  if (e === 'material') return 'material'
  if (e === 'vfx') return 'vfx'
  if (e === 'liquid') return 'liquid'
  if (e === 'post' || e === 'profile') return 'profile'
  if (SCRIPT_EXT.includes(e)) return 'script'
  if (UI_EXT.includes(e)) return 'ui'
  if (SHADER_EXT.includes(e)) return 'shader'
  if (AUDIO_KIND_EXT.includes(e)) return 'audio'
  if (FONT_EXT.includes(e)) return 'font'
  return 'file'
}
