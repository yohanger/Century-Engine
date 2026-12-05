import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Mesh Filter en Inspector, Edit Mesh, historial y persistencia reales', async t => {
  await verifyWebGL({ signal: t.signal, port: 44561,
    fixture: 'scripts/fixtures/editor/mesh-filter.html', id: 'mesh-filter-result',
    minChecks: 40, stableFixture: true, windowSize: { width: 1100, height: 800 } })
})
