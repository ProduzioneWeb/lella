import {chromium} from 'playwright-core';
import fs from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:3000/app/personal/chat',{waitUntil:'domcontentloaded'});
await page.getByRole('textbox',{name:'Messaggio a Lella'}).waitFor({timeout:120000});
await page.evaluate(()=>document.fonts.ready);
for(const width of [1440,768,360]){
 await page.setViewportSize({width,height:900});
 await page.screenshot({path:`output/design-review/chat-${width}.png`});
 console.log(JSON.stringify({width,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),composer:await page.getByRole('textbox',{name:'Messaggio a Lella'}).boundingBox()}));
}
await page.setViewportSize({width:1440,height:900});
await page.getByRole('navigation',{name:'Navigazione principale',exact:true}).getByRole('link',{name:'Home',exact:true}).click();
await page.getByRole('heading',{name:'Oggi',exact:true}).waitFor();
await page.screenshot({path:'output/design-review/home-1440.png'});
console.log(JSON.stringify({errors}));
await browser.close();
