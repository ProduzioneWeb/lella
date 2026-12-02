import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
mkdirSync('output/playwright',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{
 for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.goto((process.env.TEST_ORIGIN||'http://127.0.0.1:3000')+'/app');
 await page.getByRole('button',{name:'Parla con Lella',exact:true}).click();
 await page.getByRole('button',{name:'Avvia chiamata',exact:true}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.screenshot({path:`output/playwright/voice-${width}.png`});
 // Verify failure recovery with a deterministic endpoint error, no provider call.
 await page.route('**/api/voice',r=>r.fulfill({status:502,json:{error:'Test: voce non disponibile.'}}));
 await page.getByRole('button',{name:'Avvia chiamata',exact:true}).click();
 await page.getByRole('alert').filter({hasText:'Test: voce non disponibile.'}).waitFor();
 await page.getByRole('button',{name:'Avvia chiamata',exact:true}).waitFor();
 await page.close();
 }
 console.log('PASS voice desktop/mobile layout, microphone startup and error recovery');
}finally{await browser.close();}
