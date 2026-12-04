import test from 'node:test'
import { verifyWebGL } from './qa-electron-webgl-runner.mjs'

test('lago visible en Edit, Play y Stop con región de terreno inicialmente vacía', async t =>{
  const result=await verifyWebGL({signal:t.signal,port:44423,fixture:'scripts/fixtures/water/empty-domain-play.html',id:'water-empty-domain-result',minChecks:17})
  console.log(JSON.stringify({images:result.images,warnings:result.warnings}))
})
