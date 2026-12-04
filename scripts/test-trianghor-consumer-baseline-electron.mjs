// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Mide el consumidor original mediante el runner gráfico de Century.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('TriangHor: referencia de dibujo anterior a mallas',async t=>{
 const electronArgs=process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 await verifyWebGL({signal:t.signal,electronArgs,port:44537,fixture:'scripts/fixtures/editor/trianghor-consumer-baseline.html',id:'trianghor-baseline-result',minChecks:2,stableFixture:true})
})
