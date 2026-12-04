import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Solicitud pendiente, cursor convencional y nueva captura nativa', async t =>{
  await verifyWebGL({signal:t.signal,port:44345,fixture:'scripts/fixtures/editor/integral-pointer-recovery.html',id:'result',minChecks:11,focusWindow:true})
})
