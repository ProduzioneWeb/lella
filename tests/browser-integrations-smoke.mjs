import assert from 'node:assert/strict';
import {Stagehand} from '@browserbasehq/stagehand';
import {moduleLoader} from './server-module-loader.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';
const directory=mkdtempSync(path.join(tmpdir(),'lella-engines-'));process.env.LELLA_SECURE_DIRECTORY=directory;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),sessions=load('lib/browser-session.ts');let stagehand;
const key='integration-test-session';
try{
 await sessions.createBrowser(key,{owner:'integration-test-owner',site:'example.com'});const session=sessions.browserSession(key);assert.ok(session.cdpUrl);
 const page=session.browser.contexts()[0].pages()[0];await page.route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:'<h1>Fixture</h1><label>Citizenship<select><option>Choose</option><option>Italian</option></select></label><button type="button">Next</button>'}));await page.goto('https://example.com/');
 stagehand=new Stagehand({env:'LOCAL',localBrowserLaunchOptions:{cdpUrl:session.cdpUrl},keepAlive:true,disableAPI:true,disablePino:true,verbose:0,logger:()=>{},model:{modelName:'anthropic/claude-sonnet-4-5',apiKey:'test-not-used'}});
 await stagehand.init();assert.ok(stagehand.context.pages().length>=1);await stagehand.close();stagehand=undefined;
 assert.equal(page.isClosed(),false);assert.equal(await page.locator('h1').innerText(),'Fixture');
 const {browserUseObservation}=load('lib/integrations/browser-use.ts');const text=await browserUseObservation(session,page.url(),AbortSignal.timeout(30000));assert.ok(text?.includes('Citizenship'));assert.equal(page.isClosed(),false);
 if(process.env.LELLA_TEST_STAGEHAND_MODEL==='1'){const {stagehandNavigationHint}=load('lib/integrations/stagehand.ts');const hint=await stagehandNavigationHint(session,page,'Open the next step using Next');assert.ok(hint,'Stagehand must identify a guarded control');console.log('PASS: Stagehand model located a current control in the same browser.');}
 const {mayInspectWithExternalObserver}=load('lib/integrations/stagehand.ts');assert.equal(await mayInspectWithExternalObserver(page),true);await page.evaluate(()=>{const e=document.createElement('input');e.type='password';document.body.append(e);});assert.equal(await mayInspectWithExternalObserver(page),false);
 console.log('PASS: Stagehand and Browser Use attached to the same session, preserved the page, observed controls, and credential-page guard passed. '+(process.env.LELLA_TEST_STAGEHAND_MODEL==='1'?'One bounded model observation.':'No model calls.'));
}finally{await stagehand?.close();await sessions.closeBrowser(key).catch(()=>{});rmSync(directory,{recursive:true,force:true});}
