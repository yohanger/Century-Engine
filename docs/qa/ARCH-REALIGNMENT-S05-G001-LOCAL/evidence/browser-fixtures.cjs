// @author: ArielByx
// Fecha: 29/11/2026
// Descripcion del archivo: Registra el estado y la salida de fixtures WebGL existentes en Edge local.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
async function run() {
  const [url,id,mode] = process.argv.slice(2);
  const browser = await chromium.launch({channel:'msedge',headless:true,args:['--enable-gpu']});
  const page = await browser.newPage({viewport:{width:800,height:620}});
  page.on('console',m=>{if (['warning','error'].includes(m.type())) console.error(m.text());});
  page.on('pageerror', e=>console.error(e));
  try {
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:180000});
    const done=await page.waitForFunction(({id,mode})=>{
      const result=document.getElementById(id);
      if (!result) return false;
      const ready=mode==='vendor'?result.textContent.trim().startsWith('{'):!!result.dataset.pass;
      return ready&&result.textContent;
    },{id,mode},{timeout:240000,polling:1000});
    const result=JSON.parse(await done.jsonValue());
    console.log(JSON.stringify(result,null,2));
    if(!result.pass) process.exitCode=1;
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
