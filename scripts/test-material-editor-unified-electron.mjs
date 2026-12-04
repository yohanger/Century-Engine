// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Ejecuta la prueba de edición contextual del Inspector de materiales en Electron.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Unified material inspector and shader selection', async t=>{
  await verifyWebGL({port:44322,fixture:'scripts/fixtures/editor/material-editor-unified.html',id:'material-unified-result',minChecks:30,focusWindow:true,signal:t.signal})
})
