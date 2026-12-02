import sharp from 'sharp';
import {chromium,webkit} from 'playwright-core';import {NextRequest} from 'next/server.js';import {randomBytes} from 'node:crypto';import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';import assert from 'node:assert/strict';import {moduleLoader} from './server-module-loader.mjs';
if(process.env.LELLA_TEST_BROWSER_PROVIDER==='openbot')process.loadEnvFile('.env.local');
const dir=mkdtempSync(path.join(tmpdir(),'lella-handoff-ui-'));process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER=process.env.LELLA_TEST_BROWSER_PROVIDER||'local';const load=moduleLoader(),sessions=load('lib/browser-session.ts'),{POST}=load('app/api/browser/route.ts');const owner=randomBytes(32).toString('hex'),key=sessions.targetSessionKey(owner,'example.com');let browser;mkdirSync('output/playwright',{recursive:true});
try{const {liveUrl}=await sessions.createBrowser(key,{owner,site:'example.com'}),session=sessions.browserSession(key);const journal=load('lib/agent/task-journal.ts');const job=journal.beginJob(owner,'example.com',{goal:'Apri il servizio di prova'},'main');session.taskId=job.id;job.sessionKey=key;job.status='awaiting_input';journal.checkpointJob(owner,job);const remote=session.browser.contexts()[0].pages()[0];await remote.route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{font:24px system-ui;background:#fafafa;padding:40px;min-height:1800px}input,button{display:block;font:inherit;margin:20px 0;padding:12px}</style><h1>Verifica accesso — portale di prova</h1><p>Inserisci il codice ricevuto.</p><form onsubmit="event.preventDefault();document.body.dataset.verified=\'yes\';document.querySelector(\'h1\').textContent=\'Accesso verificato\'"><label>Codice di verifica<input autocomplete="one-time-code"></label><button>Verifica</button></form>'}));await remote.goto('https://example.com/login');await sessions.requestBrowserLogin(key);
 browser=process.env.LELLA_TEST_UI_ENGINE==='webkit'?await webkit.launch({headless:true}):await chromium.launch({channel:'chrome',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000}});await context.addCookies([{name:'lella-browser',value:owner,domain:'127.0.0.1',path:'/'}]);const page=await context.newPage();const errors=[],reloadCancellations=[];let reloading=false;page.on('pageerror',e=>{if(reloading&&process.env.LELLA_TEST_UI_ENGINE==='webkit'&&e.message.includes('/api/browser?workspace=personal due to access control checks.'))reloadCancellations.push(e.message);else errors.push(e.message);});
 let slowScroll=false,scrollCalls=0,framesDuringScroll=0,holdText=false,releaseText,notifyText;const textStarted=new Promise(resolve=>notifyText=resolve);
 await page.route(/\/api\/browser(?:\?|$)/,async route=>{const request=route.request();const body=request.postDataJSON();if(holdText&&body.kind==='text'){holdText=false;notifyText();await new Promise(resolve=>releaseText=resolve);}if(slowScroll&&body.action==='frame')framesDuringScroll++;if(slowScroll&&body.kind==='scroll'){scrollCalls++;await new Promise(r=>setTimeout(r,150));}const response=await POST(new NextRequest(request.url(),{method:'POST',headers:{'Content-Type':'application/json',host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000',cookie:'lella-browser='+owner},body:request.postData()}));await route.fulfill({status:response.status,headers:{'Content-Type':'application/json'},body:await response.text()});});
 await page.route('**/api/chat/session',r=>r.fulfill({contentType:'application/json',body:'{}'}));
 let resumed=false;await page.route(/\/api\/chat(?:\?|$)/,route=>{const request=route.request().postDataJSON();const isResume=request.messages.at(-1).content.includes('Riprendi attività');if(isResume){resumed=true;assert.ok(request.messages.at(-1).content.includes(job.id));}const id=request.requestId;const events=[...(!isResume?[{type:'browser',liveUrl,taskId:job.id,actionRequired:true,manualRequired:request.messages.at(-1).content.includes('ancora')}]:[]),{type:'final',text:isResume?'Continuo dalla pagina verificata.':'Serve una verifica di accesso.',response:{sends:[{id:id+':0',type:'answer',answersTo:[id],text:isResume?'Continuo dalla pagina verificata.':'Serve una verifica di accesso.',cards:[]}]}}];return route.fulfill({contentType:'application/x-ndjson',body:events.map(e=>JSON.stringify(e)).join('\n')+'\n'});});
 await page.goto((process.env.LELLA_TEST_URL||'http://127.0.0.1:3000')+'/app');await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Apri il servizio di prova');await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();await page.getByRole('button',{name:'Intervieni nel browser',exact:true}).first().waitFor();await page.locator('.aw-local-browser img').waitFor();await page.screenshot({path:'output/playwright/browser-handoff-desktop.png'});
 for(const [width,label] of [[768,'tablet'],[360,'mobile']]){await page.setViewportSize({width,height:800});await page.waitForTimeout(300);await page.locator('.lc-browser-session').evaluate(el=>el.scrollIntoView({block:'center'}));await page.waitForTimeout(150);await page.screenshot({path:`output/playwright/browser-handoff-${label}.png`});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));for(const button of await page.locator('.lc-browser-toolbar button:visible').all()){const rect=await button.boundingBox();assert.ok(rect.width>=44&&rect.height>=44);}}await page.setViewportSize({width:1440,height:1000});
 await page.locator('.aw-local-browser img').evaluate(img=>img.dataset.instance='persistent-viewer');
 // Safari can report a background/occluded document while a control action
 // arrives. An explicit takeover still has to obtain its interactive frame.
 await page.evaluate(()=>Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}));
 const takeoverStarted=performance.now();await page.getByRole('button',{name:'Intervieni nel browser',exact:true}).first().click();const modal=page.getByRole('dialog',{name:'Browser espanso'});await modal.waitFor();await modal.locator('img').waitFor();const takeoverMs=Math.round(performance.now()-takeoverStarted);assert.equal(await modal.locator('img').getAttribute('data-instance'),'persistent-viewer','Takeover remounted the viewer');await modal.locator('[data-control-ready=true]').waitFor();const readyMs=Math.round(performance.now()-takeoverStarted);await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});assert.equal(session.manual,true);assert.equal(await modal.getByText('Controlli alternativi',{exact:true}).count(),0);assert.equal(await modal.getByText('Testo nel campo selezionato',{exact:true}).count(),0);await page.screenshot({path:'output/playwright/browser-manual-desktop.png'});
 await modal.locator('.aw-browser-canvas').focus();await page.keyboard.press('Shift+Escape');assert.equal(await modal.getByRole('button',{name:'Riduci browser'}).evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});assert.equal(session.manual,true);assert.equal(await page.locator('.aw-local-browser img').getAttribute('data-instance'),'persistent-viewer','Collapse remounted the viewer');
 await page.waitForFunction(()=>Object.entries(sessionStorage).some(([key,value])=>key.startsWith('lella-handoffs:')&&JSON.parse(value).length===1));
 // WebKit reports cancelled intercepted fetches as access-control errors while
 // unloading. Track that specific reload-only diagnostic separately. All other
 // page errors still fail, including every error during manual interaction.
 reloading=true;await page.reload();await page.getByRole('button',{name:'Apri controllo manuale',exact:true}).waitFor();reloading=false;assert.equal(session.manual,true);assert.equal(await page.getByRole('dialog',{name:'Browser espanso'}).isVisible(),false);
 await page.getByRole('button',{name:'Apri controllo manuale',exact:true}).click();await modal.waitFor();await modal.locator('img').waitFor();
 // Reconnect like a server restart: CDP preserves the page, but viewportSize is null.
 const reconnected=process.env.LELLA_TEST_BROWSER_PROVIDER==='openbot'?await load('lib/openbot/client.ts').connectComputer(session.id):await chromium.connectOverCDP(session.cdpUrl);
 session.browser=reconnected;
 assert.equal(reconnected.contexts()[0].pages().find(p=>p.url().includes('example.com/login')).viewportSize(),null);
 // Fit the complete remote viewport even in a short desktop window.
 const picture=modal.locator('img');
 const waitForRenderedPage=async()=>{
  const active=load('lib/browser-active-page.ts').activeBrowserPage(session);
  // Wheel dispatch completes before Chromium finishes its scroll animation.
  await active.evaluate(()=>new Promise(resolve=>{let last=scrollY,quiet=performance.now();function check(){if(scrollY!==last){last=scrollY;quiet=performance.now();}if(performance.now()-quiet>200)resolve(true);else requestAnimationFrame(check);}check();}));
  const bytes=await active.screenshot({scale:'css',type:'jpeg',quality:75});
  const expected=await sharp(bytes).raw().toBuffer();
  // JPEG metadata may differ even when every decoded pixel is identical.
  const deadline=Date.now()+5000;let shown;
  while(Date.now()<deadline){shown=await picture.getAttribute('src');const pixels=await sharp(Buffer.from(shown.split(',')[1],'base64')).raw().toBuffer();if(pixels.equals(expected))return;await page.waitForTimeout(100);}
  writeFileSync('output/playwright/handoff-expected.jpg',bytes);writeFileSync('output/playwright/handoff-displayed.jpg',Buffer.from(shown.split(',')[1],'base64'));throw Error('The displayed browser pixels did not update to the settled remote page');
 };
 const imageRect=()=>picture.evaluate(img=>{const r=img.getBoundingClientRect();const w=Number(img.getAttribute('width')),h=Number(img.getAttribute('height'));const scale=img.classList.contains('aw-page-fit')?Math.min(r.width/w,r.height/h):r.width/w;return {x:r.x+(r.width-w*scale)/2,y:r.y+(r.height-h*scale)/2,width:w*scale,height:h*scale};});
 const point=async(x,y)=>{const r=await imageRect();const v=await remote.evaluate(()=>({width:innerWidth,height:innerHeight}));return {x:r.x+x*r.width/v.width,y:r.y+y*r.height/v.height};};
 await page.setViewportSize({width:1440,height:700});await page.waitForTimeout(300);
 const fitted=await imageRect(),canvasRect=await modal.locator('.aw-browser-canvas').boundingBox();
 assert.ok(fitted.height<=canvasRect.height+1,'Remote viewport clipped vertically');
 assert.ok(fitted.width<=canvasRect.width+1,'Remote viewport clipped horizontally');
 await remote.evaluate(()=>{const b=document.createElement('button');b.id='bottom-control';b.textContent='Bottom control';b.style.cssText='position:fixed;bottom:0;left:100px;margin:0';b.onclick=()=>document.body.dataset.bottomClicked='yes';document.body.append(b);window.scrollTo(0,document.body.scrollHeight);});
 await page.waitForTimeout(400);
 const bottomBox=await remote.locator('#bottom-control').boundingBox();const bottomPoint=await point(bottomBox.x+20,bottomBox.y+15);
 await page.mouse.click(bottomPoint.x,bottomPoint.y);await remote.waitForFunction(()=>document.body.dataset.bottomClicked==='yes');
 await page.screenshot({path:'output/playwright/browser-manual-short-desktop.png'});
 await modal.getByRole('button',{name:'Ingrandisci pagina',exact:true}).click();await page.waitForTimeout(200);
 const localCanvas=modal.locator('.aw-browser-canvas');assert.ok(await localCanvas.evaluate(el=>el.scrollHeight>el.clientHeight));
 const beforeRemote=await remote.evaluate(()=>scrollY);const visibleCanvas=await localCanvas.boundingBox();
 await page.mouse.move(visibleCanvas.x+100,visibleCanvas.y+100);await page.mouse.wheel(0,150);
 await page.waitForFunction(()=>document.querySelector('dialog .aw-browser-canvas').scrollTop>50);
 assert.equal(await remote.evaluate(()=>scrollY),beforeRemote,'Zoom should pan the image before scrolling the remote page');
 await modal.getByRole('button',{name:'Adatta pagina',exact:true}).click();
 await remote.evaluate(()=>{document.querySelector('#bottom-control').remove();window.scrollTo(0,0);});
 await page.setViewportSize({width:1440,height:1000});await page.waitForTimeout(300);
 const input=await remote.getByLabel('Codice di verifica').boundingBox();const inputPoint=await point(input.x+10,input.y+10);await page.mouse.click(inputPoint.x,inputPoint.y);await page.keyboard.press('Tab');await remote.waitForFunction(()=>document.activeElement?.tagName==='BUTTON');await page.keyboard.press('Shift+Tab');await remote.waitForFunction(()=>document.activeElement?.tagName==='INPUT');const typingStarted=performance.now();await page.keyboard.type('123456');await remote.waitForFunction(()=>document.querySelector('input').value==='123456');const typingMs=Math.round(performance.now()-typingStarted);
 // Only the already-sent character may finish after collapse. Unsent typing
 // must not replay when the same viewer is expanded again.
 holdText=true;await page.keyboard.type('abcdef');await textStarted;
 await modal.getByRole('button',{name:'Riduci browser'}).click();assert.equal(session.manual,true);
 await page.getByRole('button',{name:'Apri controllo manuale',exact:true}).click();await modal.waitFor();releaseText();
 await remote.waitForFunction(()=>document.querySelector('input').value==='123456a');await page.waitForTimeout(250);
 assert.equal(await remote.locator('input').inputValue(),'123456a','Stale queued typing replayed after collapse');
 await modal.locator('.aw-browser-canvas').focus();await page.keyboard.press('Backspace');await remote.waitForFunction(()=>document.querySelector('input').value==='123456');
 await page.keyboard.press('Enter');await remote.waitForFunction(()=>document.body.dataset.verified==='yes');await picture.hover();await page.mouse.wheel(0,500);await remote.waitForFunction(()=>window.scrollY>0);await page.mouse.wheel(0,-800);await remote.waitForFunction(()=>window.scrollY===0);

 // A nested provider menu must scroll at the pointer, not the document.
 await remote.evaluate(()=>{const menu=document.createElement('div');menu.id='providers';menu.style.cssText='position:fixed;left:300px;top:70px;width:280px;height:250px;overflow:auto;background:white;z-index:100';menu.innerHTML=Array.from({length:30},(_,i)=>`<button style="height:50px;width:240px;margin:0" onclick="document.body.dataset.provider='${i}'">Provider ${i}</button>`).join('');document.body.append(menu);});
 await page.waitForTimeout(350);
 const menuPoint=await point(430,150);await page.mouse.move(menuPoint.x,menuPoint.y);await page.mouse.wheel(0,650);
 await remote.waitForFunction(()=>document.querySelector('#providers').scrollTop>400);
 assert.equal(await remote.evaluate(()=>window.scrollY),0);
 const visibleOption=await remote.getByRole('button',{name:'Provider 14',exact:true}).boundingBox();
 const optionPoint=await point(visibleOption.x+20,visibleOption.y+20);await page.mouse.click(optionPoint.x,optionPoint.y);
 await remote.waitForFunction(()=>document.body.dataset.provider==='14');
 // Under network latency, wheel input is bounded and preview frames continue.
 slowScroll=true;
 await picture.evaluate(async(img)=>{const box=img.getBoundingClientRect();const scale=Math.min(box.width/1280,box.height/800);const r={left:box.left+(box.width-1280*scale)/2,top:box.top+(box.height-800*scale)/2,width:1280*scale,height:800*scale};for(let i=0;i<50;i++){img.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,clientX:r.left+430*r.width/1280,clientY:r.top+150*r.height/800,deltaY:12}));await new Promise(resolve=>setTimeout(resolve,10));}});
 await page.waitForTimeout(550);slowScroll=false;
 assert.ok(scrollCalls<=5,`Unbounded scroll queue: ${scrollCalls}`);assert.ok(framesDuringScroll>=2,`Preview starved: ${framesDuringScroll}`);
 console.log(JSON.stringify({fiftyWheelEventsRemoteCommands:scrollCalls,previewFramesDuringSlowScroll:framesDuringScroll}));

 // Scrollbar dragging uses the same coordinate mapping as clicks.
 await remote.evaluate(()=>{document.querySelector('#providers').remove();window.scrollTo(0,0);document.body.insertAdjacentHTML('beforeend','<div id="drag" style="position:fixed;top:70px;left:300px;width:280px;height:250px;overflow:scroll;background:#eee"><div style="height:2000px">Scrollable panel</div></div>');const style=document.createElement('style');style.textContent='#drag::-webkit-scrollbar{width:20px}#drag::-webkit-scrollbar-thumb{background:#444}';document.head.append(style);});
 await page.waitForTimeout(350);
 if(process.env.LELLA_TEST_BROWSER_PROVIDER!=='openbot')await remote.evaluate(()=>{const el=document.querySelector('#drag');const thumb=document.createElement('div');thumb.style.cssText='position:fixed;left:560px;top:70px;width:20px;height:32px;background:#444';thumb.onpointerdown=e=>{thumb.setPointerCapture(e.pointerId);thumb.onpointermove=ev=>{el.scrollTop=(ev.clientY-70)*8;};};thumb.onpointerup=()=>{thumb.onpointermove=null;};el.append(thumb);});
 const dragStart=await point(570,85),dragEnd=await point(570,240);await page.mouse.move(dragStart.x,dragStart.y);await page.mouse.down();await page.mouse.move(dragEnd.x,dragEnd.y,{steps:8});await page.mouse.up();
 await remote.waitForFunction(()=>document.querySelector('#drag').scrollTop>500,{},{timeout:5000}).catch(async e=>{console.log('DRAG STATE',await remote.locator('#drag').evaluate(el=>({scroll:el.scrollTop,rect:el.getBoundingClientRect().toJSON(),width:el.clientWidth})),await modal.locator('[role=alert]').allTextContents());throw e;});
 await remote.evaluate(()=>document.querySelector('#drag').remove());

 // Cross-document scrolling reaches a login marker inside a real iframe.
 await remote.evaluate(()=>{const frame=document.createElement('iframe');frame.id='login-frame';frame.style.cssText='position:fixed;left:80px;top:60px;width:500px;height:320px;border:0;z-index:200';frame.srcdoc='<style>body{margin:0;height:1600px;background:#eef}#qr{margin-top:650px;height:120px;background:#222;color:white}</style><h1>Login fixture</h1><div id="qr">QR login location (fixture)</div>';document.body.append(frame);window.scrollTo(0,0);});
 await remote.frameLocator('#login-frame').locator('#qr').waitFor();await page.waitForTimeout(350);
 const iframePoint=await point(300,200);await page.mouse.move(iframePoint.x,iframePoint.y);await page.mouse.wheel(0,600);
 await remote.waitForFunction(()=>document.querySelector('#login-frame').contentWindow.scrollY>=500);
 assert.equal(await remote.evaluate(()=>scrollY),0,'Iframe wheel scrolled the parent');
 const qr=await remote.frameLocator('#login-frame').locator('#qr').boundingBox();assert.ok(qr.y>=60&&qr.y<380,'QR login area was not reachable');
 await waitForRenderedPage();await page.screenshot({path:'output/playwright/browser-iframe-scroll.png'});
 await remote.evaluate(()=>document.querySelector('#login-frame').remove());
 await modal.getByRole('button',{name:'Ho finito, continua'}).click();await page.getByText('Continuo dalla pagina verificata.',{exact:true}).waitFor();assert.equal(resumed,true);assert.ok(!(await page.locator('.aw-conversation').innerText()).includes('Riprendi attività'));assert.ok(!(await page.locator('.aw-conversation').innerText()).includes(job.id));assert.equal(await page.locator('.aw-user-message').count(),1);assert.equal(session.manual,false);assert.equal(session.awaitingLogin,false);await page.setViewportSize({width:360,height:800});await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Apri ancora il servizio di prova');await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();await page.getByRole('button',{name:'Intervieni nel browser',exact:true}).first().click();await modal.waitFor();await modal.locator('img').waitFor();await page.waitForTimeout(900);assert.equal(await remote.evaluate(()=>innerWidth),360);
 // Touch scrolling must reach the remote document rather than move the modal.
 await remote.evaluate(()=>window.scrollTo(0,0));
 const mobileImage=await picture.boundingBox();const tx=mobileImage.x+mobileImage.width/2,ty=mobileImage.y+Math.min(200,mobileImage.height-20);
 if(process.env.LELLA_TEST_UI_ENGINE==='webkit'){
  await picture.evaluate((img,{tx,ty})=>{img.setPointerCapture=()=>{};img.releasePointerCapture=()=>{};for(const [type,y] of [['pointerdown',ty],['pointermove',ty-100],['pointerup',ty-100]])img.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,pointerType:'touch',clientX:tx,clientY:y,button:0}));},{tx,ty});
 }else{const touch=await context.newCDPSession(page);
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:tx,y:ty}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx,y:ty-100}]});
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}
 await remote.waitForFunction(()=>window.scrollY>0);
await waitForRenderedPage();assert.equal(await page.locator('.aw-secure-bubble').count(),0);await page.screenshot({path:'output/playwright/browser-manual-mobile.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));await page.locator('.aw-client').evaluate(el=>el.setAttribute('data-theme','light'));await page.screenshot({path:'output/playwright/browser-manual-mobile-light.png'});assert.deepEqual(errors,[]);assert.ok(!(await page.locator('.aw-conversation').innerText()).includes('123456'));console.log(JSON.stringify({reloadCancellationDiagnostics:reloadCancellations.length,takeoverToFirstFrameMs:takeoverMs,takeoverToInteractiveFrameMs:readyMs,sixCharactersUiToBrowserMs:typingMs}));console.log('PASS desktop/mobile: nested menu scroll + option selection + scrollbar drag + touch swipe + bounded slow-network scroll + real screenshot + reload during manual control + click + secret input + Enter + same-task resume through rendered UI; no secret in chat, no overflow or interaction JS errors (reload cancellation diagnostics reported separately).');
}finally{await browser?.close();await sessions.closeBrowser(key);rmSync(dir,{recursive:true,force:true});}
