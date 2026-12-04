// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verifica píxeles, estado y diagnósticos del Viewport WebGL2.
import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('View Modes: fidelidad y restauración gráfica',async t=>{
 const electronArgs=process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 const result=await verifyWebGL({signal:t.signal,electronArgs,port:44539,fixture:'scripts/fixtures/render/viewmodes-material-fidelity.html',id:'viewmodes-material-result',minChecks:32,stableFixture:true})
 console.log(JSON.stringify({checks:result.checks,modes:result.modes}))
})
