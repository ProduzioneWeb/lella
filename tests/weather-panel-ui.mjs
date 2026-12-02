import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.route('**/api/threads**',r=>r.fulfill({contentType:'application/json',body:'{"messages":[]}'}));
await page.addInitScript(()=>localStorage.setItem('lella-home-panels-v1',JSON.stringify({panels:[{id:'weather-fixture',title:'Meteo a Milano',prompt:'Meteo a Milano',status:'wall',error:'Fonte non raggiungibile',updated:Date.now()-7200000,cadence:3600000,reply:{sends:[{id:'fixture',type:'answer',text:'Milano: 19°C e sereno alle 12:03.',cards:[]}]}}]})));
await page.goto('http://127.0.0.1:3000/app');await page.locator('.hp-weather-reading strong').waitFor();assert.equal(await page.locator('.hp-weather-reading strong').innerText(),'19°C');assert.equal(await page.locator('.hp-weather-sunny').count(),1);
await page.getByText('Ultima lettura · da aggiornare',{exact:true}).waitFor();await page.getByRole('button',{name:'Riprova',exact:true}).waitFor();await page.screenshot({path:'output/playwright/weather-panel-desktop.png'});
await page.setViewportSize({width:360,height:800});await page.getByRole('dialog',{name:'Home',exact:true}).waitFor();await page.screenshot({path:'output/playwright/weather-panel-mobile.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=360));
await page.locator('.hp-panel-details summary').click();await page.getByText('Milano: 19°C e sereno alle 12:03.',{exact:true}).waitFor();console.log('Weather temperature, condition icon, original detail and responsive rendering passed (fixture data).');
}finally{await browser.close();}
