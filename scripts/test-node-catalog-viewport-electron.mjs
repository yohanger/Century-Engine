// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Valida catálogo y separación de Code mediante Electron.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Catálogo, creación real y modos del Viewport',async t=>{
 const electronArgs=process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 await verifyWebGL({signal:t.signal,electronArgs,port:44509,fixture:'scripts/fixtures/editor/node-catalog-viewport.html',id:'catalog-viewport-result',minChecks:18,stableFixture:true,windowSize:{width:1100,height:800}})
})
