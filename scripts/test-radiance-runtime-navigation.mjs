// @author: ArielByx
// Fecha: 04/12/2026
// Descripcion del archivo: Verifica el protocolo terminal de errores de navegación del QA autónomo.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {EventEmitter} from 'node:events'
import {createRequire} from 'node:module'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {decodeElectronResult} from './qa-electron-webgl-runner.mjs'

const source=readFileSync(new URL('./qa-radiance-runtime.cjs',import.meta.url),'utf8')
const builtin=createRequire(import.meta.url)
function fixture(t,{missing=false}={}){
 const directory=realpathSync.native(mkdtempSync(join(tmpdir(),'century-runtime-navigation-')))
 t.after(()=>rmSync(directory,{recursive:true,force:true}))
 mkdirSync(join(directory,'dist'));writeFileSync(join(directory,'main.cjs'),'');writeFileSync(join(directory,'game.rtpkg'),'package')
 const file=join(directory,'dist','runtime.html');if(!missing)writeFileSync(file,'<!doctype html>')
 const app=new EventEmitter(),wc=new EventEmitter(),url=pathToFileURL(file).href
 let stdout='',stderr='',loaded=false,exitCode
 const closed=new Promise(resolve=>{app.exit=code=>{exitCode=code;resolve()}})
 app.setPath=()=>{};wc.getURL=()=>''
 const context={require:name=>{if(name==='electron')return {app};if(name===join(directory,'main.cjs')){loaded=true;app.emit('browser-window-created',{}, {webContents:wc});return {}}return builtin(name)},process:{argv:['electron','runner',directory,'navigation'],env:{},stdout:{write:(chunk,callback)=>{stdout+=chunk;callback?.()}},stderr:{write:chunk=>{stderr+=chunk}}},console:{log(){}}}
 vm.runInNewContext(source,context,{filename:'qa-radiance-runtime.cjs'})
 return {wc,url,closed,loaded:()=>loaded,result:()=>decodeElectronResult(stdout,stderr,exitCode)}
}
test('Runtime QA publica un único FAIL terminal con la URL y ERR_BLOCKED_BY_CLIENT',async t=>{
 const f=fixture(t);assert.ok(f.loaded());f.wc.emit('did-fail-load',{},-20,'ERR_BLOCKED_BY_CLIENT',f.url,true,3,7)
 f.wc.emit('did-finish-load');f.wc.emit('destroyed');await f.closed
 const result=f.result();assert.equal(result.ok,false);assert.equal(result.status,'FAIL');assert.equal(result.stage,'navigation')
 assert.equal(result.data.navigation.errorCode,-20);assert.equal(result.data.navigation.errorDescription,'ERR_BLOCKED_BY_CLIENT');assert.equal(result.data.navigation.expectedUrl,f.url);assert.equal(result.data.navigation.url,f.url);assert.equal(result.data.checks.length,1)
})
test('Un fallo de subframe no termina el QA antes de conocer el estado principal',async t=>{
 const f=fixture(t);f.wc.emit('did-fail-load',{},-6,'ERR_FILE_NOT_FOUND',f.url,false,3,7)
 f.wc.emit('did-fail-load',{},-20,'ERR_BLOCKED_BY_CLIENT',f.url,true,3,8);await f.closed
 assert.equal(f.result().data.navigation.errorCode,-20)
})
test('Runtime QA detecta un archivo exportado ausente antes de ejecutar su entrada',async t=>{
 const f=fixture(t,{missing:true});await f.closed;assert.equal(f.loaded(),false);assert.equal(f.result().stage,'preflight');assert.equal(f.result().status,'FAIL')
})
