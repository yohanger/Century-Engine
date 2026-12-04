// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Opera los controles del banco histórico y conserva el diagnóstico emitido por la aplicación.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const output = fs.mkdtempSync(path.join(__dirname,'gameplay-'));
async function main() {
  const executablePath=process.env.CENTURY_BENCH_BROWSER;
  const browser = await chromium.launch({
    ...(executablePath?{executablePath}:{channel:'msedge'}),
    headless:process.env.CENTURY_BENCH_HEADFUL!=='1', args:['--enable-gpu']
  });
  const page = await browser.newPage({viewport:{width:1366,height:680},deviceScaleFactor:1});
  page.setDefaultTimeout(90000);
  const log = text => fs.appendFileSync(path.join(output,'fixture.log'), text+'\n');
  page.on('pageerror',e=>log(String(e)));
  page.on('console',m=>{if (['warning','error'].includes(m.type())) log(m.text());});
  const click = async id => {log(id); await page.locator('#'+id).click();};
  const select = (id,value) => page.locator('#'+id).selectOption(value);
  async function until(expression) {
    await page.waitForFunction(condition => {
      const t=document.getElementById('diagnostics')?.textContent;
      if(!t?.trim().startsWith('{')) return false;
      const d=JSON.parse(t);
      const v=condition.path.split('.').reduce((obj,k)=>obj?.[k],d);
      return v===condition.value;
    },expression,{timeout:120000,polling:500});
  }
  try {
    await page.goto('http://127.0.0.1:46175/examples/playground/index.html');
    await page.bringToFront();
    await until({path:'spatial.ready',value:true});
    for(let i=0;i<6;i++) {
      const [cw,ch]=await page.locator('#viewport').evaluate(e=>[e.width,e.height]);
      if(cw===749 && ch===334) break;
      const {width,height}=page.viewportSize();
      await page.setViewportSize({width:width+Math.round((749-cw)/0.55),height:height+Math.round((334-ch)/0.77)});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    }
    const backend=await page.locator('#viewport').evaluate(e=>{const g=e.getContext('webgl2'),ext=g.getExtension('WEBGL_debug_renderer_info');return {unmaskedRenderer:ext&&g.getParameter(ext.UNMASKED_RENDERER_WEBGL),width:e.width,height:e.height,userAgent:navigator.userAgent,focus:document.hasFocus()};});
    const cdp=await browser.newBrowserCDPSession();
    const {gpu}=await cdp.send('SystemInfo.getInfo');
    backend.graphicsProcessRenderer=gpu.auxAttributes?.glRenderer;
    backend.browserVersion=browser.version();
    await cdp.detach();
    backend.headless=process.env.CENTURY_BENCH_HEADFUL!=='1';
    fs.writeFileSync(path.join(output,'backend.json'),JSON.stringify(backend,null,2));
    if(![backend.unmaskedRenderer,backend.graphicsProcessRenderer].some(value=>/Intel.*605/i.test(value||'')))
      throw Error('Se requiere el backend Intel UHD 605: '+JSON.stringify(backend));
    await select('sky-source','CapturedScene'); await click('sky-capture'); await click('sky-apply');
    await click('environment-visibility');
    await until({path:'environment.adapter.visibilityValid',value:true});
    await select('lightmap-mode','hybrid'); await click('lightmap-build');
    await until({path:'lightmaps.registry.valid',value:true});
    await select('indirect-mode','on'); await click('indirect-build');
    await until({path:'indirect.registry.valid',value:true});
    for(const shape of ['Sphere','Box']){
      await select('capture-shape',shape);
      for(const [k,v] of Object.entries({id:'room-'+shape.toLowerCase(),x:-2,y:1.5,z:0,a:4,b:2,c:4,rx:0,ry:0,rz:0,priority:1,blend:1}))
        await page.locator('#capture-'+k).fill(String(v));
      await click('capture-set');
    }
    await click('capture-build'); await select('environment-mode','on');
    await until({path:'environment.adapter.residentCaptures',value:2});
    await until({path:'lightmaps.adapter.boundMeshes',value:6});
    await click('gameplay-benchmark');
    await page.waitForFunction(()=>{const t=document.getElementById('gameplay-status').textContent;return /complete|abort/i.test(t)&&!t.includes('pendiente');},null,{timeout:300000,polling:1000});
    const download=page.waitForEvent('download');
    await click('export');
    await (await download).saveAs(path.join(output,'gameplay.json'));
  } finally {
    fs.writeFileSync(path.join(output,'diagnostics.json'),await page.locator('#diagnostics').textContent({timeout:5000}).catch(()=> ''));
    log(await page.locator('#log').textContent({timeout:5000}).catch(()=> ''));
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
