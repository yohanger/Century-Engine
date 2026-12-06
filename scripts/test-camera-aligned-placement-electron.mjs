import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Colocación lateral y destino jerárquico en el viewport real', async t =>{
 await verifyWebGL({signal:t.signal,port:44352,fixture:'scripts/fixtures/editor/camera-aligned-placement.html',id:'placement-result',minChecks:40})
})
