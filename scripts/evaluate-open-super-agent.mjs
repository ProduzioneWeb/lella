// Scripted driver comparison, not a model-driven task or a production account.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {moduleLoader} from '../tests/server-module-loader.mjs';
const source=path.resolve(process.argv[2]||'/tmp/lella-osa-evaluation');
const profile=mkdtempSync(path.join(tmpdir(),'lella-osa-chrome-'));
const results=[];
let context;
try{
 context=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,viewport:{width:1280,height:800},args:['--remote-debugging-port=0']});
 const page=context.pages()[0];
 await page.route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><style>body{margin:0;height:2600px;font:20px system-ui}#menu{position:fixed;left:50px;top:100px;width:250px;height:220px;overflow:auto}button{display:block;height:50px;width:220px}#qr{position:absolute;top:1800px}</style><h1>Disposable takeover fixture</h1><div id="menu">${Array.from({length:30},(_,i)=>`<button onclick="document.body.dataset.choice='${i}'">Provider ${i}</button>`).join('')}</div><label>OTP<input autocomplete="one-time-code" id="otp"></label><button type="button" id="pay">Paga ora</button><div id="qr">QR target</div>`}));
 await page.goto('https://example.com/takeover-fixture');
 const helper=body=>new Promise((resolve,reject)=>{
  const proc=spawn('python3',[path.join(source,'osa/computer/cdp_helper.py')],{env:{PATH:process.env.PATH,OSA_CDP_PROFILE:profile},stdio:['pipe','pipe','pipe']});
  let out='',err='';proc.stdout.on('data',d=>out+=d);proc.stderr.on('data',d=>err+=d);
  const timeout=setTimeout(()=>proc.kill(),15000);
  proc.on('error',reject);proc.on('close',code=>{clearTimeout(timeout);if(code)reject(Error(err||`Helper exited ${code}`));else try{resolve(JSON.parse(out));}catch(e){reject(e);}});proc.stdin.end(JSON.stringify(body));
 });
 const session={id:'fixture',provider:'local',manual:true,awaitingLogin:true,browser:context.browser()};
 const load=moduleLoader({[path.resolve('lib/browser-session.ts')]:{ownedBrowserSession:()=>session},[path.resolve('lib/browser-active-page.ts')]:{activeBrowserPage:()=>page}});
 const input=values=>load('lib/browser-interaction.ts').browserInteraction('fixture',{action:'input',liveUrl:'fixture',...values});
 for(const [name,wheel] of [['lella',()=>input({kind:'scroll',x:120,y:180,delta:650})],['open-super-agent',()=>helper({op:'wheel',direction:'down',amount:7})]]){
  await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('#menu').scrollTop=0;});
  const start=performance.now();await wheel();await page.waitForTimeout(100);
  const state=await page.evaluate(()=>({page:scrollY,menu:document.querySelector('#menu').scrollTop}));
  results.push({driver:name,test:'nested menu at pointer',pass:state.menu>400&&state.page===0,ms:Math.round(performance.now()-start),state});
 }
 await page.evaluate(()=>window.scrollTo(0,0));
 await helper({op:'scroll',direction:'down'});await helper({op:'scroll',direction:'down'});await helper({op:'scroll',direction:'down'});
 results.push({driver:'open-super-agent',test:'document scroll reaches QR fixture',pass:await page.locator('#qr').evaluate(el=>el.getBoundingClientRect().top<innerHeight)});
 await page.evaluate(()=>{window.scrollTo(0,0);document.querySelector('#otp').value='fixture-otp-678901';});
 const snapshot=await helper({op:'snapshot'});
 results.push({driver:'open-super-agent',test:'manually entered OTP omitted from snapshot',pass:!JSON.stringify(snapshot).includes('fixture-otp-678901')});
 const ref=await page.locator('#pay').getAttribute('data-osa-ref');assert.ok(ref);
 const inspected=await helper({op:'inspect',ref:Number(ref),mode:'click'});
 results.push({driver:'open-super-agent',test:'Italian button classified for confirmation',pass:inspected.submit===true});
 const output={source,results,scope:'Unmodified upstream CDP helper against disposable real Chrome. Upstream full-app approval and VNC viewer not exercised by this script.'};
 writeFileSync('docs/verification/open-super-agent-driver-2026-11-19.json',JSON.stringify(output,null,2)+'\n');
 console.log(JSON.stringify(output,null,2));
}finally{await context?.close();rmSync(profile,{recursive:true,force:true});}
