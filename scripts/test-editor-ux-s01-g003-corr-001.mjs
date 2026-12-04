// Contrato G003_CORR-001: configuración celestial sin autoridades redundantes.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { normalizeLight } from '../engine/runtime/render/lightlib.js'
import { environmentMethods } from '../engine/runtime/scene/environment.js'
import { lightMethods } from '../engine/runtime/events/play-light.js'
import { getDef, makeObject } from '../engine/runtime/nodes/index.js'

const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8')
const scene = read('apps/editor/ui/components/ScenePanel.vue')
const lightSource = read('engine/runtime/nodes/light.js')
const inspector = read('apps/editor/ui/components/Inspector.vue')

function light(id, { visible=true, type='directional' }={}) { return { id, type:'light', light:{ type }, visible } }









test('CORR-09: Lensflare funciona en los cuatro tipos y permanece opt-in', () => {
  for(const type of ['omni','spot','directional','area']) {
    assert.equal(normalizeLight({type}).flareOn,false)
    assert.equal(normalizeLight({type,flareOn:true}).flareOn,true)
  }
  assert.equal(normalizeLight({type:'invalid',flareOn:true}).flareOn,false)
})
test('CORR-10: direccional usa fuente óptica lejana y área centrada', () => {
  assert.match(lightSource,/updateFlareCamera = \(camera\) =>/)
  assert.match(lightSource,/Math\.min\(1000, camera\.far \* 0\.6\)/)
  assert.match(read('engine/runtime/scene-graph.js'), /updateFlareCamera\?\.\(this\.vp\.camera\)/)
  assert.match(lightSource,/light\.add\(effect\)/)
  assert.match(inspector,/\['omni', 'spot', 'directional', 'area'\]\.includes\(obj\.light\.type\)/)
})


test('CORR-13: reset general requiere confirmación, registra Undo y conserva baking', () => {
  assert.match(scene,/window\.confirm/);assert.match(scene,/store\.project\.environment = \{ \.\.\.def, \.\.\.\(bake \? \{ bake \} : \{\}\) \}/)
  assert.match(scene,/commit\('Restablecer entorno'\)/)
  assert.match(scene,/resetSection\('all'\)/)
})

function sceneWithSun() {
  const sun = makeObject('light', 'directional', { id: 'sun' })
  const fill = makeObject('light', 'directional', { id: 'fill' })
  sun.color = '#c6eeef'
  sun.light.energy = 1.7
  sun.light.temperature = 6200
  const env = { lightingMode: 'cycle', sunLightId: sun.id, weather: { on: true, preset: 'clear' } }
  const project = { objects: [fill, sun], environment: env }
  const nodes = new Map()
  const scene = new THREE.Scene()
  const def = getDef('light')
  for (const obj of project.objects) {
    const node = def.build(obj)
    def.update(node, obj)
    scene.add(node)
    nodes.set(obj.id, node)
  }
  const world = new World().configure(env)
  const vp = { scene, invalidateShadows() {}, requestRender() {}, setSun(sun) { this.sun = sun } }
  const graph = { ...environmentMethods, host: { project, view: { lights: true } }, nodes, world, vp }
  return { graph, world, vp, project, env, sun, fill, node: nodes.get(sun.id), fillNode: nodes.get(fill.id) }
}










