// QA real Vue/Electron para autoría multiscript, historial y compatibilidad de rendering.
import test from 'node:test'
import assert from 'node:assert/strict'
import {verifyWebGL} from './qa-electron-webgl-runner.mjs'
test('MS-UI-E01 · Inspector Vue y WebGL2 con multiscript/Undo/Redo', async t =>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 assert.ok(['auto','swiftshader','intel'].includes(mode))
 const electronArgs=mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:mode==='intel'&&process.platform==='win32'?['--use-gl=angle','--use-angle=d3d11']:[]
 const result=await verifyWebGL({electronArgs,signal:t.signal,port:44411,fixture:'scripts/fixtures/editor/node-multiscript-s01-g002.html',id:'node-multiscript-s01-g002-result',minChecks:15})
 if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
 if(mode==='intel')assert.match(result.renderer||'',/Intel.*UHD.*605/i)
 console.log('LF_MULTISCRIPT_G002_ELECTRON',JSON.stringify({checks:result.checks.length,gl:result.gl}))
})
