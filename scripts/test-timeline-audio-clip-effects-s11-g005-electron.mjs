import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('G005 · Electron embebido: UI Inspector, voz FX, Preview, Player y Mixer', async t => {
  await verifyWebGL({signal:t.signal, port: 44545, fixture: 'scripts/fixtures/editor/timeline-audio-clip-effects-s11-g005.html',
    id: 'audio-clip-effects-result', minChecks: 40 })
})
