// Isolated OpenBot latency fixture: no accounts, purchases or model calls.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {moduleLoader} from '../tests/server-module-loader.mjs';
process.loadEnvFile('.env.local');process.env.LELLA_BROWSER_PROVIDER='openbot';
const load=moduleLoader(),s=load('lib/browser-session.ts'),{browserInteraction}=load('lib/browser-interaction.ts');
const {needsCardEntry}=load('lib/browser-payment.ts');
const owner='takeover-benchmark-'+randomUUID(),key=randomUUID();let created;
try{
 created=await s.createBrowser(key,{owner,site:'example.com'});const session=s.browserSession(key),page=session.browser.contexts()[0].pages()[0];
 await page.route('https://example.com/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><h1>Takeover latency fixture</h1>'+Array.from({length:30},(_,i)=>`<label>Field ${i}<input aria-label="Field ${i}"></label><br>`).join('')}));
 await page.goto('https://example.com/takeover');
 const command=body=>browserInteraction(owner,{liveUrl:created.liveUrl,controlRevision:session.controlRevision,...body});
 const measure=async fn=>{const start=performance.now();await fn();return Math.round(performance.now()-start);};
 const takeover=await measure(()=>command({action:'take-control',viewportWidth:1280}));
 const frames=[];for(let i=0;i<5;i++)frames.push(await measure(()=>command({action:'frame'})));
 await page.getByLabel('Field 0',{exact:true}).focus();
 const typed=await measure(async()=>{for(const text of 'test input')await command({action:'input',kind:'text',text});});
 assert.equal(await page.getByLabel('Field 0',{exact:true}).inputValue(),'test input');
 // Fresh DOM checks must retain the card-entry gate after the optimization.
 await page.setContent('<input autocomplete="cc-number" hidden><input autocomplete="cc-number" disabled><input autocomplete="cc-number" readonly><div style="display:none"><input autocomplete="cc-number"></div>');
 assert.equal(await needsCardEntry(page),false);
 await page.setContent('<label>Numero carta<input id="card"></label>');
 assert.equal(await needsCardEntry(page),true);
 await assert.rejects(command({action:'input',kind:'text',text:'fixture'}),/pagamento/);
 await page.locator('#card').fill('fixture'); // Synthetic value, no payment provider.
 assert.equal(await needsCardEntry(page),false);
 await page.locator('#card').fill('');
 assert.equal(await needsCardEntry(page),true); // Do not cache a stale non-payment result.
 await page.setContent('<div><span>Numero carta</span><input></div>');
 assert.equal(await needsCardEntry(page),true);
 await page.setContent('<span id="label">Numero carta</span><input aria-labelledby="label">');
 assert.equal(await needsCardEntry(page),true);
 await page.route('https://example.com/card-frame',r=>r.fulfill({contentType:'text/html',body:'<input autocomplete="cc-number">'}));
 await page.setContent('<iframe src="https://example.com/card-frame"></iframe>');
 await page.frameLocator('iframe').locator('input').waitFor();
 assert.equal(await needsCardEntry(page),true);
 console.log('PASS fresh card detection, inaccessible fields, labels and iframe payment gate.');
 console.log(JSON.stringify({takeoverMs:takeover,frameMs:frames,tenCharacterServerMs:typed}));
}finally{if(created)await s.closeBrowser(key);}
