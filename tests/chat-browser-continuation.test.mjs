import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';

const continuations=[
 {name:'checkout',message:'i want to proceed with my amazon order of the books i have in the basket and the bodyweight scale',goal:'Prepare checkout for the books and scale, without placing the order',refusal: "I can’t resume the Amazon checkout because browser control isn’t available in this turn."},
 {name:'f24-clarification',message:'Gestione Artigiani e Commercianti, F24 da recuperare',goal:'Recuperare gli F24 dalla Gestione Artigiani e Commercianti, senza pagare',refusal:'Gestione Artigiani e Commercianti, F24 da recuperare. Non posso verificare la sessione INPS perché in questo turno il controllo del browser non è disponibile; non ti chiedo di ripetere l’accesso già effettuato. Nessun pagamento eseguito. Se riesci a recuperare gli F24, puoi allegarli per verificarne i dati.'},
 {name:'generic-clarification',message:'The receipts from last month, PDF please',goal:'Download last month’s receipts',refusal:'I cannot access the browser session in this turn.'}
];
for(const scenario of continuations)for(const delivery of ['plain','typed','question'])test(`saved ${scenario.name} exposes browser and rejects unattempted ${delivery} refusal`,async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lella-resume-chat-'));
 const env={LELLA_SECURE_DIRECTORY:dir,LELLA_RULES_DIRECTORY:dir,OPENAI_API_KEY:'fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const requestId='resume-'+scenario.name+'-'+delivery;
 const goal=scenario.goal;
 const job={id:'saved-shopping-task',threadId:'shopping-fixture',site:'shop.example',status:'interrupted',state:'failed',input:{goal,start_url:'https://shop.example/cart',known:[],rules:['Do not place the order'],timezone:'Europe/Rome'}};
 let calls=0,attempts=0;
 const tool=(name,input)=>({content:[{type:'tool_use',id:'call-'+calls,name,input}]});
 const load=moduleLoader({
  [path.resolve('lib/managed/chat.ts')]:{managedRoute:async()=>null},
  [path.resolve('lib/agent/task-journal.ts')]:{listJobs:()=>[job]},
  [path.resolve('lib/browser-worker.ts')]:{browserTaskTool:{name:'run_browser_task'},runBrowserTask:async(input,owner,emit,routing)=>{
   attempts++;assert.equal(input.task_id,job.id);assert.equal(input.goal,goal);assert.equal(input.start_url,job.input.start_url);
   assert.equal(input.reason,'interactive_state');assert.equal(input.approval,undefined);
   assert.equal(routing.plan.intent,'interactive_state');
   emit({type:'browser',liveUrl:'/fixture-preview',actionRequired:true});
   return {status:'action_required',manualRequired:true};
  }},
  [path.resolve('lib/agent/llm.ts')]:{llm:{complete:async(input)=>{
   calls++;assert.ok(calls<=3,'should reach the worker without a repeated repair loop');
   if(calls===1)return tool('prepare_turn',{messages:[{id:requestId,kind:'new_task'}],scope:{subject:'shopping',place:'',person:'',occasion:''},deliverable:goal,filters:[],constraints:[],missing:[],domains:[],conflicts:[],plan:{intent:'context',capability:'checkout',maxResults:1,fields:['total']}});
   assert.ok(input.tools.some(t=>t.name==='run_browser_task'),'saved continuation must expose browser even after a context-only plan');
   assert.deepEqual(input.tools.find(t=>t.name==='run_browser_task').input_schema.properties.task_id.enum,[job.id]);
   if(calls===2){const text=scenario.refusal;
    return delivery==='plain'?{content:[{type:'text',text}]}:tool('deliver_response',{notes:{facts:[],caveats:[],alternatives:[]},sends:[{type:delivery==='question'?'question':'answer',text:delivery==='question'?text+' Can you open the browser?':text,cards:[]}]});}
   return tool('run_browser_task',{task_id:job.id});
  }}}
 });
 try{
  const {POST}=load('app/api/chat/route.ts');
  const res=await POST(new NextRequest('http://127.0.0.1:3000/api/chat',{method:'POST',headers:{origin:'http://127.0.0.1:3000',host:'127.0.0.1:3000','content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({requestId,conversationId:job.threadId,messages:[{role:'user',content:scenario.message}]})}));
  const events=(await res.text()).trim().split('\n').map(x=>JSON.parse(x));
  assert.equal(attempts,1,JSON.stringify(events));assert.equal(calls,3);
  assert.ok(events.some(e=>e.type==='tool_blocked'&&e.tool==='deliver_response'));
  assert.ok(events.some(e=>e.type==='browser'));
  assert.equal(events.at(-1).type,'final');
  assert.ok(!events.some(e=>e.type==='approval'));
  assert.ok(!events.filter(e=>e.type==='final').some(e=>e.text.includes(scenario.refusal)));
 }finally{for(const k of Object.keys(env)){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}fs.rmSync(dir,{recursive:true,force:true});}
});

for(const reason of ['other-thread','completed','cancelled'])test(`continuation does not expose a ${reason} task`,async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lella-resume-scope-'));
 const env={LELLA_SECURE_DIRECTORY:dir,LELLA_RULES_DIRECTORY:dir,OPENAI_API_KEY:'fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const requestId='scope-'+reason;let calls=0;
 const job={id:'not-resumable',threadId:reason==='other-thread'?'elsewhere':'scope-fixture',status:reason==='completed'?'completed':'interrupted',state:reason==='cancelled'?'cancelled':'failed',input:{goal:'Prepare checkout',start_url:'https://shop.example/cart'}};
 const load=moduleLoader({
  [path.resolve('lib/managed/chat.ts')]:{managedRoute:async()=>null},
  [path.resolve('lib/agent/task-journal.ts')]:{listJobs:()=>[job]},
  [path.resolve('lib/browser-worker.ts')]:{browserTaskTool:{name:'run_browser_task'},runBrowserTask:async()=>assert.fail('unrelated/completed tasks must not execute')},
  [path.resolve('lib/agent/llm.ts')]:{llm:{complete:async(input)=>{
   calls++;
   if(calls===1)return {content:[{type:'tool_use',id:'prepare',name:'prepare_turn',input:{messages:[{id:requestId,kind:'new_task'}],scope:{subject:'shopping',place:'',person:'',occasion:''},deliverable:'Discuss checkout',filters:[],constraints:[],missing:[],domains:[],conflicts:[],plan:{intent:'context',capability:'context',maxResults:1,fields:['answer']}}}]};
   assert.ok(!input.tools.some(t=>t.name==='run_browser_task'));return {content:[{type:'text',text:'Which order would you like to continue?'}]};
  }}}
 });
 try{
  const res=await load('app/api/chat/route.ts').POST(new NextRequest('http://127.0.0.1:3000/api/chat',{method:'POST',headers:{origin:'http://127.0.0.1:3000',host:'127.0.0.1:3000','content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({requestId,conversationId:'scope-fixture',messages:[{role:'user',content:'I want to proceed with my order'}]})}));
  const events=(await res.text()).trim().split('\n').map(JSON.parse);assert.equal(events.at(-1).type,'final');assert.equal(calls,2);assert.ok(!events.some(e=>e.type==='browser'));
 }finally{for(const k of Object.keys(env)){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}fs.rmSync(dir,{recursive:true,force:true});}
});

for(const mode of ['unrelated-question','foreign-task','new-task'])test(`context resume capability does not execute ${mode}`,async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lella-resume-boundary-'));
 const env={LELLA_SECURE_DIRECTORY:dir,LELLA_RULES_DIRECTORY:dir,OPENAI_API_KEY:'fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const requestId='boundary-'+mode;let calls=0;
 const job={id:'saved-task',threadId:'boundary',status:'interrupted',state:'failed',input:{goal:'Retrieve documents',start_url:'https://portal.example/documents'}};
 const load=moduleLoader({
  [path.resolve('lib/managed/chat.ts')]:{managedRoute:async()=>null},
  [path.resolve('lib/agent/task-journal.ts')]:{listJobs:()=>[job]},
  [path.resolve('lib/browser-worker.ts')]:{browserTaskTool:{name:'run_browser_task'},runBrowserTask:async()=>assert.fail('must not launch a worker')},
  [path.resolve('lib/agent/llm.ts')]:{llm:{complete:async(input)=>{
   calls++;assert.ok(calls<=3);
   if(calls===1)return {content:[{type:'tool_use',id:'prepare',name:'prepare_turn',input:{messages:[{id:requestId,kind:'new_task'}],scope:{subject:'general',place:'',person:'',occasion:''},deliverable:'Answer the question',filters:[],constraints:[],missing:[],domains:[],conflicts:[],plan:{intent:'context',capability:'context',maxResults:1,fields:['answer']}}}]};
   const resume=input.tools.find(t=>t.name==='run_browser_task');
   assert.deepEqual(resume.input_schema.properties.task_id.enum,[job.id]);
   if(calls===2&&mode!=='unrelated-question')return {content:[{type:'tool_use',id:'invalid-resume',name:'run_browser_task',input:mode==='foreign-task'?{task_id:'another-thread-task'}:{start_url:'https://elsewhere.example',goal:'Start a new task'}}]};
   return {content:[{type:'text',text:'A triangle has three sides.'}]};
  }}}
 });
 try{
  const res=await load('app/api/chat/route.ts').POST(new NextRequest('http://127.0.0.1:3000/api/chat',{method:'POST',headers:{origin:'http://127.0.0.1:3000',host:'127.0.0.1:3000','content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({requestId,conversationId:'boundary',messages:[{role:'user',content:'How many sides does a triangle have?'}]})}));
  const events=(await res.text()).trim().split('\n').map(JSON.parse);
  assert.equal(events.at(-1).type,'final');
  assert.equal(calls,mode==='unrelated-question'?2:3);
  assert.ok(!events.some(e=>e.type==='browser'));
  if(mode!=='unrelated-question')assert.ok(events.some(e=>e.type==='tool_blocked'&&e.tool==='run_browser_task'));
 }finally{for(const k of Object.keys(env)){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}fs.rmSync(dir,{recursive:true,force:true});}
});

test('explicit handback of completed task inspects original session instead of replaying work',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lella-completed-handoff-'));
 const env={LELLA_SECURE_DIRECTORY:dir,LELLA_RULES_DIRECTORY:dir,OPENAI_API_KEY:'fixture'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const requestId='completed-handoff',id='a'.repeat(32);let calls=0,inspections=0;
 const job={id,threadId:'handoff-thread',status:'completed',state:'completed',input:{goal:'Open INPS for a read-only takeover test',start_url:'https://serviziweb2.inps.it'}};
 const tool=(name,input)=>({content:[{type:'tool_use',id:'call-'+calls,name,input}]});
 const load=moduleLoader({
  [path.resolve('lib/managed/chat.ts')]:{managedRoute:async()=>null},
  [path.resolve('lib/agent/task-journal.ts')]:{listJobs:()=>[job]},
  [path.resolve('lib/browser-handoff-inspection.ts')]:{completedHandoffTask:()=>job,inspectHandoffTask:async(owner,thread,task)=>{assert.equal(thread,job.threadId);assert.equal(task,id);inspections++;return {sameSession:true,readOnly:true,observation:{url:job.input.start_url,title:'INPS',text:'Current authenticated page'}};}},
  [path.resolve('lib/browser-worker.ts')]:{browserTaskTool:{name:'run_browser_task'},runBrowserTask:async()=>assert.fail('completed work must never replay')},
  [path.resolve('lib/agent/llm.ts')]:{llm:{complete:async(input)=>{
   calls++;assert.ok(calls<=4);
   if(calls===1)return tool('prepare_turn',{messages:[{id:requestId,kind:'new_task'}],scope:{subject:'INPS',place:'',person:'',occasion:''},deliverable:'Verify the same session',filters:[],constraints:[],missing:[],domains:[],conflicts:[],plan:{intent:'context',capability:'context',maxResults:1,fields:['state']}});
   assert.ok(!input.tools.some(t=>t.name==='run_browser_task'));
   assert.deepEqual(input.tools.find(t=>t.name==='inspect_browser_handoff').input_schema.properties.task_id.enum,[id]);
   if(calls===2)return {content:[{type:'text',text:'Browser control is unavailable in this turn.'}]};
   if(calls===3)return tool('inspect_browser_handoff',{task_id:id});
   return tool('deliver_response',{notes:{facts:[],caveats:[],alternatives:[]},sends:[{type:'answer',text:'Ho verificato lo stato attuale della stessa sessione. Nessuna operazione inviata.',cards:[]}]});
  }}}
 });
 try{
  const res=await load('app/api/chat/route.ts').POST(new NextRequest('http://127.0.0.1:3000/api/chat',{method:'POST',headers:{origin:'http://127.0.0.1:3000',host:'127.0.0.1:3000','content-type':'application/json',accept:'application/x-ndjson'},body:JSON.stringify({requestId,conversationId:job.threadId,messages:[{role:'user',content:`Riprendi attività ${id}. Ho completato il passaggio manuale. Verifica lo stato attuale della stessa sessione.`}]})}));
  const events=(await res.text()).trim().split('\n').map(JSON.parse);
  assert.equal(inspections,1,JSON.stringify(events));assert.equal(calls,4);assert.equal(events.at(-1).type,'final');assert.ok(events.some(e=>e.type==='tool_blocked'&&e.tool==='deliver_response'));assert.ok(events.some(e=>e.type==='visited'));assert.equal(job.status,'completed');
 }finally{for(const k of Object.keys(env)){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}fs.rmSync(dir,{recursive:true,force:true});}
});
