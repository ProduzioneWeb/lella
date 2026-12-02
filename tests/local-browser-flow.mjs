// Real Chromium + real worker/control/auth/approval code. Only the site and model decisions are fixtures.
import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import path from 'node:path';import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-browser-flow-'));process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_BROWSER_PROVIDER='local';
let calls=0;const overrides={};overrides[path.resolve('lib/agent/llm.ts')]={llm:{complete:async input=>{calls++;const data=JSON.parse(input.messages.at(-1).content[0].text),o=data.observation;let action;
 if(new URL(o.url).pathname.endsWith('/start'))action={action:'click',element:o.elements.find(e=>e.label==='Carta di identità').id};
 else if(new URL(o.url).pathname.endsWith('/login')||new URL(o.url).pathname.endsWith('/otp'))action={action:'login'};
 else if(new URL(o.url).pathname.endsWith('/booking'))action={action:'click',element:o.elements.find(e=>e.label==='Conferma prenotazione').id,order:{items:[],fees:[],total:'',payment:'',currency:'EUR',appointment:'Carta di identità, 20 novembre 2026, 10:00, Milano, sportello demo'}};
 else action={action:'finish',completion_evidence:'Numero prenotazione: TEST-1234'};
 return {content:[{type:'tool_use',name:'act',input:{...action,summary:'Verified fixture step',expectation:'Next fixture state'}}]};}}};
const load=moduleLoader(overrides),sessions=load('lib/browser-session.ts'),{RoutingState}=load('lib/agent/routing.ts'),{runBrowserTask}=load('lib/browser-worker.ts'),{browserInteraction}=load('lib/browser-interaction.ts'),auth=load('lib/browser-auth.ts'),approval=load('lib/browser-approval.ts');
const owner=randomBytes(32).toString('hex'),site='example.com';let key=sessions.targetSessionKey(owner,site);const events=[];let originalBrowser;
const pages={
 '/start':'<h1>Servizi del Comune — test</h1><a href="/login">Carta di identità</a>',
 '/login':'<h1>Accedi</h1><form action="/otp"><label>Email<input type="email" autocomplete="username"></label><label>Password<input type="password" autocomplete="current-password"></label><button>Accedi</button></form>',
 '/otp':'<h1>Codice di verifica</h1><form action="/booking"><label>Codice di verifica<input autocomplete="one-time-code" name="otp"></label><button>Verifica</button></form>',
 '/booking':'<h1>Appuntamento disponibile</h1><p>Carta di identità, 20 novembre 2026, 10:00, Milano, sportello demo</p><button onclick="document.cookie=\'fixture=retained; Secure; SameSite=Strict\';location.href=\'/receipt\'">Conferma prenotazione</button>',
 '/receipt':'<h1>Appuntamento confermato</h1><p>Numero prenotazione: TEST-1234</p>'};
const plan=()=>{const r=new RoutingState();r.plan={intent:'action',capability:'booking',maxResults:1,fields:['status'],account:'default'};r.observe('https://example.com/start');return r;};
const task={start_url:'https://example.com/start',goal:'Navigate to appointment and request approval',reason:'action',timezone:'Europe/Rome',rules:[],known:[]};
try{
 const journal=load('lib/agent/task-journal.ts');const job=journal.beginJob(owner,site,task);const taskKey=sessions.targetSessionKey(owner,site,job.id);key=taskKey;
 const created=await sessions.createBrowser(key,{owner,site});const session=sessions.browserSession(key);assert.equal(session.provider,'local');originalBrowser=session.browser;
 await session.browser.contexts()[0].route('https://example.com/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{font:20px system-ui;padding:32px}input,button{display:block;padding:12px;margin:12px}</style>'+pages[new URL(route.request().url()).pathname]}));
 const r1=await runBrowserTask(task,owner,e=>events.push(e),plan(),new AbortController().signal,'');assert.equal(r1.status,'action_required');assert.equal(session.workerBusy,false);assert.equal(session.awaitingLogin,true);
 const challenge=await auth.prepareAuth(owner,created.liveUrl);assert.equal(challenge.fields.length,2);await auth.submitAuth(owner,challenge.id,['test@example.com','fixture-secret']);
 const r2=await runBrowserTask({...task,task_id:session.taskId},owner,e=>events.push(e),plan(),new AbortController().signal,'');assert.equal(r2.status,'action_required');const otp=await auth.prepareAuth(owner,created.liveUrl);assert.equal(otp.fields[0].kind,'otp');
 await assert.rejects(()=>browserInteraction('different-owner',{action:'frame',liveUrl:created.liveUrl}),/scaduta/);
 session.workerBusy=true;await assert.rejects(()=>browserInteraction(owner,{action:'take-control',liveUrl:created.liveUrl}),/terminando/);session.workerBusy=false;
 await browserInteraction(owner,{action:'take-control',liveUrl:created.liveUrl});const before=calls;
 await assert.rejects(()=>sessions.readBrowser(key),/Action required/);
 await assert.rejects(()=>auth.submitAuth(owner,otp.id,['123456']),/Page changed/);
 const paused=await runBrowserTask(task,owner,()=>{},plan(),new AbortController().signal,'');assert.equal(paused.status,'action_required');assert.equal(calls,before);
 const page=session.browser.contexts()[0].pages().at(-1);const box=await page.getByLabel('Codice di verifica').boundingBox();
 await browserInteraction(owner,{action:'input',controlRevision:(await browserInteraction(owner,{action:'session-state',liveUrl:created.liveUrl})).controlRevision,liveUrl:created.liveUrl,kind:'click',x:box.x+10,y:box.y+10});await browserInteraction(owner,{action:'input',controlRevision:(await browserInteraction(owner,{action:'session-state',liveUrl:created.liveUrl})).controlRevision,liveUrl:created.liveUrl,kind:'text',text:'123456'});await browserInteraction(owner,{action:'input',controlRevision:(await browserInteraction(owner,{action:'session-state',liveUrl:created.liveUrl})).controlRevision,liveUrl:created.liveUrl,kind:'key',key:'Enter'});await page.waitForURL('**/booking?**');
 const resumed=await browserInteraction(owner,{action:'resume',liveUrl:created.liveUrl});assert.equal(resumed.taskId,session.taskId);assert.equal(session.browser,originalBrowser);assert.equal(session.manual,false);
 await assert.rejects(()=>browserInteraction(owner,{action:'input',controlRevision:(await browserInteraction(owner,{action:'session-state',liveUrl:created.liveUrl})).controlRevision,liveUrl:created.liveUrl,kind:'key',key:'Enter'}),/controllo manuale/);
 // Remove only the fixture form query; retain the actual browser instance and cookies.
 await page.goto('https://example.com/booking');
 const r3=await runBrowserTask({...task,task_id:session.taskId},owner,e=>events.push(e),plan(),new AbortController().signal,'');assert.equal(r3.status,'approval_required');assert.ok(page.url().endsWith('/booking'));
 const pending=approval.approvals(owner).at(-1);const confirmed=await approval.approveAction(owner,pending.id);assert.equal(confirmed.status,'confirmed');assert.equal(confirmed.receipt,'TEST-1234');const again=await approval.approveAction(owner,pending.id);assert.equal(again.receipt,'TEST-1234');
 const r4=await runBrowserTask({...task,task_id:session.taskId},owner,e=>events.push(e),plan(),new AbortController().signal,'');assert.equal(r4.status,'completed');
 assert.ok(!JSON.stringify(events).includes('fixture-secret'));assert.ok(!JSON.stringify(events).includes('123456'));
 await sessions.closeBrowser(owner);await sessions.createBrowser(key,{owner,site});assert.ok((await sessions.browserSession(key).browser.contexts()[0].cookies()).some(c=>c.name==='fixture'&&c.value==='retained'));
 console.log('PASS: actual Chrome navigation, secure login, OTP handoff, agent exclusion, same-session resume, approval, receipt, no duplicate submit, owner isolation, encrypted cookie restore.');
}finally{await sessions.closeBrowser(owner);rmSync(dir,{recursive:true,force:true});}
