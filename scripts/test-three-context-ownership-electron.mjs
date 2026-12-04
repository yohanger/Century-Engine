// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Ejecuta el diagnóstico de generaciones GPU de Three.js con el runner WebGL compartido.
import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Three.js libera geometrías, texturas y Render Targets sin operar sobre generaciones GPU obsoletas', async t => {
  const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
  assert.ok(['auto','swiftshader','intel'].includes(mode))
  const electronArgs=mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:mode==='intel'&&process.platform==='win32'?['--use-gl=angle','--use-angle=d3d11']:[]
  const result=await verifyWebGL({port:44380,fixture:'scripts/fixtures/editor/three-context-ownership.html',id:'three-context-ownership-result',minChecks:21,stableFixture:true,electronArgs,signal:t.signal})
  console.log('Renderizador acreditado:',result.renderer,'Three.js:',result.revision)
  if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
  if(mode==='intel')assert.match(result.renderer||'',/Intel.*UHD.*605/i)
})
