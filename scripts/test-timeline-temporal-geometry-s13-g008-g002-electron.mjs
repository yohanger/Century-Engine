import test from 'node:test'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'

test('S13-G008-G002 · geometría temporal real: margen, duración, zoom, scroll y cabezal', async t => {
  const result=await verifyWebGL({signal:t.signal,port:44596, fixture:'scripts/fixtures/editor/timeline-temporal-geometry-s13-g008-g002.html',
    id:'lf-timeline-temporal-geometry-s13-g008-g002-result',minChecks:43})
  console.log('LF_S13_G008_G002_ELECTRON',JSON.stringify({checks:result.checks.length,source:'TimelinePanel real + Vite/Electron'}))
})
