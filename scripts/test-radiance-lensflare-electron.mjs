// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Ejecuta la regresión gráfica de continuidad del destello mediante el runner WebGL compartido.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Lens Flare mantiene continuidad espacial y preserva estrobo y oclusión',async t=>{
 await verifyWebGL({port:44384,fixture:'scripts/fixtures/editor/radiance-lensflare-edge.html',id:'lensflare-edge-result',minChecks:32,stableFixture:true,electronArgs:process.env.LF_RADIANCE_HOST_GPU==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
})
