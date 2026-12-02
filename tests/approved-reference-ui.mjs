// Isolated visual/interaction fixtures. No real appointments, accounts, or model calls.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1672,height:941},reducedMotion:'reduce'});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const output='output/approved-reference';await fs.mkdir(output,{recursive:true});
try {
 const fixture=await context.newPage();await fixture.setViewportSize({width:780,height:344});await fixture.setContent('<html lang="it"><style>body{margin:0;font:22px system-ui;background:#e4e9f8;color:#161a34;padding:32px}small{font-size:14px}h1{font-size:42px;max-width:360px;line-height:1.1}p{font-size:16px}</style><small>PORTALE DI PROVA · SOLO TEST</small><h1>Prenota una visita</h1><p>Ambiente controllato per verificare il layout.</p></html>');const screenshot=(await fixture.screenshot()).toString('base64');await fixture.close();
 const id='e'.repeat(32);let selections=[];
 await page.route('**/api/**',async route=>{
  const url=new URL(route.request().url()),path=url.pathname;let data={actions:[],connections:[],files:[]};
  if(path==='/api/workspaces')data={projects:[]};
  if(path==='/api/profile')data={profile:{name:'Utente di prova'}};
  if(path==='/api/threads')data={messages:[]};
  if(path==='/api/browser')data={jobs:[],approvals:[],vault:[]};
  if(path==='/api/tasks')data={jobs:[],routines:[{id:'one',title:'Visita oculistica (prova)',enabled:true,cron:'30 14 * * *'},{id:'two',title:'Riunione team (prova)',enabled:true,cron:'0 10 * * *'},{id:'three',title:'Allenamento (prova)',enabled:true,cron:'0 19 * * *'}]};
  if(path==='/api/managed')data={state:'running',title:'example.com · Portale di prova',image:'data:image/png;base64,'+screenshot};
  if(path==='/api/chat'){
   const body=route.request().postDataJSON();const requestId=body.requestId;selections.push(body.messages.at(-1).content);
   const events=[{type:'browser',liveUrl:`http://127.0.0.1:3000/api/managed/view/${id}`,taskId:'visual-test'}, {type:'final',text:'Ho trovato diverse disponibilità. Ecco le prime:',response:{sends:[{id:requestId+':0',type:'answer',answersTo:[requestId],text:'Ho trovato diverse disponibilità. Ecco le prime:',cards:[{type:'schedule',title:'Disponibilità di prova',items:['Mar 5 nov, 10:00','Mer 6 nov, 14:30','Gio 7 nov, 09:00'].map(when=>({title:'Visita oculistica (prova)',when,location:'Milano · ambiente di prova',link:{label:'Fonte di prova',url:'https://example.com'}}))}]}]}}];
   return route.fulfill({contentType:'application/x-ndjson',body:events.map(e=>JSON.stringify(e)).join('\n')+'\n'});
  }
  return route.fulfill({json:data});
 });
 await page.goto('http://127.0.0.1:3000/app/personal/chat');
 const input=page.getByRole('textbox',{name:'Messaggio a Lella'});await input.fill('Prenota una visita oculistica a Milano la prossima settimana.');await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();
 await page.locator('.lr-schedule').waitFor();await page.locator('.aw-browser-canvas img').waitFor();await page.waitForTimeout(400);
 const composer=await page.locator('.aw-composer').boundingBox();assert.ok(composer.y>780);
 assert.ok((await page.locator('.lc-browser-session').boundingBox()).width<=391);assert.equal(await page.locator('.aw-browser-square').evaluate(el=>getComputedStyle(el).aspectRatio),'2 / 1');
 for (const [width,height] of [[1672,941],[1440,1000],[768,1000],[360,800]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(200);await page.screenshot({path:`${output}/chat-${width}.png`});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }
 await page.setViewportSize({width:1440,height:1000});
 // Details and source remain available without inflating every row.
 const detail=page.locator('.lr-schedule-details').first();await detail.locator('summary').click();assert.equal(await detail.getAttribute('open'),'');assert.equal(await detail.locator('a').getAttribute('href'),'https://example.com');await detail.locator('summary').click();
 await page.getByRole('button',{name:'Scegli Visita oculistica (prova), Mer 6 nov, 14:30',exact:true}).click();await page.waitForTimeout(750);assert.ok(selections.at(-1).includes('Mer 6 nov, 14:30'));
 await input.fill('Bozza personale');await page.getByRole('button',{name:'Business',exact:true}).click();await page.waitForURL('**/business/chat');assert.equal(await input.inputValue(),'');await input.fill('Bozza lavoro');await page.getByRole('button',{name:'Personale',exact:true}).click();await page.waitForURL('**/personal/chat');assert.equal(await input.inputValue(),'Bozza personale');
 const brand=page.getByLabel('Apri navigazione Lella');if(!await page.locator('#home-panels-personal').isVisible()){await brand.click();await page.locator('.lc-navigation').getByRole('button',{name:'Home',exact:true}).click();}await brand.click();await page.locator('.lc-navigation').getByRole('button',{name:'Home',exact:true}).click();await page.locator('#home-panels-personal').waitFor({state:'hidden'});assert.equal(await input.inputValue(),'Bozza personale');await brand.click();await page.locator('.lc-navigation').getByRole('button',{name:'Home',exact:true}).click();await page.locator('#home-panels-personal').waitFor();
 await brand.click();await page.keyboard.press('Escape');assert.equal(await page.locator('.lc-navigation').getAttribute('open'),null);assert.equal(await brand.evaluate(el=>el===document.activeElement),true);
 await page.getByRole('button',{name:'Cerca nello spazio selezionato'}).click();await page.getByRole('dialog').filter({has:page.getByRole('heading',{name:'Cerca',exact:true})}).waitFor();await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Espandi browser',exact:true}).click();await page.getByRole('dialog',{name:'Browser espanso'}).waitFor();await page.keyboard.press('Escape');
 await page.setViewportSize({width:360,height:800});await page.locator('.lc-mobile-navigation').getByRole('button',{name:'Home',exact:true}).click();await page.locator('dialog.lc-contextual-home[open]').waitFor();await page.screenshot({path:`output/approved-reference/home-360.png`});await page.keyboard.press('Escape');
 await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});const violations=await page.evaluate(async()=>{const result=await axe.run(document.querySelector('.lella-app'),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}));});assert.deepEqual(violations,[]);assert.deepEqual(errors,[]);
 console.log('PASS: 1672/1440/768/360 screenshots, no overflow, bottom composer, compact browser, schedule selection + sources, workspace draft isolation, Home drawer/collapse, navigation Escape, search, browser expand, WCAG A/AA scan. Synthetic fixtures only.');
}catch(error){await page.screenshot({path:output+'/failure.png'});console.log(await page.locator('button').allTextContents());throw error;}finally{await browser.close();}
