// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Interpreta texturas de entorno LDR y convierte sus caras al contrato de cubemap lineal del motor.
export const ENVIRONMENT_MAPPINGS = ['cross-horizontal', 'cross-vertical', 'panoramic']
const imageExtensions = /\.(png|jpe?g|webp|bmp|gif)$/i
export const isEnvironmentImage = asset => asset?.kind === 'texture' && imageExtensions.test(asset.name || '')
export const MATERIAL_ENVIRONMENT_MAPPINGS = ['auto', ...ENVIRONMENT_MAPPINGS]
export function materialEnvironmentMapping(asset, mapping = 'auto') {
  return isEnvironmentImage(asset) ? (mapping === 'auto' ? textureEnvironmentMapping(asset) || 'auto' : mapping) : ''
}
export function detectEnvironmentMapping(width, height) {
  for (const mapping of ['panoramic', 'cross-horizontal', 'cross-vertical']) {
    try { environmentLayout(width, height, mapping); return mapping } catch { /* La distribución no coincide con estas dimensiones. */ }
  }
  throw Error('Image does not match a supported environment projection')
}
export const textureEnvironmentMapping = asset => asset?.kind === 'texture' && imageExtensions.test(asset.name || '') && ENVIRONMENT_MAPPINGS.includes(asset.environmentMapping) ? asset.environmentMapping : ''
const linear = value => { const v = value / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }

export function environmentLayout(width, height, mapping) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || width > 8192 || height > 8192) throw Error('Unsupported environment texture dimensions')
  if (mapping === 'panoramic' && width === height * 2) return { mapping, size: Math.min(64, height), width, height }
  const columns = mapping === 'cross-horizontal' ? 4 : mapping === 'cross-vertical' ? 3 : 0
  const rows = columns === 4 ? 3 : 4
  if (!columns || width % columns !== 0 || width / columns !== height / rows) throw Error('Image dimensions do not match the selected cubemap layout')
  const faceSize = width / columns
  return { mapping, faceSize, size: Math.min(faceSize, 64), faces: [[2,1], [0,1], [1,0], [1,2], [1,1], columns === 4 ? [3,1] : [1,3, true]] }
}

export function linearImagePixels(rgba) {
  const result = new Float32Array(rgba.length)
  for (let i = 0; i < rgba.length; i += 4) {
    result[i] = linear(rgba[i]); result[i + 1] = linear(rgba[i + 1]); result[i + 2] = linear(rgba[i + 2]); result[i + 3] = 1
  }
  return result
}

export function linearCubeFaces(faces, size) {
  if (!Number.isInteger(size) || size < 1 || size > 64 || faces.length !== 6 || faces.some(face => face.length !== size * size * 4)) throw Error('Invalid cubemap faces')
  const rgb = []
  for (const face of faces) for (let i = 0; i < face.length; i += 4) rgb.push(linear(face[i]), linear(face[i + 1]), linear(face[i + 2]))
  return { size, rgb }
}

export async function decodeImageEnvironment(bytes, mapping, api, onDecoded) {
  if (!MATERIAL_ENVIRONMENT_MAPPINGS.includes(mapping)) throw Error('Unsupported environment mapping')
  const image = await createImageBitmap(new Blob([bytes]))
  let canvas
  try {
    if (mapping === 'auto') mapping = detectEnvironmentMapping(image.width, image.height)
    const layout = environmentLayout(image.width, image.height, mapping)
    canvas = document.createElement('canvas')
    if (mapping === 'panoramic') {
      canvas.height = Math.min(image.height, 256); canvas.width = canvas.height * 2
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) throw Error('Canvas 2D is unavailable')
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
      const cube = api.equirectangularCube(canvas.width, canvas.height, linearImagePixels(pixels), true, layout.size)
      onDecoded?.(image, layout)
      return cube
    }
    canvas.width = canvas.height = layout.size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw Error('Canvas 2D is unavailable')
    const faces = layout.faces.map(([x, y, rotate]) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, layout.size, layout.size)
      if (rotate) ctx.setTransform(-1, 0, 0, -1, layout.size, layout.size)
      ctx.drawImage(image, x * layout.faceSize, y * layout.faceSize, layout.faceSize, layout.faceSize, 0, 0, layout.size, layout.size)
      return ctx.getImageData(0, 0, layout.size, layout.size).data
    })
    const cube = api.validateCube(linearCubeFaces(faces, layout.size))
    onDecoded?.(image, layout)
    return cube
  } finally { image.close(); if (canvas) canvas.width = canvas.height = 0 }
}

// Three aplica una inversión X al muestrear cubemaps de imagen, no render targets.
export function visualCubeFaces(layout) {
  return [1, 0, 2, 3, 4, 5].map(index => {
    const [x, y, rotate] = layout.faces[index]
    return { x, y, flipX: !rotate, flipY: !!rotate }
  })
}

export function createVisualEnvironmentTexture(image, layout, THREE, capabilities) {
  const canvas = (width, height) => {
    const surface = document.createElement('canvas'); surface.width = width; surface.height = height
    const context = surface.getContext('2d')
    if (!context) throw Error('Canvas 2D is unavailable')
    return { surface, context }
  }
  let texture
  if (layout.mapping === 'panoramic') {
    const height = Math.min(image.height, Math.floor(capabilities.maxTextureSize / 2), capabilities.maxCubemapSize * 2)
    if (height < 1) throw Error('Environment exceeds GPU texture capabilities')
    const { surface, context } = canvas(height * 2, height)
    context.drawImage(image, 0, 0, surface.width, surface.height)
    texture = new THREE.CanvasTexture(surface)
    texture.mapping = THREE.EquirectangularReflectionMapping
  } else {
    const size = Math.min(layout.faceSize, capabilities.maxCubemapSize)
    if (size < 1) throw Error('Environment exceeds GPU cubemap capabilities')
    const faces = visualCubeFaces(layout).map(({ x, y, flipX, flipY }) => {
      const { surface, context } = canvas(size, size)
      context.setTransform(flipX ? -1 : 1, 0, 0, flipY ? -1 : 1, flipX ? size : 0, flipY ? size : 0)
      context.drawImage(image, x * layout.faceSize, y * layout.faceSize, layout.faceSize, layout.faceSize, 0, 0, size, size)
      return surface
    })
    texture = new THREE.CubeTexture(faces)
  }
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  texture.needsUpdate = true
  return texture
}

export function environmentPreviewUrl(cube, api, projection = 'panorama', owner = document) {
  if (!['panorama', 'sphere'].includes(projection)) throw new RangeError('Invalid environment preview projection')
  const sphere = projection === 'sphere'
  const canvas = owner.createElement('canvas'); canvas.width = sphere ? 96 : 256; canvas.height = sphere ? 96 : 128
  try {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Canvas 2D is unavailable')
    const { width, height } = canvas, image = ctx.createImageData(width, height)
    // Conversión LDR exclusivamente editorial; el disco ortográfico deja un margen alrededor de la esfera.
    const display = linear => Math.round(255 * Math.pow(Math.max(0, linear) / (1 + Math.max(0, linear)), 1 / 2.2))
    const radius = width * .45
    for (let y = 0; y < height; y++) {
      const latitude = Math.PI * (0.5 - (y + 0.5) / height), cosLatitude = Math.cos(latitude)
      for (let x = 0; x < width; x++) {
        let direction, alpha = 255
        if (sphere) {
          const nx = (x + .5 - width / 2) / radius, ny = (height / 2 - y - .5) / radius
          const r = Math.hypot(nx, ny)
          alpha = Math.round(255 * Math.max(0, Math.min(1, (1 - r) * radius + .5)))
          if (!alpha) continue
          const scale = Math.max(1, r)
          direction = [nx / scale, ny / scale, Math.sqrt(Math.max(0, 1 - r * r))]
        } else {
          const longitude = 2 * Math.PI * ((x + 0.5) / width - 0.5)
          direction = [cosLatitude * Math.cos(longitude), Math.sin(latitude), cosLatitude * Math.sin(longitude)]
        }
        const rgb = api.sampleCube(cube, direction), index = (y * width + x) * 4
        for (let k = 0; k < 3; k++) image.data[index + k] = display(rgb[k])
        image.data[index + 3] = alpha
      }
    }
    ctx.putImageData(image, 0, 0)
    return canvas.toDataURL('image/png')
  } finally { canvas.width = canvas.height = 0 }
}
