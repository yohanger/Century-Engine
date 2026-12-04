// @author: ArielByx
// Fecha: 28/11/2026
// Descripcion del archivo: Verifica la independencia y normalización de los parámetros esenciales del nivel.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { LEVEL_DEFAULTS, LEVEL_PARAMS, normalizeScenePresentation, levelName, titleAlpha } from '../engine/runtime/scene/level-settings.js'
import { LEVEL_RULE_DEFAULTS, LEVEL_RULE_PARAMS, normalizeLevelRules } from '../engine/runtime/game-manager.js'
import { normalizeWaterCurrent } from '../engine/runtime/geometry/water-settings.js'

test('Level defaults preserve essential gameplay permissions', () => {
  assert.deepEqual(normalizeScenePresentation(), LEVEL_DEFAULTS)
  assert.deepEqual(normalizeLevelRules(), LEVEL_RULE_DEFAULTS)
  for (const key of ['canRun', 'canCrouch', 'canJump', 'canSwim', 'canDive']) {
    assert.equal(normalizeLevelRules({ [key]: false })[key], false)
    assert.equal(normalizeLevelRules()[key], true)
  }
})
test('Level normalization retains numeric limits and fallbacks', () => {
  const rules = normalizeLevelRules({ speedScale: 100, gravityScale: -1 })
  const value = normalizeScenePresentation({ nameDelay: '2.5', nameIn: null, namePos: 'invalid', nameHold: '' })
  assert.equal(rules.speedScale, 4)
  assert.equal(rules.gravityScale, 0.1)
  assert.equal(normalizeWaterCurrent(4), 3)
  assert.equal(value.nameDelay, 2.5)
  assert.equal(value.nameIn, LEVEL_DEFAULTS.nameIn)
  assert.equal(value.nameHold, LEVEL_DEFAULTS.nameHold)
  assert.equal(value.namePos, LEVEL_DEFAULTS.namePos)
  assert.ok(LEVEL_RULE_PARAMS.some(p => p.key === 'canCrouch'))
  assert.equal(LEVEL_PARAMS.some(p => p.key === 'canCrouch'), false)
})
test('Level data survives serialization without weather fields or input mutation', () => {
  const input = { level: { name: 'Pasillo', canRun: false, speedScale: 2 }, weather: { rain: 1 } }
  const original = structuredClone(input)
  assert.equal(normalizeScenePresentation(input.level).name, 'Pasillo')
  assert.equal(normalizeLevelRules(input.level).canRun, false)
  assert.equal(normalizeLevelRules(input.level).speedScale, 2)
  assert.deepEqual(normalizeScenePresentation(JSON.parse(JSON.stringify(input)).level), normalizeScenePresentation(input.level))
  assert.deepEqual(input, original)
  assert.equal('weather' in normalizeScenePresentation(input.level), false)
})
test('Level name and title alpha preserve presentation rules', () => {
  assert.equal(levelName({ level: { name: ' Pasillo ' } }, 'Escena'), 'Pasillo')
  assert.equal(levelName({ level: { name: ' ' } }, 'Escena'), 'Escena')
  const timing = { delay: 1, in: 2, hold: 3, out: 2 }
  assert.deepEqual([0, 2, 3, 6, 7, 8].map(t => titleAlpha(t, timing)), [0, .5, 1, 1, .5, -1])
})
test('Level settings have no imports and gameplay consumers use their independent authority', () => {
  const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
  assert.doesNotMatch(read('engine/runtime/scene/level-settings.js'), /^\s*import\s/m)
  for (const name of ['play-level', 'play', 'play-scene', 'play-nodes', 'play-host']) {
    assert.match(read(`engine/runtime/events/${name}.js`), /from ['"]\.\.\/scene\/level-settings\.js['"]/)
  }
  for (const name of ['play-water', 'play-bodies']) {
    assert.match(read(`engine/runtime/events/${name}.js`), /from ['"]\.\.\/geometry\/water-settings\.js['"]/)
    assert.doesNotMatch(read(`engine/runtime/events/${name}.js`), /normalizeLevel|lv\.waterCurrent/)
  }
})
