// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Normaliza la configuración de importación de texturas y la aplica a los consumidores gráficos compatibles.
const enums = Object.freeze({ type: ['default','normal','sprite','single-channel'], colorSpace: ['auto','srgb','linear'], wrap: ['auto','repeat','clamp','mirror'], filter: ['auto','point','bilinear','trilinear'], mipmaps: ['auto','enabled','disabled'], alphaSource: ['input','none','grayscale'], channel: ['red','green','blue','alpha','grayscale'], format: ['auto','rgba8'] })
function normalizeSpritePivot(pivot) {
  if (!Array.isArray(pivot) || pivot.length !== 2 || !pivot.every(v => Number.isFinite(v) && v >= 0 && v <= 1)) throw new RangeError('Invalid sprite pivot')
  return [...pivot]
}
function normalizeSpriteRegion(region) {
  if (!Array.isArray(region) || region.length !== 4 || !region.every(v => Number.isFinite(v) && v >= 0 && v <= 1) || region[2] <= 0 || region[3] <= 0 || region[0]+region[2] > 1 || region[1]+region[3] > 1) throw new RangeError('Invalid sprite region')
  return [...region]
}
export function normalizeTextureImport(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Invalid texture import settings')
  const settings = {}
  for (const [key, values] of Object.entries(enums)) {
    const value = raw[key] ?? values[0]
    if (!values.includes(value)) throw new RangeError(`Invalid texture ${key}`)
    settings[key] = value
  }
  const aniso = raw.anisotropy ?? 0
  if (!Number.isInteger(aniso) || aniso < 0 || aniso > 16) throw new RangeError('Invalid texture anisotropy')
  settings.anisotropy = aniso
  const maxSize = raw.maxSize ?? 0
  if (![0,32,64,128,256,512,1024,2048,4096,8192].includes(maxSize)) throw new RangeError('Invalid texture max size')
  if (raw.alphaIsTransparency !== undefined && typeof raw.alphaIsTransparency !== 'boolean') throw new RangeError('Invalid alpha transparency')
  settings.maxSize = maxSize
  settings.alphaIsTransparency = raw.alphaIsTransparency ?? false
  if (settings.type === 'normal' || settings.type === 'single-channel') settings.colorSpace = 'linear'
  if (settings.type === 'normal' || settings.type === 'single-channel') settings.alphaIsTransparency = false
  if (settings.type === 'single-channel') settings.alphaSource = 'none'
  if (settings.alphaSource === 'none') settings.alphaIsTransparency = false
  if (settings.type === 'sprite') {
    const pixelsPerUnit = raw.pixelsPerUnit ?? 100
    if (typeof pixelsPerUnit !== 'number' || !Number.isFinite(pixelsPerUnit) || pixelsPerUnit <= 0 || pixelsPerUnit > 100000) throw new RangeError('Invalid sprite pixels per unit')
    settings.pixelsPerUnit = pixelsPerUnit
    settings.pivot = normalizeSpritePivot(raw.pivot ?? [.5,.5])
    settings.region = normalizeSpriteRegion(raw.region ?? [0,0,1,1])
    const mode = raw.spriteMode ?? 'single'
    if (!['single','multiple'].includes(mode)) throw new RangeError('Invalid sprite mode')
    if (mode === 'multiple') {
      settings.spriteMode = mode
      if (!Array.isArray(raw.regions) || !raw.regions.length || raw.regions.length > 1024) throw new RangeError('Multiple sprites require 1–1024 regions')
      const ids = new Set()
      settings.regions = raw.regions.map(region => {
        if (!region || typeof region.id !== 'string' || !region.id.trim() || ids.has(region.id) || typeof region.name !== 'string' || !region.name.trim()) throw new RangeError('Invalid sprite region identity')
        ids.add(region.id)
        return {id:region.id,name:region.name.trim(),region:normalizeSpriteRegion(region.region),pivot:normalizeSpritePivot(region.pivot ?? settings.pivot)}
      })
    }
  }
  return settings
}
export const textureImportKey = asset => JSON.stringify(normalizeTextureImport(asset?.textureImport))

// Los mapas de datos conservan su interpretación lineal aunque la imagen también se use como color.
export function textureSampling(asset, { srgb = true, wrap = 'repeat', anisotropy = 8, filter = 'trilinear', mipmaps = true } = {}) {
  const s = normalizeTextureImport(asset?.textureImport)
  const useMipmaps = s.mipmaps === 'auto' ? mipmaps : s.mipmaps === 'enabled'
  return { srgb: srgb && s.colorSpace !== 'linear', wrap: s.wrap === 'auto' ? wrap : s.wrap,
    filter: s.filter === 'auto' ? filter : s.filter, mipmaps: useMipmaps, anisotropy: s.anisotropy || anisotropy }
}
export function applyTextureSampling(texture, THREE, asset, options) {
  const s = textureSampling(asset, options)
  texture.colorSpace = s.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.wrapS = texture.wrapT = {repeat: THREE.RepeatWrapping, clamp: THREE.ClampToEdgeWrapping, mirror: THREE.MirroredRepeatWrapping}[s.wrap]
  texture.generateMipmaps = s.mipmaps
  texture.magFilter = s.filter === 'point' ? THREE.NearestFilter : THREE.LinearFilter
  texture.minFilter = s.mipmaps ? ({point: THREE.NearestMipmapNearestFilter, bilinear: THREE.LinearMipmapNearestFilter, trilinear: THREE.LinearMipmapLinearFilter}[s.filter]) : s.filter === 'point' ? THREE.NearestFilter : THREE.LinearFilter
  texture.anisotropy = s.anisotropy
  texture.needsUpdate = true
  return texture
}

export function importedTextureLayout(width, height, raw = {}) {
  const settings = normalizeTextureImport(raw)
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) throw new RangeError('Invalid source dimensions')
  const [x,y,w,h] = settings.type === 'sprite' && settings.spriteMode !== 'multiple' ? settings.region : [0,0,1,1]
  const left = Math.min(width-1,Math.floor(x*width)), top = Math.min(height-1,Math.floor(y*height))
  const sourceWidth = Math.max(1,Math.min(width-left,Math.round(w*width))), sourceHeight = Math.max(1,Math.min(height-top,Math.round(h*height)))
  const ratio = settings.maxSize ? Math.min(1,settings.maxSize/Math.max(sourceWidth,sourceHeight)) : 1
  return { left, top, sourceWidth, sourceHeight, width: Math.max(1,Math.round(sourceWidth*ratio)), height: Math.max(1,Math.round(sourceHeight*ratio)) }
}
/** Región de sprite en píxeles de origen y coordenadas relativas al atlas importado. */
export function spriteImportRegion(settings, layout, id = '') {
  if (!layout || settings?.type !== 'sprite') return id ? null : undefined
  if (id && settings.spriteMode !== 'multiple') return null
  const entry = id ? settings.regions?.find(r => r.id === id) : null
  if (id && !entry) return null
  const bounds = entry ? importedTextureLayout(layout.sourceWidth,layout.sourceHeight,{type:'sprite',region:entry.region}) : {left:0,top:0,sourceWidth:layout.sourceWidth,sourceHeight:layout.sourceHeight}
  const uv = [bounds.left/layout.sourceWidth,bounds.top/layout.sourceHeight,bounds.sourceWidth/layout.sourceWidth,bounds.sourceHeight/layout.sourceHeight]
  return {uv,sourceWidth:bounds.sourceWidth,sourceHeight:bounds.sourceHeight,width:layout.width*uv[2],height:layout.height*uv[3],pivot:entry?.pivot ?? settings.pivot,pixelsPerUnit:settings.pixelsPerUnit}
}

const gray = (r,g,b) => Math.round(.2126*r+.7152*g+.0722*b)
export function transformTexturePixels(pixels, width, height, raw = {}) {
  const settings = normalizeTextureImport(raw)
  if (pixels.length !== width*height*4) throw new RangeError('Invalid source pixels')
  const output = new Uint8Array(pixels.length)
  output.set(pixels)
  const channel = ['red','green','blue','alpha'].indexOf(settings.channel)
  for (let i=0;i<output.length;i+=4) {
    const v = gray(pixels[i],pixels[i+1],pixels[i+2])
    if (settings.type === 'single-channel') {
      const c = channel < 0 ? v : pixels[i+channel]
      output[i]=output[i+1]=output[i+2]=c
    }
    if (settings.alphaSource === 'none') output[i+3]=255
    else if (settings.alphaSource === 'grayscale') output[i+3]=v
  }
  if (settings.alphaIsTransparency) {
    // Dos recorridos propagan el RGB de bordes opacos sin alterar la cobertura alfa.
    const known = new Uint8Array(width*height)
    for(let i=0;i<known.length;i++) known[i]=output[i*4+3] ? 1 : 0
    const copy = (a,b) => { if (known[a] || !known[b]) return; const j=a*4,k=b*4; output[j]=output[k];output[j+1]=output[k+1];output[j+2]=output[k+2];known[a]=1 }
    for(let i=0;i<known.length;i++) { if(i%width) copy(i,i-1); if(i>=width) copy(i,i-width) }
    for(let i=known.length-1;i>=0;i--) { if(i%width!==width-1) copy(i,i+1); if(i+width<known.length) copy(i,i+width) }
  }
  return output
}
export function prepareTextureImage(image, asset, documentOwner = globalThis.document) {
  const settings = normalizeTextureImport(asset?.textureImport)
  const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height
  const layout = importedTextureLayout(width,height,settings)
  const pixelsNeeded = settings.type === 'single-channel' || settings.alphaSource !== 'input' || settings.alphaIsTransparency
  if (pixelsNeeded && layout.width*layout.height > 4096*4096) throw new RangeError('Pixel processing exceeds 16M pixels; set Max Size to 4096 or less')
  const resized = layout.left || layout.top || layout.width !== width || layout.height !== height || layout.sourceWidth !== width || layout.sourceHeight !== height
  if (!pixelsNeeded && !resized) return { image, layout, pixels:null }
  const canvas = documentOwner.createElement('canvas'); canvas.width=layout.width; canvas.height=layout.height
  const context = canvas.getContext('2d', pixelsNeeded ? { willReadFrequently:true } : undefined)
  if (!context) throw new Error('Canvas 2D is unavailable for texture import')
  context.imageSmoothingEnabled = settings.filter !== 'point'
  context.drawImage(image,layout.left,layout.top,layout.sourceWidth,layout.sourceHeight,0,0,layout.width,layout.height)
  if (!pixelsNeeded) return { image:canvas, layout, pixels:null }
  const pixels = transformTexturePixels(context.getImageData(0,0,layout.width,layout.height).data,layout.width,layout.height,settings)
  canvas.width=canvas.height=0
  return { image:null,layout,pixels }
}
export function importedTextureCanvas(prepared, documentOwner = globalThis.document) {
  if (!prepared.pixels) return prepared.image
  const canvas = documentOwner.createElement('canvas'); canvas.width=prepared.layout.width; canvas.height=prepared.layout.height
  const context = canvas.getContext('2d')
  const pixels = context.createImageData(canvas.width,canvas.height); pixels.data.set(prepared.pixels); context.putImageData(pixels,0,0)
  return canvas
}
export function createImportedTexture(image, THREE, asset, options = {}) {
  const prepared = prepareTextureImage(image,asset)
  const texture = prepared.pixels ? new THREE.DataTexture(prepared.pixels,prepared.layout.width,prepared.layout.height,THREE.RGBAFormat,THREE.UnsignedByteType) : new THREE.Texture(prepared.image)
  texture.flipY = options.flipY ?? true
  texture.format = THREE.RGBAFormat
  texture.type = THREE.UnsignedByteType
  texture.userData.textureImport = normalizeTextureImport(asset?.textureImport)
  texture.userData.importLayout = prepared.layout
  return applyTextureSampling(texture, THREE, asset, options)
}

export function requiresTexturePreparation(asset) {
  const s = normalizeTextureImport(asset?.textureImport)
  return !!(s.maxSize || s.type === 'sprite' || s.type === 'single-channel' || s.alphaSource !== 'input' || s.alphaIsTransparency)
}
