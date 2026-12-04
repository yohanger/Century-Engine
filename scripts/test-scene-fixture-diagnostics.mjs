import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { decodeElectronResult, formatWebGLFailure } from './qa-electron-webgl-runner.mjs'
const html = readFileSync(new URL('./fixtures/editor/scene-inspector-professional-ux.html', import.meta.url), 'utf8')
const bootstrap = html.match(/<script>([\s\S]*?)<\/script>/)[1]
const moduleSource = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]
function fixture() {
  const out = { dataset:{}, textContent:'Cargando…' }, listeners = new Map()
  const window = {addEventListener(type,fn){listeners.set(type,fn)}}
  runInNewContext(bootstrap,{document:{getElementById:()=>out},window})
  return {out, qa:window.__sceneInspectorQA, emit:(type,event)=>listeners.get(type)(event), report:()=>JSON.parse(out.textContent)}
}
test('Bootstrap informa su estado antes de importar',()=>{const f=fixture();assert.equal(f.out.dataset.stage,'bootstrap');assert.equal(f.out.dataset.checks,'0');assert.equal(f.out.dataset.pass,undefined)})
test('Fallo de script de módulo informa URL y etapa',()=>{const f=fixture();f.emit('error',{target:{tagName:'SCRIPT',src:'/fixture?html-proxy'}});assert.equal(f.out.dataset.pass,'false');assert.match(f.report().error,/html-proxy/);assert.equal(f.report().stage,'bootstrap')})
test('Error de importación rechazado conserva etapa y excepción',()=>{const f=fixture();f.qa.progress('import:InspectorDock');f.qa.fail(new Error('module rejected'));assert.equal(f.report().stage,'import:InspectorDock');assert.match(f.report().error,/module rejected/);assert.equal(f.out.dataset.pass,'false')})
test('Excepción global y rechazo no ocultos',()=>{const f=fixture();f.emit('error',{message:'SyntaxError',filename:'file.js',lineno:5,colno:1});assert.match(f.report().error,/file.js:5:1/);const g=fixture();g.emit('unhandledrejection',{reason:new Error('rejected')});assert.match(g.report().error,/rejected/)})
test('Progreso conserva comprobaciones y un fallo no se convierte en PASS',()=>{const f=fixture();f.qa.checks.push({name:'one',pass:true});f.qa.progress('check:1:one');assert.equal(f.out.dataset.checks,'1');f.qa.fail(Error('bad'));f.qa.progress('later');f.qa.finish(true);assert.equal(f.report().pass,false);assert.equal(f.report().stage,'check:1:one');assert.equal(f.report().checks.length,1)})
test('Error de limpieza invalida un resultado exitoso',()=>{const f=fixture();f.qa.finish(true);f.qa.fail(Error('cleanup'));assert.equal(f.report().pass,false);assert.match(f.report().error,/cleanup/)})
test('Carga de módulos bajo captura y 19 comprobaciones conservadas',()=>{assert.doesNotMatch(moduleSource,/^import\s/m);assert.match(moduleSource,/try \{\s*progress\('import:styles'\)/);assert.equal((moduleSource.match(/\bcheck\('/g)||[]).length,19);assert.match(moduleSource,/checks.length === 19 && checks.every\(c=>c.pass\)/)})
test('Runner conserva stderr y stdout incluso con resultado estructurado',()=>{const result=decodeElectronResult('boot\nLF_WEBGL_QA_RESULT:{"ok":false,"error":"timeout"}\n','[WebGL] SyntaxError',0);const msg=formatWebGLFailure(result,'[vite] error');assert.match(msg,/timeout/);assert.match(msg,/SyntaxError/);assert.match(msg,/boot/);assert.match(msg,/\[vite\] error/)})
test('Resultado exitoso conserva datos originales y diagnósticos',()=>{const r=decodeElectronResult('LF_WEBGL_QA_RESULT:{"ok":true,"data":{"pass":true,"checks":[{"name":"one","pass":true}]}}\n','',0);assert.equal(r.ok,true);assert.deepEqual(r.data.checks,[{name:"one",pass:true}]);assert.equal(r.diagnostics.exitCode,0)})
test('Ausencia o corrupción de marcador conserva evidencia',()=>{assert.throws(()=>decodeElectronResult('stdout','renderer gone',1),/renderer gone/);assert.throws(()=>decodeElectronResult('LF_WEBGL_QA_RESULT:broken','Vite error',1),/Vite error/)})

test('Runner conserva error original aunque también exista un resultado estructurado',()=>{const result=decodeElectronResult('LF_WEBGL_QA_RESULT:{"ok":false,"error":"Fallo de captura","data":{"checks":[{"passed":false}]}}\n','',0);const msg=formatWebGLFailure(result,'');assert.match(msg,/Fallo de captura/);assert.match(msg,/checks/);assert.match(msg,/false/)})

test('El marcador exitoso no acredita un proceso que terminó con error',()=>{
 const r=decodeElectronResult('LF_WEBGL_QA_RESULT:{"ok":true,"data":{"pass":true,"checks":[{"pass":true}]}}\n','error de salida',1)
 assert.equal(r.ok,false);assert.equal(r.status,'ENVIRONMENT');assert.match(formatWebGLFailure(r,''),/error de salida/)
})
test('Una comprobación fallida invalida un marcador exitoso',()=>{
 for(const check of [{pass:false},{passed:false}]){
  const r=decodeElectronResult('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:true,data:{pass:true,checks:[check]}})+'\n','',0)
  assert.equal(r.ok,false);assert.equal(r.status,'FAIL')
 }
})
test('Timeout, cancelación y problema del entorno conservan clasificación y etapa',()=>{
 for(const status of ['TIMEOUT','CANCELLED','ENVIRONMENT']){
  const r=decodeElectronResult('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:false,status,stage:'native-key:4',error:'detalle'})+'\n','diagnóstico',0)
  assert.equal(r.status,status);assert.equal(r.ok,false);assert.match(formatWebGLFailure(r,''),/native-key:4/)
 }
})
test('El protocolo no acepta resultados múltiples o estados ausentes',()=>{
 const marker='LF_WEBGL_QA_RESULT:{"ok":true,"data":{"checks":[]}}\n'
 assert.throws(()=>decodeElectronResult(marker+marker,'',0),/resultado único/)
 assert.throws(()=>decodeElectronResult('LF_WEBGL_QA_RESULT:{}\n','',0),/sin estado/)
})
test('El runner especializado conserva su contrato de resultado sin campo pass',()=>{
 const r=decodeElectronResult('LF_WEBGL_QA_RESULT:{"ok":true,"data":{"checks":[{"passed":true}],"gl":"Electron"}}\n','',0)
 assert.equal(r.ok,true);assert.equal(r.status,'PASS')
})

test('Ctrl+C no se registra como fallo funcional',()=>{
 for(const [code,signal] of [[null,'SIGINT'],[3221225786,null],[-1073741510,null]]){
  assert.throws(()=>decodeElectronResult('','',code,signal),error=>error.status==='CANCELLED')
 }
})

test('Un marcador con comprobaciones sin resultado explícito no acredita PASS',()=>{
 for(const checks of [[1],[{}],[]]){const r=decodeElectronResult('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok:true,data:{pass:true,checks}})+'\n','',0);assert.equal(r.ok,false);assert.equal(r.status,'FAIL')}
})
