import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {moduleLoader} from '../tests/server-module-loader.mjs';
process.loadEnvFile('.env.local');process.env.LELLA_BROWSER_PROVIDER='local';process.env.LELLA_LOCAL_BROWSER_MODE='headless';
const load=moduleLoader(),session=load('lib/browser-session.ts'),{browserInteraction}=load('lib/browser-interaction.ts'),store=load('lib/agent/secure-store.ts');
const owner='local-verification-'+randomUUID();let token;
try{
 const result=await session.createBrowser(undefined,{owner,site:'example.com'});token=result.token;const page=session.browserSession(token).browser.contexts()[0].pages()[0];
 await page.goto('https://example.com',{waitUntil:'domcontentloaded'});assert.match(await page.title(),/Example Domain/);await page.getByRole('link').click();await page.waitForURL('https://www.iana.org/help/example-domains');assert.match(await page.title(),/Example Domains/);
 await page.setContent('<h1>Controlled test</h1><label>Choice<select><option value="">Choose</option><option value="a">Option A</option></select></label><label>Email<input type="email"></label><button onclick="document.querySelector(\'h1\').textContent=\'Confirmed locally\'">Submit request</button>');
 await page.getByLabel('Choice').selectOption('a');assert.equal(await page.getByLabel('Choice').inputValue(),'a');
 await assert.rejects(browserInteraction(owner,{liveUrl:result.liveUrl,action:'input',kind:'key',key:'Tab'}),/controllo manuale/);
 const control=await browserInteraction(owner,{liveUrl:result.liveUrl,action:'take-control'});await page.getByLabel('Email').focus();await browserInteraction(owner,{liveUrl:result.liveUrl,action:'input',controlRevision:control.controlRevision,kind:'text',text:'fixture@example.com'});
 const frame=await browserInteraction(owner,{liveUrl:result.liveUrl,action:'frame'});assert.match(frame.image,/^data:image\/jpeg;base64,/);
 await browserInteraction(owner,{liveUrl:result.liveUrl,action:'resume'});assert.equal(await page.getByLabel('Email').inputValue(),'fixture@example.com');
 const {observeControls}=load('lib/browser-controls.ts'),{requestApproval,approveAction}=load('lib/browser-approval.ts');const controls=await observeControls(page);const target=controls.find(c=>c.label==='Submit request');assert.ok(target);const approval=await requestApproval(owner,result.liveUrl,page,target.id);assert.equal(await page.locator('h1').innerText(),'Controlled test');await approveAction(owner,approval.id);assert.equal(await page.locator('h1').innerText(),'Confirmed locally');
 console.log('PASS local Chrome: public navigation, dropdown, screenshot, gated takeover, resume, approval before fixture submission.');
}finally{if(token)await session.closeBrowser(token);for(const name of ['sessions','approvals','local-context:example.com'])store.removeSecure(owner,name);}
