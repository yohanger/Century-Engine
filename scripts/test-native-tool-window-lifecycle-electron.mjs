/**
 * @author: ArielByx
 * Fecha: 30/11/2026
 * Descripcion del archivo: Ejecuta las comprobaciones de apertura, cierre, foco y transferencia de herramientas en Electron.
 */
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Ciclo de vida de herramientas con BrowserWindow e IPC productivos',async t=>{
 await verifyWebGL({port:44350,fixture:'scripts/fixtures/editor/native-tool-lifecycle.html',id:'native-tool-lifecycle-result',minChecks:44,signal:t.signal,runner:'qa-electron-native-docking.cjs'})
})
