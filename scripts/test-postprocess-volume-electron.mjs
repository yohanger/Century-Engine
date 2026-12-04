// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verificación gráfica de transición espacial de perfiles de postproceso.
import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('PostProcessVolume: contribución y transición en mundos productivos',async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 const result=await verifyWebGL({port:44384,fixture:'scripts/fixtures/editor/postprocess-volume.html',id:'postprocess-volume-result',minChecks:42,stableFixture:true,electronArgs:mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
 if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
})
