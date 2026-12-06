// @author: ArielByx
// Fecha: 05/12/2026
// Descripcion del archivo: Ejecuta la navegación jerárquica en el Editor Electron mediante teclado nativo.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Navegación jerárquica bidireccional con selección e Inspector productivos', async t => {
  await verifyWebGL({ signal:t.signal, port:44354, fixture:'scripts/fixtures/editor/hierarchical-navigation.html', id:'hierarchical-navigation-result', minChecks:75, focusWindow:true, stableFixture:true, windowSize:{width:1100,height:700} })
})
