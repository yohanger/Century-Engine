// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Exporta un escenario óptico real y ejecuta su Runtime sin servidor ni Editor.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,cp,writeFile,rm,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {realpathSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {verifyWebGL,runElectron,qaBudgets} from './qa-electron-webgl-runner.mjs'
import {qaError} from './qa-http-ready.mjs'
const root=fileURLToPath(new URL('..',import.meta.url))
test('Runtime autónomo Forward+ restaura contribución de reflexión del paquete',async t=>{
 const mode=process.env.LF_RADIANCE_HOST_GPU||'auto',args=mode==='swiftshader'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]
 const scenario=await verifyWebGL({port:44381,fixture:'scripts/fixtures/editor/radiance-parity.html?render=forward&standalone=1',id:'radiance-forward-parity-result',minChecks:13,stableFixture:true,electronArgs:args,signal:t.signal})
 const directory=realpathSync.native(await mkdtemp(join(tmpdir(),'century-runtime-optical-'))),checks=[],attempts=[]
 let terminalStatus='FAIL',terminalError=null
 const evidence=async()=>{if(!process.env.LF_QA_REPORT_DIR)return;await mkdir(process.env.LF_QA_REPORT_DIR,{recursive:true});await writeFile(join(process.env.LF_QA_REPORT_DIR,'radiance-standalone-comparison.json'),JSON.stringify({ok:terminalStatus==='PASS',status:terminalStatus,data:{checks,attempts,error:terminalError}},null,2))}
 try{
  await cp(join(root,'platforms/desktop/runtime'),directory,{recursive:true});await cp(join(root,'dist-runtime'),join(directory,'dist'),{recursive:true})
  await writeFile(join(directory,'config.json'),JSON.stringify({title:'Radiance parity',window:'windowed',width:640,height:480}))
  const electron=(await import('electron')).default;if(process.platform==='linux'&&process.getuid?.()===0)args.push('--no-sandbox')
  const results=[]
  for(const key of ['withCapture','withoutCapture']){
   assert.ok(typeof scenario.packages?.[key]==='string'&&scenario.packages[key].length>0)
   await writeFile(join(directory,'game.rtpkg'),Buffer.from(scenario.packages[key],'base64'))
   const profile=join(directory,`profile-${key}`);await mkdir(profile)
   let result
   try{result=await runElectron(electron,[...args,join(root,'scripts/qa-radiance-runtime.cjs'),directory,key],{profile,visibleWindow:true,signal:t.signal,phased:false,budgets:qaBudgets({execute:90000})})}
   catch(error){attempts.push({key,status:error.status??'FAIL',message:error.message,evidence:error.evidence});throw error}
   attempts.push({key,status:result.status,stage:result.stage,navigation:result.data?.navigation,error:result.data?.error,expectedUrl:result.data?.expectedUrl,diagnostics:result.diagnostics})
   checks.push(...(result.data?.checks??[]).map(c=>({...c,name:`${key}: ${c.name}`})));results.push(result.data?.frame)
   if(!result.ok)throw qaError(result.status,JSON.stringify(result.data))
  }
  const [a,b]=results;let changed=0,maxDelta=0
  for(let i=0;i<a.length;i+=4){const delta=Math.max(...[0,1,2].map(c=>Math.abs(a[i+c]-b[i+c])));if(delta>2)changed++;maxDelta=Math.max(maxDelta,delta)}
  checks.push({name:'Reflexión contribuye al framebuffer autónomo sin Editor ni Vite',pass:changed>10&&maxDelta>4,detail:{changed,maxDelta}})
  assert.ok(checks.at(-1).pass,JSON.stringify(checks.at(-1)))
  assert.equal(checks.length,5);terminalStatus='PASS'
 }catch(error){terminalStatus=error.status??'FAIL';terminalError={message:error.message,stack:error.stack};throw error}finally{await evidence();await rm(directory,{recursive:true,force:true})}
})
