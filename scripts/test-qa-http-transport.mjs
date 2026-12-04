// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Verifica transporte HTTP, etapas, cancelación, cierre y evidencia del runner con procesos reales.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { readyPath, readinessMiddleware, waitServer, readyHeader } from './qa-http-ready.mjs'
import { launchQaProcess, stopQaProcess, runElectron, qaBudgets, verifyWebGL } from './qa-electron-webgl-runner.mjs'
const token='test-owned-server'
async function serve(t, handler) {
  const server=createServer(handler)
  server.listen(0,'127.0.0.1');await once(server,'listening')
  t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))})
  return `http://127.0.0.1:${server.address().port}${readyPath}`
}
const ready=readinessMiddleware(token)
const wait=(url,extra={})=>waitServer({url,token,budgetMs:5000,...extra})
const mismatch=error=>error.status==='ENVIRONMENT'&&error.evidence.last.status===200

test('Respuesta HTTP de 1.2 segundos no se aborta ni se reintenta',async t=>{
  let requests=0
  const url=await serve(t,async(req,res)=>{requests++;await delay(1200);ready(req,res,()=>res.end('fixture'))})
  const result=await wait(url);assert.equal(result.attempts,1);assert.equal(requests,1);assert.ok(result.elapsedMs>=1100)
})
test('Readiness HTTP no transforma ni consume la página de fixture',async t=>{
  let fixtures=0
  const url=await serve(t,(req,res)=>ready(req,res,()=>{fixtures++;res.end('fixture')}))
  await wait(url);assert.equal(fixtures,0)
  assert.equal(await (await fetch(url.replace(readyPath,'/fixture.html'))).text(),'fixture');assert.equal(fixtures,1)
})
test('Servidor ajeno con HTTP 200 no acredita disponibilidad',async t=>{
  const url=await serve(t,(_req,res)=>res.end('otro servidor'));await assert.rejects(wait(url),mismatch)
})
test('Cabecera válida con cuerpo incorrecto no acredita identidad',async t=>{
  const url=await serve(t,(_req,res)=>{res.setHeader(readyHeader,token);res.end('otro cuerpo')});await assert.rejects(wait(url),mismatch)
})
test('HTTP 503 y redirección se registran sin reintentos',async t=>{
  for(const status of [503,302]){
    const url=await serve(t,(_req,res)=>{res.writeHead(status,{Location:'/other'});res.end()})
    await assert.rejects(wait(url),e=>e.status==='ENVIRONMENT'&&e.evidence.last.status===status&&e.evidence.attempts===1)
  }
})
test('Conexión rechazada se conserva hasta que el listener inicia',async t=>{
  const server=createServer((req,res)=>ready(req,res,()=>res.end()))
  const reservation=createServer();reservation.listen(0,'127.0.0.1');await once(reservation,'listening');const port=reservation.address().port;await new Promise(resolve=>reservation.close(resolve))
  const start=setTimeout(()=>server.listen(port,'127.0.0.1'),400)
  t.after(async()=>{clearTimeout(start);server.closeAllConnections();if(server.listening)await new Promise(resolve=>server.close(resolve))})
  const errors=[];const result=await wait(`http://127.0.0.1:${port}${readyPath}`,{onAttempt:r=>errors.push(r)})
  assert.ok(result.attempts>1);assert.ok(errors.some(r=>r.error?.cause?.code==='ECONNREFUSED'))
})
test('Presupuesto agotado durante respuesta conserva timeout y evidencia HTTP',async t=>{
  const url=await serve(t,(_req,_res)=>{})
  await assert.rejects(wait(url,{budgetMs:250}),e=>e.status==='TIMEOUT'&&e.evidence.attempts===1&&e.evidence.last.error.name==='TimeoutError')
})
test('Cancelación interrumpe petición activa sin esperar el presupuesto',async t=>{
  const controller=new AbortController()
  const url=await serve(t,(_req,_res)=>controller.abort(new Error('cancelado por test')))
  await assert.rejects(wait(url,{signal:controller.signal}),e=>e.status==='CANCELLED'&&e.cause.message==='cancelado por test')
})
test('Cierre inesperado de proceso interrumpe espera HTTP y conserva código',async t=>{
  const proc=launchQaProcess(process.execPath,['-e','setTimeout(()=>process.exit(7),250)'],{stdio:['ignore','pipe','pipe']});t.after(()=>stopQaProcess(proc,2000))
  const url=await serve(t,()=>{})
  await assert.rejects(wait(url,{processSignal:proc.signal,processState:proc.state}),e=>e.status==='ENVIRONMENT'&&e.evidence.process.code===7)
  await proc.close;assert.equal(proc.state().closed,true)
})
test('Cierre de conexión HTTP durante respuesta conserva excepción real',async t=>{
  const url=await serve(t,req=>req.socket.destroy())
  await assert.rejects(wait(url),e=>e.status==='ENVIRONMENT'&&e.evidence.last.error.cause?.code==='UND_ERR_SOCKET')
})
const phases=['startup','prepare','execute','validate']
const budgets={server:3000,startup:3000,prepare:3000,execute:3000,validate:3000,cleanup:2000}
const child=(script,extra={})=>runElectron(process.execPath,['-e',script],{budgets:{...budgets,...extra.budgets},...Object.fromEntries(Object.entries(extra).filter(([k])=>k!=='budgets'))})
const markers=phases.map(phase=>`console.log('LF_WEBGL_QA_STAGE:${phase}')`).join(';')
const success=`console.log('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:true,data:{pass:true,checks:[{pass:true}]}}))`
test('Proceso real acredita etapas completas y un resultado íntegro',async()=>{
  const result=await child(`${markers};${success}`);assert.equal(result.status,'PASS');assert.deepEqual(result.stages.map(s=>s.phase),phases)
})
test('Un resultado PASS no acredita etapas omitidas',async()=>{
  await assert.rejects(child(success),e=>e.status==='ENVIRONMENT'&&e.evidence.stage==='startup')
})
test('Transición de etapa inválida no acredita resultado',async()=>{
  await assert.rejects(child(`console.log('LF_WEBGL_QA_STAGE:execute');${success}`),e=>e.status==='ENVIRONMENT')
})
test('Timeout de preparación termina proceso, conserva stdout y etapa',async()=>{
  await assert.rejects(child(`console.log('LF_WEBGL_QA_STAGE:prepare');console.error('preparando');setInterval(()=>{},1000)`,{budgets:{prepare:250}}),e=>e.status==='TIMEOUT'&&e.evidence.stage==='prepare'&&e.evidence.stderr.includes('preparando')&&e.evidence.process.closed)
})
test('Timeout de ejecución no se confunde con fallo de aserción',async()=>{
  await assert.rejects(child(`console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');setInterval(()=>{},1000)`,{budgets:{execute:250}}),e=>e.status==='TIMEOUT'&&e.evidence.stage==='execute'&&e.evidence.process.closed)
})
test('Cancelación termina proceso y conserva clasificación',async()=>{
  const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(new Error('cancelado')),300)
  try{await assert.rejects(child('setInterval(()=>{},1000)',{signal:ctrl.signal}),e=>e.status==='CANCELLED'&&e.evidence.process.closed)}finally{clearTimeout(timer)}
})
test('Proceso terminado sin marcador conserva código y stderr',async()=>{
  await assert.rejects(child(`console.error('fallo de proceso');process.exit(9)`),e=>e.status==='ENVIRONMENT'&&e.evidence.process.code===9&&e.evidence.stderr.includes('fallo de proceso'))
})
test('Resultado funcional fallido conserva aserción, no reintenta',async()=>{
  const r=await child(`console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');console.log('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:false,data:{pass:false,checks:[{pass:false,name:'X'}]}}))`)
  assert.equal(r.status,'FAIL');assert.equal(r.data.checks[0].name,'X')
})
test('Presupuestos independientes validan entradas inválidas',()=>{
  assert.equal(qaBudgets({execute:12345,server:30000}).execute,12345);assert.equal(qaBudgets({execute:12345,server:30000}).server,30000);assert.throws(()=>qaBudgets({prepare:-1}),e=>e.status==='ENVIRONMENT')
})
test('Informe JSON existe incluso antes de iniciar Vite',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'century-qa-report-'));const previous=process.env.LF_QA_REPORT_DIR;process.env.LF_QA_REPORT_DIR=dir
  t.after(async()=>{if(previous===undefined)delete process.env.LF_QA_REPORT_DIR;else process.env.LF_QA_REPORT_DIR=previous;await rm(dir,{force:true,recursive:true})})
  await assert.rejects(verifyWebGL({id:'startup-evidence',fixture:'not-started.html',port:12345,budgetOverrides:{server:0}}),e=>e.status==='ENVIRONMENT')
  const report=JSON.parse(await readFile(join(dir,'startup-evidence.json'),'utf8'));assert.equal(report.ok,false);assert.equal(report.status,'ENVIRONMENT');assert.equal(report.stage,'dependencies');assert.match(report.error.message,/Presupuesto inválido/)
})
test('Timeout conserva el último progreso parcial sin acreditarlo como PASS',async()=>{
  await assert.rejects(child(`console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');console.log('LF_WEBGL_QA_PROGRESS:'+JSON.stringify({stage:'fixture-result',fixture:{checks:3}}));setInterval(()=>{},1000)`,{budgets:{execute:250}}),e=>e.status==='TIMEOUT'&&e.evidence.progress.fixture.checks===3&&e.evidence.process.closed)
})


test('La integridad de fuentes distingue notificación de contenido idéntico, edición, alta y baja',async t=>{
  const {qaSourceInventory,qaSourceEvent,qaSourceDifferences}=await import('./editor-build-fingerprint.mjs')
  const {mkdir,writeFile,utimes,stat}=await import('node:fs/promises')
  const dir=await mkdtemp(join(tmpdir(),'century-qa-integrity-'));t.after(()=>rm(dir,{recursive:true,force:true}))
  for(const name of ['apps/editor/bootstrap','apps/authoring','apps/runtime-app','apps/shared','apps/assets','engine','public','scripts','modules/century-radiance/src','modules/century-radiance/adapters'])await mkdir(join(dir,name),{recursive:true})
  for(const name of ['index.html','vite.config.js','package.json','package-lock.json','apps/editor/bootstrap/main.js'])await writeFile(join(dir,name),'original')
  const source=join(dir,'apps/editor/bootstrap/main.js'), baseline=qaSourceInventory(dir), time=await stat(source)
  await utimes(source,new Date(),new Date());assert.equal(qaSourceEvent(dir,baseline,source).changed,false);assert.deepEqual(qaSourceDifferences(baseline,qaSourceInventory(dir)),[])
  await writeFile(source,'changed!');await utimes(source,time.atime,time.mtime)
  assert.equal(qaSourceEvent(dir,baseline,source).changed,true);assert.equal(qaSourceDifferences(baseline,qaSourceInventory(dir))[0].name,'apps/editor/bootstrap/main.js')
  await writeFile(source,'original');assert.equal(qaSourceEvent(dir,baseline,source).changed,false)
  const added=join(dir,'apps/editor/new.js');await writeFile(added,'new');assert.equal(qaSourceEvent(dir,baseline,added).changed,true)
  await rm(source);assert.equal(qaSourceEvent(dir,baseline,source).after,null)
  assert.deepEqual(qaSourceDifferences(baseline,qaSourceInventory(dir)).map(change=>change.name),['apps/editor/bootstrap/main.js','apps/editor/new.js'])
})


test('QA local no impone presupuestos funcionales y conserva limpieza acotada',()=>{
  const keys=['server','startup','prepare','execute','validate'], previous=Object.fromEntries(keys.map(k=>[k,process.env[`LF_QA_${k.toUpperCase()}_MS`]]))
  try {
    for(const k of keys)delete process.env[`LF_QA_${k.toUpperCase()}_MS`]
    const actual=qaBudgets();for(const k of keys)assert.equal(actual[k],null)
    assert.ok(actual.cleanup>=100)
    process.env.LF_QA_EXECUTE_MS='250';assert.equal(qaBudgets().execute,250)
    assert.equal(qaBudgets({execute:null}).execute,null)
  } finally { for(const k of keys){const key=`LF_QA_${k.toUpperCase()}_MS`;if(previous[k]===undefined)delete process.env[key];else process.env[key]=previous[k]} }
})
test('HTTP sin plazo espera respuesta real y no reintenta',async t=>{
  let requests=0
  const url=await serve(t,async(req,res)=>{requests++;await delay(400);ready(req,res,()=>res.end())})
  const result=await wait(url,{budgetMs:null});assert.equal(result.attempts,1);assert.equal(requests,1)
})
test('Proceso sin plazo termina correctamente tras una espera superior al límite explícito',async()=>{
  const script=`console.log('LF_WEBGL_QA_STAGE:startup');console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');setTimeout(()=>{console.log('LF_WEBGL_QA_STAGE:validate');${success}},500)`
  await assert.rejects(child(script,{budgets:{execute:100}}),e=>e.status==='TIMEOUT'&&e.evidence.stage==='execute')
  const result=await runElectron(process.execPath,['-e',script],{budgets:{server:null,startup:null,prepare:null,execute:null,validate:null,cleanup:2000}})
  assert.equal(result.status,'PASS');assert.deepEqual(result.stages.map(s=>s.phase),phases)
})
test('Cancelación termina un proceso sin plazo y conserva su último progreso',async()=>{
  const ctrl=new AbortController()
  const timer=setTimeout(()=>ctrl.abort(new Error('cancelado sin plazo')),500)
  try{await assert.rejects(child(`console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');console.log('LF_WEBGL_QA_PROGRESS:'+JSON.stringify({stage:'worker',fixture:{checks:2}}));setInterval(()=>{},1000)`,{signal:ctrl.signal,budgets:{startup:null,prepare:null,execute:null,validate:null}}),e=>e.status==='CANCELLED'&&e.evidence.process.closed&&e.evidence.progress?.fixture?.checks===2)}finally{clearTimeout(timer)}
})
test('Una comprobación sin estado explícito no acredita PASS',async()=>{
  const r=await child(`${markers};console.log('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:true,data:{pass:true,checks:[{name:'incompleta'}]}}))`)
  assert.equal(r.status,'FAIL')
})
test('Un prerrequisito incumplido conserva BLOCKED aun con salida no cero',async()=>{
  const r=await child(`${markers};console.log('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:false,status:'BLOCKED',error:'prerrequisito'}));process.exitCode=1`)
  assert.equal(r.status,'BLOCKED')
})

test('Progreso de una comprobación llega antes de finalizar y permite cancelar sin plazo',async t=>{
  const ctrl=new AbortController(), logs=[]
  const original=console.log
  const mock=t.mock.method(console,'log',(...args)=>{
    const line=args.join(' ');logs.push(line);original(...args)
    if(line.includes('PASS — readiness actual'))ctrl.abort(new Error('cancelled after verified progress'))
  })
  try{
    const script=`console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');console.log('LF_WEBGL_QA_PROGRESS:'+JSON.stringify({stage:'fixture',fixture:{stage:'condition',check:{name:'readiness actual',pass:true}}}));setInterval(()=>{},1000)`
    await assert.rejects(runElectron(process.execPath,['-e',script],{signal:ctrl.signal,budgets:{startup:null,prepare:null,execute:null,validate:null,cleanup:2000}}),e=>e.status==='CANCELLED'&&e.evidence.process.closed&&e.evidence.progress?.fixture?.check?.name==='readiness actual')
    assert.ok(logs.some(line=>line.includes('Electron: startup')))
    assert.ok(logs.some(line=>line.includes('PASS — readiness actual')))
  }finally{mock.mock.restore()}
})

test('Cancelación cooperativa de Electron espera confirmación de limpieza del hijo',async t=>{
  const ctrl=new AbortController(), original=console.log
  const mock=t.mock.method(console,'log',(...args)=>{original(...args);if(args.join(' ').includes('waiting for cancel command'))ctrl.abort(new Error('cancelación cooperativa'))})
  try{
    const script=`process.stdin.setEncoding('utf8');process.stdin.on('data',data=>{if(data.includes('CANCEL')){console.log('resources released');process.exit(0)}});console.log('LF_WEBGL_QA_STAGE:prepare');console.log('LF_WEBGL_QA_STAGE:execute');console.log('LF_WEBGL_QA_PROGRESS:'+JSON.stringify({stage:'waiting for cancel command'}));`
    await assert.rejects(runElectron(process.execPath,['-e',script],{signal:ctrl.signal,gracefulCancel:true,budgets:{startup:null,prepare:null,execute:null,validate:null,cleanup:4000}}),e=>e.status==='CANCELLED'&&e.evidence.process.closed&&e.evidence.process.code===0&&e.evidence.stdout.includes('resources released'))
  }finally{mock.mock.restore()}
})
