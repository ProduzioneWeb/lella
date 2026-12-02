import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),messages=new Map(),turns=[];
 page.on('pageerror',e=>console.error('PAGEERROR',e.stack));
 await page.addInitScript(()=>localStorage.setItem('lella-left-home-open','false'));
 await page.route('**/api/**',async r=>{const req=r.request(),url=new URL(req.url());let body={actions:[],jobs:[],approvals:[],vault:[],payments:[],files:[],tasks:[],routines:[]};
 if(url.pathname==='/api/threads'){if(req.method()==='POST'){const d=req.postDataJSON();messages.set(d.id,d.messages);body={ok:true};}else body={messages:messages.get(url.searchParams.get('id'))||[]};}
 if(url.pathname==='/api/chat'){turns.push(req.postDataJSON());return r.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'final',silent:true})+'\n'});}
 return r.fulfill({json:body});});
 await page.goto((process.env.TEST_ORIGIN||'http://127.0.0.1:3100')+'/app');const input=()=>page.locator('textarea:visible');await input().fill('Personal message');await input().press('Enter');await input().fill('Personal draft');
 async function choose(name){await page.locator('.portal-account summary').click();await page.locator('.portal-account-menu').getByRole('button',{name:new RegExp('^'+name)}).click();}
 await choose('Lavoro');await page.waitForURL('**/app/work');await input().waitFor();assert.equal(await input().inputValue(),'');assert.equal(await page.getByText('Personal message',{exact:true}).filter({visible:true}).count(),0);
 await input().fill('Work message');await input().press('Enter');await input().fill('Work draft');await choose('Personale');await page.waitForURL('**/app');assert.equal(await input().inputValue(),'Personal draft');assert.equal(await page.getByText('Work message',{exact:true}).filter({visible:true}).count(),0);
 await choose('Lavoro');await page.waitForURL('**/app/work');assert.equal(await input().inputValue(),'Work draft');await page.reload();await input().waitFor();await page.getByText('Work message',{exact:true}).filter({visible:true}).waitFor();assert.equal(await page.locator('.portal-account summary span[data-selected=true]').innerText(),'Lavoro');
 mkdirSync('output/playwright',{recursive:true});await page.screenshot({path:'output/playwright/work-chat-desktop.png'});await page.setViewportSize({width:360,height:800});await page.screenshot({path:'output/playwright/work-chat-mobile.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await page.locator('.portal-account summary span:visible').innerText(),'Lavoro');
 await choose('Personale');await page.waitForURL('**/app');await page.getByText('Personal message',{exact:true}).filter({visible:true}).waitFor();
 assert.ok(messages.get('work-main').some(m=>m.content==='Work message'));assert.ok(!messages.get('main').some(m=>m.content==='Work message'));
 console.log('PASS personal/work routing, separate messages and drafts, selected segment, reload, mobile switch and no overflow.');
}finally{await browser.close();}
