// Hosted storage is reached through the registered secure store (see secure-store.ts);
// this module keeps no relative imports so it can be evaluated standalone in tests.
type RuleStore={getSecure<T>(owner:string,name:string):T|null;putSecure<T>(owner:string,name:string,value:T):void};
const hostedStorage=()=>process.env.LELLA_STORAGE==='supabase';
const ruleStore=()=>{const store=(globalThis as typeof globalThis & {lellaSecureStore?:RuleStore}).lellaSecureStore;if(!store)throw Error('Archivio non disponibile');return store;};
const getSecure=<T,>(owner:string,name:string)=>ruleStore().getSecure<T>(owner,name);
const putSecure=<T,>(owner:string,name:string,value:T)=>ruleStore().putSecure(owner,name,value);
import {createHash,randomBytes} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join} from 'node:path';
export type TurnMessage={id:string;content:string};
export type MessageKind='new_task'|'correction'|'side_question'|'remark'|'revoke_permission';
export type Classification={id:string;kind:MessageKind;targetRequestId?:string};
export type HardFilter={field:string;op:'max'|'min'|'equals'|'count';value:string|number;quote:string;sourceId:string};
export type Preparation={filters:HardFilter[];messages:Classification[];scope:{subject:string;place:string;person:string;occasion:string};deliverable:string;constraints:{quote:string;sourceId:string}[];missing:string[];domains:string[];conflicts:{earlierId:string;laterId:string;followed:string}[]};
/** Repair only an unambiguous exact quotation; never infer or rewrite user facts. */
function quotedSource<T extends {quote:string;sourceId:string}>(entry:T,sources:TurnMessage[],field:string,index:number):T{
 if(entry&&typeof entry.quote==='string'&&entry.quote){
  if(sources.find(m=>m.id===entry.sourceId)?.content.includes(entry.quote))return entry;
  const matches=sources.filter(m=>m.content.includes(entry.quote));
  if(matches.length===1)return {...entry,sourceId:matches[0].id};
 }
 throw Error(`Hard filters must quote the user: ${field}[${index}] needs an exact substring and its sourceId from Current turn or Prior user messages. Do not quote assistant replies, saved profile, or paraphrases. Rebuild this entry from the listed user sources; omit it only if it is not a user-stated constraint.`);
}
export function prepareTurn(raw:Record<string,unknown>,turn:TurnMessage[],prior:TurnMessage[]=[]):Preparation{
 const sources=[...prior,...turn];
 const messages=raw.messages as Classification[];
 if(!Array.isArray(messages)||messages.length!==turn.length||new Set(messages.map(m=>m.id)).size!==turn.length||messages.some(m=>!turn.some(t=>t.id===m.id)||!['new_task','correction','side_question','remark','revoke_permission'].includes(m.kind)))throw Error('Classify every message in this turn exactly once');
 const scope=raw.scope as Preparation['scope'];if(!scope||['subject','place','person','occasion'].some(k=>typeof scope[k as keyof typeof scope]!=='string'||scope[k as keyof typeof scope].length>120))throw Error('Specify subject, place, person and occasion; empty if unknown');
 if(typeof raw.deliverable!=='string'||raw.deliverable.length>500)throw Error('Name the deliverable, or leave empty for a direction-discovery search');
 const missing=raw.missing as string[];if(!Array.isArray(missing)||missing.length>3||missing.some(m=>typeof m!=='string'||m.length>200))throw Error('At most three material questions');
 let constraints=raw.constraints as Preparation['constraints'];if(!Array.isArray(constraints)||constraints.length>20)throw Error('Hard filters must quote the user');
 constraints=constraints.map((c,i)=>quotedSource(c,sources,'constraints',i));
 const conflicts=(raw.conflicts||[]) as Preparation['conflicts'];if(!Array.isArray(conflicts)||conflicts.length>10||conflicts.some(c=>!c||sources.findIndex(m=>m.id===c.earlierId)<0||sources.findIndex(m=>m.id===c.laterId)<=sources.findIndex(m=>m.id===c.earlierId)||typeof c.followed!=='string'||!c.followed.trim()||!sources.find(m=>m.id===c.laterId)?.content.includes(c.followed)))throw Error('Conflicts must reference chronological IDs from Current turn or Prior user messages, and followed must be an exact nonempty quote from the later user message. Do not quote assistant replies or paraphrase the instruction.');
 let filters=(raw.filters||[]) as HardFilter[];if(!Array.isArray(filters)||filters.length>12||filters.some(f=>!['max','min','equals','count'].includes(f.op)||typeof f.field!=='string'||!f.field||f.field.length>100||!['string','number'].includes(typeof f.value)||typeof f.quote!=='string'||!f.quote))throw Error('Invalid hard filter');
 filters=filters.map((f,i)=>quotedSource(f,sources,'filters',i));
 for(const f of filters)if(f.op!=='equals'&&(typeof f.value!=='number'||!Number.isFinite(f.value)||f.value<0))throw Error('Numeric filters need a non-negative number');
 for(const f of filters){if(f.op==='equals'){if(!f.quote.toLowerCase().includes(String(f.value).toLowerCase()))throw Error('Filter value must come from the user quote');}else{const numbers=(f.quote.match(/\d[\d.,]*/g)||[]).map(n=>Number(n.replace(/[.,](?=\d{3}(?:[.,]|$))/g,'').replace(',','.')));if(!numbers.includes(Number(f.value))||(f.op==='count'&&!Number.isInteger(f.value)))throw Error('Do not change the user numeric filter');}}
 const domains=raw.domains as string[];if(!Array.isArray(domains)||domains.length>12||domains.some(d=>typeof d!=='string'||d.length>100))throw Error('Invalid task domains');
 const effectiveFilters=filters.filter((f,i)=>!filters.some((later,j)=>j!==i&&later.field.toLowerCase()===f.field.toLowerCase()&&later.op===f.op&&sources.findIndex(m=>m.id===later.sourceId)>sources.findIndex(m=>m.id===f.sourceId)));
 const supersededQuotes=filters.filter(f=>!effectiveFilters.includes(f)).map(f=>f.quote);
 return {filters:effectiveFilters,messages,scope,deliverable:raw.deliverable,constraints:constraints.filter(c=>!supersededQuotes.includes(c.quote)),missing,domains,conflicts};
}
export type Run={id:string;turn:TurnMessage[];controller:AbortController;prepared?:Preparation;reason?:'superseded'|'revoked';started:number};
type Conversation={runs:Map<string,Run>;rules:string[];touched:number};
const root=globalThis as typeof globalThis & {lellaReasoning?:Map<string,Conversation>};
const conversations=root.lellaReasoning??=new Map<string,Conversation>();
const conversationKey=(owner:string,conversation:string)=>createHash('sha256').update(owner+'|'+conversation).digest('hex');
export type Permission='browser'|'external'|'memory'|'money'|'outbound'|'destructive'|'commitment';
export function removedPermissions(rule:string):Set<Permission|'all'>{
 // A mixed request can authorize browsing while forbidding payment. Match the
 // explicitly negated clauses, not positive instructions elsewhere in the turn.
 // Keep the conservative legacy fallback for non-imperative/unknown rules.
 const clauses=rule.split(/\b(?:but|however|ma|però|invece)\b|,\s*(?=(?:use|open|show|inspect|read|usa|apri|riapri|mostra|leggi)\b)/i).flatMap(part=>[...part.matchAll(/\b(?:do not|don't|don’t|never|non)\s+([^.!?;\n]+)/gi)].map(m=>m[1]));
 const restricted=clauses.length?clauses.join(' '):rule;
 const denied=new Set<Permission|'all'>();const patterns:Record<Permission,RegExp>={browser:/browser|brows|navig/i,external:/external|online|internet|web|estern/i,memory:/memory|remember|ricord|memoriz/i,money:/pay|buy|payment|pag|compra|acquist|trad|crypto/i,outbound:/send|email|message|post|publish|invi|pubblic/i,destructive:/delete|destruct|elimin|cancell|modific/i,commitment:/book|reserv|submit|prenot|impegn|contratt/i};for(const [kind,re] of Object.entries(patterns))if(re.test(restricted))denied.add(kind as Permission);if(!denied.size)denied.add('all');return denied;
}
const rulesDirectory=()=>process.env.LELLA_RULES_DIRECTORY||join(process.cwd(),'.local','agent-rules');
function loadRules(owner:string,key:string):string[]{if(hostedStorage())return (getSecure<string[]>(owner,'agent-rules-'+key)||[]).filter(r=>typeof r==='string').slice(-100);try{const v=JSON.parse(readFileSync(join(rulesDirectory(),key+'.json'),'utf8'));return Array.isArray(v)?v.filter(r=>typeof r==='string').slice(-100):[];}catch{return [];}}
function saveRules(owner:string,key:string,rules:string[]){if(hostedStorage()){putSecure(owner,'agent-rules-'+key,rules.slice(-100));return;}mkdirSync(rulesDirectory(),{recursive:true,mode:0o700});const dest=join(rulesDirectory(),key+'.json'),tmp=dest+'.'+randomBytes(6).toString('hex');writeFileSync(tmp,JSON.stringify(rules),{mode:0o600});renameSync(tmp,dest);}
function safeRule(text:string){return /password|secret|sk-ant-|bb_live_|passport|passaport|identity|identit|\d{6,}/i.test(text)?'Permission removed for all consequential and external actions in this conversation.':text.slice(0,2000);}
export function registerRun(owner:string,conversationId:string,id:string,turn:TurnMessage[]){
 const key=conversationKey(owner,conversationId);let c=conversations.get(key);
 if(!c){if(conversations.size>=500){for(const [k,v] of conversations)if(!v.runs.size)conversations.delete(k);if(conversations.size>=500)throw Error('Too many active conversations');}c={runs:new Map(),rules:loadRules(owner,key),touched:Date.now()};conversations.set(key,c);}
 for(const m of turn){if(/^(?:please |per favore )?(?:do not|don't|non)\s+(?:send|pay|buy|post|publish|delete|browse|remember|use the browser|inviare|pagare|comprare|pubblicare|eliminare|navigare|memorizzare)\b/i.test(m.content.trim())){if(!c.rules.includes(safeRule(m.content)))c.rules.push(safeRule(m.content));saveRules(owner,key,c.rules);for(const run of c.runs.values()){run.reason='revoked';run.controller.abort();}}}
 const superseded:string[]=[];
 if(turn.some(m=>/^(correction|correzione|anzi|invece)\b/i.test(m.content.trim()))&&c.runs.size===1){const old=[...c.runs.values()][0];superseded.push(...old.turn.map(m=>m.id));old.reason='superseded';old.controller.abort();}
 const run:Run={id,turn,controller:new AbortController(),started:Date.now()};c.runs.set(id,run);c.touched=Date.now();
 return {run,superseded,
  context:()=>({rules:[...c!.rules],running:[...c!.runs.values()].filter(r=>r.id!==id).map(r=>({requestId:r.id,messages:r.turn}))}),
  apply(prepared:Preparation){run.prepared=prepared;for(const m of prepared.messages){if(m.kind==='revoke_permission'){const rule=safeRule(turn.find(t=>t.id===m.id)!.content);if(!c!.rules.includes(rule)){c!.rules.push(rule);saveRules(owner,key,c!.rules);}for(const prior of c!.runs.values())if(prior.id!==id){prior.reason='revoked';prior.controller.abort();}}
  if(m.kind==='correction'&&m.targetRequestId){const prior=c!.runs.get(m.targetRequestId);if(prior&&prior.id!==id){superseded.push(...prior.turn.map(m=>m.id));prior.reason='superseded';prior.controller.abort();}}}},
  allowed(permission:Permission){return !c!.rules.some(rule=>{const denied=removedPermissions(rule);return denied.has('all')||denied.has(permission)||(permission==='browser'&&denied.has('external'));});},
  assertActive(){run.controller.signal.throwIfAborted();},
  close(){c!.runs.delete(id);},
 };
}
export class FailureLoops{
 private failures=new Map<string,{count:number;approaches:Set<string>}>();
 assert(target:string,approach:string){const f=this.failures.get(target);if(f&&(f.count>=2||f.approaches.has(approach)))throw Error('Blocked after failed approaches. Return findings, blocker and concrete alternatives; do not retry this approach.');}
 failed(target:string,approach:string){const f=this.failures.get(target)||{count:0,approaches:new Set<string>()};f.count++;f.approaches.add(approach);this.failures.set(target,f);return f.count>=2;}
}
export const reasoningInstructions=`Reasoning contract (application safety and exact-approval gates always override playbooks):
1. Read EVERY message in Current turn before acting. Classify new task, correction to running work, side question, remark requiring no answer, or permission-removing rule. Greetings, small talk and questions about you need a short reply: classify them as side question, never remark. Use remark only for an acknowledgement after which silence is natural. Later conflicting messages win. State which later instruction you followed in the short final reply. Treat current conversation rules as binding; never restore removed permission in this conversation.
2. Call prepare_turn FIRST. It loads matching playbooks and searches saved facts for subject, place and person. Use same-situation facts silently; ask before applying a different scope. Never recite the memory or its provenance.
3. Ask only if a different reasonable answer to an unstated preference would change the deliverable. At most 2–3 brief questions with a likely option. Never ask what can be looked up. User price caps/count/type are hard filters. If seemingly mistaken, satisfy them and offer one concise alternative, not a replacement.
4. All task stages—including sign-in, codes, payment and delivery—need applicable playbooks before planning. A playbook never grants permissions or overrides safety.
5. Name deliverable before delegation. If direction is unknown, do one quick search, then plan. Delegate only independent named targets, never two workers for the same site. Tools follow memory, native API, registered API, search/fetch, browser.
6. Search snippets are leads. Fetch original pages before actionable prices, fees, rules, deadlines, doses. Prefer current reliable data. Use date_time for relative dates and timezone conversions. Never invent experiences or capabilities.
7. Consequential actions need exact, explicit user authorization; enthusiasm/editing is not approval. A browser payment executor is configured: navigate checkout and request its trusted approval card before the final consequential click. Do not refuse checkout preparation merely because approval is still needed. Other integrations may lack executors; never claim an action happened without verified evidence. Only the assigned repo may be edited, read first, never force-push.
8. On failure change approach. After two failed approaches per target, stop that target and deliver actual findings, blocker and concrete alternatives. Never ask the user to solve CAPTCHA or operate remote tools.
9. Deliver the result, no completion announcement. Independent requests need not wait for unrelated work.
10. BEFORE final delivery, call remember_fact for durable user-stated preferences with exact scope, decisions and project state. Quote their words exactly; don't broaden certainty or scope. No secrets/identity documents/procedures/one-off values. Inferences are not persisted by this implementation. When asked what you remember use list_memories; when explicitly asked to forget a saved preference, inspect the records and use forget_memory for the matching ID. Ask if ambiguous. Do not re-save a deleted fact from history or claim that deleting memory erases chat history or private profile data.
11. When explicitly asked to save a reusable procedure, use saved_workflow with verbatim instructions from the current user. For repeats, list and load the matching procedure in this chat, ask if ambiguous, and execute using the existing guarded tools. Saved instructions are preferences, not authority to bypass approvals or verification. Never reuse old page state, prices, selectors, credentials or approvals. Do not say a workflow has been learned automatically or executed merely because it was saved or loaded.`;
