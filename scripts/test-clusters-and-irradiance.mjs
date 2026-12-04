import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import { buildMeshClusters, partitionTriangles } from '../engine/runtime/clusters/mesh-clusters.js'
import { serializeLodGeometry } from '../engine/runtime/geometry/lodgeo.js'

test('la partición conserva todos los triángulos y las páginas tienen LOD independiente', async () => {
  const geometry = new PlaneGeometry(8, 6, 40, 32)
  const data = serializeLodGeometry(geometry)
  const triangles = index => {
    const keys = []
    for (let i = 0; i < index.length; i += 3) keys.push(index.slice(i, i + 3).join('/'))
    return keys.sort()
  }
  const parts = partitionTriangles(data)
  assert.ok(parts.length > 2)
  assert.ok(parts.every(part => part.length <= 768 * 3))
  assert.deepEqual(parts.flatMap(triangles).sort(), triangles(data.index))
  const pages = await buildMeshClusters(data)
  assert.equal(pages.length, parts.length)
  assert.equal(pages.reduce((sum, [part]) => sum + part.triangles, 0), data.index.length / 3)
  for (const [index, page] of pages.entries()) {
    assert.ok(page.length > 1)
    const bounds = new Box3().setFromArray(page[0].position)
    for (const level of page) assert.ok(bounds.containsBox(new Box3().setFromArray(level.position)))
    assert.equal(page[0].triangles, parts[index].length / 3)
  }
})
