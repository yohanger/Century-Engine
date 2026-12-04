// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Identidad del contenido de texturas para archivos de reflexión.
const cache = new WeakMap()
const maxBytes = 64 * 1024 * 1024
/** Lectura de los píxeles nativos sin remuestreo ni lectura GPU. */
export function readTexturePixels(texture, budget = maxBytes) {
  const image=texture.source?.data;
  if(!image||texture.isCompressedTexture||texture.isVideoTexture||texture.isCubeTexture||texture.isRenderTargetTexture||texture.mipmaps?.length) throw Error('Formato de textura sin lectura CPU compatible')
  const {width,height}=image;
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height*4>budget) throw Error('Dimensiones de textura fuera del presupuesto')
  if(ArrayBuffer.isView(image.data)) {
    if(image.data.byteLength>budget) throw Error('Datos de textura fuera del presupuesto')
    return new Uint8Array(image.data.buffer,image.data.byteOffset,image.data.byteLength)
  }
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  try {const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)throw Error('No se pudo leer la textura');context.drawImage(image,0,0,width,height);const data=context.getImageData(0,0,width,height).data;return new Uint8Array(data.buffer,data.byteOffset,data.byteLength)}
  finally {canvas.width=canvas.height=1}
}
export async function prepareCaptureTextureIdentity(texture, signal) {
  const source = texture.source, image = source?.data
  const check = () => { if (signal?.aborted) throw Error('Identidad de textura cancelada') }
  check()
  if (!image || texture.isCompressedTexture || texture.isVideoTexture || texture.isCubeTexture || texture.isRenderTargetTexture || texture.mipmaps?.length) throw Error('Captura: formato de textura sin identidad de contenido compatible')
  const width = image.width, height = image.height
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || width * height * 4 > maxBytes) throw Error('Captura: dimensiones de textura fuera del presupuesto de identidad')
  const version = source.version, format = texture.format, type = texture.type
  let record = cache.get(source)
  if (!record || record.version !== version || record.image !== image || record.format !== format || record.type !== type) {
    const bytes=readTexturePixels(texture)
    const header = new TextEncoder().encode(JSON.stringify([width,height,format,type,bytes.byteLength])+'\n')
    const input = new Uint8Array(header.byteLength+bytes.byteLength)
    input.set(header);input.set(bytes,header.byteLength)
    const digest = await crypto.subtle.digest('SHA-256',input)
    check()
    if (source.version !== version || source.data !== image) throw Error('Captura: la textura cambió durante la lectura')
    record = {version,image,format,type,hash:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')}
    cache.set(source,record)
  }
  texture.userData.radianceContentSHA256 = record.hash
  return record.hash
}
