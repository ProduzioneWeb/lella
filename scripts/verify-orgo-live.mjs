// Explicit operator-run verification against an already approved, unexpired computer.
// No rentals, renewal, external submissions or model requests.
import fs from 'node:fs';import assert from 'node:assert/strict';import {moduleLoader} from '../tests/server-module-loader.mjs';
const load=moduleLoader(),store=load('lib/agent/secure-store.ts'),session=load('lib/browser-session.ts'),{browserInteraction}=load('lib/browser-interaction.ts');
const ticket=new URL(fs.readFileSync('/tmp/lella-orgo-setup-url','utf8')).searchParams.get('ticket');const owner='orgo-live-verification';const binding=store.getSecure('orgo-provisioning',ticket);if(!binding)throw Error('Explicit provisioning record required');store.putSecure(owner,'orgo-computer',binding);process.env.LELLA_BROWSER_PROVIDER='orgo';
let token;
try{
 const result=await session.createBrowser(undefined,{owner,site:'example.com'});token=result.token;const page=session.browserSession(token).browser.contexts()[0].pages().at(-1);
 await page.goto('https://example.com',{waitUntil:'domcontentloaded'});
 await page.setContent('<h1>Lella controlled test</h1><label>Email<input type="email" id="email"></label><button onclick="document.querySelector(\'h1\').textContent=\'Confirmed locally\'">Submit request</button>');
 await assert.rejects(browserInteraction(owner,{liveUrl:result.liveUrl,action:'input',kind:'key',key:'Tab'}),/controllo manuale/);
 const control=await browserInteraction(owner,{liveUrl:result.liveUrl,action:'take-control'});await page.locator('#email').focus();await browserInteraction(owner,{liveUrl:result.liveUrl,action:'input',controlRevision:control.controlRevision,kind:'text',text:'fixture@example.com'});assert.equal(await page.locator('#email').inputValue(),'fixture@example.com');
 const frame=await browserInteraction(owner,{liveUrl:result.liveUrl,action:'frame'});assert.match(frame.image,/^data:image\/jpeg;base64,/);assert.equal(frame.width,1280);
 const resumed=await browserInteraction(owner,{liveUrl:result.liveUrl,action:'resume'});assert.equal(resumed.resumed,true);assert.equal(await page.locator('#email').inputValue(),'fixture@example.com');assert.equal(session.browserSession(token).manual,false);
 const {observeControls}=load('lib/browser-controls.ts');const {requestApproval,approveAction}=load('lib/browser-approval.ts');const controls=await observeControls(page);const submit=controls.find(c=>c.label==='Submit request');assert.ok(submit);const approval=await requestApproval(owner,result.liveUrl,page,submit.id);assert.equal(await page.locator('h1').innerText(),'Lella controlled test');await approveAction(owner,approval.id);assert.equal(await page.locator('h1').innerText(),'Confirmed locally');
 await page.goto('https://example.com',{waitUntil:'domcontentloaded'});await page.screenshot({path:'output/orgo-browser-live.png'});
 console.log('PASS: real Orgo navigation, frame, gated input, takeover, resume preserving fields, and approval before controlled local submission.');
}finally{if(token)await session.closeBrowser(token);for(const name of ['orgo-computer','sessions','approvals'])store.removeSecure(owner,name);}
