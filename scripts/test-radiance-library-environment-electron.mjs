// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Ejecuta las pruebas originales de entorno de Radiance.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('Independent Radiance environment and mobility framebuffer suites',async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 await verifyWebGL({port:44382,fixture:'scripts/fixtures/editor/radiance-library-environment.html',id:'radiance-library-result',minChecks:25,stableFixture:true,electronArgs:mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
})

test('Radiance material slots compose atlas, indirect and environment on native framebuffer',async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 await verifyWebGL({port:44382,fixture:'scripts/fixtures/editor/radiance-material-slots.html',id:'radiance-material-slots-result',minChecks:10,stableFixture:true,electronArgs:mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
})
