import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync('/tmp/lella-private-files-');process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),s=load('lib/browser-session.ts'),personal=load('lib/browser-personal-form.ts'),profile=load('lib/agent/private-profile.ts'),docs=load('lib/browser-documents.ts');
const owner='private-files-test',key=s.targetSessionKey(owner,'example.com');
try{
 await s.createBrowser(key,{owner,site:'example.com'});const session=s.browserSession(key),page=session.browser.contexts()[0].pages()[0];session.taskId='fixture-task';session.awaitingLogin=true;
 await page.route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:'<form></form>'}));await page.goto('https://example.com/form');
 await page.setContent('<form><label>Nome<input required></label><label>Cognome<input required></label><label>Email<input type=email required></label></form>');
 let c=await personal.preparePersonalForm(owner,session.liveUrl);await personal.submitPersonalForm(owner,c.id,['Test','Person','test@example.com'],true);
 await page.setContent('<form><label>Nome<input required></label><label>Cognome<input required></label><label>Conferma Email<input type=email required></label><label>Zona<input maxlength=1 pattern="[0-9]"></label></form>');
 assert.equal(await personal.fillKnownPersonalFields(page,owner,[]),3);assert.equal(await page.getByLabel('Conferma Email').inputValue(),'test@example.com');assert.equal(await page.getByLabel('Zona').inputValue(),'');
 assert.deepEqual(profile.rememberedPersonal('different-owner','https://example.com'),{});assert.deepEqual(profile.rememberedPersonal(owner,'https://other.example'),{});assert.equal(profile.personalKey('Codice di verifica'),null);
 await page.setContent('<form><fieldset><label>Identity document<input type=file accept=".pdf" required></label>max 1MB</fieldset><fieldset><label>Other document<input type=file accept="image/png"></label></fieldset></form>');session.awaitingLogin=true;
 c=await docs.prepareDocuments(owner,session.liveUrl);assert.equal(c.fields.length,2);assert.equal(c.fields[0].maxBytes,1048576);
 const file=()=>new Map([['0',{name:'fixture.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nsynthetic fixture')}]]);
 await assert.rejects(()=>docs.submitDocuments('other',c.id,file()));
 await assert.rejects(()=>docs.submitDocuments(owner,c.id,new Map([['0',{name:'big.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(1048577)}]])));
 const result=await docs.submitDocuments(owner,c.id,file());assert.equal(result.taskId,'fixture-task');assert.equal(result.attached,1);assert.equal(await page.locator('input[type=file]').first().evaluate(n=>n.files.length),1);assert.equal(session.awaitingLogin,false);
 session.awaitingLogin=true;c=await docs.prepareDocuments(owner,session.liveUrl);assert.equal(c.fields.length,1);await page.getByLabel('Other document').evaluate(n=>n.name='changed');await assert.rejects(()=>docs.submitDocuments(owner,c.id,new Map([['0',{name:'a.png',mimeType:'image/png',buffer:Buffer.from([137,80,78,71,13,10,26,10])}]])));
 console.log('PASS remembered profile isolation, email alias, missing-only fill, upload mapping, limits, owner and stale-field rejection; no form submission');
}finally{await s.closeBrowser(key);rmSync(dir,{recursive:true,force:true});}
