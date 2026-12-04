// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: QA de contribución óptica y archivo de reflexión entre mundos.
import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'
test('Native reflection archive and framebuffer across packaged worlds',async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 const result=await verifyWebGL({port:44381,fixture:'scripts/fixtures/editor/radiance-parity.html',id:'radiance-parity-result',minChecks:13,stableFixture:true,electronArgs:mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
 if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
})

test('Edited box reflection archive and isolated framebuffer across packaged worlds',async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 const result=await verifyWebGL({port:44381,fixture:'scripts/fixtures/editor/radiance-parity.html?capture=box',id:'radiance-box-parity-result',minChecks:14,stableFixture:true,electronArgs:mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
 if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
})

for(const capture of ['sphere','box']) test(`Forward+ ${capture} reflection across packaged worlds`,async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto'
 const result=await verifyWebGL({port:44381,fixture:`scripts/fixtures/editor/radiance-parity.html?render=forward&capture=${capture}`,id:capture==='box'?'radiance-forward-box-parity-result':'radiance-forward-parity-result',minChecks:capture==='box'?14:13,stableFixture:true,electronArgs:mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[],signal:t.signal})
 if(mode==='swiftshader')assert.match(result.renderer||'',/SwiftShader/i)
})
