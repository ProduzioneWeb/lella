import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{for(const width of [1440,360]){
 const context=await browser.newContext({viewport:{width,height:1000}});const page=await context.newPage();
 await page.goto('http://127.0.0.1:3000/app');
 async function open(){await page.getByRole('button',{name:'Profilo e impostazioni'}).click();await page.getByRole('button',{name:'Account collegati',exact:true}).click();await page.getByLabel('Chiave API',{exact:true}).waitFor();}
 await open();const input=page.getByLabel('Chiave API',{exact:true});await input.fill('fixture-only-not-a-real-api-key');assert.equal(await input.getAttribute('type'),'password');
 await page.getByRole('button',{name:'Salva chiave API',exact:true}).click();await page.getByText('Chiave salvata. Il telefono non è ancora collegato.',{exact:true}).waitFor();assert.equal(await input.inputValue(),'');
 const status=await page.request.get('http://127.0.0.1:3000/api/phone-harness/key');assert.deepEqual(await status.json(),{saved:true});
 await page.reload();await open();await page.getByText('Chiave API salvata',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Rimuovi chiave',exact:true}).click();await page.getByText('Chiave rimossa.',{exact:true}).waitFor();
 await input.scrollIntoViewIfNeeded();await page.screenshot({path:`output/playwright/phone-key-${width}.png`});await context.close();
}console.log('PASS: masked entry, save, cleared input, reload persistence, status-only response, removal; 1440px and 360px.');}finally{await browser.close();}
