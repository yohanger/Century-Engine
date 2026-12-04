import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Estado editorial real: guardado y reapertura en procesos Electron separados', async t => {
  await verifyWebGL({signal:t.signal,port:44348,fixture:'scripts/fixtures/editor/editor-workspace-session.html',id:'workspace-result',reopen:true,minChecks:9})
})
