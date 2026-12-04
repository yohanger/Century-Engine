// Proceso principal temporal para QA WebGL: reutiliza Electron sin abrir el Editor.
const { app, BrowserWindow, nativeImage } = require('electron')
app.on('window-all-closed', () => {})
const { writeFile, mkdir } = require('node:fs/promises')
const { join } = require('node:path')

// En Windows Electron exige que la URL sea el último argumento.
const [resultId, url] = process.argv.slice(-2)
const tag = 'LF_WEBGL_QA_RESULT:'
const phase = name => process.stdout.write(`LF_WEBGL_QA_STAGE:${name}\n`)
let window, stage = 'bootstrap', reloads = 0, rejectRenderer, lastFixtureProgress=null
const rendererFailure = new Promise((_,reject)=>{rejectRenderer=reject})
rendererFailure.catch(()=>{})
const failure = (status, message) => Object.assign(new Error(message), {status})
const send = result => new Promise((resolve,reject)=>process.stdout.write(`${tag}${JSON.stringify(result)}\n`,error=>error?reject(error):resolve()))
const progress = detail => process.stdout.write(`LF_WEBGL_QA_PROGRESS:${JSON.stringify({stage,...detail})}\n`)
const fixtureProgressTag = 'LF_QA_FIXTURE_PROGRESS:'
const withRenderer = operation => Promise.race([operation, rendererFailure])
process.stdin.setEncoding('utf8')
let cancellationInput=''
process.stdin.on('data',chunk=>{cancellationInput+=chunk;if(cancellationInput.split('\n').some(line=>line.trim()==='CANCEL'))rejectRenderer(failure('CANCELLED','Cancelación solicitada por runner'))})

async function run() {
  if (!/^http:\/\/127\.0\.0\.1:\d+\//.test(url || '') || !/^[\w-]+$/.test(resultId || ''))
    throw new Error('Fixture WebGL o identificador inválido')
  if (process.env.LF_QA_PROFILE) app.setPath('userData',process.env.LF_QA_PROFILE)
  phase('startup')
  await app.whenReady()
  phase('prepare')
  const width = Math.max(320, Math.min(1920, Number(process.env.LF_QA_WINDOW_WIDTH) || 640))
  const height = Math.max(240, Math.min(1080, Number(process.env.LF_QA_WINDOW_HEIGHT) || 480))
  const wantsFocus = process.env.LF_QA_FOCUS_WINDOW === '1'
  window = new BrowserWindow({ show:wantsFocus||process.env.LF_QA_VISIBLE_WINDOW==='1', width, height, useContentSize:true, webPreferences:{
    sandbox:true, contextIsolation:true, nodeIntegration:false, backgroundThrottling:false,
  } })
  window.webContents.once('render-process-gone',(_event,details)=>rejectRenderer(failure('ENVIRONMENT',`Renderer finalizó: ${JSON.stringify(details)}`)))
  window.webContents.once('destroyed',()=>rejectRenderer(failure('ENVIRONMENT','Renderer destruido antes de finalizar QA')))
  window.webContents.on('console-message', ({ level, message, lineNumber, sourceId }) => {
    if(typeof message==='string' && message.startsWith(fixtureProgressTag)){
      try{lastFixtureProgress=JSON.parse(message.slice(fixtureProgressTag.length));progress({fixture:lastFixtureProgress})}catch(error){rejectRenderer(failure('ENVIRONMENT',`Progreso de fixture inválido: ${error.message}`))}
      return
    }
    if (level === 'warning' || level === 'error' || level === 2 || level === 3) {
      process.stderr.write(`[WebGL] ${message} (${sourceId ?? ''}:${lineNumber ?? ''})\n`)
      if(/^(Uncaught(?: \(in promise\))?|Failed to load module script)\b/.test(message||''))rejectRenderer(failure('FAIL',`Excepción no capturada de la fixture: ${message}`))
    }
  })
  window.webContents.on('did-fail-load', (_event, code, description, target, mainFrame) => {
    process.stderr.write(`[WebGL load] ${code} ${description} ${target} mainFrame=${mainFrame}\n`)
    if(mainFrame && code!==-3)rejectRenderer(failure('ENVIRONMENT',`Navegación fallida: ${code} ${description}`))
  })
  window.webContents.on('render-process-gone', (_event, details) => {
    process.stderr.write(`[WebGL renderer] ${JSON.stringify(details)}\n`)
  })
  let loads = 0
  window.webContents.on('did-finish-load', () => { if (++loads > 1) { reloads++; if(process.env.LF_QA_STABLE_FIXTURE==='1') rejectRenderer(failure('ENVIRONMENT',`La fixture se recargó durante QA (${reloads})`)) } })
  stage = 'load'
  progress({waiting:'fixture navigation'})
  try { await withRenderer(window.loadURL(url)) } catch(error) { throw failure('ENVIRONMENT', `No se pudo cargar la fixture: ${error.message}`) }
  if (wantsFocus) {
    stage = 'focus'
    window.focus()
    window.webContents.focus()
    progress({waiting:'effective-window-focus'})
    while (!(window.isFocused() && await window.webContents.executeJavaScript('document.hasFocus()', true))) {
      if(window.isDestroyed() || window.webContents.isDestroyed()) throw failure('ENVIRONMENT','Ventana cerrada esperando foco')
      await new Promise(resolve => setTimeout(resolve, 50))
    }
  }
  // Solo la fixture que lo solicita envía teclas nativas al dispatcher del Editor.
  phase('execute')
  stage = 'native-key-ready'
  await window.webContents.executeJavaScript('window.__lfNativeKeyReady || null', true)
  const keySteps = await window.webContents.executeJavaScript('window.__lfNativeKeySteps || null', true)
  if (Array.isArray(keySteps) && keySteps.length) {
    const debug = window.webContents.debugger
    debug.attach('1.3')
    try {
      for (const [index, step] of keySteps.entries()) {
        stage = `native-key:${index}`
        progress({index})
        if (typeof step.key !== 'string' || typeof step.code !== 'string' || !Number.isInteger(step.keyCode)) throw new Error('Tecla de QA inválida')
        if (step.focus) {
          const focused = await window.webContents.executeJavaScript(`(() => { const el=document.querySelector(${JSON.stringify(step.focus)}); if (!el) return {exists:false}; el.focus(); return {exists:true,active:document.activeElement===el,documentFocused:document.hasFocus(),disabled:!!el.disabled} })()`, true)
          if (!focused.active || focused.disabled || (wantsFocus && !focused.documentFocused)) throw failure('ENVIRONMENT', `Foco del paso ${index}: ${JSON.stringify(focused)}`)
        }
        const params = {key:step.key, code:step.code, windowsVirtualKeyCode:step.keyCode, modifiers:step.modifiers || 0, isKeypad:!!step.keypad, location:step.keypad ? 3 : 0}
        // El texto declarado se envía por el protocolo nativo: sin insertText sintético ni mock de CodeMirror.
        if (typeof step.text === 'string' && step.text.length === 1) params.text = step.text
        await debug.sendCommand('Input.dispatchKeyEvent', {type:'keyDown', ...params})
        await debug.sendCommand('Input.dispatchKeyEvent', {type:'keyUp', ...params})
        const result = await window.webContents.executeJavaScript(`window.__lfNativeKeyAfter?.(${index})`, true)
        if (result?.ok !== true) throw new Error(`Tecla nativa ${index}: ${JSON.stringify(result)}`)
        if (result.capture) {
          const { x,y,width,height,cells,color }=result.capture
          if (![x,y,width,height].every(Number.isInteger)||x<0||y<0||width<=0||height<=0||width>1920||height>1080||!Array.isArray(cells)||cells.length<2||!cells.every(Number.isFinite)||!Array.isArray(color)||color.length!==3) throw Error('Captura de glifos inválida')
          const {data}=await debug.sendCommand('Page.captureScreenshot',{format:'png',clip:{x,y,width,height,scale:1},captureBeyondViewport:false})
          const png=Buffer.from(data,'base64'), image=nativeImage.createFromBuffer(png), size=image.getSize(), pixels=image.toBitmap()
          const counts=cells.slice(0,-1).map((left,i)=>{
            let count=0
            for(let row=0;row<size.height;row++) for(let col=Math.max(0,Math.ceil(left*size.width/width));col<Math.min(size.width,Math.floor(cells[i+1]*size.width/width));col++){
              const pos=(row*size.width+col)*4
              if(Math.abs(pixels[pos+2]-color[0])+Math.abs(pixels[pos+1]-color[1])+Math.abs(pixels[pos]-color[2])<100)count++
            }
            return count
          })
          if(process.env.LF_QA_REPORT_DIR){await mkdir(process.env.LF_QA_REPORT_DIR,{recursive:true});await writeFile(join(process.env.LF_QA_REPORT_DIR,`${resultId}-glyphs.png`),png)}
          if(await window.webContents.executeJavaScript(`window.__lfNativeKeyCapture?.(${JSON.stringify(counts)})`,true)!==true)throw Error('No se verificó captura de glifos')
        }
      }
      await window.webContents.executeJavaScript('window.__lfNativeKeyDone = true', true)
    } finally { debug.detach() }
  }
  // Gestos de diagnóstico solicitados por la fixture: puntero real de Electron, sin dispatchEvent sintético.
  stage = 'native-pointer-ready'
  await window.webContents.executeJavaScript('window.__lfNativePointerReady || null', true)
  const pointerSteps = await window.webContents.executeJavaScript('window.__lfNativePointerSteps || null', true)
  if (Array.isArray(pointerSteps) && pointerSteps.length) {
    const debug = window.webContents.debugger
    debug.attach('1.3')
    try {
      for (const [index, step] of pointerSteps.entries()) {
        stage = `native-pointer:${index}`
        progress({index})
        if (!['mouseMoved', 'mousePressed', 'mouseReleased', 'mouseWheel'].includes(step.type) || !['none', 'left', 'middle', 'right'].includes(step.button)) throw new Error('Paso de puntero de QA inválido')
        const point = await window.webContents.executeJavaScript(`(() => { const el=document.querySelector(${JSON.stringify(step.selector)}),r=el?.getBoundingClientRect(); if (!r) return null; let x=r.left+r.width*${JSON.stringify(step.x ?? .5)},y=r.top+r.height*${JSON.stringify(step.y ?? .5)}; const fraction=${JSON.stringify(step.pathFraction ?? null)}; if(fraction!==null&&typeof el.getPointAtLength==='function'){const p=el.getPointAtLength(el.getTotalLength()*fraction).matrixTransform(el.getScreenCTM());x=p.x;y=p.y} const hit=document.elementFromPoint(x,y); return {x,y,hit:!!hit&&(el===hit||el.contains(hit)||(${JSON.stringify(step.allowCableOverlay === true)}&&!!hit.closest('.animation-cable')&&document.elementsFromPoint(x,y).some(item=>el===item||el.contains(item)))),actual:hit?.outerHTML?.slice(0,240),rect:{left:r.left,top:r.top,width:r.width,height:r.height}} })()`, true)
        if (!point) throw new Error(`No existe el destino del puntero de QA (${step.type} ${step.selector})`)
        if (step.trace) progress({index,selector:step.selector,type:step.type,point})
        if (step.hitTest && !point.hit) throw new Error(`Destino recortado o cubierto (${step.selector}): ${JSON.stringify(point)}`)
        if (step.type === 'mouseWheel' && (!Number.isFinite(step.deltaY) || !Number.isFinite(step.deltaX ?? 0))) throw new Error('Delta de rueda QA inválido')
        await debug.sendCommand('Input.dispatchMouseEvent', { type:step.type, x:point.x, y:point.y, ...(step.type === 'mouseWheel' ? { deltaX:step.deltaX ?? 0, deltaY:step.deltaY } : { button:step.button, buttons:step.buttons || 0, clickCount:step.type === 'mouseMoved' ? 0 : 1 }) })
        if (step.trace) await window.webContents.executeJavaScript('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))', true)
        else await new Promise(resolve => setTimeout(resolve, 35))
        for (const key of step.keys || []) {
          if (!['keyDown','keyUp'].includes(key.type) || typeof key.key !== 'string' || typeof key.code !== 'string' || !Number.isInteger(key.keyCode)) throw new Error('Tecla de gesto QA inválida')
          await debug.sendCommand('Input.dispatchKeyEvent', {type:key.type,key:key.key,code:key.code,windowsVirtualKeyCode:key.keyCode,modifiers:key.modifiers || 0})
        }
        if (step.resize) {
          const {width,height}=step.resize
          if (!Number.isInteger(width) || !Number.isInteger(height) || width<320 || width>1920 || height<240 || height>1080) throw new Error('Tamaño de QA inválido')
          window.setContentSize(width,height)
        }
        if (step.verify) {
          const result = await window.webContents.executeJavaScript(`window.__lfNativePointerAfter?.(${index},${JSON.stringify(point)})`, true)
          if (result?.ok !== true) throw new Error(`Gesto nativo ${index}: ${JSON.stringify(result)}`)
        }
      }
      await window.webContents.executeJavaScript('window.__lfNativePointerDone = true', true)
    } finally { debug.detach() }
  }
  // Solo las fixtures que lo solicitan prueban arrastres nativos del navegador.
  // Un dispatchEvent sintético NO demuestra que el ratón haga Drag & Drop en Electron.
  stage = 'native-dnd'
  const steps = await window.webContents.executeJavaScript('window.__lfNativeDndSteps || null', true)
  if (Array.isArray(steps) && steps.length) {
    const debug = window.webContents.debugger
    debug.attach('1.3')
    try {
      const mouse = (type, x, y, pressed) => debug.sendCommand('Input.dispatchMouseEvent', {
        type, x, y, button: type === 'mouseMoved' ? 'none' : 'left',
        buttons: pressed ? 1 : 0, clickCount: type === 'mouseMoved' ? 0 : 1,
      })
      for (const step of steps) {
        const point = await window.webContents.executeJavaScript(`(() => {
          const find = id => id === '@scene' ? document.querySelector('.sceneroot') :
            [...document.querySelectorAll('.list [role="treeitem"]')].find(el => el.dataset.id === id)
          const a = find(${JSON.stringify(step.from)}), b = find(${JSON.stringify(step.to)})
          if (!a || !b) return null
          const r = a.getBoundingClientRect(), t = b.getBoundingClientRect()
          const fraction = ${step.zone === 'before' ? 0.12 : step.zone === 'after' ? 0.88 : 0.5}
          return { from: {x:r.left + Math.min(46,r.width/2),y:r.top+r.height/2},
            to: {x:t.left+Math.min(46,t.width/2),y:t.top+t.height*fraction} }
        })()`, true)
        if (!point) throw new Error(`Fixture DnD: no existe el origen o destino ${step.from}/${step.to}`)
        const a=point.from, b=point.to
        await mouse('mouseMoved',a.x,a.y,false)
        await mouse('mousePressed',a.x,a.y,true)
        await mouse('mouseMoved',a.x+10,a.y+2,true)
        for (let n=1;n<=6;n++) {
          await mouse('mouseMoved',a.x+10+(b.x-a.x-10)*n/6,a.y+2+(b.y-a.y-2)*n/6,true)
          await new Promise(resolve=>setTimeout(resolve,30))
        }
        await mouse('mouseReleased',b.x,b.y,false)
        await new Promise(resolve=>setTimeout(resolve,110))
        const actual=await window.webContents.executeJavaScript(`window.__lfNativeDndRead?.(${JSON.stringify(step.from)})`,true)
        if (!actual || (step.expectRoot && actual.roots.join(',') !== step.expectRoot) ||
            (Object.hasOwn(step,'expectParent') && actual.parent !== step.expectParent)) {
          throw new Error(`DnD nativo ${step.from} → ${step.to} (${step.zone}) incorrecto: ${JSON.stringify(actual)}; esperado ${JSON.stringify(step)}`)
        }
      }
      await window.webContents.executeJavaScript('window.__lfNativeDndDone = true',true)
    } finally { debug.detach() }
  }
  stage = 'fixture-result'
  progress({waiting:'fixture-result'})
  const result = await withRenderer(window.webContents.executeJavaScript(`new Promise((resolve,reject)=>{
    const id=${JSON.stringify(resultId)}, tag=${JSON.stringify(fixtureProgressTag)}
    let last, observer
    const cleanup=()=>{observer?.disconnect();window.removeEventListener('error',onError);window.removeEventListener('unhandledrejection',onRejection)}
    const fail=error=>{cleanup();reject(error)}
    const onError=event=>{if(event instanceof ErrorEvent)fail(event.error||new Error(event.message))}
    const onRejection=event=>fail(event.reason instanceof Error?event.reason:new Error(String(event.reason)))
    const inspect=()=>{
      const el=document.getElementById(id)
      const snapshot={pass:el?.dataset.pass,stage:el?.dataset.stage || null,checks:el?.dataset.checks || null,text:el?.textContent??null,readyState:document.readyState,codeMirror:!!document.querySelector('.cm-editor')}
      if(snapshot.pass==='true'||snapshot.pass==='false'){cleanup();resolve(snapshot);return}
      const detail=JSON.stringify({...snapshot,text:snapshot.text?.slice(-3000)})
      if(detail!==last){last=detail;console.log(tag+detail)}
    }
    window.addEventListener('error',onError);window.addEventListener('unhandledrejection',onRejection)
    observer=new MutationObserver(inspect)
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-pass','data-stage','data-checks'],childList:true,subtree:true,characterData:true})
    inspect()
  })`, true))
  phase('validate')
  stage = 'validate'
  progress({waiting:'validating fixture result'})
  const parsed = JSON.parse(result.text)
  if (process.env.LF_QA_CAPTURE_DIR) {
    await mkdir(process.env.LF_QA_CAPTURE_DIR, { recursive:true })
    await window.webContents.executeJavaScript('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    await writeFile(join(process.env.LF_QA_CAPTURE_DIR, `${resultId}.png`), (await window.webContents.capturePage()).toPNG())
  }
  if (process.env.LF_QA_PROFILE) window.webContents.session.flushStorageData()
  if (reloads && process.env.LF_QA_STABLE_FIXTURE === '1') throw failure('ENVIRONMENT', `La fixture se recargó durante el QA (${reloads})`)
  return {ok:result.pass==='true' && parsed.pass===true,data:parsed}
}
const execution=run()
// La promesa de run contiene todas las fases, incluso las entradas nativas pendientes.
execution.catch(()=>{})
const guarded=withRenderer(execution)
guarded.catch(async error => {
  // Una inspección posterior a un fallo no debe abrir otra espera sin finalización.
  const data=lastFixtureProgress?{partial:true,progress:lastFixtureProgress}:null
  return {ok:false,status:error?.status??'FAIL',error:String(error?.stack||error),stage,reloads,data}
}).then(async result=>{
  try{if(window&&!window.isDestroyed())window.destroy()}catch(error){result={...result,ok:false,status:'ENVIRONMENT',cleanupError:String(error.stack||error)}}
  await send(result);app.exit(0)
}).catch(error=>{process.stderr.write(`QA finalización: ${error.stack||error}\n`);app.exit(1)})
