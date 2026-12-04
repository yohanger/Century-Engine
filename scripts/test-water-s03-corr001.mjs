// Consultas de superficies y composición de agua sin WebGL.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (p) => readFileSync(new URL(`../engine/runtime/${p}`, import.meta.url), 'utf8')
const waterScene = read('scene/water.js')
const wetSrc = read('render/wetlib.js')

test('C02/C04: la escena reutiliza nodos físicos y Terrain, sin raycast de la malla del agua', () => {
  assert.match(waterScene, /\['primitive', 'mesh', 'road', 'text'\]/)
  assert.match(waterScene, /ray\.intersectObjects\(this\._rainMeshes, false\)/)
})
test('C05: en modo WaterWorld se suprimen los charcos proceduralmente inventados en toda la escena', () => {
  assert.match(wetSrc, /uPhysicalCount == 0/)
  assert.match(wetSrc, /rtPud = rtPuddle\(vTxz\)/)
})
