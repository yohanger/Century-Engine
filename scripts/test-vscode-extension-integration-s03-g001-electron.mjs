import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Electron S03 · apertura, instalación informada, cancelación y reintento (puente simulado)', async t => {
  await verifyWebGL({signal:t.signal, port: 44459, fixture: 'scripts/fixtures/editor/vscode-extension-integration-s03-g001.html', id: 'vscode-extension-result', minChecks: 12 })
})
