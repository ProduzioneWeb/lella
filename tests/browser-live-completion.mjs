// Real model + public read-only site. No mocked model or page; isolated browser owner.
import env from '@next/env';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
env.loadEnvConfig(process.cwd());
const dir=mkdtempSync(path.join(tmpdir(),'lella-live-completion-'));
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
const load=moduleLoader(),sessions=load('lib/browser-session.ts');
const owner='read-only-completion',route=new (load('lib/agent/routing.ts').RoutingState)();
route.plan={intent:'interactive_state',capability:'research',maxResults:1,fields:['title','url'],account:'default'};
const url='https://example.com/';route.observe(url);
const goal='Open the More information link on Example Domain. Read the destination and report the official IANA page title and what example domains are for. Finish only after visiting and reading the linked page. Read only; no login or forms.';
let report;
try{
 const result=await load('lib/browser-worker.ts').runBrowserTask({start_url:url,goal,reason:'interactive_state',timezone:'Europe/Rome',rules:[],known:[]},owner,()=>{},route,AbortSignal.timeout(120000),goal);
 const session=sessions.browserSession(route.browserSessionKey);
 const page=session?.browser.contexts()[0].pages().at(-1);
 const finalUrl=page?.url();const text=page?await page.locator('body').innerText():'';
 report={checkedAt:new Date().toISOString(),status:result.status,summary:result.summary,url:finalUrl,scope:'Real agent, public read-only completion; not a government submission'};
 assert.equal(result.status,'completed',JSON.stringify(result));
 assert.equal(new URL(finalUrl).hostname,'www.iana.org');
 assert.match(text,/example domains/i);
 console.log('PASS real agent navigated to IANA, read the page and completed with observed evidence.');
}finally{mkdirSync('output/verification',{recursive:true});writeFileSync('output/verification/browser-live-completion.json',JSON.stringify(report||{status:'failed-before-result'},null,2));await sessions.closeBrowser(owner);rmSync(dir,{recursive:true,force:true});}
