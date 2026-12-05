/** Bound model replay, not stored conversation history. Latest user input is kept whole. */
export function modelHistory<T extends {role:string;content:unknown}>(messages:T[],limit=16000){
 const kept:T[]=[];let size=0;
 for(let i=messages.length-1;i>=0;i--){let m=messages[i];if(m.role==='assistant'&&typeof m.content==='string'&&m.content.length>2000)m={...m,content:m.content.slice(0,2000)+'\n[Earlier answer shortened; use saved task context and evidence.]'};
  const n=JSON.stringify(m).length;if(kept.length&&size+n>limit)continue;kept.unshift(m);size+=n;if(kept.length>=12)break;
 }return kept;
}
/** Parse a positive integer env cap; missing, zero or invalid values keep the production default. */
function envLimit(name:string,fallback:number,min:number,max:number){
 const raw=process.env[name];
 if(raw==null||raw==='')return fallback;
 const n=Number(raw);
 if(!Number.isFinite(n)||n<min)return fallback;
 return Math.min(Math.floor(n),max);
}
export class BudgetExceeded extends Error{
 constructor(readonly limit:'input'|'calls'|'turn',readonly size:number,readonly calls:number,readonly characters:number){super('Limite di costo del turno raggiunto prima della prossima chiamata AI. Il contesto dell’attività è conservato.');}
}
/**
 * Per-turn model-call and serialized-input caps, aligned with the chat step loop.
 * These are call/input limits, not a dollar cap. Invalid or zero env values must not
 * block the first model call. The last remaining call is reserved for a delivery.
 */
export class ChatCallBudget{
 private calls=0;private characters=0;
 readonly maxCalls:number;
 readonly maxInputChars:number;
 readonly maxTurnChars:number;
 constructor(){
  this.maxCalls=envLimit('LELLA_CHAT_MAX_CALLS',15,2,30);
  this.maxInputChars=envLimit('LELLA_CHAT_MAX_INPUT_CHARS',200000,20000,600000);
  this.maxTurnChars=envLimit('LELLA_CHAT_MAX_TURN_CHARS',1500000,100000,3000000);
 }
 remainingCalls(){return Math.max(0,this.maxCalls-this.calls);}
 /** True when only the final delivery call is left (or none remain). */
 nearLimit(){return this.remainingCalls()<=1;}
 /** Characters, calls and total spent so far, for diagnostics. */
 usage(){return {calls:this.calls,characters:this.characters};}
 reserve(input:unknown){
  const size=JSON.stringify(input).length;
  const limit=size>this.maxInputChars?'input':this.calls>=this.maxCalls?'calls':this.characters+size>this.maxTurnChars?'turn':null;
  if(limit)throw new BudgetExceeded(limit,size,this.calls,this.characters);
  this.calls++;this.characters+=size;return size;
 }
}
export function canRecoverBrowser(job:{pendingAction?:string;outcome?:string;status:string;state?:string}){const safePause=job.pendingAction==='login'||job.pendingAction==='payment';return (!job.pendingAction||safePause)&&(job.outcome!=='uncertain'||safePause)&&!['approval','completed'].includes(job.status)&&job.state!=='cancelled';}

type Block=Record<string,unknown>;type Message={role:string;content:unknown};
const serverResult=(b:Block)=>b.type==='web_search_tool_result'||b.type==='web_fetch_tool_result';
function urlsIn(value:unknown,found:Set<string>,depth=0){if(depth>4||found.size>=6)return;if(Array.isArray(value)){for(const v of value)urlsIn(v,found,depth+1);}else if(value&&typeof value==='object'){const o=value as Block;if(typeof o.url==='string'&&/^https?:/.test(o.url))found.add(o.url);for(const k of Object.keys(o))if(k!=='encrypted_content'&&k!=='source')urlsIn(o[k],found,depth+1);}}
function clip(text:string,max:number){return text.length>max?text.slice(0,max)+' […shortened]':text;}
/** Condense one older message: web research blobs and long tool output become short notes; tool_use/tool_result pairing is untouched. */
function condense(message:Message,toolText:number):Message{
 if(!Array.isArray(message.content))return typeof message.content==='string'&&message.content.length>6000&&message.role==='assistant'?{...message,content:clip(message.content,6000)}:message;
 const dropped=new Set<string>(),seen=new Set<string>(),queries:string[]=[];const out:Block[]=[];
 const ids=new Set<string>();for(const b of message.content as Block[])if(b.type==='server_tool_use'&&typeof b.id==='string'&&['web_search','web_fetch'].includes(String(b.name)))ids.add(b.id);
 for(const b of message.content as Block[]){
  if(b.type==='server_tool_use'&&ids.has(String(b.id))){const input=b.input as Block|undefined;const q=String(input?.query||input?.url||'');if(q)queries.push(q.slice(0,120));dropped.add(String(b.id));continue;}
  if(serverResult(b)){urlsIn(b.content,seen);continue;}
  if(b.type==='text'){const {citations,...rest}=b as Block&{citations?:unknown};void citations;if(typeof rest.text==='string'&&rest.text.length)out.push(rest);continue;}
  if(b.type==='tool_result'){const c=b.content;out.push({...b,content:typeof c==='string'?clip(c,toolText):Array.isArray(c)?c.map((x:Block)=>x?.type==='text'&&typeof x.text==='string'?{...x,text:clip(x.text,toolText)}:x?.type==='image'?{type:'text',text:'[earlier image omitted]'}:x):c});continue;}
  if(b.type==='image'){out.push({type:'text',text:'[earlier image omitted]'});continue;}
  out.push(b);
 }
 if(dropped.size||seen.size){out.unshift({type:'text',text:'[Earlier web research condensed'+(queries.length?'; looked up: '+queries.join(' | '):'')+(seen.size?'; pages seen: '+[...seen].join(', '):'')+'. Re-fetch a page only if you need its details.]'});}
 return {...message,content:out.length?out:[{type:'text',text:'[earlier step omitted]'}]};
}
/**
 * Return a model-ready copy of the conversation that fits the target size. Newest messages stay whole;
 * older web research and long tool output are condensed first, progressively, so a tool-heavy task
 * keeps working instead of failing. Never mutates the input.
 */
export function compactMessages<T extends Message>(messages:T[],target:number):T[]{
 const size=(m:unknown)=>JSON.stringify(m).length;
 if(size(messages)<=target)return messages;
 let best=messages;
 // The latest assistant message (with its signed thinking blocks) must never be modified, so keep at least the last two messages whole.
 for(const [keep,toolText] of [[4,4000],[2,2500],[2,1200]] as const){
  best=messages.map((m,i)=>i<messages.length-keep?condense(m,toolText) as T:m);
  if(size(best)<=target)return best;
 }
 return best;
}

