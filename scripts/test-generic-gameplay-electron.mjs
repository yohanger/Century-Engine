// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Ejecuta Gameplay de nodos con Electron, WebGL y Jolt mediante un paquete de proyecto real.
import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Play y Runtime de un paquete sin personaje, con entrada, física, cámara y recuperación de partidas', async context => {
  const mode = process.env.LF_RADIANCE_HOST_GPU || 'auto'
  assert.ok(['auto','swiftshader','intel'].includes(mode))
  const electronArgs = mode === 'swiftshader' ? ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] : mode === 'intel' && process.platform === 'win32' ? ['--use-gl=angle','--use-angle=d3d11'] : []
  await verifyWebGL({
    electronArgs,
    port: 44463,
    fixture: 'scripts/fixtures/editor/generic-gameplay.html',
    id: 'generic-gameplay-result',
    minChecks: 64,
    stableFixture: true,
    focusWindow: true,
    signal: context.signal,
  })
})
