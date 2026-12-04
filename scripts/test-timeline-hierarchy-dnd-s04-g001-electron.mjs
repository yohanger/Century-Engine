import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('Electron embebido · Jerarquía → Timeline, Inspector, Undo/Redo y panel estrecho', async t =>{
  await verifyWebGL({signal:t.signal,port:44463,fixture:'scripts/fixtures/editor/timeline-hierarchy-dnd-s04-g001.html',id:'timeline-result',minChecks:20})
})
