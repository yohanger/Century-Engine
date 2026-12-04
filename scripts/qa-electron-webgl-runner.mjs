// Runner de QA WebGL mediante el Electron ya incluido en Century.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { performance } from 'node:perf_hooks'
import { qaError, waitServer, readyPath, describeError } from './qa-http-ready.mjs'
import { qaSourceInventory, qaSourceDifferences } from './editor-build-fingerprint.mjs'
import { fixtureCheckStatus } from './qa-fixture-groups.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const marker = 'LF_WEBGL_QA_RESULT:'

function checkCancellation(signal) {
  if (signal?.aborted) throw qaError('CANCELLED', 'QA interrumpido', signal.reason)
}
const phaseNames = ['startup','prepare','execute','validate']
const stageMarker = 'LF_WEBGL_QA_STAGE:'
const progressMarker = 'LF_WEBGL_QA_PROGRESS:'
export function qaBudgets(overrides = {}) {
  const defaults = {server:null,startup:null,prepare:null,execute:null,validate:null,cleanup:10000}
  return Object.fromEntries(Object.entries(defaults).map(([name,value])=>{
    const key = `LF_QA_${name.toUpperCase()}_MS`
    const configured = Object.hasOwn(overrides,name) ? overrides[name] : process.env[key] ?? value
    if (configured === null && name !== 'cleanup') return [name,null]
    const ms = Number(configured)
    if (!Number.isSafeInteger(ms) || ms<100 || ms>2147483647) throw qaError('ENVIRONMENT', `Presupuesto inválido: ${key}=${configured}`)
    return [name,ms]
  }))
}

export function decodeElectronResult(stdout, stderr, code, signal = null) {
  const lines=stdout.split('\n').filter(v=>v.startsWith(marker))
  const diagnostics={exitCode:code, signal, stdout:stdout.split('\n').filter(v=>!v.startsWith(marker)).join('\n').slice(-6000), stderr:stderr.slice(-12000)}
  if (signal === 'SIGINT' || code === 3221225786 || code === -1073741510) throw qaError('CANCELLED', `Electron interrumpido: ${JSON.stringify(diagnostics)}`,null,{diagnostics})
  if (lines.length !== 1) throw qaError('ENVIRONMENT', `Electron no devolvió un resultado único: ${JSON.stringify(diagnostics)}`,null,{diagnostics})
  let parsed
  try { parsed = JSON.parse(lines[0].slice(marker.length)) }
  catch (error) { throw qaError('ENVIRONMENT', `Resultado Electron inválido: ${error.message}; ${JSON.stringify(diagnostics)}`, error) }
  if (typeof parsed?.ok !== 'boolean') throw qaError('ENVIRONMENT', `Resultado Electron sin estado: ${JSON.stringify(diagnostics)}`)
  const successful = !!(parsed.ok && code === 0 && !signal && parsed.data && parsed.data.pass !== false && Array.isArray(parsed.data.checks) && parsed.data.checks.length>0 && parsed.data.checks.every(check=>(check?.pass ?? check?.passed)===true && check?.pass!==false && check?.passed!==false))
  const status = successful ? 'PASS' : !parsed.ok && ['FAIL','TIMEOUT','ENVIRONMENT','CANCELLED','BLOCKED'].includes(parsed.status) ? parsed.status : code !== 0 || signal ? 'ENVIRONMENT' : 'FAIL'
  return {...parsed, ok:successful, status, diagnostics}
}

export function formatWebGLFailure(result, serverLog) {
  return JSON.stringify({status:result.status ?? null,stage:result.stage ?? null,reloads:result.reloads ?? null,stages:result.stages ?? null,progress:result.progress ?? null,result:result.data ?? result.error ?? null, error:result.error ?? null, diagnostics:result.diagnostics ?? null, vite:serverLog},null,2)
}

// El proceso se supervisa hasta close, no solo exit: las tuberías pueden contener el diagnóstico final.
export function launchQaProcess(executable,args,options) {
  const child=spawn(executable,args,options)
  const ended=new AbortController()
  let spawnError=null, closed=false, code=null, exitSignal=null
  child.once('error',error=>{spawnError=error;ended.abort(error)})
  child.once('exit',(value,signal)=>{code=value;exitSignal=signal;ended.abort(new Error(`Proceso finalizó: ${value ?? signal}`))})
  const close=new Promise(resolve=>child.once('close',(value,signal)=>{closed=true;code=value;exitSignal=signal;ended.abort(new Error('Proceso cerrado'));resolve()}))
  return {child,close,signal:ended.signal,state:()=>({closed,code,signal:exitSignal,spawnError:describeError(spawnError)})}
}
export async function stopQaProcess(proc,budgetMs,requestStop=null) {
  if (proc.state().closed) return
  let hardTimer,limitTimer
  try {
    if(requestStop)requestStop();else proc.child.kill('SIGTERM')
    await Promise.race([proc.close,new Promise((_,reject)=>{
      hardTimer=setTimeout(()=>proc.child.kill('SIGKILL'),Math.min(2000,Math.floor(budgetMs/2)))
      limitTimer=setTimeout(()=>reject(qaError('ENVIRONMENT','El proceso no confirmó cierre',null,{process:proc.state()})),budgetMs)
    })])
  } finally {clearTimeout(hardTimer);clearTimeout(limitTimer)}
}
export async function runElectron(executable,args,{profile,focusWindow,visibleWindow=false,gracefulCancel=false,signal,windowSize,stableFixture,budgets=qaBudgets(),phased=true}) {
  checkCancellation(signal)
  const proc=launchQaProcess(executable,args,{cwd:root,env:{...process.env,  LF_QA_FOCUS_WINDOW:focusWindow?'1':'0', LF_QA_VISIBLE_WINDOW:visibleWindow||focusWindow?'1':'0', LF_QA_STABLE_FIXTURE:stableFixture?'1':'0', ...(profile?{LF_QA_PROFILE:profile}:{}), ...(windowSize?{LF_QA_WINDOW_WIDTH:String(windowSize.width),LF_QA_WINDOW_HEIGHT:String(windowSize.height)}:{})},stdio:[gracefulCancel?'pipe':'ignore','pipe','pipe']})
  if(gracefulCancel)proc.child.stdin.on('error',error=>{if(!proc.state().closed)process.stderr.write(`[QA] Canal de cancelación: ${error.message}\n`)})
  let stdout='',stderr='',lineBuffer='',phase='startup',timer,interruption=null,protocolError=null,stopPromise=null,progress=null
  let notifyStop
  const stopping=new Promise(resolve=>{notifyStop=resolve})
  const stages=[{phase,atMs:0}], started=performance.now()
  console.log('[QA] Electron: startup')
  const heartbeat=setInterval(()=>console.log(`[QA] Electron: ${progress?.fixture?.stage??progress?.waiting??progress?.stage??phase}; ${Math.round((performance.now()-started)/1000)} s transcurridos`),10000)
  heartbeat.unref()
  const stop=(status,message,cause)=>{
    if (!interruption) interruption=qaError(status,message,cause)
    if(!stopPromise){
      stopPromise=stopQaProcess(proc,budgets.cleanup,gracefulCancel?()=>proc.child.stdin.end('CANCEL\n'):null).then(()=>null,error=>error)
      notifyStop()
    }
  }
  const arm=ms=>{clearTimeout(timer);if(ms!=null)timer=setTimeout(()=>stop('TIMEOUT',`Presupuesto agotado en ${phase} (${ms} ms)`),ms)}
  const abort=()=>stop('CANCELLED',`QA interrumpido en ${phase}`,signal?.reason)
  signal?.addEventListener('abort',abort,{once:true})
  arm(phased?budgets.startup:budgets.execute)
  if(signal?.aborted) abort()
  proc.child.stdout.on('data',chunk=>{
    const text=chunk.toString();stdout=(stdout+text).slice(-2e6)
    lineBuffer+=text
    let split
    while((split=lineBuffer.indexOf('\n'))>=0){
      const line=lineBuffer.slice(0,split).trimEnd();lineBuffer=lineBuffer.slice(split+1)
      if(!phased){if(line.startsWith('[QA]')||(process.env.LF_QA_CONSOLIDATED==='1'&&!line.startsWith(marker)))console.log(line);continue}
      if(line.startsWith(progressMarker)){
        try{const next=JSON.parse(line.slice(progressMarker.length));const label=next.fixture?.stage??next.waiting??next.stage;const previous=progress?.fixture?.stage??progress?.waiting??progress?.stage;progress=next;if(label&&label!==previous)console.log(`[QA] ${label}`);if(next.fixture?.check)console.log(`[QA] ${fixtureCheckStatus(next.fixture.check)} — ${next.fixture.check.name}`)}catch(cause){protocolError=qaError('ENVIRONMENT','Progreso de QA inválido',cause);stop(protocolError.status,protocolError.message,cause)}
        continue
      }
      if(!line.startsWith(stageMarker)){if(process.env.LF_QA_CONSOLIDATED==='1'&&!line.startsWith(marker))console.log(line);continue}
      const next=line.slice(stageMarker.length)
      if(next==='startup'&&phase==='startup'&&stages.length===1)continue
      if(phaseNames.indexOf(next)!==phaseNames.indexOf(phase)+1||!phaseNames.includes(next)){
        protocolError=qaError('ENVIRONMENT',`Transición de QA inválida: ${phase} → ${next}`);stop(protocolError.status,protocolError.message,protocolError);continue
      }
      phase=next;console.log(`[QA] ${phase}`);stages.push({phase,atMs:Math.round(performance.now()-started)});if(!interruption)arm(budgets[phase])
    }
    if(lineBuffer.length>2e6)lineBuffer=lineBuffer.slice(-2e6)
  })
  proc.child.stderr.on('data',chunk=>{stderr=(stderr+chunk.toString()).slice(-2e6);process.stderr.write(chunk)})
  let cleanupError=null
  try {
    // Si un hijo ignora el cierre, el presupuesto de limpieza también debe terminar la espera.
    await Promise.race([proc.close,stopping])
    if(stopPromise)cleanupError=await stopPromise
  } finally {clearTimeout(timer);clearInterval(heartbeat);signal?.removeEventListener('abort',abort)}
  const state=proc.state(), evidence={stage:phase,stages,progress,process:state,stdout:stdout.slice(-6000),stderr:stderr.slice(-12000),cleanupError:describeError(cleanupError)}
  if (interruption || protocolError || state.spawnError || cleanupError) {
    let partial=null,decodeError=null
    try {partial=decodeElectronResult(stdout,stderr,state.code,state.signal)} catch(cause){decodeError=describeError(cause)}
    throw qaError(interruption?.status ?? 'ENVIRONMENT',interruption?.message ?? 'Electron no pudo completar QA',interruption ?? cleanupError,{...evidence,partial,decodeError})
  }
  try {
    const result=decodeElectronResult(stdout,stderr,state.code,state.signal)
    if(phased&&result.ok&&phase!=='validate')throw qaError('ENVIRONMENT','Resultado exitoso sin completar las etapas')
    return {...result,stage:result.stage??phase,stages,progress}
  } catch(error){throw qaError(error.status??'ENVIRONMENT',error.message,error,evidence)}
}

export async function verifyWebGL({port,fixture,id,minChecks=6,reopen=false,focusWindow=false,visibleWindow=process.env.LF_QA_VISIBLE_WINDOW==='1',runner='qa-electron-webgl.cjs',electronArgs=[],signal,windowSize,stableFixture=false,budgetOverrides,configLoader}) {
  assert.match(id,/^[\w-]+$/)
  const cancellation=new AbortController()
  const interrupt=()=>cancellation.abort(new Error('Interrupción del usuario (SIGINT)'))
  process.once('SIGINT',interrupt)
  signal=AbortSignal.any([cancellation.signal,...(signal?[signal]:[])])
  let stage='dependencies', server, serverLog='', sourceChanged=false, sourceBaseline=null, sourceDifferences=[], profile, readiness, budgets, result, error, cleanupError
  const phases={}, started=performance.now()
  console.log(`[QA] ${id}: verificando dependencias`)
  let lastAttempt=null
  const heartbeat=setInterval(()=>{if(!['electron','write','read'].includes(stage))console.log(`[QA] ${id}: ${stage}; ${Math.round((performance.now()-started)/1000)} s transcurridos${stage==='server'&&lastAttempt?' · esperando HTTP':''}`)},10000)
  heartbeat.unref()
  const publish=async(name,report)=>{
    if(!process.env.LF_QA_REPORT_DIR)return
    await mkdir(process.env.LF_QA_REPORT_DIR,{recursive:true})
    await writeFile(join(process.env.LF_QA_REPORT_DIR,`${name}.json`),JSON.stringify(report,null,2))
  }
  try {
    checkCancellation(signal)
    budgets=qaBudgets(budgetOverrides)
    const vite=join(root,'node_modules/vite/bin/vite.js')
    if(!existsSync(vite))throw qaError('ENVIRONMENT','Falta Vite; ejecutar npm ci antes del QA')
    let electron
    try{electron=(await import('electron')).default}catch(cause){throw qaError('ENVIRONMENT','Falta Electron; ejecutar npm ci antes del QA',cause)}
    if(typeof electron!=='string'||!existsSync(electron))throw qaError('ENVIRONMENT','Electron debe proporcionar un ejecutable instalado')
    stage='server';console.log('[QA] Iniciando Vite; esperando identidad HTTP');const token=randomUUID()
    if(stableFixture)sourceBaseline=qaSourceInventory(root)
    server=launchQaProcess(process.execPath,[vite,...(configLoader?['--configLoader',configLoader]:[]),'--host','127.0.0.1','--port',String(port),'--strictPort'],{cwd:root,env:{...process.env,BROWSER:'none',LF_QA_SERVER_TOKEN:token,LF_QA_STABLE_FIXTURE:stableFixture?'1':'0'},stdio:['ignore','pipe','pipe']})
    for(const stream of [server.child.stdout,server.child.stderr])stream.on('data',data=>{serverLog=(serverLog+data.toString()).slice(-24000);if(serverLog.includes('LF_QA_SOURCE_CHANGED:'))sourceChanged=true;if(process.env.LF_QA_CONSOLIDATED==='1')(stream===server.child.stderr?process.stderr:process.stdout).write(data)})
    const base=`http://127.0.0.1:${port}`
    readiness=await waitServer({url:base+readyPath,token,processSignal:server.signal,signal,budgetMs:budgets.server,processState:server.state,onAttempt:value=>{lastAttempt=value}})
    stage='prepare';console.log('[QA] Vite disponible; preparando Electron')
    if(reopen||runner==='qa-electron-webgl.cjs')profile=mkdtempSync(join(tmpdir(),'century-workspace-'))
    const args=[...electronArgs]
    if(process.platform==='linux'&&process.getuid?.()===0)args.push('--no-sandbox')
    const run=async phase=>{
      stage=phase??'electron';const target=`${base}/${fixture}${phase?`?phase=${phase}`:''}`
      const runSignal=AbortSignal.any([server.signal,...(signal?[signal]:[])])
      let r
      try {r=await runElectron(electron,[...args,join(root,'scripts',runner),id,target],{profile,focusWindow,visibleWindow,gracefulCancel:true,signal:runSignal,windowSize,stableFixture,budgets,phased:runner==='qa-electron-webgl.cjs'})}
      catch(cause){r={ok:false,status:cause.status??'ENVIRONMENT',error:describeError(cause),...cause.evidence};if(server.signal.aborted&&!signal?.aborted)r.status='ENVIRONMENT'}
      if(r.ok&&!(r.data?.checks?.length>=minChecks))r={...r,ok:false,status:'FAIL',error:`Checks insuficientes: ${r.data?.checks?.length}/${minChecks}`}
      if(sourceBaseline)sourceDifferences=qaSourceDifferences(sourceBaseline,qaSourceInventory(root))
      if(sourceChanged||sourceDifferences.length||server.signal.aborted)r={...r,ok:false,status:'ENVIRONMENT',error:{message:'Fuentes modificadas o servidor terminado durante QA',previous:r.error??null,sourceDifferences}}
      phases[phase??'run']=r
      if(phase)await publish(`${id}-${phase}`,{...r,fixture,vite:serverLog,readiness})
      if(!r.ok)throw qaError(r.status,formatWebGLFailure(r,serverLog),null,{result:r})
      return r.data
    }
    result=reopen?{write:await run('write'),read:await run('read')}:await run(null)
    if(server.signal.aborted)throw qaError('ENVIRONMENT','Vite terminó antes de la validación final',server.signal.reason,{process:server.state()})
  } catch(cause){error=cause}
  finally {
    process.removeListener('SIGINT',interrupt)
    stage=error?stage:'cleanup';console.log('[QA] Liberando procesos y perfil temporal')
    try{if(server)await stopQaProcess(server,budgets.cleanup)}catch(cause){cleanupError=cause}
    try{if(profile)rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100})}catch(cause){cleanupError=cleanupError?new AggregateError([cleanupError,cause],'Falló liberación de QA'):cause}
    if(sourceBaseline)try{sourceDifferences=qaSourceDifferences(sourceBaseline,qaSourceInventory(root))}catch(cause){if(!error)error=qaError('ENVIRONMENT','No se pudo verificar integridad final',cause)}
    if(!error&&(sourceChanged||sourceDifferences.length))error=qaError('ENVIRONMENT','Se modificaron fuentes durante el QA',null,{sourceDifferences})
    const run=phases.run??phases.read??phases.write
    const final={...run,ok:!error&&!cleanupError,status:error?.status??(error||cleanupError?'ENVIRONMENT':'PASS'),stage:error?.evidence?.result?.stage??error?.evidence?.stage??(error?stage:cleanupError?'cleanup':'complete'),fixture,budgets,sourceDifferences,readiness:readiness??(stage==='server'?error?.evidence:null),phases,elapsedMs:Math.round(performance.now()-started),vite:serverLog,error:describeError(error),cleanupError:describeError(cleanupError),server:server?.state()}
    try{await publish(id,final)}catch(cause){if(!error&&!cleanupError)error=qaError('ENVIRONMENT','No se pudo publicar evidencia QA',cause);else console.error('No se pudo publicar evidencia QA:',cause)}finally{clearInterval(heartbeat)}
  }
  if(error){if(stage==='server'&&error.evidence)console.error('Diagnóstico HTTP:',JSON.stringify({ ...error.evidence, vite:serverLog},null,2));if(cleanupError)console.error('Fallo adicional de limpieza:',cleanupError);throw error}
  if(cleanupError)throw cleanupError
  for(const r of Object.values(phases))console.log(`Electron WebGL: ${r.data.gl||'activo'}; verificaciones: ${r.data.checks.length}`)
  return result
}
