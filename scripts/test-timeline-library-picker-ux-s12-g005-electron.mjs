import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('S12-G005 · Electron embebido: selector compacto, búsqueda, foco y navegación real', async t => {
  await verifyWebGL({signal:t.signal, port:44551,
    fixture:'scripts/fixtures/editor/timeline-library-picker-ux-s12-g005.html',
    id:'timeline-library-picker-ux-s12-g005-result',minChecks:32 })
})
