// @author: ArielByx
// Fecha: 30/11/2026
// Descripcion del archivo: Verifica la planificación, clasificación, ejecución y reporte consolidado de QA.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync,writeFileSync,readFileSync,rmSync,readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { resolveProfile,executePlan,caseResult,summarizeFixtureChecks } from './qa-profile-runner.mjs'
import { errorStatus } from './qa-case-reporter.mjs'
const exec=promisify(execFile)
const registry=JSON.parse(readFileSync(new URL('./qa-suites.json',import.meta.url)))
const reporter=new URL('./qa-case-reporter.mjs',import.meta.url).href
const cli=fileURLToPath(new URL('./qa-suite.mjs',import.meta.url))
const tasks=[{id:'a',group:'a',objective:'A'},{id:'b',group:'b',objective:'B',requires:['a']},{id:'c',group:'c',objective:'C'}]
const catalog=Object.fromEntries(tasks.map(t=>[t.id,{files:[`scripts/test-${t.id}.mjs`]}]))
const profile={tasks}
const counts={passed:1,failed:0,skipped:0,cancelled:0,todo:0,blocked:0}
const ok={status:'PASS',counts}
test('El perfil real resuelve suites existentes, conserva orden y no reabre objetivo 01',()=>{
 const plan=resolveProfile(registry.profiles['render-stability-closure'],registry.groups)
 assert.ok(plan.length>=30);assert.equal(plan[0].id,'host-build');assert.ok(plan.every(t=>!t.id.startsWith('three-')))
 assert.ok(plan.every(t=>t.files.every(f=>readFileSync(new URL('../'+f,import.meta.url)).length>0)))
 for(const gpu of ['intel','swiftshader'])for(const id of ['world','radiance'])assert.equal(plan.find(t=>t.id===`${id}-${gpu}`).backend,gpu)
 assert.deepEqual(resolveProfile(registry.profiles['render-stability-closure'],registry.groups,['radiance-node']).map(t=>t.id),['radiance-build','radiance-node'])
})
test('La selección incorpora únicamente sus prerrequisitos y rechaza ciclos y nombres desconocidos',()=>{
 assert.deepEqual(resolveProfile(profile,catalog,['b']).map(t=>t.id),['a','b'])
 assert.throws(()=>resolveProfile(profile,catalog,['absent']),/inválida/)
 assert.throws(()=>resolveProfile({tasks:[{...tasks[0],requires:['b']},tasks[1]]},catalog),/circular/)
 assert.throws(()=>resolveProfile({tasks:[tasks[0],tasks[0]]},catalog),/Identidad/)
})
test('Los fallos bloquean dependencias pero no suites independientes',async()=>{
 const started=[],events=[]
 const result=await executePlan(resolveProfile(profile,catalog),async task=>{started.push(task.id);return task.id==='a'?{...ok,status:'FAIL'}:ok},{onStart:t=>events.push('start '+t.id),onFinish:r=>events.push('end '+r.id)})
 assert.deepEqual(started,['a','c']);assert.deepEqual(result.map(r=>r.status),['FAIL','BLOCKED','PASS']);assert.deepEqual(events,['start a','end a','start b','end b','start c','end c'])
})
test('La cancelación y una limpieza no confirmada no abren otros procesos',async()=>{
 const controller=new AbortController(),started=[]
 const plan=resolveProfile(profile,catalog)
 const cancelled=await executePlan(plan,async t=>{started.push(t.id);controller.abort();return ok},{signal:controller.signal})
 assert.deepEqual(started,['a']);assert.deepEqual(cancelled.map(r=>r.status),['CANCELLED','CANCELLED','CANCELLED'])
 const failed=await executePlan(plan,async()=>({...ok,status:'ENVIRONMENT',cleanupUnconfirmed:true}))
 assert.deepEqual(failed.map(r=>r.status),['ENVIRONMENT','BLOCKED','BLOCKED'])
})
test('La clasificación conserva fallos, omisiones, dependencias, plazos y estados del proceso',()=>{
 const base={counts,success:true,cases:[{status:'PASS'}]},exit={code:0}
 assert.equal(caseResult(base,exit).status,'PASS');assert.equal(caseResult({...base,cases:[{status:'BLOCKED'}]},exit).status,'BLOCKED')
 assert.equal(caseResult(base,{code:1}).status,'FAIL');assert.equal(caseResult(null,{code:1}).status,'FAIL')
 assert.equal(caseResult(null,{code:1,stderr:'ERR_MODULE_NOT_FOUND'}).status,'ENVIRONMENT')
 assert.equal(caseResult(base,{code:130}).status,'CANCELLED');assert.equal(caseResult(base,exit,[{cleanupError:{message:'cleanup'}}]).cleanupUnconfirmed,true)
 for(const status of ['FAIL','ENVIRONMENT','TIMEOUT','CANCELLED','BLOCKED'])assert.equal(errorStatus(new Error('test',{cause:Object.assign(new Error('cause'),{status})})),status)
})
test('El reporter de Node conserva casos reales, excepción y omisión sin declarar PASS',async t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'century-qa-reporter-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const source=path.join(dir,'cases.mjs'),report=path.join(dir,'report.json')
 writeFileSync(source,"import test from 'node:test'; test('ok',()=>{}); test('bad',()=>{throw new Error('diagnóstico original')}); test('omitida',{skip:true},()=>{});\n")
 let child
 const env={...process.env,LF_QA_CASE_REPORT:report};delete env.NODE_TEST_CONTEXT
 try{await exec(process.execPath,[`--test-reporter=${reporter}`,source],{env});assert.fail('Se esperaba salida no cero')}catch(error){child=error}
 assert.equal(child.code,1);assert.match(child.stdout,/\[INICIO TEST\] ok/);assert.match(child.stdout,/\[FIN TEST\] PASS — ok/);assert.match(child.stdout,/diagnóstico original/);assert.match(child.stdout,/\[FIN TEST\] BLOCKED — omitida/)
 const recorded=JSON.parse(readFileSync(report));assert.deepEqual(recorded.cases.map(c=>c.status),['PASS','FAIL','BLOCKED']);assert.equal(recorded.counts.skipped,1)
})
test('La CLI admite listado selectivo sin abrir otros runners',async()=>{
 const {stdout}=await exec(process.execPath,[cli,'render-stability-closure','--only','radiance-node','--list'])
 assert.match(stdout,/radiance-build/);assert.match(stdout,/radiance-node/);assert.doesNotMatch(stdout,/world-node/)
})

test('El resumen distingue estados de fixtures y conserva el formato anterior',()=>{
 const checks=[{pass:true},{passed:false},{status:'BLOCKED',pass:false},{status:'ENVIRONMENT',pass:false},{status:'SKIP',pass:false},{status:'CANCELLED',pass:false},{status:'TIMEOUT',pass:false},{status:'PASS',pass:false}]
 assert.deepEqual(summarizeFixtureChecks(checks),{passed:1,failed:2,blocked:1,environment:1,skipped:1,cancelled:1,timeout:1})
})
