import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
mkdirSync('output/playwright',{recursive:true});
try{for(const width of [1440,360]){
 const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage();
 await page.addInitScript(()=>localStorage.setItem('lella-home-panels-v1',JSON.stringify({panels:[{id:'fixture-weather',title:'Meteo nella tua zona',prompt:'Meteo',error:'Aggiornamento non riuscito',status:'live',updated:Date.now(),cadence:86400000,reply:{sends:[{id:'w',type:'answer',text:'19°C, sereno',cards:[]}]}}]})));
 await page.route('**/api/**',async r=>{
 const url=new URL(r.request().url());let b={};try{b=r.request().postDataJSON()||{};}catch{}
 if(url.pathname==='/api/chat')return r.fulfill({contentType:'application/x-ndjson',body:[{type:'browser',liveUrl:'http://127.0.0.1:3000/api/browser/local/fixture',taskId:'fixture',actionRequired:true,paymentRequired:true},{type:'final',response:{sends:[{id:b.requestId+':0',type:'answer',answersTo:[b.requestId],text:'La pagina è pronta. Puoi inserire i dati richiesti nel modulo riservato sotto il browser.',cards:[]}]}}].map(e=>JSON.stringify(e)+'\n').join('')});
 if(b.action==='frame')return r.fulfill({json:{site:'checkout.example.test',width:1200,height:400,image:'data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="400"><rect width="1200" height="400" fill="#f1f4fb"/><rect width="1200" height="60" fill="#fbe44c"/><text x="48" y="40" font-family="Arial" font-size="24" fill="#173c7b">Pagina di prova · checkout</text><text x="60" y="160" font-family="Arial" font-size="38" fill="#151931">Riepilogo della richiesta</text><text x="60" y="210" font-family="Arial" font-size="22" fill="#454b61">Anteprima sintetica per verificare il layout</text><rect x="60" y="260" rx="24" width="200" height="48" fill="#174cc6"/></svg>').toString('base64')}});
 if(b.action==='payment-prepare')return r.fulfill({json:{id:'test',site:'checkout.example.test',payment:true,button:'Inserisci nella pagina',fields:[{id:'name',kind:'cc-name',label:'Nome sulla carta'},{id:'number',kind:'cc-number',label:'Numero carta'},{id:'expiry',kind:'cc-exp',label:'Scadenza'},{id:'cvv',kind:'cc-csc',label:'CVV'}]}});
 return r.fulfill({json:{ok:true,actions:[],messages:[],jobs:[],routines:[],approvals:[],vault:[],payments:[]}});
 });
 page.on('pageerror',e=>console.log('PAGE',e.message));await page.goto(process.env.LELLA_TEST_URL||'http://127.0.0.1:3000/app');await page.screenshot({path:`output/playwright/workspace-initial-${width}.png`});await page.locator('.aw-composer textarea').fill('Puoi aiutarmi con questa richiesta?');await page.locator('.aw-composer button[type=submit]').click();await page.getByRole('button',{name:/Dati carta/}).waitFor({timeout:15000}).catch(async e=>{console.log(await page.locator('body').innerText());await page.screenshot({path:'output/playwright/workspace-failed.png'});throw e;});
 await page.evaluate(()=>document.querySelector('.aw-conversation').scrollTop=0);
 await page.screenshot({path:`output/playwright/workspace-reference-${width}.png`});
 const composer=await page.locator('.aw-composer').boundingBox();
 assert.ok(composer.width<=521,`Composer too wide: ${composer.width}`);
 if(width===1440){
  const sidebar=page.locator('aside.lc-contextual-home');await sidebar.waitFor({state:'visible'});
  assert.ok(Math.abs((await sidebar.boundingBox()).width-403.2)<2);
  await page.getByRole('button',{name:'Nascondi pannello laterale',exact:true}).click();await sidebar.waitFor({state:'hidden'});
  await page.getByRole('button',{name:'Mostra pannello laterale',exact:true}).focus();await page.keyboard.press('Enter');await sidebar.waitFor({state:'visible'});
  await page.setViewportSize({width:768,height:1000});await sidebar.waitFor({state:'hidden'});
  await page.screenshot({path:'output/playwright/workspace-reference-768.png'});
  await page.setViewportSize({width:1440,height:1000});await sidebar.waitFor({state:'visible'});
 }

 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.getByRole('button',{name:/Dati carta/}).click();await page.getByRole('dialog',{name:'Dati carta'}).waitFor();await page.getByLabel('Nome sulla carta',{exact:true}).waitFor();await page.screenshot({path:`output/playwright/workspace-secure-${width}.png`});
 await page.getByRole('button',{name:'Chiudi modulo riservato'}).click();
 await page.getByRole('button',{name:'Espandi browser'}).click();await page.getByRole('dialog',{name:'Browser espanso'}).waitFor();await page.getByRole('button',{name:'Riduci browser'}).click();
 if(width===360)await page.getByRole('button',{name:'Home',exact:true}).click();await page.screenshot({path:`output/playwright/sidebar-correction-${width}.png`});await page.getByRole('button',{name:'Nuovo pannello',exact:true}).click();await page.locator('.aw-panel-mode').waitFor();await context.close();
}console.log('PASS: desktop/mobile, no overflow, secure modal and browser expansion');}finally{await browser.close();}
