import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('controlador: actuadores reales de forward, LOD y AO en WebGL', async t => {
  const result = await verifyWebGL({signal:t.signal, port: 44673, fixture: 'scripts/fixtures/render/performance-controller.html',
    id: 'performance-controller-result', minChecks: 15 })
  console.log(JSON.stringify({ checks: result.checks, gpuTimer: result.gpuTimer, note: result.note }))
})
