// Disposable, loopback-only HTTP harness for testing the real UI in native Safari.
// All chat/provider content is a fixture; browser commands use Lella's real route
// and a fresh OpenBot computer. No user accounts, secrets or model calls.
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from '../tests/server-module-loader.mjs';
import {fixtureResponseHeaders} from './native-fixture-headers.mjs';

process.loadEnvFile('.env.local');
const directory=mkdtempSync(path.join(tmpdir(),'lella-native-handoff-'));
process.env.LELLA_SECURE_DIRECTORY=directory;
process.env.LELLA_BROWSER_PROVIDER='openbot';
const load=moduleLoader(),sessions=load('lib/browser-session.ts'),{POST}=load('app/api/browser/route.ts');
const owner=randomBytes(32).toString('hex'),key=sessions.targetSessionKey(owner,'example.com');
let liveUrl,session,remote,job;
try{
 ({liveUrl}=await sessions.createBrowser(key,{owner,site:'example.com'}));
 session=sessions.browserSession(key);remote=session.browser.contexts()[0].pages()[0];
const journal=load('lib/agent/task-journal.ts');
job=journal.beginJob(owner,'example.com',{goal:'Verifica scorrimento Safari'},'main');
session.taskId=job.id;job.sessionKey=key;job.status='awaiting_input';journal.checkpointJob(owner,job);
await remote.route('https://example.com/**',route=>route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><style>
body{margin:32px;font:24px system-ui;background:#fafafa;min-height:1800px}button{font:inherit;padding:14px}
#providers{position:fixed;left:650px;top:100px;width:420px;height:360px;overflow:auto;border:2px solid #777;background:white}
#providers button{display:block;width:100%;height:64px}#qr{margin-top:1100px;background:#162;text-align:center;color:white;padding:50px}
</style><h1>Test Safari — computer separato di Lella</h1><p>Scorri il menu a destra e scegli Provider 14.</p><div id="providers">${Array.from({length:30},(_,i)=>`<button onclick="document.body.dataset.provider='${i}';document.querySelector('h1').textContent='Provider ${i} selezionato';this.parentElement.remove()">Provider ${i}</button>`).join('')}</div><div id="qr">AREA QR RAGGIUNTA — solo prova</div>`}));
await remote.goto('https://example.com/login');sessions.requestManualHandoff(owner,session);
}catch(error){await sessions.closeBrowser(key).catch(()=>{});rmSync(directory,{recursive:true,force:true});throw error;}
let resumed=false;const commands=[];
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:3003');
  const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  if(url.pathname==='/__fixture/metrics')return json({manual:session.manual,revision:session.controlRevision,resumed,commands,page:await remote.evaluate(()=>({scrollY,provider:document.body.dataset.provider||null,menuScroll:document.querySelector('#providers')?.scrollTop,qr:document.querySelector('#qr').getBoundingClientRect().toJSON(),height:innerHeight}))});
  if(req.method==='POST'&&url.pathname==='/__fixture/close'){json({closed:true});setTimeout(()=>void close(),50);return;}
  if(url.pathname==='/api/browser'){
   let body='';for await(const chunk of req)body+=chunk;
   const parsed=JSON.parse(body);commands.push({action:parsed.action,kind:parsed.kind,at:Date.now()});if(commands.length>1000)commands.shift();
   const response=await POST(new NextRequest('http://127.0.0.1:3000/api/browser'+url.search,{method:'POST',headers:{'Content-Type':'application/json',host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000',cookie:'lella-browser='+owner},body}));
   return json(await response.json(),response.status);
  }
  if(url.pathname==='/api/chat'){
   let body='';for await(const chunk of req)body+=chunk;
   const request=JSON.parse(body),isResume=request.messages.at(-1).content.includes('Riprendi attività');
   if(isResume)resumed=true;
   const text=isResume?'Test completato: ripresa della stessa sessione.':'Portale di prova pronto. Apri il controllo manuale.';
   const events=[...(!isResume?[{type:'browser',liveUrl,taskId:job.id,actionRequired:true,manualRequired:true}]:[]),{type:'final',text,response:{sends:[{id:request.requestId+':0',type:'answer',answersTo:[request.requestId],text,cards:[]}]}}];
   res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store'});res.end(events.map(e=>JSON.stringify(e)).join('\n')+'\n');return;
  }
  if(url.pathname.startsWith('/api/'))return json({actions:[],connections:[],jobs:[],routines:[],projects:[],panels:[],files:[]});
  const upstream=await fetch('http://127.0.0.1:3000'+req.url,{headers:{cookie:'lella-browser='+owner}});
  // The temporary owner is used only server-side by this harness. Never send
  // an owner cookie to Safari: localhost cookies are shared across ports.
  const headers=fixtureResponseHeaders(upstream.headers);
  res.writeHead(upstream.status,headers);res.end(Buffer.from(await upstream.arrayBuffer()));
 }catch(e){if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:String(e)}));}
});
let closing=false;
async function close(){if(closing)return;closing=true;server.close();server.closeAllConnections();await sessions.closeBrowser(key);rmSync(directory,{recursive:true,force:true});process.exit(0);}
process.once('SIGINT',()=>void close());process.once('SIGTERM',()=>void close());
server.listen(3003,'127.0.0.1',()=>console.log('Disposable Safari fixture: http://127.0.0.1:3003/app'));
