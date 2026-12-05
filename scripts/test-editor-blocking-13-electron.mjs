import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('#13: selección, gizmo, eliminación, Undo/Redo y restauración en Editor real', async t => {
  await verifyWebGL({ signal: t.signal, port: 44563,
    fixture: 'scripts/fixtures/editor/editor-blocking-13.html', id: 'editor-blocking-13-result',
    minChecks: 25, stableFixture: true, windowSize: { width: 1000, height: 750 } })
})
