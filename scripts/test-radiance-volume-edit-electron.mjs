// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verifica la sesión productiva de edición rectangular y sus consumidores ópticos.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Edición modal, historial y parámetros espaciales de volúmenes ópticos',async t=>{
 await verifyWebGL({port:44382,fixture:'scripts/fixtures/editor/radiance-volume-edit.html',id:'radiance-volume-edit-result',minChecks:21,stableFixture:true,electronArgs:process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
})
test('Selección y movimiento mediante puntero y teclado nativos en los tres volúmenes',async t=>{
 await verifyWebGL({port:44383,fixture:'scripts/fixtures/editor/radiance-volume-pointer.html',id:'radiance-volume-pointer-result',minChecks:30,stableFixture:true,electronArgs:process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
})
