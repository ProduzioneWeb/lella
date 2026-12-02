import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 await page.route('**/api/chat/session',r=>r.fulfill({json:{}}));
 await page.route('**/api/threads**',r=>r.fulfill({json:{messages:[]}}));
 await page.route('https://browser.example/**',r=>r.fulfill({body:'Browser fixture'}));
 let turn=0;
 await page.route('**/api/chat',r=>{turn++;const id=r.request().postDataJSON().requestId;return r.fulfill({contentType:'application/x-ndjson',body:[{type:'browser',taskId:turn<4?'task1':'task2',liveUrl:'https://browser.example/'+(turn<3?'one':turn===3?'updated':'two')},{type:'final',response:{sends:[{id:id+':0',type:'answer',answersTo:[id],text:'Passaggio verificato',cards:[]}]}}].map(JSON.stringify).join('\n')+'\n'});});
 await page.goto('http://127.0.0.1:3021/app');
 for(let i=1;i<=4;i++){
  await page.getByRole('textbox',{name:'Messaggio a Lella'}).fill('Passaggio '+i);
  await page.getByRole('button',{name:'Invia messaggio',exact:true}).click();
  await page.getByText('Passaggio verificato',{exact:true}).nth(i-1).waitFor();
  assert.equal(await page.getByRole('region',{name:'Browser connesso',exact:true}).count(),i<4?1:2);
 }
 console.log('PASS: one rendered card across three turns and URL changes; separate task gets its own card');
}finally{await browser.close();}
