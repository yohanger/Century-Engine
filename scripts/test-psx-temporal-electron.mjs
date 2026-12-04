import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('PSX temporal: material real, cámara inmóvil y comparación de fotogramas', async t =>{
 const r=await verifyWebGL({signal:t.signal,port:44347,fixture:'scripts/fixtures/render/psx-temporal.html',id:'psx-result',minChecks:54})
 console.log('PSX_TEMPORAL_METRICS',JSON.stringify(r.metrics))
})
