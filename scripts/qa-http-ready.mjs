// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Verifica la disponibilidad HTTP y la identidad del servidor de QA sin transformar la fixture.
import { setTimeout as delay } from 'node:timers/promises'
import { performance } from 'node:perf_hooks'

export const readyPath = '/__century_qa_ready'
export const readyHeader = 'x-century-qa-session'
export function qaError(status, message, cause, evidence = {}) {
  return Object.assign(new Error(`[${status}] ${message}`, {cause}), {status, evidence})
}
export function readinessMiddleware(token) {
  return (req, res, next) => {
    if (req.url !== readyPath || req.method !== 'GET') return next()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader(readyHeader, token)
    res.end(token)
  }
}
export function describeError(error, depth=0) {
  if (!error) return null
  return {name:error.name, message:error.message ?? String(error), code:error.code, stack:error.stack,
    ...(error.cause && depth<3 ? {cause:describeError(error.cause,depth+1)} : {})}
}
export async function waitServer({url, token, processSignal, signal, budgetMs, processState, onAttempt=()=>{}}) {
  const started = performance.now(), timeout = budgetMs == null ? null : AbortSignal.timeout(budgetMs)
  const combined = AbortSignal.any([timeout,processSignal,signal].filter(Boolean))
  let count = 0, last = null
  const history=[]
  const record=value=>{history.push(value);if(history.length>16)history.shift();onAttempt(value)}
  const evidence = () => ({url, attempts:count, elapsedMs:Math.round(performance.now()-started), last, history, process:processState?.()})
  const stop = () => {
    if (signal?.aborted) throw qaError('CANCELLED','Inicialización HTTP interrumpida',signal.reason,evidence())
    if (processSignal?.aborted) throw qaError('ENVIRONMENT','Vite finalizó antes de estar disponible',processSignal.reason,evidence())
    if (timeout?.aborted) throw qaError('TIMEOUT','Vite no confirmó disponibilidad HTTP',timeout.reason,evidence())
  }
  while (true) {
    stop(); count++
    try {
      // La petición espera su respuesta o una cancelación; el límite solo existe si se configura.
      const response = await fetch(url,{signal:combined,redirect:'manual',cache:'no-store'})
      last = {status:response.status, statusText:response.statusText, identity:response.headers.get(readyHeader)}
      if (response.status !== 200 || last.identity !== token) {
        await response.body?.cancel()
        throw qaError('ENVIRONMENT','Respuesta de disponibilidad HTTP inválida o servidor ajeno',null,evidence())
      }
      const body = await response.text()
      if (body !== token) throw qaError('ENVIRONMENT','Identidad HTTP del servidor no coincide',null,evidence())
      stop(); record(last); return evidence()
    } catch (error) {
      if (error.status) {record(last);throw error}
      last = {error:describeError(error), response:last?.status ? last : null}
      record(last); stop()
      // Solo reintentar mientras todavía no existe un listener. Los errores HTTP o de identidad son definitivos.
      if (error.cause?.code !== 'ECONNREFUSED') throw qaError('ENVIRONMENT','Error de transporte HTTP de Vite',error,evidence())
      try { await delay(100,undefined,{signal:combined}) } catch { stop() }
    }
  }
}
