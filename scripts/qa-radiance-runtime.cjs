// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Comprueba el Runtime autónomo compilado mediante su entrada e IPC reales.
const {app}=require('electron')
const {join}=require('node:path')
const {mkdir,writeFile}=require('node:fs/promises')
const {realpathSync,statSync}=require('node:fs')
const {pathToFileURL,fileURLToPath}=require('node:url')
const [requestedDirectory,id]=process.argv.slice(-2)
let directory,expectedFile,expectedUrl,stage='startup',navigation=null
const checks=[]
const check=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name)}
let finished=false
async function finish(ok,error,frame){if(finished)return;finished=true;const data={pass:ok,checks,error,frame,navigation,expectedUrl,directory,requestedDirectory};await new Promise(resolve=>process.stdout.write('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok,status:ok?'PASS':'FAIL',stage,data})+'\n',resolve));app.exit(ok?0:1)}
const reportFailure=(name,detail)=>{if(finished)return;checks.push({name,pass:false,detail});void finish(false,detail)}
function runtimePath(){
 directory=realpathSync.native(requestedDirectory)
 expectedFile=realpathSync.native(join(directory,'dist','runtime.html'))
 for(const file of [join(directory,'main.cjs'),join(directory,'game.rtpkg'),expectedFile])if(!statSync(file).isFile())throw Error(`Runtime file unavailable: ${file}`)
 expectedUrl=pathToFileURL(expectedFile).href
 if(process.env.LF_QA_PROFILE)app.setPath('userData',realpathSync.native(process.env.LF_QA_PROFILE))
}
try{runtimePath()}catch(error){stage='preflight';reportFailure('Runtime autónomo dispone de archivos exportados',String(error.stack||error))}
if(!finished)
app.once('browser-window-created',(_,win)=>{
 const wc=win.webContents
 stage='navigation';console.log('[QA] Runtime autónomo: navegación '+expectedUrl)
 wc.on('did-start-navigation',(_event,url,isInPlace,isMainFrame)=>{if(isMainFrame)navigation={url,isInPlace}})
 wc.on('did-fail-load',(_event,errorCode,errorDescription,url,isMainFrame,frameProcessId,frameRoutingId)=>{
  const detail={url,errorCode,errorDescription,isMainFrame,frameProcessId,frameRoutingId,expectedUrl,loadedUrl:wc.getURL()}
  process.stderr.write('[Runtime load] '+JSON.stringify(detail)+'\n')
  if(isMainFrame){navigation=detail;reportFailure('Runtime autónomo completa navegación principal',detail)}
 })
 wc.once('render-process-gone',(_,details)=>reportFailure('Runtime autónomo conserva proceso renderer',details))
 wc.once('destroyed',()=>reportFailure('Runtime autónomo conserva ventana hasta validar framebuffer',{navigation}))
 wc.on('console-message',({level,message})=>{if(level==='warning'||level==='error')process.stderr.write('[Runtime] '+message+'\n')})
 wc.once('did-finish-load',async()=>{if(finished)return;try{
  stage='execute';console.log('[QA] Runtime autónomo: espera de Play y framebuffer')
  const info=await wc.executeJavaScript(`new Promise(resolve=>{const inspect=()=>{const err=document.querySelector('.msg.err'),canvas=document.querySelector('.host canvas');if(err){observer.disconnect();resolve({error:err.textContent});return}if(canvas&&canvas.width>0&&canvas.height>0&&!document.querySelector('.overlay')){observer.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({title:document.title,width:canvas.width,height:canvas.height,bridge:typeof window.lfRuntime?.loadGame==='function',url:location.href})))}};const observer=new MutationObserver(inspect);observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true});inspect()})`,true)
  if(finished)return
  const loadedFile=info.url?.startsWith('file:')?realpathSync.native(fileURLToPath(info.url)):null
  check('Runtime autónomo carga paquete y completa Play',!info.error&&info.bridge&&loadedFile===expectedFile&&info.title==='Radiance parity',{...info,expectedUrl,loadedFile})
  const bounds=win.getContentBounds(),image=await wc.capturePage({x:Math.floor(bounds.width/2)-16,y:Math.floor(bounds.height/2)-16,width:32,height:32}),size=image.getSize(),frame=Array.from(image.toBitmap())
  check('Runtime autónomo produce framebuffer',size.width===32&&size.height===32&&frame.length===4096&&frame.some((v,i)=>i%4!==3&&v>2),size)
  if(process.env.LF_QA_REPORT_DIR){await mkdir(process.env.LF_QA_REPORT_DIR,{recursive:true});await writeFile(join(process.env.LF_QA_REPORT_DIR,`${id}.png`),image.toPNG())}
  stage='complete';await finish(true,null,frame)
 }catch(error){await finish(false,String(error.stack||error))}})
})
if(!finished)try{require(join(directory,'main.cjs'))}catch(error){reportFailure('Runtime autónomo inicializa su entrada productiva',String(error.stack||error))}
