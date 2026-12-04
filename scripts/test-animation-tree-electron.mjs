// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Ejecuta la integración gráfica de AnimationTree en Electron.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('AnimationTree: Editor, GLB esquelético, Events y Runtime',async t=>{
 const electronArgs=process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 await verifyWebGL({signal:t.signal,configLoader:process.platform==='win32'?'native':undefined,electronArgs,port:44559,fixture:'scripts/fixtures/editor/animation-tree.html',id:'animation-tree-result',minChecks:75,stableFixture:true})
})
test('AnimationTree: gestos de autoría nativos en ambas vistas',async t=>{
 const electronArgs=process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 await verifyWebGL({signal:t.signal,configLoader:process.platform==='win32'?'native':undefined,electronArgs,port:44559,fixture:'scripts/fixtures/editor/animation-graph-authoring.html',id:'graph-authoring-result',minChecks:58,stableFixture:true,focusWindow:true,windowSize:{width:1280,height:800}})
})
