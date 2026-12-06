// @author: ArielByx
// Fecha: 05/12/2026
// Descripcion del archivo: Ejecuta la prueba funcional de creación jerárquica en Electron.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Transformación inicial local y colocación explícita en el Editor real', async t => {
  await verifyWebGL({signal:t.signal, port:44353, fixture:'scripts/fixtures/editor/local-child-transform.html', id:'local-child-transform-result', minChecks:27})
})
