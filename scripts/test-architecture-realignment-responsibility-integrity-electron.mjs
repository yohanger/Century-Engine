// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Ejecuta las comprobaciones editoriales de autoridad mediante el runner Electron existente.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('World Settings, GameManager y agua: paneles reales y persistencia del paquete', async t =>{
  await verifyWebGL({signal:t.signal,port:44419,fixture:'scripts/fixtures/editor/world-settings-responsibility-integrity.html',id:'world-settings-responsibility-result',minChecks:17})
})
