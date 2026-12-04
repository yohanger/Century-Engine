import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('LOD, GLSL activo, lotes mixtos y profundidad del cielo en WebGL real', async t =>{
 const result=await verifyWebGL({signal:t.signal,port:44672,fixture:'scripts/fixtures/render/diagnostics-reduction-regression.html',id:'diagnostics-reduction-result',minChecks:12})
 console.log(JSON.stringify(result.checks))
})
