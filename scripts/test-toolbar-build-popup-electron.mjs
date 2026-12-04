// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Ejecuta las comprobaciones de Build y Snap sobre una ventana real de Electron.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Build y Snap: menús visibles, interacción nativa y redimensionamiento', async t => {
  await verifyWebGL({port:44483,fixture:'scripts/fixtures/editor/toolbar-build-popup.html',id:'toolbar-build-result',minChecks:20,focusWindow:true,stableFixture:true,signal:t.signal,windowSize:{width:1000,height:650}})
})
