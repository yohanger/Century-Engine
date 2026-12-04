// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Verifica la apertura del proyecto y el tratamiento de recursos ópticos derivados.
import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Apertura de The Room y escenas sin iluminación precalculada', async t => {
  const electronArgs = process.env.LF_RADIANCE_HOST_GPU === 'swiftshader' ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : []
  await verifyWebGL({ electronArgs, port:44467, fixture:'scripts/fixtures/editor/project-optical-recovery.html', id:'project-optical-recovery-result', minChecks:13, stableFixture:true, signal:t.signal })
})
