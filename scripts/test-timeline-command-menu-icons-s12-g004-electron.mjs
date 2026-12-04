import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('S12-G004 · Electron embebido: creación de pistas e iconos Bootstrap sin accesos de Naturaleza', async t => {
  await verifyWebGL({signal:t.signal, port:44550,
    fixture:'scripts/fixtures/editor/timeline-command-menu-icons-s12-g004.html',
    id:'timeline-command-menu-icons-s12-g004-result', minChecks:20 })
})
