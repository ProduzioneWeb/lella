// UI fixtures test response composition; live provider behavior is checked separately.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/api/chat',async route=>{
 const body=route.request().postDataJSON(),id=body.requestId,last=body.messages.at(-1).content;
 const slow=last.includes('itinerario');
 const cards=slow?[{type:'summary',title:'Un pomeriggio a Milano',markdown:'## Centro storico\n\nPasseggiata in piazza Duomo e sosta in Galleria.\n\n## Brera\n\nVisita il quartiere a piedi, poi fermati per un caffè.'}]:[{type:'products',title:'Tre soggiorni a confronto',columns:['Nome','Prezzo','Distanza'],rankingColumn:'Prezzo',rows:[{cells:['Hotel Aurora','€189 a notte','500 m'],link:{label:'Prenota',url:'https://example.com/aurora'}},{cells:['Casa Brera','€215 a notte','800 m'],link:{label:'Prenota',url:'https://example.com/brera'}},{cells:['Suite Milano','€240 a notte','1,2 km'],link:{label:'Prenota',url:'https://example.com/suite'}}],comment:'Sceglierei Hotel Aurora per il prezzo e la posizione.'}];
 await new Promise(r=>setTimeout(r,slow?1200:100));
 await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'final',requestId:id,text:slow?'Ecco un itinerario a piedi per il tuo pomeriggio.':'Sceglierei Hotel Aurora per la posizione centrale. Vuoi procedere con la prenotazione?',response:{sends:[{id:id+':0',type:'answer',answersTo:[id],text:slow?'Ecco un itinerario a piedi per il tuo pomeriggio.':'Sceglierei Hotel Aurora per la posizione centrale. Vuoi procedere con la prenotazione?',cards}]}})+'\n'});
});
await page.goto('http://127.0.0.1:3000/app');
const input=page.getByRole('textbox',{name:'Messaggio a Lella'});
await input.fill('Prepara un itinerario a Milano');await page.getByRole('button',{name:'Invia messaggio'}).click();
await page.waitForTimeout(450); // Separate turns; a burst within 400ms is intentionally batched.
await input.fill('Confronta tre hotel');await page.getByRole('button',{name:'Invia messaggio'}).click();
await page.locator('.aw-product-tiles').waitFor();
await page.getByRole('heading',{name:'Un pomeriggio a Milano'}).waitFor();
assert.equal(await page.locator('.aw-result').count(),2);
assert.equal(await page.locator('.aw-result blockquote').count(),1);
assert.equal(await page.locator('.aw-photo-empty').count(),3);
assert.equal(await page.locator('.aw-task-status').count(),0);
await page.screenshot({path:'output/playwright/chat-results-desktop.png',fullPage:true});
await page.setViewportSize({width:360,height:800});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
await page.screenshot({path:'output/playwright/chat-results-mobile.png',fullPage:true});
assert.deepEqual(errors,[]);
await browser.close();console.log('Concurrent answers, quotes, table, placeholders, mobile overflow: passed');
