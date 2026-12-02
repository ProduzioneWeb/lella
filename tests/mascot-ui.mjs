import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.route('**/api/threads**',r=>r.fulfill({contentType:'application/json',body:'{"messages":[]}'}));
let finish;const gate=new Promise(r=>finish=r);
await page.route('**/api/chat',async r=>{await gate;await r.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Servizio temporaneamente non disponibile.'})});});
await page.goto('http://127.0.0.1:3000/app');await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Test espressione');await page.getByRole('button',{name:'Invia messaggio'}).click();await page.locator('[data-expression=thinking]').waitFor();await page.screenshot({path:'output/playwright/mascot-thinking-desktop.png'});finish();await page.locator('[data-expression=error]').waitFor();
await page.setViewportSize({width:360,height:800});await page.getByRole('button',{name:'Chiudi Home'}).click();await page.screenshot({path:'output/playwright/mascot-error-mobile.png'});
assert.equal((await page.request.get('http://127.0.0.1:3000/images/mascot/expressions.png')).status(),200);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));console.log('Thinking/error state changes, sprite asset and mobile overflow passed.');
}finally{await browser.close();}
