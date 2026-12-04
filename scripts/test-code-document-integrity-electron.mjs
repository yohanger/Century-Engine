// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica entrada nativa, identidad y estado documental de Code en Electron.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Code: teclado nativo, sincronización y continuidad documental', async t => {
  await verifyWebGL({signal:t.signal, port:44281, fixture:'scripts/fixtures/editor/code-document-integrity.html', id:'code-document-integrity-result', minChecks:24, stableFixture:true, windowSize:{width:1100,height:800}})
})
