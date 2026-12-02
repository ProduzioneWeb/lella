import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {NextRequest} from 'next/server.js';
import {moduleLoader} from './server-module-loader.mjs';
const dir=mkdtempSync(path.join(tmpdir(),'lella-workflows-'));
process.env.LELLA_SECURE_DIRECTORY=dir;process.env.LELLA_RULES_DIRECTORY=path.join(dir,'rules');
process.env.ANTHROPIC_API_KEY='fixture-only';process.env.LELLA_AGENT_RUNTIME='controlled';
process.on('exit',()=>rmSync(dir,{recursive:true,force:true}));
const load=moduleLoader(),{manageWorkflow,listWorkflows}=load('lib/agent/workflows.ts');
const instructions='Compare official train timetables. Do not purchase tickets.';
const source=[{id:'current',content:'Save this procedure: '+instructions}];
const save={action:'save',name:'Train comparison',instructions};
test('saved procedures survive reload, encrypt instructions and isolate owners and chats',()=>{
 const {workflow}=manageWorkflow('owner','work',save,source);
 assert.equal(moduleLoader()('lib/agent/workflows.ts').listWorkflows('owner','work')[0].id,workflow.id);
 assert.deepEqual(listWorkflows('owner','main'),[]);assert.deepEqual(listWorkflows('other','work'),[]);
 assert.throws(()=>manageWorkflow('owner','main',{action:'load',id:workflow.id},[]));
 for(const file of readdirSync(dir).filter(f=>f.endsWith('.enc')))assert.ok(!readFileSync(path.join(dir,file)).includes(instructions));
 const loaded=manageWorkflow('owner','work',{action:'load',id:workflow.id},[]);
 assert.match(loaded.execution,/No action has been executed/);assert.match(loaded.execution,/approvals/);
 assert.equal(manageWorkflow('owner','work',save,source).workflow.id,workflow.id);
 assert.throws(()=>manageWorkflow('owner','work',{...save,instructions:'Compare trains.'},[{id:'x',content:'Save: Compare trains.'}]),/exists/);
});
test('requires explicit current save request and verbatim instructions, allows negative constraints',()=>{
 for(const content of ['Please compare trains','Do not save this procedure: '+instructions,'Non salvare questa procedura: '+instructions,'Never remember: '+instructions]){
  assert.throws(()=>manageWorkflow('owner','main',save,[{id:'x',content}]));
 }
 assert.throws(()=>manageWorkflow('owner','main',{...save,instructions:'Invented procedure'},source));
 assert.throws(()=>manageWorkflow('owner','main',save,[...source,{id:'later',content:'Compare it now'}]));
 assert.equal(manageWorkflow('owner','main',save,source).workflow.instructions,instructions);
});
test('rejects common secret patterns and requires explicit deletion',()=>{
 for(const secret of ['otp=123456','password=hunter2','sk-examplekey12345678'])assert.throws(()=>manageWorkflow('secrets','main',{...save,instructions:secret},[{id:'x',content:'Save: '+secret}]));
 const id=listWorkflows('owner','main')[0].id;
 assert.throws(()=>manageWorkflow('owner','main',{action:'delete',id},[{id:'x',content:'Do not delete this procedure'}]));
 assert.throws(()=>manageWorkflow('other','main',{action:'delete',id},[{id:'x',content:'Delete it'}]));
 assert.deepEqual(manageWorkflow('owner','main',{action:'delete',id},[{id:'x',content:'Delete the train procedure'}]),{deleted:true});
 assert.deepEqual(moduleLoader()('lib/agent/workflows.ts').listWorkflows('owner','main'),[]);
 assert.throws(()=>load('lib/agent/tool-policy.ts').assertToolPolicy('saved_workflow',true));
});
test('chat tool loop saves and loads the procedure with guarded tools; model responses are fixtures',async()=>{
 const owner=randomBytes(32).toString('hex');let activeId,stage,action,workflowId;
 const overrides={};
 overrides[path.resolve('lib/agent/llm.ts')]={llm:{complete:async input=>{
  const call=(name,args)=>({content:[{type:'tool_use',id:'call-'+stage,name,input:args}]});
  if(stage++===0)return call('prepare_turn',{messages:[{id:activeId,kind:'new_task'}],scope:{subject:'procedures',place:'',person:'',occasion:''},deliverable:'Manage saved procedure',filters:[],constraints:[],missing:[],domains:[],conflicts:[],plan:{intent:'context',capability:'context',maxResults:1,fields:['answer']}});
  if(stage===2){assert.ok(input.tools.some(t=>t.name==='saved_workflow'));return call('saved_workflow',action==='save'?save:{action:'load',id:workflowId});}
  const results=input.messages.flatMap(m=>Array.isArray(m.content)?m.content:[]).filter(c=>c.type==='tool_result');
  assert.ok(results.some(r=>String(r.content).includes(instructions))); 
  return call('deliver_response',{notes:{facts:[],caveats:[],alternatives:[]},sends:[{type:'answer',text:action==='save'?'Procedura salvata.':'Procedura caricata, nessuna azione eseguita.',cards:[]}]});
 }}};
 overrides[path.resolve('lib/browser-worker.ts')]={browserTaskTool:{},runBrowserTask:()=>{throw Error('Saving/loading must not execute browser actions');}};
 const route=moduleLoader(overrides)('app/api/chat/route.ts');
 for(action of ['save','load']){
  activeId=randomBytes(8).toString('hex');stage=0;
  const result=await route.POST(new NextRequest('http://127.0.0.1:3000/api/chat',{method:'POST',headers:{host:'127.0.0.1:3000',origin:'http://127.0.0.1:3000','Content-Type':'application/json',cookie:'lella-browser='+owner},body:JSON.stringify({requestId:activeId,conversationId:'work',messages:[{role:'user',content:action==='save'?source[0].content:'Load Train comparison'}]})}));
  const data=await result.json();assert.equal(result.status,200,JSON.stringify(data));
  workflowId=listWorkflows(owner,'work')[0].id;
 }
 assert.deepEqual(listWorkflows(owner,'main'),[]);
});
