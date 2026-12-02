// Private transport adapter. Lella is the sole action executor and approval owner.
// OpenBot owns the persistent Chromium profile and computer lifecycle.
import {timingSafeEqual} from 'node:crypto';
import {desktopOperation} from './desktop.mjs';
const token=process.env.COMPUTER_TOKEN||'', bot=process.env.COMPUTER_BOT_ID||'';
if(token.length<24||!bot)throw Error('Computer identity and token required');
const child=Bun.spawn(['bun','src/index.ts'],{env:{...process.env,PORT:'4101'},stdout:'inherit',stderr:'inherit'});
const authorized=(request)=>{const supplied=request.headers.get('authorization')||'';const expected='Bearer '+token;return Buffer.byteLength(supplied)===Buffer.byteLength(expected)&&timingSafeEqual(Buffer.from(supplied),Buffer.from(expected))&&request.headers.get('x-openbot-bot-id')===bot;};
const server=Bun.serve({port:4100,idleTimeout:120,
 async fetch(request,server){
  const url=new URL(request.url);
  if(url.pathname==='/health')return fetch('http://127.0.0.1:4101/health').catch(()=>new Response('Starting',{status:503}));
  if(!authorized(request))return new Response('Unauthorized',{status:401});
  if(url.pathname==='/lella/desktop'&&request.method==='POST'){
   if(Number(request.headers.get('content-length')||0)>4096)return new Response('Too large',{status:413});
   try{const raw=await request.text();if(raw.length>4096)throw Error();return Response.json(await desktopOperation(JSON.parse(raw)));}catch{return Response.json({error:'Desktop control unavailable'},{status:409});}
  }
  // Do not expose a second action executor alongside Lella's approval gate.
  if(url.pathname!=='/lella/cdp')return new Response('Not found',{status:404});
  try{
   const launch=await fetch('http://127.0.0.1:4101/snapshot',{method:'POST',headers:{authorization:'Bearer '+token,'x-openbot-bot-id':bot,'content-type':'application/json'},body:'{}',signal:AbortSignal.timeout(60000)});
   if(!launch.ok)throw Error('Browser not ready');
   const info=await fetch('http://127.0.0.1:9222/json/version').then(r=>r.json());
   const endpoint=new URL(info.webSocketDebuggerUrl);
   if(endpoint.protocol!=='ws:'||endpoint.hostname!=='127.0.0.1'||endpoint.port!=='9222'||!endpoint.pathname.startsWith('/devtools/browser/'))throw Error('Unexpected debugger');
   const upstream=new WebSocket(endpoint);const queue=[];
   upstream.onmessage=e=>queue.push(e.data);
   await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{upstream.close();reject(Error('Timeout'));},10000);upstream.onopen=()=>{clearTimeout(timer);resolve();};upstream.onerror=()=>{clearTimeout(timer);reject(Error('Connection failed'));};});
   if(server.upgrade(request,{data:{upstream,queue}}))return;
   upstream.close();return new Response('WebSocket required',{status:400});
  }catch{return new Response('Browser unavailable',{status:503});}
 },websocket:{open(ws){const {upstream,queue}=ws.data;upstream.onmessage=e=>ws.send(e.data);upstream.onclose=()=>ws.close();upstream.onerror=()=>ws.close();for(const item of queue)ws.send(item);queue.length=0;},message(ws,message){ws.data.upstream.send(message);},close(ws){ws.data.upstream.close();}}
});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{server.stop(true);child.kill(signal);});
child.exited.then(code=>{server.stop(true);process.exit(code||1);});
