// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Ejecuta la comprobación de propiedad de recursos del Editor mediante Electron y WebGL2.
import test from 'node:test'
import assert from 'node:assert/strict'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('PlayWorld y Renderer: montaje, mutaciones, restauración y liberación reales', async t =>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 assert.ok(['auto','intel','swiftshader'].includes(mode))
 const electronArgs=mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:mode==='intel'&&process.platform==='win32'?['--use-gl=angle','--use-angle=d3d11']:[]
 const result=await verifyWebGL({electronArgs,stableFixture:true,signal:t.signal,port:44420,fixture:'scripts/fixtures/editor/play-world-resource-integrity.html',id:'play-world-resource-result',minChecks:37})
 console.log('Renderizador acreditado:',result.renderer)
 if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
 if(mode==='intel')assert.match(result.renderer||'',/Intel.*UHD.*605/i)
})
