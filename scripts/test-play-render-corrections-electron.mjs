import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Vista de juego, luz direccional, gradación, refresco y giro lateral reales en Electron', async t => {
  const mode = process.env.LF_RADIANCE_HOST_GPU || 'auto'
  assert.ok(['auto', 'intel', 'swiftshader'].includes(mode))
  const electronArgs = mode === 'swiftshader' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : mode === 'intel' && process.platform === 'win32' ? ['--use-gl=angle', '--use-angle=d3d11'] : []
  const { grade, directSun, yaw, renderer } = await verifyWebGL({signal:t.signal, electronArgs, stableFixture: true,
    port: 44401, fixture: 'scripts/fixtures/editor/play-render-corrections.html',
    id: 'play-render-corrections-result', minChecks: 28, })
  console.log('Renderizador acreditado:', renderer)
  if (mode === 'swiftshader') assert.match(renderer || '', /SwiftShader/i)
  if (mode === 'intel') assert.match(renderer || '', /Intel.*UHD.*605/i)
  console.log(JSON.stringify({ grade, directSun, yaw }))
})
