// Harness real Vue/Vite/WebGL: usa el editor de producción, sin renderer ni RAF auxiliares.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('VFX-S03-UI · Vue real + viewport real + Undo/Redo', async t => {
  await verifyWebGL({port:43829,fixture:'scripts/fixtures/vfx/s03/ui.html',id:'vfx-s03-result',minChecks:15,focusWindow:true,windowSize:{width:1280,height:720},signal:t.signal})
})
