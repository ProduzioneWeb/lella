import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});const calls=[];
await page.route('**/api/chat',async route=>{const b=route.request().postDataJSON();calls.push(b);await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'final',requestId:b.requestId,text:'Seguo la correzione: Milano.',response:{sends:[{id:b.requestId+':0',type:'answer',answersTo:b.turnMessages.map(m=>m.id),text:'Seguo la correzione: Milano.',cards:[]}]}})+'\n'});});
await page.goto('http://127.0.0.1:3000/app');const input=page.getByRole('textbox',{name:'Messaggio a Lella'});
await input.fill('Cerca hotel a Roma');await page.getByRole('button',{name:'Invia messaggio'}).click();await input.fill('Correzione: Milano');await page.getByRole('button',{name:'Invia messaggio'}).click();
await page.getByText('Seguo la correzione: Milano.',{exact:true}).waitFor();assert.equal(calls.length,1);assert.equal(calls[0].turnMessages.length,2);assert.equal(await page.locator('.aw-user-message').count(),2);assert.equal(await page.locator('.aw-task-status').count(),0);
await browser.close();console.log('Burst messages: one ordered turn, one response, no orphaned status cards.');
