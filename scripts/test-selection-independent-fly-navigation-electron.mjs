import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Vuelo editorial con selección y teclado y ratón nativos', async t =>{
  await verifyWebGL({signal:t.signal,port:44342,fixture:'scripts/fixtures/editor/selection-independent-fly-navigation.html',id:'fly-result',minChecks:32})
})
