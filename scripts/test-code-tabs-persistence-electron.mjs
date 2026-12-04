// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica documentos, sangría y persistencia individual de Code.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Code: pestañas, Tab, sangría y checkpoint independiente', async t => {
  const electronArgs = process.env.LF_RADIANCE_HOST_GPU === 'swiftshader' ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []
  await verifyWebGL({signal:t.signal, electronArgs, port:44466, fixture:'scripts/fixtures/editor/code-tabs-persistence.html', id:'code-tabs-persistence-result', minChecks:18, stableFixture:true, focusWindow:true, windowSize:{width:1100,height:800}})
})
