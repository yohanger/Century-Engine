// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Verifica control nativo del Prefab FPS colocado en autoría.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Prefab FPS autorado: cámara base, teclado, ratón, Jolt y Stop', async t => {
  const electronArgs = process.env.LF_RADIANCE_HOST_GPU === 'swiftshader' ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []
  await verifyWebGL({ electronArgs, port:44465, fixture:'scripts/fixtures/editor/fps-authored-player.html', id:'fps-authored-result', minChecks:12, stableFixture:true, focusWindow:true, signal:t.signal })
})
