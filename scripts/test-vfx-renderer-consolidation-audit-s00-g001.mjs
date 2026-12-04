// Auditoría S00: invariantes de arquitectura, sin importar Three.js ni modificar runtime.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { VfxSimulation, VFX_MAX_PARTICLES } from '../engine/runtime/vfx/simulation.js'
import { newVfxResource } from '../engine/runtime/vfx/resource.js'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const path = {
  render:'engine/runtime/vfx/render.js', node:'engine/runtime/nodes/vfx.js',
  preview:'apps/authoring/editor/vfx-preview.js',
  splash:'engine/runtime/geometry/splash.js', leaves:'engine/runtime/geometry/leaves.js',
  critter:'engine/runtime/critters/system.js', nature:'engine/runtime/scene-graph.js',
  viewport:'engine/runtime/viewport/viewport.js',
  water:'engine/runtime/geometry/waterworld.js',
  package:'engine/runtime/package/host.js',
  build:'apps/authoring/buildList.js', look:'engine/runtime/render/look.js',
  fxwater:'engine/runtime/events/play-water.js',
}
const src = Object.fromEntries(Object.entries(path).map(([k,v])=>[k,read(v)]))
const count=(s,re)=>(s.match(re)||[]).length

test('AUD-01 · VFX3D y preview usan las mismas clases de simulación/render',()=>{
  for(const s of [src.node,src.preview]){
    assert.match(s,/new VfxSimulation\(/)
    assert.match(s,/new VfxBillboardRenderer\(/)
  }
})
test('AUD-02 · proyecto mantiene identidad y definición .vfx única',()=>{
  assert.match(src.node,/obj\.props\?\.vfxId/)
  assert.match(src.node,/scene\.host\.project\.vfx\.find/)
  assert.match(read('engine/runtime/vfx/resource.js'),/normalizeVfxCollection\(/)
  assert.match(src.package,/obj\.props\?\.vfxId/)
  assert.match(src.build,/o\.props\?\.vfxId/)
})
test('AUD-03 · la capacidad VFX CPU está limitada a 1024 por instancia',()=>{
  assert.equal(VFX_MAX_PARTICLES,1024)
  assert.throws(()=>new VfxSimulation({...newVfxResource('audit'), emission:{...newVfxResource('audit').emission,capacity:7000}}),/Emisión\.capacity/)
})
test('AUD-06 · SplashFX reutiliza un Points y un pool CPU',()=>{
  assert.match(src.splash,/const MAX = 480/)
  assert.match(src.splash,/new THREE\.Points\(/)
  assert.match(src.fxwater,/new SplashFX\(/)
  assert.doesNotMatch(src.splash,/VfxBillboardRenderer/)
})
test('AUD-07 · LeafFX usa 96 árboles x 14 GPU, con búsqueda temporal',()=>{
  for(const [re,text] of [[/MAX_TREES = 96/,'árboles'],[/PER_TREE = 14/,'hojas'],[/REFRESH = 1\.5/,'intervalo']]) assert.match(src.leaves,re,text)
  assert.match(src.leaves,/new THREE\.InstancedBufferGeometry/)
  assert.match(src.nature,/new LeafFX\(/)
})
test('AUD-08 · CritterSystem mantiene máquina de estados y Points único',()=>{
  assert.match(src.critter,/new CritterCluster\(/)
  assert.match(src.critter,/MAX = 2048/)
  assert.match(src.critter,/new THREE\.Points/)
  assert.match(src.nature,/new CritterSystem\(/)
})

test('AUD-11 · AO excluye VFX; LeafFX sigue por auditar',()=>{
  assert.match(src.render,/lfExcludeFromAO\s*=\s*true/)
  assert.match(src.look,/lfExcludeFromAO/)
  assert.doesNotMatch(src.leaves,/lfExcludeFromAO/)
})
test('AUD-12 · no confundir renders de agua/ondas con el recurso de partículas',()=>{
  const ripple=read('engine/runtime/geometry/waterripple.js')
  assert.match(ripple,/RIPPLE_MAX = 16/)
  assert.match(ripple,/RIPPLE_GLSL/)
  assert.doesNotMatch(ripple,/VfxSimulation|VfxBillboardRenderer/)
})
test('AUD-13 · existen limpieza y propiedad de recursos GPU especializados',()=>{
  for(const k of ['splash','leaves','critter'])assert.match(src[k],/dispose\(\)/,k)
  assert.match(src.render,/dispose\(\)/)
})




