// @author: ArielByx
// Fecha: 01/12/2026
// Descripcion del archivo: Ejecuta grupos de comprobaciones con preparación, aislamiento y liberación explícitos.
const describe = error => String(error?.stack || error)
const errorStatus = error => ['ENVIRONMENT', 'CANCELLED', 'BLOCKED', 'SKIP', 'TIMEOUT'].includes(error?.status) ? error.status : 'FAIL'

export async function runFixtureGroup({ label, expected, setup, exercise, cleanup, report, blocked }) {
  let cursor = 0, failed = false, unsafe = false, prepared = false, state
  const record = (name, status, details) => report({ name, status, pass: status === 'PASS', ...(details === undefined ? {} : { details }) })
  const skipRemaining = reason => {
    while (cursor < expected.length) record(expected[cursor++], 'BLOCKED', { reason })
  }
  if (blocked) { skipRemaining(blocked); return { failed: true, unsafe: false } }
  const check = (name, passed, details) => {
    if (expected[cursor] !== name) throw new Error(`Comprobación fuera del plan ${label}: ${name}; esperada ${expected[cursor] ?? 'ninguna'}`)
    cursor++
    record(name, passed ? 'PASS' : 'FAIL', details)
    if (!passed) { failed = true; throw new Error(name) }
  }
  try {
    state = await setup()
    prepared = true
    await exercise(state, check)
    if (cursor !== expected.length) throw new Error(`Comprobaciones pendientes en ${label}`)
  } catch (error) {
    if (!failed) {
      if (prepared && cursor < expected.length) record(expected[cursor++], errorStatus(error), { error: describe(error) })
      else record(`${label}: ${prepared ? 'ejecución' : 'preparación'}`, errorStatus(error), { error: describe(error) })
    }
    failed = true
    skipRemaining(describe(error))
  } finally {
    try { await cleanup(state) }
    catch (error) {
      unsafe = failed = true
      record(`${label}: liberación`, errorStatus(error), { error: describe(error) })
    }
  }
  return { failed, unsafe }
}

export function fixtureCheckStatus(check) {
  const passed = (check.pass ?? check.passed) === true
  const status = check.status
  if (['PASS', 'FAIL', 'BLOCKED', 'ENVIRONMENT', 'SKIP', 'CANCELLED', 'TIMEOUT'].includes(status))
    return (status === 'PASS') === passed ? status : 'FAIL'
  return status == null && passed ? 'PASS' : 'FAIL'
}
export function summarizeFixtureChecks(checks) {
  const counts = { passed: 0, failed: 0, blocked: 0, environment: 0, skipped: 0, cancelled: 0, timeout: 0 }
  const keys = { PASS:'passed', FAIL:'failed', BLOCKED:'blocked', ENVIRONMENT:'environment', SKIP:'skipped', CANCELLED:'cancelled', TIMEOUT:'timeout' }
  for (const check of checks) counts[keys[fixtureCheckStatus(check)]]++
  return counts
}
