// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Ejecuta perfiles de QA secuenciales con dependencias y evidencias aisladas.
import { spawn } from 'node:child_process'
import { randomUUID, createHash } from 'node:crypto'
import { mkdirSync, openSync, closeSync, writeSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'
import { qaSourceInventory, qaSourceDifferences } from './editor-build-fingerprint.mjs'
import { fixtureCheckStatus, summarizeFixtureChecks } from './qa-fixture-groups.mjs'
export { summarizeFixtureChecks } from './qa-fixture-groups.mjs'

export function resolveProfile(profile,catalog,only=[]) {
  const byId=new Map(),seen=new Set(),visiting=new Set(),ordered=[]
  for(const task of profile.tasks) {
    if(!/^[a-z0-9-]+$/.test(task.id)||byId.has(task.id)) throw Error(`Identidad de QA inválida: ${task.id}`)
    byId.set(task.id,task)
  }
  function filesFor(name,ancestors=new Set()) {
    if(ancestors.has(name)||!Object.hasOwn(catalog,name)) throw Error(`Grupo QA inválido o circular: ${name}`)
    const group=catalog[name],next=new Set([...ancestors,name]);return (group.steps??[group]).flatMap(step=>step.group?filesFor(step.group,next):step.files??[])
  }
  function visit(id) {
    if(seen.has(id))return
    const task=byId.get(id)
    if(!task||visiting.has(id))throw Error(`Dependencia QA inválida o circular: ${id}`)
    visiting.add(id)
    for(const dep of task.requires??[])visit(dep)
    visiting.delete(id);seen.add(id)
    const files=task.group?[...new Set(filesFor(task.group))]:[]
    if(task.group&&(!files.length||files.some(f=>!/^scripts\/test-[\w-]+\.mjs$/.test(f))))throw Error(`Archivos de QA inválidos: ${task.id}`)
    if(!task.group&&!['host-build','radiance-build'].includes(task.action))throw Error(`Acción QA inválida: ${task.id}`)
    ordered.push({...task,files})
  }
  for(const id of only.length?only:byId.keys())visit(id)
  return ordered
}
const emptyCounts=()=>({passed:0,failed:0,skipped:0,cancelled:0,todo:0,blocked:0})
export function caseResult(report,exit,fixtures=[]) {
  const cleanupUnconfirmed=fixtures.some(f=>f.cleanupError||f.server?.closed===false)
  if(cleanupUnconfirmed)return {status:'ENVIRONMENT',counts:{...emptyCounts(),...report?.counts},cleanupUnconfirmed,reason:'Limpieza de QA no confirmada',fixtures}
  if(exit.error)return {status:'ENVIRONMENT',reason:exit.error.message,counts:emptyCounts()}
  if(exit.signal==='SIGINT'||[130,3221225786,-1073741510].includes(exit.code))return {status:'CANCELLED',reason:'Proceso interrumpido',counts:emptyCounts()}
  if(!report?.counts||!Array.isArray(report.cases))return {status:/\b(?:ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND)\b/.test(exit.stderr??'')||exit.code===0?'ENVIRONMENT':'FAIL',reason:'Sin resultado terminal de node:test; consultar salida original',counts:emptyCounts()}
  const counts={...emptyCounts(),...report.counts};counts.blocked=report.cases.filter(c=>c.status==='BLOCKED').length
  const failing=report.cases.filter(c=>c.status!=='PASS')
  const status=failing.some(c=>c.status==='FAIL')?'FAIL':failing.some(c=>c.status==='TIMEOUT')?'TIMEOUT':failing.some(c=>c.status==='ENVIRONMENT')?'ENVIRONMENT':failing.some(c=>c.status==='CANCELLED')?'CANCELLED':failing.length||counts.skipped||counts.todo?'BLOCKED':!report.success||exit.code!==0||counts.failed||counts.cancelled||!counts.passed?'FAIL':'PASS'
  return {status:status==='PASS'&&fixtures.some(f=>f.status!=='PASS'||f.ok!==true)?'FAIL':status,counts,cleanupUnconfirmed,reason:null,fixtures}
}
export async function executePlan(plan,runTask,{signal,onStart=()=>{},onFinish=()=>{}}={}) {
  const results=[],byId=new Map();let unsafe=false
  for(let index=0;index<plan.length;index++) {
    const task=plan[index];onStart(task,index,plan.length)
    const started=performance.now();let result
    const failed=(task.requires??[]).filter(id=>byId.get(id)?.status!=='PASS')
    if(signal?.aborted)result={status:'CANCELLED',reason:'Cancelación solicitada',counts:emptyCounts()}
    else if(unsafe)result={status:'BLOCKED',reason:'Limpieza previa no confirmada; no es seguro iniciar otro proceso',counts:emptyCounts()}
    else if(failed.length)result={status:'BLOCKED',reason:`Prerrequisitos: ${failed.join(', ')}`,counts:emptyCounts()}
    else try{result=await runTask(task)}catch(error){result={status:'ENVIRONMENT',reason:String(error.stack??error),counts:emptyCounts(),cleanupUnconfirmed:true}}
    if(signal?.aborted&&result.status==='PASS')result={...result,status:'CANCELLED',reason:'Cancelación solicitada'}
    unsafe ||= !!result.cleanupUnconfirmed
    result={...result,id:task.id,objective:task.objective,backend:task.backend??null,durationMs:Math.round(performance.now()-started)}
    results.push(result);byId.set(task.id,result);onFinish(result)
  }
  return results
}
function readJson(filename){return existsSync(filename)?JSON.parse(readFileSync(filename,'utf8')):null}
function launch(executable,args,{cwd,env,signal,emit,group=false}) {
  return new Promise(resolve=>{
    const childEnv={...env};delete childEnv.NODE_TEST_CONTEXT
    const child=spawn(executable,args,{cwd,env:childEnv,stdio:['ignore','pipe','pipe'],detached:process.platform!=='win32'});let error=null,stderr=''
    const interrupt=()=>{if(process.platform!=='win32'){if(group&&child.pid){try{process.kill(-child.pid,'SIGINT')}catch(cause){if(cause.code!=='ESRCH')emit(`[QA] Cancelación: ${cause.message}\n`,true)}}else child.kill('SIGINT')}}
    signal.addEventListener('abort',interrupt,{once:true});if(signal.aborted)interrupt()
    for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{if(stream===child.stderr)stderr=(stderr+chunk.toString()).slice(-24000);emit(chunk,stream===child.stderr)})
    child.once('error',cause=>{error=cause})
    const started=performance.now(),heartbeat=setInterval(()=>emit(`[QA] Proceso activo: ${Math.round((performance.now()-started)/1000)} s transcurridos\n`),10000);heartbeat.unref()
    child.once('close',(code,exitSignal)=>{clearInterval(heartbeat);signal.removeEventListener('abort',interrupt);resolve({code,signal:exitSignal,error,stderr})})
  })
}
export async function runProfile({root,profile,catalog,args}) {
  const only=[];let list=false
  for(let i=0;i<args.length;i++) {
    if(args[i]==='--list')list=true
    else if(args[i]==='--only'&&args[i+1])only.push(args[++i])
    else throw Error(`Argumento inválido: ${args[i]}`)
  }
  const plan=resolveProfile(profile,catalog,only)
  if(list){for(const task of plan)console.log(`${task.id} — ${task.objective}${task.backend?` / ${task.backend}`:''}`);return 0}
  for(const task of plan)for(const file of task.files)if(!existsSync(path.join(root,file)))throw Error(`Suite no disponible: ${file}`)
  const directory=path.join(root,'test-results','consolidated-qa',`${new Date().toISOString().replace(/[:.]/g,'-')}-${randomUUID().slice(0,8)}`)
  mkdirSync(directory,{recursive:true});const full=openSync(path.join(directory,'run.log'),'w'),controller=new AbortController()
  let local=null
  const emit=(data,stderr=false)=>{const buffer=Buffer.isBuffer(data)?data:Buffer.from(String(data));writeSync(full,buffer);if(local!==null)writeSync(local,buffer);(stderr?process.stderr:process.stdout).write(buffer)}
  const interrupt=()=>{controller.abort();emit('\n[QA] Cancelación solicitada; esperando cierre del proceso activo\n')}
  process.once('SIGINT',interrupt)
  const inventory=qaSourceInventory(root)
  const sourceSha256=createHash('sha256').update(JSON.stringify([...inventory])).digest('hex')
  const report={node:process.version,platform:process.platform,sourceSha256,sourceFiles:inventory.size,profile:profile.name,startedAt:new Date().toISOString(),selection:only,results:[],coverageGaps:only.length?[]:profile.coverageGaps??[]}
  const publish=()=>writeFileSync(path.join(directory,'summary.json'),JSON.stringify(report,null,2))
  const runTask=async task=>{
    if(task.action) {
      const cwd=task.action==='radiance-build'?path.join(root,'modules/century-radiance'):root
      const cli=process.env.npm_execpath
      if(!cli||!existsSync(cli))return {status:'ENVIRONMENT',reason:'Invocar mediante npm run test:suite',counts:emptyCounts()}
      const tool=task.action==='host-build'?'vite':'typescript'
      if(!existsSync(path.join(cwd,'node_modules',tool))&&!existsSync(path.join(root,'node_modules',tool)))return {status:'ENVIRONMENT',reason:`Falta ${tool}; instalar dependencias fijadas por lockfile`,counts:emptyCounts()}
      const exit=await launch(process.execPath,[cli,'run','build'],{cwd,env:process.env,signal:controller.signal,emit,group:true})
      return {status:controller.signal.aborted?'CANCELLED':exit.error?'ENVIRONMENT':exit.code===0?'PASS':'FAIL',reason:exit.error?.message??(exit.code!==0?`Salida ${exit.code??exit.signal}`:null),counts:emptyCounts()}
    }
    const children=[];let unsafe=false
    for(const [index,file] of task.files.entries()) {
      if(controller.signal.aborted||unsafe){children.push({file,status:controller.signal.aborted?'CANCELLED':'BLOCKED',counts:emptyCounts()});continue}
      const childDir=path.join(directory,task.id,`${index+1}-${path.basename(file,'.mjs')}`);mkdirSync(childDir,{recursive:true})
      const caseReport=path.join(childDir,'cases.json'),fixtureDir=path.join(childDir,'fixtures');mkdirSync(fixtureDir)
      emit(`\n----- [INICIO ARCHIVO] ${file} -----\n`)
      const env={...process.env,LF_QA_CONSOLIDATED:'1',LF_QA_CASE_REPORT:caseReport,LF_QA_REPORT_DIR:fixtureDir,LF_RADIANCE_HOST_GPU:task.backend??'auto'}
      const exit=await launch(process.execPath,[`--test-reporter=${pathToFileURL(path.join(root,'scripts','qa-case-reporter.mjs')).href}`,file],{cwd:root,env,signal:controller.signal,emit})
      const fixtures=readdirSync(fixtureDir).filter(f=>f.endsWith('.json')).map(f=>({...readJson(path.join(fixtureDir,f)),file:f}))
      const finalFixtures=fixtures.filter(f=>f.phases||!fixtures.some(other=>other.phases&&f.file.startsWith(other.file.replace(/\.json$/,'-'))))
      const result=caseResult(readJson(caseReport),exit,finalFixtures)
      if(file.endsWith('-electron.mjs')&&(exit.signal||controller.signal.aborted)&&!finalFixtures.some(f=>f.phases))result.cleanupUnconfirmed=true
      const checks=finalFixtures.flatMap(f=>f.phases?Object.values(f.phases).flatMap(phase=>phase.data?.checks??[]):f.data?.checks??[])
      for(const check of checks)emit(`[RESULTADO FIXTURE] ${fixtureCheckStatus(check)} — ${check.name??check.label??'Comprobación'}\n`)
      result.fixtureChecks=summarizeFixtureChecks(checks)
      unsafe ||= !!result.cleanupUnconfirmed
      children.push({file,...result,fixtureReports:fixtures.map(f=>path.relative(directory,path.join(fixtureDir,f.file))),fixtures:undefined})
      emit(`----- [FIN ARCHIVO] ${file} — ${result.status} -----\n`)
    }
    const counts=emptyCounts();for(const child of children)for(const key of Object.keys(counts))counts[key]+=child.counts?.[key]??0
    const status=['FAIL','TIMEOUT','ENVIRONMENT','CANCELLED','BLOCKED'].find(s=>children.some(c=>c.status===s))??'PASS'
    return {status,counts,children,fixtureChecks:Object.fromEntries(Object.keys(summarizeFixtureChecks([])).map(key=>[key,children.reduce((n,c)=>n+(c.fixtureChecks?.[key]??0),0)])),cleanupUnconfirmed:unsafe}
  }
  try {
    emit(`[QA] Perfil ${profile.name}\n[QA] Evidencias: ${directory}\n`)
    report.results=await executePlan(plan,runTask,{signal:controller.signal,onStart(task,index,total){
      const folder=path.join(directory,task.id);mkdirSync(folder,{recursive:true});local=openSync(path.join(folder,'suite.log'),'w')
      emit(`\n${'='.repeat(72)}\n[INICIO SUITE ${index+1}/${total}] ${task.id}\nObjetivo: ${task.objective} | Backend: ${task.backend??'no específico'}\n${'='.repeat(72)}\n`)
    },onFinish(result){
      const c=result.counts;emit(`\n[FIN SUITE] ${result.id} — ${result.status}\nPASS ${c.passed} | FAIL ${c.failed} | SKIP ${c.skipped} | TODO ${c.todo} | BLOCKED ${c.blocked} | CANCELLED ${c.cancelled} | ${result.durationMs} ms\n${result.fixtureChecks?`Fixture: PASS ${result.fixtureChecks.passed} | FAIL ${result.fixtureChecks.failed} | BLOCKED ${result.fixtureChecks.blocked} | ENVIRONMENT ${result.fixtureChecks.environment} | SKIP ${result.fixtureChecks.skipped} | CANCELLED ${result.fixtureChecks.cancelled} | TIMEOUT ${result.fixtureChecks.timeout}\n`:''}${result.reason?`${result.reason}\n`:''}${'='.repeat(72)}\n`)
      closeSync(local);local=null;report.results.push(result);publish()
    }})
    report.finishedAt=new Date().toISOString()
    report.status=controller.signal.aborted?'CANCELLED':['FAIL','TIMEOUT','ENVIRONMENT','CANCELLED','BLOCKED'].find(s=>report.results.some(r=>r.status===s))??(report.coverageGaps.length?'BLOCKED':'PASS')
    report.sourceDifferences=qaSourceDifferences(inventory,qaSourceInventory(root))
    if(report.sourceDifferences.length){report.status='ENVIRONMENT';emit('[QA] Fuentes modificadas durante el perfil; resultados no consolidables\n')}
    emit('\n================ RESUMEN CONSOLIDADO ================\n')
    for(const r of report.results)emit(`${r.status.padEnd(12)} ${r.id}${r.status!=='PASS'?` — test-results/consolidated-qa/${path.basename(directory)}/${r.id}/suite.log`:''}\n`)
    for(const gap of report.coverageGaps)emit(`BLOCKED (cobertura contractual): ${gap}\n`)
    emit(`\nResultado: ${report.status}${only.length?' (selección, no cierre integral)':''}\nInforme: ${path.join(directory,'summary.json')}\n`);publish()
    return report.status==='PASS'?0:report.status==='CANCELLED'?130:1
  } finally {process.removeListener('SIGINT',interrupt);if(local!==null)closeSync(local);closeSync(full)}
}
