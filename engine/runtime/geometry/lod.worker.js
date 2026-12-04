// La simplificación no lee ni transfiere los buffers que ya usa WebGL.
import { buildMeshClusters } from '../clusters/mesh-clusters.js'
import { buildIndexedLods } from './lod-indexed.js'

const buffersOf = ({ position, index, attrs }) =>
  [position.buffer, index.buffer, ...Object.values(attrs).map(a => a.array.buffer)]

self.onmessage = async ({ data: { input, ratio, ratios, clusters } }) => {
  try {
    if (clusters) {
      const result = await buildMeshClusters(input)
      self.postMessage(result, result.flat().flatMap(buffersOf))
    } else if (ratios) {
      const levels = await buildIndexedLods(input, ratios)
      self.postMessage(levels, levels.flatMap(buffersOf))
    } else {
      const [result] = await buildIndexedLods(input, [ratio])
      self.postMessage(result || null, result ? buffersOf(result) : [])
    }
  } catch (error) {
    console.warn('No se pudo generar el LOD de la malla', error)
    self.postMessage(null)
  }
}
