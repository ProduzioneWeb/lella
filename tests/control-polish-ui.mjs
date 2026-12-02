import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {chromium,webkit} from 'playwright-core';
const engine=process.env.LELLA_TEST_UI_ENGINE||'chromium';
const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{headless:true}:{channel:'chrome',headless:true});
const out=process.cwd()+'/output/playwright/control-polish';mkdirSync(out,{recursive:true});
try {
 for(const width of [1440,360]) {
  const context=await browser.newContext({viewport:{width,height:900}});let voiceRequests=0;
  await context.route('**/api/**',route=>{if(new URL(route.request().url()).pathname==='/api/voice')voiceRequests++;return route.fulfill({json:{messages:[],threads:[],jobs:[],files:[],projects:[],items:[],connected:[],activities:[],tasks:[],actions:[],sessions:[],accounts:[],logins:[],payments:[],approvals:[],vault:[]}});});
  // Local WebRTC stand-in: verifies call UI without real microphone or provider access.
  await context.addInitScript(()=>{
   Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{const track={enabled:true,stop(){}};return {getTracks:()=>[track],getAudioTracks:()=>[track]};}}});
   window.RTCPeerConnection=class {addTrack(){}createDataChannel(){return this.channel={readyState:'connecting',send(){},close(){}};}async createOffer(){return {type:'offer',sdp:'test'};}async setLocalDescription(value){this.localDescription=value;}async setRemoteDescription(){this.channel.readyState='open';this.channel.onopen();}close(){}};
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:3000/app');
  const composer=page.locator('.aw-composer'),voice=page.getByRole('button',{name:'Parla con Lella',exact:true}),send=page.getByRole('button',{name:'Invia messaggio',exact:true}),input=page.getByRole('textbox',{name:'Messaggio a Lella'});
  await voice.waitFor();await page.evaluate(()=>document.fonts.ready);
  async function checkGeometry(){
   const geometry=await composer.locator(':scope > button,:scope > .aw-voice > button').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect(),icon=node.querySelector('svg').getBoundingClientRect();return {name:node.getAttribute('aria-label'),w:r.width,h:r.height,y:r.y+r.height/2,icon:icon.width,dx:icon.x+icon.width/2-r.x-r.width/2,dy:icon.y+icon.height/2-r.y-r.height/2};}));
   assert.equal(geometry.length,4);for(const g of geometry){assert.ok(g.w>=44&&g.h>=44,JSON.stringify(g));assert.equal(g.icon,20,JSON.stringify(g));assert.ok(Math.abs(g.dx)<.6&&Math.abs(g.dy)<.6,JSON.stringify(g));assert.ok(Math.abs(g.y-geometry[0].y)<.6,JSON.stringify(geometry));}
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  await checkGeometry();assert.ok(await send.isDisabled());
  await page.screenshot({path:`${out}/${engine}-${width}-chat.png`});
  await composer.screenshot({path:`${out}/${engine}-${width}-composer.png`});
  assert.ok((await voice.getAttribute('title')).includes('conversazione vocale'));
  await voice.focus();assert.equal(await voice.evaluate(n=>getComputedStyle(n).outlineStyle),'solid');await page.keyboard.press('Enter');
  await page.getByRole('button',{name:'Avvia chiamata',exact:true}).waitFor();assert.equal(await voice.getAttribute('aria-expanded'),'true');
  assert.ok(await page.locator('#'+(await voice.getAttribute('aria-controls')).replaceAll(':','\\:')).isVisible());
  const start=page.getByRole('button',{name:'Avvia chiamata',exact:true});const startBox=await start.boundingBox();assert.ok(startBox.width>44&&startBox.height>=44);
  await checkGeometry();await page.screenshot({path:`${out}/${engine}-${width}-voice.png`});
  assert.equal(voiceRequests,0,'disclosure must not start audio or contact provider');
  await voice.click();await input.fill('Una richiesta di prova\ncon una seconda riga');await checkGeometry();assert.ok(await send.isEnabled());
  await page.emulateMedia({reducedMotion:'reduce'});await voice.focus();assert.equal(await voice.evaluate(n=>getComputedStyle(n).transitionDuration),'0s');
  await page.locator('.lella-app').evaluate(n=>n.setAttribute('data-theme','light'));await page.screenshot({path:`${out}/${engine}-${width}-light.png`});
  await voice.click();await start.click();await page.getByRole('status').getByText('In chiamata',{exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector('[role=timer]')?.textContent.includes('0:01'));
  assert.equal(await page.getByRole('timer').getAttribute('aria-live'),'off');assert.equal(await page.getByRole('status').getByText('In chiamata',{exact:true}).innerText(),'In chiamata');
  await page.getByRole('button',{name:'Disattiva microfono',exact:true}).click();await page.getByRole('button',{name:'Attiva microfono',exact:true}).waitFor();
  await page.getByRole('button',{name:'Termina',exact:true}).click();await start.waitFor();assert.equal(voiceRequests,1);
  assert.deepEqual(errors,[]);await context.close();
  console.log(`PASS ${engine} ${width}: centered 20px icons, shared 44px targets, accessible voice disclosure, no provider call, keyboard focus, multiline, reduced motion and light layout`);
 }
}finally{await browser.close();}
