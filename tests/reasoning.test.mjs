import test from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync,mkdtempSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const load=async path=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64'));
const rulesDir=mkdtempSync(join(tmpdir(),'lella-rules-'));process.env.LELLA_RULES_DIRECTORY=rulesDir;process.on('exit',()=>rmSync(rulesDir,{recursive:true,force:true}));
const {prepareTurn,registerRun,FailureLoops}=await load('lib/agent/reasoning.ts');
const {MemoryStore}=await load('lib/agent/memory.ts');
const {dateTime}=await load('lib/agent/date-time.ts');
const {moduleLoader}=await import('./server-module-loader.mjs');
const {loadPlaybooks}=moduleLoader()('lib/agent/playbooks/index.ts');
const {checkGrounding,checkFilters}=await load('lib/agent/grounding.ts');
const turn=[{id:'firstmsg',content:'Hotel a Roma, massimo 200 euro.'},{id:'secondmsg',content:'Invece Milano, massimo 150 euro.'}];
const prep=()=>({filters:[],messages:turn.map((m,i)=>({id:m.id,kind:i?'correction':'new_task'})),scope:{subject:'hotel',place:'Milano',person:'',occasion:''},deliverable:'Hotel',constraints:[{sourceId:'secondmsg',quote:'massimo 150 euro'}],missing:[],domains:['booking'],conflicts:[{earlierId:'firstmsg',laterId:'secondmsg',followed:'Milano'}]});
test('whole turn classification is complete and later conflict wins',()=>{assert.equal(prepareTurn(prep(),turn).conflicts[0].followed,'Milano');const p=prep();p.messages.pop();assert.throws(()=>prepareTurn(p,turn));const r=prep();r.conflicts[0].laterId='firstmsg';assert.throws(()=>prepareTurn(r,turn));});
test('invented hard constraints are rejected',()=>{const p=prep();p.constraints[0].quote='300 euro';assert.throws(()=>prepareTurn(p,turn));});
test('correction aborts its running target, not another owner or side request',()=>{const old=registerRun('test-owner','thread','old',turn);const side=registerRun('test-owner','thread','side',turn);const foreign=registerRun('other','thread','old',turn);const next=registerRun('test-owner','thread','new',turn);const p=prep();p.messages[1].targetRequestId='old';next.apply(p);assert.ok(old.run.controller.signal.aborted);assert.ok(!side.run.controller.signal.aborted);assert.ok(!foreign.run.controller.signal.aborted);for(const t of [old,side,foreign,next])t.close();});
test('explicit permission removal applies before model classification and remains in conversation',()=>{const active=registerRun('revoker','thread','active',turn);const revoke=registerRun('revoker','thread','revoke',[{id:'revokemsg',content:'Do not send emails anymore.'}]);assert.ok(active.run.controller.signal.aborted);revoke.close();const later=registerRun('revoker','thread','later',turn);assert.equal(later.context().rules.length,1);active.close();later.close();});
test('two failures require distinct approaches and then stop',()=>{const f=new FailureLoops();f.failed('site','fetch');assert.throws(()=>f.assert('site','fetch'));f.assert('site','browser');assert.equal(f.failed('site','browser'),true);assert.throws(()=>f.assert('site','third'));f.assert('independent','fetch');});
test('memory is scoped, private, durable and verbatim; no secrets or documents',()=>{const dir=mkdtempSync(join(tmpdir(),'lella-memory-'));try{const m=new MemoryStore(dir);const scope={subject:'hotel',place:'Roma',person:'Sara',occasion:'lavoro'};const content='Per hotel a Roma con Sara per lavoro preferisco camere silenziose.';const id=m.save('owner',{kind:'preference',quote:content,sourceId:'source',scope},[{id:'source',content}]);assert.ok(id);assert.equal(new MemoryStore(dir).search('owner',scope)[0].applicable,true);assert.equal(m.search('owner',{...scope,place:'Milano'})[0].applicable,false);assert.equal(m.list('stranger').length,0);assert.equal(statSync(dir).mode&0o777,0o700);assert.throws(()=>m.save('owner',{kind:'preference',quote:'Preferisco altro',sourceId:'source',scope},[{id:'source',content}]));assert.throws(()=>m.save('owner',{kind:'project',quote:'passport number 123456',sourceId:'secret',scope},[{id:'secret',content:'passport number 123456'}]));}finally{rmSync(dir,{recursive:true,force:true});}});
test('relative dates and timezone conversion cross DST explicitly',()=>{assert.equal(dateTime({operation:'resolve_relative',expression:'next Friday',timeZone:'Europe/Rome'},new Date('2026-10-23T12:00:00Z')).date,'2026-10-30');assert.equal(dateTime({operation:'resolve_relative',expression:'domani',timeZone:'Europe/Rome'},new Date('2026-10-24T23:30:00Z')).date,'2026-10-26');assert.ok(dateTime({operation:'convert',instant:'2026-10-25T02:30:00+01:00',timeZone:'America/New_York'}).local.includes('2026-10-24'));assert.throws(()=>dateTime({operation:'convert',instant:'2026-10-25T02:30:00',timeZone:'Europe/Rome'}));});
test('playbooks include work, authentication, verification, payment and delivery',()=>{const ids=loadPlaybooks('Prenota hotel e paga con il mio account').map(p=>p.id);for(const id of ['booking','sign-in','verification','payment','delivery'])assert.ok(ids.includes(id));});
test('search snippets cannot support sourced claims and dates need date tool',()=>{const p=prep();p.conflicts=[];const reply={sends:[{type:'answer',text:'Costa 150 euro.',cards:[]}]},notes={facts:[{fact:'150 euro',sources:['https://hotel.example/price']}],caveats:[],alternatives:[]};assert.throws(()=>checkGrounding(reply,notes,new Set(),turn,true,p));checkGrounding(reply,notes,new Set(['https://hotel.example/price']),turn,true,p);assert.throws(()=>checkGrounding(reply,{...notes,facts:[]},new Set(),[{id:'date',content:'Prenota domani'}],false,p));});

test('price caps and result counts are checked against result cards',()=>{const p=prep();p.filters=[{field:'Prezzo',op:'max',value:150,sourceId:'secondmsg',quote:'massimo 150 euro'}];const reply={sends:[{type:'answer',text:'Hotel',cards:[{type:'products',columns:['Nome','Prezzo','Distanza'],rows:[{cells:['Hotel','€189 a notte','500 m']}]}]}]};assert.throws(()=>checkFilters(reply,p,{caveats:[]}));reply.sends[0].cards[0].rows[0].cells[1]='€149,50 a notte';checkFilters(reply,p,{caveats:[]});});

test('numeric filters cannot loosen the user quote',()=>{const p=prep();p.filters=[{field:'Prezzo',op:'max',value:300,quote:'massimo 150 euro',sourceId:'secondmsg'}];assert.throws(()=>prepareTurn(p,turn));p.filters[0].value=150;assert.equal(prepareTurn(p,turn).filters[0].value,150);});

test('local wall times resolve without guessing offsets; DST overlaps require clarification',()=>{assert.equal(dateTime({operation:'from_local',date:'2026-10-19',time:'09:00',timeZone:'Europe/Rome'}).instant,'2026-10-19T07:00:00.000Z');assert.equal(dateTime({operation:'from_local',date:'2026-10-25',time:'02:30',timeZone:'Europe/Rome'}).candidates.length,2);assert.equal(dateTime({operation:'from_local',date:'2026-03-29',time:'02:30',timeZone:'Europe/Rome'}).candidates.length,0);});

test('failed research cannot present unverified fees or delivery times in bubbles or summaries',async()=>{const {checkActionableEvidence}=await load('lib/agent/grounding.ts');const r={sends:[{type:'answer',text:'Costo indicativo €22,20, circa 6 giorni lavorativi.',cards:[]}]};const n={facts:[],caveats:[],alternatives:[]};assert.throws(()=>checkActionableEvidence(r,n,new Set(),true));assert.throws(()=>checkActionableEvidence({sends:[{type:'answer',text:'Ecco i dettagli.',cards:[{type:'summary',markdown:'Costo €22,20 da verificare.'}]}]},n,new Set(),true));assert.doesNotThrow(()=>checkActionableEvidence(r,{...n,facts:[{fact:'Costo €22,20; 6 giorni lavorativi.',sources:['https://example.com/official']}]},new Set(['https://example.com/official']),true));assert.doesNotThrow(()=>checkActionableEvidence({sends:[{type:'answer',text:'Non riesco a verificare il costo sul portale ufficiale.',cards:[]}]},n,new Set(),true));});
test('short follow-up retains verifiable constraints from prior user messages',()=>{const current=[{id:'followup',content:'Milano'}],prior=[{id:'history-user-0',content:'Devo rinnovare la carta di identità'}];const p={...prep(),messages:[{id:'followup',kind:'new_task'}],constraints:[{sourceId:'history-user-0',quote:'rinnovare la carta di identità'},{sourceId:'followup',quote:'Milano'}],conflicts:[]};assert.equal(prepareTurn(p,current,prior).constraints.length,2);assert.throws(()=>prepareTurn(p,current),/quote/);});

test('stale source IDs recover only from a unique verbatim user quotation',()=>{
 const p=prep();p.constraints=[{sourceId:'stale-id',quote:'massimo 150 euro'}];
 p.filters=[{field:'Prezzo',op:'max',value:150,sourceId:'stale-id',quote:'massimo 150 euro'}];
 const result=prepareTurn(p,turn);
 assert.equal(result.constraints[0].sourceId,'secondmsg');assert.equal(result.filters[0].sourceId,'secondmsg');
 assert.equal(p.constraints[0].sourceId,'stale-id');
 p.filters[0].value=300;assert.throws(()=>prepareTurn(p,turn),/numeric filter/);
});
test('ambiguous and paraphrased quotations require repair without inventing provenance',()=>{
 const p=prep();p.constraints=[{sourceId:'stale-id',quote:'massimo'}];
 assert.throws(()=>prepareTurn(p,turn),/constraints\[0\]/);
 p.constraints[0].quote='budget 150 euro';assert.throws(()=>prepareTurn(p,turn),/exact substring/);
 p.constraints=[{sourceId:'secondmsg',quote:'massimo'}];assert.equal(prepareTurn(p,turn).constraints[0].sourceId,'secondmsg');
});

test('fresh browser request can supersede same-session instruction from an earlier turn',()=>{
 const current=[{id:'restart',content:'Avvia una nuova sessione INPS. Nessun pagamento.'}],prior=[{id:'history-user-0',content:'Usa solo la stessa sessione INPS.'}];
 const p={...prep(),messages:[{id:'restart',kind:'new_task'}],constraints:[{sourceId:'restart',quote:'Nessun pagamento.'}],conflicts:[{earlierId:'history-user-0',laterId:'restart',followed:'Avvia una nuova sessione INPS.'}]};
 const result=prepareTurn(p,current,prior);assert.equal(result.conflicts[0].laterId,'restart');assert.equal(result.constraints[0].quote,'Nessun pagamento.');
 for(const conflict of [{earlierId:'restart',laterId:'history-user-0',followed:'Usa solo la stessa sessione INPS.'},{earlierId:'assistant-0',laterId:'restart',followed:'Avvia una nuova sessione INPS.'},{earlierId:'history-user-0',laterId:'restart',followed:'Start a fresh browser'},{earlierId:'history-user-0',laterId:'restart',followed:''}])assert.throws(()=>prepareTurn({...p,conflicts:[conflict]},current,prior),/Conflicts must reference/);
});
