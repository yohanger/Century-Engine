import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Editor real: Undo/Redo nativo, sensibilidad y preferencias responsivas', async t => {
  await verifyWebGL({signal:t.signal,port:44339,fixture:'scripts/fixtures/editor/undo-context-and-mouse-sensitivity.html',id:'undo-context-result',minChecks:82})
})
