// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verifica el consumidor de mallas mediante el runner gráfico de Century.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('TriangHor: horneado de mallas en Editor real',async t=>{
 const electronArgs=process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 await verifyWebGL({signal:t.signal,electronArgs,port:44538,fixture:'scripts/fixtures/editor/trianghor-consumer.html',id:'trianghor-consumer-result',minChecks:28,stableFixture:true})
})
