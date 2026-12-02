import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const fixture=await browser.newPage({viewport:{width:360,height:640}});
 await fixture.setContent('<body style="margin:0;background:#fff;color:#161523;font:24px system-ui;padding:24px"><h1>Phone fixture</h1><p>UI test only</p><p>No live account</p></body>');
 const image='data:image/png;base64,'+(await fixture.screenshot()).toString('base64');await fixture.close();
 for(const width of [1440,360]){
 const page=await browser.newPage({viewport:{width,height:1000}});let manual=false;const calls=[];
 
 await page.route('**/api/browser',r=>{const body=r.request().postDataJSON();calls.push(body.action);if(body.action==='state')return r.fulfill({json:{jobs:[],approvals:[],vault:[],payments:[]}});if(body.action==='take-control')manual=true;if(body.action==='resume')manual=false;return r.fulfill({json:body.action==='frame'?{image,width:360,height:640,site:'Phone Harness · fixture',manual}:{manual,resumed:!manual}});});
 await page.route('**/api/chat',r=>r.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'browser',liveUrl:'http://127.0.0.1:3000/api/phone-harness/view/'+'a'.repeat(32)})+'\n'+JSON.stringify({type:'final',text:'Fixture del telefono connessa.',response:{sends:[{type:'answer',text:'Fixture del telefono connessa.',cards:[]}]}})+'\n'}));
 await page.goto('http://127.0.0.1:3000/app');
 await page.locator('textarea').last().waitFor();await page.waitForTimeout(700);
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('lella-panel-request',{detail:{text:'Apri il telefono di prova'}})));
 await page.getByText('Phone Harness · fixture').waitFor();
 await page.screenshot({path:`output/playwright/phone-card-${width}.png`,fullPage:true});
 await page.getByRole('button',{name:'Intervieni nel browser',exact:true}).click();
 await page.getByRole('dialog').waitFor();
 await page.screenshot({path:`output/playwright/phone-card-expanded-${width}.png`,fullPage:true});
 assert.ok(calls.includes('take-control'));
 await page.close();
 }
 console.log('PASS: fixture card rendered at 1440 and 360 px; takeover expands inside Lella.');
}finally{await browser.close();}
