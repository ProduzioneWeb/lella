import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({channel:'chrome',headless:true});
mkdirSync('output/playwright',{recursive:true});
try{
 for(const width of [360,568,1440]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await page.addInitScript(()=>localStorage.setItem('lella-left-home-open','false'));
  let finish;
  await page.route('**/api/**',async r=>{
   if(new URL(r.request().url()).pathname==='/api/chat'){
    await new Promise(resolve=>{finish=resolve;});
    return r.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'final',silent:true})+'\n'});
   }
   return r.fulfill({json:{messages:[],actions:[],jobs:[],approvals:[],vault:[],payments:[],files:[],tasks:[],routines:[]}});
  });
  await page.goto((process.env.TEST_ORIGIN||'http://127.0.0.1:3000')+'/app');
  const input=page.locator('textarea:visible'),composer=page.locator('.aw-composer:visible');
  await input.waitFor();await input.click();
  const initial=await composer.boundingBox();
  for(let i=0;i<4;i++){
   finish=undefined;await input.fill(i===0?'Can you order some food on Deliveroo?':'A longer follow-up message. '.repeat(40));await input.press('Enter');
   for(let wait=0;!finish&&wait<100;wait++)await page.waitForTimeout(100);assert.equal(typeof finish,'function','Chat request started');
   const during=await composer.boundingBox();assert.ok(Math.abs(during.y-initial.y)<2,`Composer moved at ${width}: ${initial.y} -> ${during.y}`);
   assert.equal(await page.locator('.aw-client-main').evaluate(e=>e.scrollTop),0,'Outer workspace scrolled');
   assert.equal(await page.evaluate(()=>scrollY),0,'Page scrolled');
   if(i===0)await page.screenshot({path:`output/playwright/composer-loading-${width}.png`});
   finish();await page.waitForTimeout(250);await input.click();
   assert.ok(Math.abs((await composer.boundingBox()).y-initial.y)<2,'Composer moved after completion/focus');
  }
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  console.log(`PASS ${width}px: focus, sending, loading, completion and long conversation keep composer anchored`);
  await page.close();
 }
}finally{await browser.close();}
