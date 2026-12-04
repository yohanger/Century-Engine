// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Comprueba el Runtime autónomo compilado mediante su entrada e IPC reales.
const {app}=require('electron')
const {join}=require('node:path')
const {mkdir,writeFile}=require('node:fs/promises')
const [directory,id]=process.argv.slice(-2)
const checks=[]
const check=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name)}
let finished=false
async function finish(ok,error,frame){if(finished)return;finished=true;const data={pass:ok,checks,error,frame};await new Promise(resolve=>process.stdout.write('LF_WEBGL_QA_RESULT:'+JSON.stringify({ok,status:ok?'PASS':'FAIL',data})+'\n',resolve));app.exit(ok?0:1)}
app.setPath('userData',process.env.LF_QA_PROFILE)
app.once('browser-window-created',(_,win)=>{
 const wc=win.webContents
 wc.once('render-process-gone',(_,details)=>finish(false,JSON.stringify(details)))
 wc.on('console-message',({level,message})=>{if(level==='warning'||level==='error')process.stderr.write('[Runtime] '+message+'\n')})
 wc.once('did-finish-load',async()=>{try{
  const info=await wc.executeJavaScript(`new Promise(resolve=>{const inspect=()=>{const err=document.querySelector('.msg.err'),canvas=document.querySelector('.host canvas');if(err){observer.disconnect();resolve({error:err.textContent});return}if(canvas&&canvas.width>0&&canvas.height>0&&!document.querySelector('.overlay')){observer.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({title:document.title,width:canvas.width,height:canvas.height,bridge:typeof window.lfRuntime?.loadGame==='function',url:location.href})))}};const observer=new MutationObserver(inspect);observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true});inspect()})`,true)
  check('Runtime autónomo carga paquete y completa Play',!info.error&&info.bridge&&info.url.startsWith('file:')&&info.title==='Radiance parity',info)
  const bounds=win.getContentBounds(),image=await wc.capturePage({x:Math.floor(bounds.width/2)-16,y:Math.floor(bounds.height/2)-16,width:32,height:32}),size=image.getSize(),frame=Array.from(image.toBitmap())
  check('Runtime autónomo produce framebuffer',size.width===32&&size.height===32&&frame.length===4096&&frame.some((v,i)=>i%4!==3&&v>2),size)
  if(process.env.LF_QA_REPORT_DIR){await mkdir(process.env.LF_QA_REPORT_DIR,{recursive:true});await writeFile(join(process.env.LF_QA_REPORT_DIR,`${id}.png`),image.toPNG())}
  await finish(true,null,frame)
 }catch(error){await finish(false,String(error.stack||error))}})
})
require(join(directory,'main.cjs'))
