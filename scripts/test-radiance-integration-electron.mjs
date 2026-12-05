import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Century draws Radiance direct lighting, Lightmaps and SH in Editor, Play and packaged Runtime', async t => {
  const mode = process.env.LF_RADIANCE_HOST_GPU || 'auto'
  assert.ok(['auto', 'swiftshader', 'intel'].includes(mode), 'LF_RADIANCE_HOST_GPU debe ser auto, swiftshader o intel')
  const electronArgs = mode === 'swiftshader' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : mode === 'intel' ? (process.platform === 'win32' ? ['--use-gl=angle', '--use-angle=d3d11'] : []) : []
  const result = await verifyWebGL({ port: 44379, fixture: 'scripts/fixtures/editor/radiance-integration.html', id: 'radiance-integration-result', minChecks: 87, stableFixture: true, electronArgs, signal: t.signal })
  console.log('Renderizador acreditado:', result.renderer)
  if (mode === 'swiftshader') assert.match(result.renderer || '', /SwiftShader/i)
  if (mode === 'intel') assert.match(result.renderer || '', /Intel.*UHD.*605/i)
})
