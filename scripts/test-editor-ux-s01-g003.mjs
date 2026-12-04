// G003 · Sol/luna separados sin romper escenas antiguas y ayudas de iluminación coherentes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const lightSrc = read('engine/runtime/nodes/light.js')
const envSrc = read('engine/runtime/scene/environment.js')



test('G003-03: luz rectangular usa helper oficial, centrado y unido al emisor', () => {
  assert.match(lightSrc, /RectAreaLightHelper.*three\/addons\/helpers\/RectAreaLightHelper\.js/)
  assert.match(lightSrc, /new RectAreaLightHelper\(light,/)
  assert.match(lightSrc, /light\.add\(frame\)/)
  assert.match(lightSrc, /frame\.visible = false/)
  assert.match(lightSrc, /root\.userData\.editorGizmos\.push\(frame, aim\)/)
  assert.doesNotMatch(lightSrc, /frame\.rotation\.y = Math\.PI/)
  assert.doesNotMatch(lightSrc, /areaFrame\?\.update\(\)/)
})
test('G003-04: sin sombras o mapas adicionales para RectAreaLight ', () => {
  assert.match(lightSrc, /l\.castShadow = p\.type !== 'area' && !!p\.shadow/)
})


test('G003-12: helper oficial no invade el modo Player', () => {
  assert.match(envSrc, /node\.userData\.areaFrame\.visible = false/)
  assert.match(envSrc, /this\.isPlaying \|\| this\.player\?\.runtime/)
})

