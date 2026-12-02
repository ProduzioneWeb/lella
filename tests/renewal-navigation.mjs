import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {moduleLoader} from './server-module-loader.mjs';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();
 await page.route('https://posteid.poste.it/**',r=>r.fulfill({contentType:'text/html',body:r.request().url().includes('/private/')?'<a href="/rinnovo/rinnovo.shtml">Paga</a>':'<h1>Riepilogo rinnovo</h1><form><button>Paga</button></form><a href="/charge?amount=6">Paga adesso</a>'}));
 const {observeControls,controlAction}=moduleLoader()('lib/browser-controls.ts');
 await page.goto('https://posteid.poste.it/private/cruscotto.shtml');
 let controls=await observeControls(page);
 assert.deepEqual(await controlAction(page,controls[0].id,'click'),{changed:true});
 assert.equal(new URL(page.url()).pathname,'/rinnovo/rinnovo.shtml');
 controls=await observeControls(page);
 for(const c of controls)assert.equal((await controlAction(page,c.id,'click')).approval,true);
 assert.equal(new URL(page.url()).pathname,'/rinnovo/rinnovo.shtml');
 console.log('PASS renewal navigation permitted; payment form and unrecognized payment link remain approval-gated.');
}finally{await browser.close();}
