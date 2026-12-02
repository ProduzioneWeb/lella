import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {moduleLoader} from './server-module-loader.mjs';
function fixture(decide,tokens=100000,learning=false){
 const store=new Map(),events=[],contexts=[];let calls=0;
 const page={frames:()=>[],isClosed:()=>false,on:()=>{},url:()=> 'https://example.com/list'};
 const session={liveUrl:'fixture',browser:{contexts:()=>[{pages:()=>[page]}]}};
 const overrides={};const mock=(file,value)=>overrides[path.resolve('lib/'+file+'.ts')]=value;
 mock('agent/secure-store',{getSecure:(o,k)=>structuredClone(store.get(o+k)),putSecure:(o,k,v)=>store.set(o+k,structuredClone(v))});
 mock('browser-agent-runtime/provider',{configuredBrowserProvider:()=> 'openai',assertBrowserProvider(){},browserDecision:async(...args)=>{calls++;contexts.push(JSON.parse(args[1].messages.at(-1).content[0].text));args[3](tokens,0);return {content:[{type:'tool_use',name:'act',input:decide(calls)}]};}});
 mock('browser-agent',{browserTool:async()=>({url:page.url(),title:'Directory',text:'Doctor directory results verified',links:[],interactive:[{id:"next",label:"Next",tag:learning?"A":"BUTTON",kind:"control"}]})});
 mock('browser-session',{browserSession:()=>session,targetSessionKey:()=> 'task',restoreOwnerSessions:async()=>{},persistOwnerSessions(){}});
 mock('browser-personal-form',{fillKnownPersonalFields:async()=>0,needsPersonalEntry:async()=>false});
 mock('browser-payment',{needsCardEntry:async()=>false,savedPayment:()=>null});
 mock('browser-auth',{});mock('browser-approval',{});mock('browser-controls',{controlAction:async()=>({})});
 mock('browser-checkout-recovery',{isCookieCheckoutFailure:()=>false,pausedCheckoutFailed:async()=>false});
 mock('integrations/browser-use',{});mock('integrations/stagehand',{});
 mock('agent/vision-policy',{shouldUseScreenshot:()=>false});
 mock('agent/routing',{canonicalUrl:u=>u,TargetScheduler:class{run(key,fn){return fn();}}});
 const load=moduleLoader(overrides),routing={threadId:'thread',knownUrls:new Set([page.url()]),observe(){},browserSucceeded(){},needsServiceNavigation:()=>false};
 return {run:(taskId)=>load('lib/browser-worker.ts').runBrowserTask({task_id:taskId,start_url:page.url(),goal:'Read directory',timezone:'Europe/Rome',known:[],rules:[]},'owner',e=>events.push(e),routing,new AbortController().signal,'',()=>learning),contexts,lessons:()=>load('lib/agent/browser-lessons.ts').browserLessons('owner','thread'),events,jobs:()=>load('lib/agent/task-journal.ts').listJobs('owner')};
}
test('verified finish survives token limit reached by its own response',async()=>{
 const f=fixture(()=>({action:'finish',summary:'Directory read',expectation:'Complete',completion_evidence:'Doctor directory results verified'}));
 const result=await f.run();assert.equal(result.status,'completed');assert.equal(f.jobs()[0].status,'completed');
});
test('a new browser action remains blocked after token limit',async()=>{
 const f=fixture(()=>({action:'wait',summary:'Wait',expectation:'More results'}));
 const result=await f.run();assert.equal(result.budget_limit,true);assert.equal(f.jobs()[0].budgetStopped,true);
});

test('unchanged repeated action stops as navigation failure, not a budget renewal',async()=>{
 const f=fixture(()=>({action:'click',element:'next',summary:'Next',expectation:'Next page'}),10);
 const result=await f.run();assert.equal(result.navigation_stalled,true);assert.equal(result.budget_limit,undefined);assert.equal(f.jobs()[0].budgetStopped,undefined);assert.equal(f.jobs()[0].status,'blocked');
});

test('retry of an exhausted saved task emits its budget ID without running another model',async()=>{const f=fixture(()=>({action:'wait',summary:'Wait',expectation:'More results'}));await f.run();const before=f.jobs()[0];f.events.length=0;const result=await f.run(before.id);assert.equal(result.budget_limit,true);assert.equal(f.events[0].type,'budget');assert.equal(f.events[0].taskId,before.id);assert.deepEqual(f.jobs()[0].usage,before.usage);});

 test('worker promotes only verified traces and supplies scoped hints on subsequent tasks',async()=>{
 const f=fixture(n=>n%2?{action:'click',element:'next',summary:'Open link',expectation:'Directory'}:{action:'finish',summary:'Read directory',expectation:'Complete',completion_evidence:'Doctor directory results verified'},10,true);
 assert.equal((await f.run()).status,'completed');assert.equal(f.lessons().length,1);
 assert.equal(f.lessons()[0].technique,'navigation-links');
 assert.equal((await f.run()).status,'completed');
 assert.equal(f.contexts[2].learnedInterfaceHints.length,1);
 assert.ok(!JSON.stringify(f.lessons()).includes('/list'));
 });
 test('worker does not collect interface lessons when memory access is disabled',async()=>{
 const f=fixture(n=>n===1?{action:'click',element:'next',summary:'Open link',expectation:'Directory'}:{action:'finish',summary:'Read directory',expectation:'Complete',completion_evidence:'Doctor directory results verified'},10);
 await f.run();assert.deepEqual(f.lessons(),[]);assert.equal(f.jobs()[0].learningTrace,undefined);
 });
