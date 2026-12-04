// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Ejecuta las comprobaciones de gestos del grafo real mediante Electron.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Shader Graph component gestures', async t=>{
  await verifyWebGL({port:44324,fixture:'scripts/fixtures/editor/shader-graph-gestures.html',id:'shader-gestures-result',minChecks:16,focusWindow:true,signal:t.signal})
})
