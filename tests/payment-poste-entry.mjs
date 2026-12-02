import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-poste-fixture-'));
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),sessions=load('lib/browser-session.ts'),payments=load('lib/browser-payment.ts');
const owner='poste-fixture',key=sessions.targetSessionKey(owner,'acquistionline.poste.it');
try{
 await sessions.createBrowser(key,{owner,site:'acquistionline.poste.it'});
 const session=sessions.browserSession(key),page=session.browser.contexts()[0].pages()[0];
 await page.route('https://acquistionline.poste.it/**',r=>r.fulfill({contentType:'text/html',body:`
 <label><input type="radio" name="method" checked>Postepay</label>
 <label><input id="general" type="radio" name="method" onchange="document.querySelector('#restricted').hidden=true;document.querySelector('#all').hidden=false">Tutti i circuiti</label>
 <div id="restricted"><input autocomplete="cc-number" aria-invalid="true"></div>
 <div id="all" hidden><input autocomplete="cc-name"><input autocomplete="email" type="email"><input autocomplete="cc-number"><input autocomplete="cc-exp" placeholder="MM/AA" onkeyup="this.dataset.keyboard='yes'" onblur="if(this.dataset.keyboard!=='yes')this.value='';this.setAttribute('aria-invalid',String(!/^\\d{2}\\/\\d{2}$/.test(this.value)))"><input autocomplete="cc-csc"></div>
 `}));
 await page.goto('https://acquistionline.poste.it/fixture');
 session.awaitingLogin=true;session.awaitingPayment=true;
 const challenge=await payments.preparePayment(owner,session.liveUrl);
 assert.equal(await page.locator('#general').isChecked(),true);
 assert.deepEqual(challenge.fields.map(f=>f.kind),['cc-name','email','cc-number','cc-exp','cc-csc']);
 const values=['Test Person','test@example.com','4111 1111 1111 1111','12/2030','123'];
 await payments.fillPayment(owner,challenge.id,values);
 assert.ok(values.every(v=>v===''));
 assert.equal(await page.locator('#all [autocomplete=cc-exp]').inputValue(),'12/30');
 assert.equal(await page.locator('#all [autocomplete=cc-number]').inputValue(),'4111111111111111');
 assert.equal(session.awaitingLogin,false);
 session.awaitingLogin=true;session.awaitingPayment=true;
 await page.locator('#all [autocomplete=cc-number]').evaluate(e=>e.addEventListener('blur',()=>{e.value='';e.setAttribute('aria-invalid','true')}));
 const retry=await payments.preparePayment(owner,session.liveUrl),rejected=['Test Person','test@example.com','4111111111111111','12/30','123'];
 await assert.rejects(()=>payments.fillPayment(owner,retry.id,rejected),/Modulo riservato:/);
 assert.ok(rejected.every(v=>v===''));assert.equal(session.awaitingLogin,true);assert.equal(session.awaitingPayment,true);
 console.log('PASS Poste general-card selection, keyboard expiry mask, normalized expiry/PAN, rejection stays paused, secret cleanup. No live merchant contacted.');
}finally{await sessions.closeBrowser(owner);rmSync(dir,{recursive:true,force:true});}
