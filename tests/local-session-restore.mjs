import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-restore-'));process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const sessions=moduleLoader()('lib/browser-session.ts');const owner='restore-fixture',key=sessions.targetSessionKey(owner,'example.com');
try{
 await sessions.createBrowser(key,{owner,site:'example.com'});const original=sessions.browserSession(key);
 await original.browser.contexts()[0].addCookies([{name:'fixture',value:'session-preserved',domain:'example.com',path:'/',secure:true}]);
 original.awaitingLogin=true;original.awaitingPayment=true;original.manualRequired=true;original.taskId='fixture-task';
 sessions.persistSession(key,original);await sessions.saveLocalState(original);
 const liveUrl=original.liveUrl;
 globalThis.lellaBrowserSessions.delete(key);
 await sessions.restoreOwnerSessions(owner);const restored=sessions.browserSession(key);
 assert.ok(restored);assert.equal(restored.liveUrl,liveUrl);assert.equal(restored.taskId,'fixture-task');assert.equal(restored.awaitingPayment,true);assert.equal(restored.awaitingLogin,true);
 assert.equal((await restored.browser.contexts()[0].cookies()).find(c=>c.name==='fixture')?.value,'session-preserved');
 assert.equal(sessions.ownedBrowserSession('different-owner',liveUrl),undefined);
 const page=restored.browser.contexts()[0].pages().at(-1);await page.route('https://example.com/**',r=>r.fulfill({body:'<h1>Retained</h1>'}));await page.goto('https://example.com/');assert.match(await page.evaluate(()=>document.cookie),/fixture=session-preserved/);
 await original.browser.close();globalThis.lellaBrowserSessions.delete(key);await sessions.restoreOwnerSessions(owner);assert.equal(sessions.browserSession(key),null);
 console.log('PASS original local browser reconnects; closed browser is not silently replaced.');
}finally{await sessions.closeBrowser(owner).catch(()=>{});rmSync(dir,{recursive:true,force:true});}
