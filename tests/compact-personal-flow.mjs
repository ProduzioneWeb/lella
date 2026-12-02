import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-personal-'));
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),sessions=load('lib/browser-session.ts'),forms=load('lib/browser-personal-form.ts'),{POST}=load('app/api/browser/route.ts');
const owner='a'.repeat(64),key=sessions.targetSessionKey(owner,'example.com');let browser;
try{
 await sessions.createBrowser(key,{owner,site:'example.com'});
 const session=sessions.browserSession(key),remote=session.browser.contexts()[0].pages()[0];
 await remote.route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:`<form onsubmit="event.preventDefault();window.submitted=true">
 <input placeholder="Nome" required><input placeholder="Cognome" required><input placeholder="Codice Fiscale" required>
 <input placeholder="Civico"><input placeholder="Zona"><input type="date" placeholder="Data di Nascita"><input type="email" placeholder="Conferma Email"><input type="email" placeholder="Email" required><input type="tel" placeholder="Cellulare" required>
 <button type="button" onclick="window.sms=(window.sms||0)+1;document.querySelector('#otp').disabled=false;document.querySelector('#delivery').textContent='Codice inviato via SMS'">INVIAMI SMS CON CODICE DI CONFERMA</button>
 <p id="delivery"></p><input id="otp" placeholder="Inserisci Codice di Conferma ricevuto via SMS" disabled>
 <button>Invia richiesta definitiva</button></form>`}));
 await remote.goto('https://example.com/application');session.awaitingLogin=true;session.manual=true;session.taskId='fixture-task';
 assert.ok(await forms.needsPersonalEntry(remote));
 const denied=await forms.preparePersonalForm('other',session.liveUrl);assert.equal(denied,null);
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 await context.addCookies([{name:'lella-browser',value:owner,domain:'127.0.0.1',path:'/'}]);
 await page.route('**/api/chat/session',r=>r.fulfill({contentType:'application/json',body:'{}'}));
 await page.route('**/api/threads**',r=>r.fulfill({contentType:'application/json',body:'{"messages":[]}'}));
 await page.route('**/api/browser',async r=>{const response=await POST(new NextRequest(r.request().url(),{method:'POST',headers:{'Content-Type':'application/json',host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000',cookie:'lella-browser='+owner},body:r.request().postData()}));await r.fulfill({status:response.status,contentType:'application/json',body:await response.text()});});
 let resumed=false;
 await page.route('**/api/chat',r=>{const d=r.request().postDataJSON();assert.ok(!JSON.stringify(d).includes('RSSMRA'));assert.ok(!JSON.stringify(d).includes('654321'));resumed=d.messages.at(-1).content.includes('Riprendi attività');return r.fulfill({contentType:'application/x-ndjson',body:[...(!resumed?[{type:'browser',liveUrl:session.liveUrl,actionRequired:true}]:[]),{type:'final',response:{sends:[{id:d.requestId+':0',type:'answer',answersTo:[d.requestId],text:'Modulo pronto.',cards:[]}]}}].map(e=>JSON.stringify(e)).join('\n')+'\n'});});
 await page.goto((process.env.LELLA_TEST_URL||process.env.TEST_ORIGIN||'http://127.0.0.1:3000')+'/app');
 await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Apri il modulo di prova');await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();
 await page.getByRole('button',{name:/Dati richiesti dal sito/}).click();
 const dialog=page.locator('.lella-secure-dialog');await dialog.getByLabel('Nome',{exact:true}).fill('Mario');await dialog.getByLabel('Cognome',{exact:true}).fill('Rossi');await dialog.getByLabel('Codice Fiscale',{exact:true}).fill('RSSMRA00A01F205X');await dialog.getByLabel('Email',{exact:true}).fill('fixture@example.com');await dialog.getByLabel('Cellulare',{exact:true}).fill('3331234567');
 await dialog.getByLabel('Civico',{exact:true}).fill('12');await dialog.getByLabel('Zona',{exact:true}).fill('7');await dialog.getByLabel('Data di Nascita',{exact:true}).fill('1990-01-01');await dialog.getByLabel('Conferma Email',{exact:true}).fill('fixture@example.com');
 mkdirSync('output/playwright',{recursive:true});await page.screenshot({path:'output/playwright/compact-personal-desktop.png'});
 await page.setViewportSize({width:360,height:800});await page.waitForTimeout(200);if(await page.getByRole('button',{name:'Chiudi Home',exact:true}).isVisible())await page.getByRole('button',{name:'Chiudi Home',exact:true}).click();await page.screenshot({path:'output/playwright/compact-personal-mobile.png'});assert.ok(await dialog.evaluate(n=>n.getBoundingClientRect().width<=360));
 await dialog.getByRole('button',{name:'Inserisci dati e richiedi SMS'}).click();
 await dialog.getByLabel('Inserisci Codice di Conferma ricevuto via SMS',{exact:true}).fill('654321');
 assert.equal(await remote.evaluate(()=>window.sms),1);assert.equal(await remote.evaluate(()=>!!window.submitted),false);
 const completed=page.waitForResponse(r=>r.url().endsWith('/api/browser')&&r.request().postDataJSON()?.action==='personal-submit');await dialog.getByRole('button',{name:'Inserisci codice',exact:true}).click();assert.equal((await completed).status(),200);await dialog.waitFor({state:'hidden'});
 await page.getByText('Modulo pronto.').nth(1).waitFor();assert.equal(await remote.locator('#otp').inputValue(),'654321');assert.equal(await remote.evaluate(()=>!!window.submitted),false);
 assert.ok(resumed);assert.ok(!JSON.stringify(await page.evaluate(()=>Object.values(localStorage))).includes('654321'));
 console.log('PASS personal details → explicit SMS request → separate OTP → same task; no final submission or secrets in chat/storage; desktop/mobile.');
}finally{await browser?.close();await sessions.closeBrowser(owner);rmSync(dir,{recursive:true,force:true});}
