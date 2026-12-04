// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Ejecuta el flujo de inspección y transferencia de activos en Electron.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Project, asset Inspector and environment import', async t=>{
  await verifyWebGL({port:44323,fixture:'scripts/fixtures/editor/asset-inspector-integrity.html',id:'asset-inspector-result',minChecks:56,focusWindow:true,signal:t.signal})
})
