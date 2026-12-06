// @author: ArielByx
// Fecha: 06/12/2026
// Descripcion del archivo: Comprueba el menú de Jerarquía y la persistencia del Workspace en Electron.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Jerarquía real: expansión, colapso y reapertura del espacio de trabajo', async t => {
  await verifyWebGL({signal:t.signal,port:44355,fixture:'scripts/fixtures/editor/recursive-hierarchy.html',id:'recursive-hierarchy-result',reopen:true,minChecks:10,stableFixture:true,windowSize:{width:1100,height:790}})
})
