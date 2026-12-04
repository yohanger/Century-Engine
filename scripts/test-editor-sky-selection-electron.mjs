import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Editor mantiene el cielo y la escena estables al mover el ratón con Sol o SkyMap seleccionados', async t => {
  await verifyWebGL({ port: 44386, fixture: 'scripts/fixtures/editor/sky-selection-flare.html', id: 'sky-selection-result', minChecks: 7, signal: t.signal })
})
