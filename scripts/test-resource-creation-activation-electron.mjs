// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Ejecuta la creación de recursos y la apertura explícita mediante los componentes reales de Project.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Project y comandos crean recursos sin activar sus editores', async t=>{
  await verifyWebGL({port:44469,fixture:'scripts/fixtures/editor/resource-creation-activation.html',id:'resource-creation-result',minChecks:31,focusWindow:true,signal:t.signal})
})
