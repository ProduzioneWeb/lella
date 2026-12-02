import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-personal-'));
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),sessions=load('lib/browser-session.ts'),forms=load('lib/browser-documents.ts'),{POST}=load('app/api/browser/route.ts'),upload=load('app/api/browser/documents/route.ts');
const owner='a'.repeat(64),key=sessions.targetSessionKey(owner,'example.com');let browser;
try{
 await sessions.createBrowser(key,{owner,site:'example.com'});
 const session=sessions.browserSession(key),remote=session.browser.contexts()[0].pages()[0];
 await remote.route('https://example.com/**',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:`<form onsubmit="event.preventDefault();window.submitted=true"><fieldset><label>Carta di identità fronte e retro<input type="file" accept=".pdf" required></label>max 1MB</fieldset><fieldset><label>Tessera sanitaria<input type="file" accept=".pdf" required></label>max 1MB</fieldset><button>Invia richiesta definitiva</button></form>`}));
 await remote.goto('https://example.com/application');session.awaitingLogin=true;session.manual=true;session.taskId='fixture-task';
 
 const denied=await forms.prepareDocuments('other',session.liveUrl);assert.equal(denied,null);
 browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 await context.addCookies([{name:'lella-browser',value:owner,domain:'127.0.0.1',path:'/'}]);
 await page.route('**/api/chat/session',r=>r.fulfill({contentType:'application/json',body:'{}'}));
 await page.route('**/api/threads**',r=>r.fulfill({contentType:'application/json',body:'{"messages":[]}'}));
 await page.route(/\/api\/browser(?:\?|$)/,async r=>{const response=await POST(new NextRequest(r.request().url(),{method:'POST',headers:{'Content-Type':'application/json',host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000',cookie:'lella-browser='+owner},body:r.request().postData()}));await r.fulfill({status:response.status,contentType:'application/json',body:await response.text()});});
 await page.route(/\/api\/browser\/documents(?:\?|$)/,async r=>{const response=await upload.POST(new NextRequest(r.request().url(),{method:'POST',headers:{'Content-Type':r.request().headers()['content-type'],host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000',cookie:'lella-browser='+owner},body:r.request().postDataBuffer()}));await r.fulfill({status:response.status,contentType:'application/json',body:await response.text()});});
 let resumed=false;
 await page.route(/\/api\/chat(?:\?|$)/,r=>{const d=r.request().postDataJSON();assert.ok(!JSON.stringify(d).includes('RSSMRA'));assert.ok(!JSON.stringify(d).includes('654321'));resumed=d.messages.at(-1).content.includes('Riprendi attività');return r.fulfill({contentType:'application/x-ndjson',body:[...(!resumed?[{type:'browser',liveUrl:session.liveUrl,actionRequired:true}]:[]),{type:'final',response:{sends:[{id:d.requestId+':0',type:'answer',answersTo:[d.requestId],text:'Modulo pronto.',cards:[]}]}}].map(e=>JSON.stringify(e)).join('\n')+'\n'});});
 await page.goto((process.env.LELLA_TEST_URL||process.env.TEST_ORIGIN||'http://127.0.0.1:3000')+'/app',{waitUntil:'domcontentloaded',timeout:120000});
 await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Apri il modulo di prova');await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();
 await page.getByRole('button',{name:/Documenti richiesti/}).click();
 const dialog=page.locator('.lella-secure-dialog');
 for(const label of ['Carta di identità fronte e retro','Tessera sanitaria'])await dialog.getByLabel(label,{exact:true}).setInputFiles({name:'synthetic.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 synthetic')});
 mkdirSync('output/playwright',{recursive:true});await page.screenshot({path:'output/playwright/documents-desktop.png'});
 await page.setViewportSize({width:360,height:800});await page.screenshot({path:'output/playwright/documents-mobile.png'});assert.ok(await dialog.evaluate(n=>n.getBoundingClientRect().width<=360));
 await dialog.getByRole('button',{name:'Allega i documenti al sito',exact:true}).click();await dialog.waitFor({state:'hidden'});
 assert.equal(await remote.locator('input[type=file]').evaluateAll(inputs=>inputs.filter(n=>n.files.length===1).length),2);assert.equal(await remote.evaluate(()=>!!window.submitted),false);
 console.log('PASS document card → multipart protected endpoint → matching browser fields → task resume; no final submission; desktop/mobile.');

}finally{await browser?.close();await sessions.closeBrowser(key);rmSync(dir,{recursive:true,force:true});}
