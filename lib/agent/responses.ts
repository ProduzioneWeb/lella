/** Wire contract. Evidence is deliberately not part of PublicReply. */
export type FileDetails={name:string;mime:string;size:number;source:string};
export type Link = {label:string;url:string;preview?:string};
export type Card =
 | {type:'discovery';title:string;items:{title:string;description:string;link:Link;photo?:string}[]}
 | {type:'facts';title:string;source:Link;items:{label:string;value:string;detail?:string}[];detail?:string}
 | {type:'schedule';title:string;items:{title:string;when:string;location:string;price?:string;link:Link}[]}
 | {type:'links';title:string;items:Link[]}
 | {type:'table'|'products';title:string;columns:string[];rankingColumn:string;rows:{cells:string[];link:Link;photo?:string}[];comment:string}
 | {type:'images';title:string;items:{url:string;alt:string}[]}
 | {type:'summary';title:string;markdown:string}
 | {type:'template';title:string;text:string;subject?:string}
 | {type:'code';title:string;language:string;code:string}
 | {type:'order';title:string;merchant:string;items:{name:string;price:string;photo?:string}[];fees:string[];total:string;payment:string;logo?:string;approvalId?:string}
 | {type:'files'|'page';title:string;items:(Link & {file?:FileDetails})[]};
export type Send = {id:string;type:'update'|'question'|'answer'|'fix';answersTo:string[];text:string;cards:Card[];options?:string[];corrects?:string};
export type Notes = {retrieved?:string[];retrievedAt?:Record<string,string>;facts:{fact:string;sources:string[]}[];caveats:string[];alternatives:string[]};
export type PublicReply = {sends:Send[]};
export type Evidence = {urls:Set<string>;photos:Map<string,string>;artifacts:Set<string>;files?:Map<string,FileDetails>;imageRequest:boolean;imageCount?:number;answerIds:Set<string>;pendingIds?:Set<string>};
const obj=(v:unknown,label='value'):Record<string,unknown>=>{if(!v||typeof v!=='object'||Array.isArray(v))throw Error(`Expected object for ${label}`);return v as Record<string,unknown>;};
const jsonValue=(v:unknown)=>{if(typeof v!=='string')return v;const s=v.trim();if(!/^[\[{]/.test(s))return v;try{return JSON.parse(s);}catch{return v;}};
/** Accept harmless shape slips (JSON passed as a string, omitted empty notes or cards, a bare string for one answer) without loosening any content or evidence gate. */
export function normalizeDelivery(raw:unknown):unknown{
 const x=jsonValue(raw);if(!x||typeof x!=='object'||Array.isArray(x))return x;
 const o={...(x as Record<string,unknown>)};
 if(o.sends===undefined)for(const k of ['text','answer','reply','message'])if(typeof o[k]==='string'){o.sends=[{type:'answer',text:o[k],cards:[]}];break;}
 let sends=jsonValue(o.sends);if(typeof sends==='string')sends=[{type:'answer',text:sends,cards:[]}];
 if(sends&&typeof sends==='object'&&!Array.isArray(sends))sends=[sends];
 if(Array.isArray(sends))o.sends=sends.map(s=>{const v=jsonValue(s);if(typeof v==='string')return {type:'answer',text:v,cards:[]};if(v&&typeof v==='object'&&!Array.isArray(v)){const r={...(v as Record<string,unknown>)};r.cards=r.cards===undefined?[]:jsonValue(r.cards);if(r.type===undefined)r.type='answer';return r;}return v;});
 const notes=jsonValue(o.notes);
 if(notes===undefined||notes===null||notes==='')o.notes={facts:[],caveats:[],alternatives:[]};
 else if(notes&&typeof notes==='object'&&!Array.isArray(notes)){const n={...(notes as Record<string,unknown>)};for(const k of ['facts','caveats','alternatives']){const v=jsonValue(n[k]);n[k]=v===undefined||v===null?[]:v;}o.notes=n;}
 else o.notes=notes;
 return o;
}
const str=(v:unknown,max=12000)=>{if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Invalid text');return v.trim();};
/** Notes are private scaffolding: a missing, stringified or malformed notes value means no notes, never a rejected reply. */
const lenientNotes=(v:unknown):Record<string,unknown>=>{if(typeof v==='string'){try{v=JSON.parse(v);}catch{return {};}}return v&&typeof v==='object'&&!Array.isArray(v)?v as Record<string,unknown>:{};};
const lenList=(v:unknown,max:number):unknown[]=>Array.isArray(v)?v.slice(0,max):typeof v==='string'&&v.trim()?[v]:[];
const arr=(v:unknown,max=20)=>{if(!Array.isArray(v)||v.length>max)throw Error('Invalid collection');return v;};
const texts=(v:unknown,max=20)=>arr(v,max).map(x=>str(x));
export function safeUrl(v:unknown){const s=str(v,2048);let u:URL;try{u=new URL(s);}catch{throw Error('Source and card URLs must be absolute http(s) URLs, never citation IDs or message labels. For facts supplied by the user use sources: [].');}if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('Invalid URL');return u.href;}
/** An address the model produced but never saw in this request. Dropped from public output rather than shown or retried. */
export class UnobservedUrl extends Error{constructor(){super('URL was not observed in this request');}}
function observed(v:unknown,e:Evidence){const u=safeUrl(v);if(!e.urls.has(u)&&!e.urls.has(String(v)))throw new UnobservedUrl();return u;}
/** Keeps what validates; an unobserved URL removes only the item that carried it. Any other problem still rejects the delivery. */
function keepObserved<T>(items:unknown[],make:(v:unknown)=>T):T[]{const out:T[]=[];for(const item of items){try{out.push(make(item));}catch(error){if(!(error instanceof UnobservedUrl))throw error;}}if(!out.length&&items.length)throw new UnobservedUrl();return out;}
function link(v:unknown,e:Evidence):Link{const x=obj(v,'link ({label,url})');const url=observed(x.url,e),preview=[...e.photos].find(([,page])=>page===url)?.[0];return {label:str(x.label,120),url,...(preview?{preview}: {})};}
function photo(v:unknown,page:string,e:Evidence){if(typeof v!=='string')return undefined;try{const u=safeUrl(v);return e.photos.get(u)===page?u:undefined;}catch{return undefined;}}
export const BUBBLE_MAX_WORDS=80;
/** Plain one-paragraph bubble: formatting the model slipped in is removed instead of costing a repair round trip. */
export function tidyBubble(text:string){return text.replace(/\uE200cite\uE202[^\uE201]*\uE201/g,'').replace(/https?:\/\/[^\s)]+|www\.[^\s)]+/g,'').replace(/\*\*|__|`/g,'').replace(/^\s*(?:[-*•#]+|\d+[.)])\s+/gm,'').replace(/\s*[\n\r]+\s*/g,' ').replace(/\s{2,}/g,' ').replace(/\s+([,.;:!?])/g,'$1').trim();}
export function validateCard(v:unknown,e:Evidence):Card{
 const x=obj(v,'card'),type=x.type,title=str(x.title,160);
 if(type==='discovery'){
 const items=keepObserved(arr(x.items,6),v=>{const i=obj(v),l=link(i.link,e);return {title:str(i.title,160),description:str(i.description,300),link:l,photo:photo(i.photo,l.url,e)};});
 if(!items.length)throw Error('Empty discoveries');return {type,title,items};
 }
 if(type==='facts'){
 const source=link(x.source,e),items=arr(x.items,6).map(v=>{const i=obj(v);return {label:str(i.label,80),value:str(i.value,120),...(i.detail?{detail:str(i.detail,200)}:{})};});
 if(!items.length)throw Error('Empty facts');return {type,title,source,items,...(x.detail?{detail:str(x.detail,2000)}:{})};
 }
 if(type==='schedule'){
 const items=keepObserved(arr(x.items,6),v=>{const i=obj(v);return {title:str(i.title,160),when:str(i.when,120),location:str(i.location,200),...(i.price?{price:str(i.price,80)}:{}),link:link(i.link,e)};});
 if(!items.length)throw Error('Empty schedule');return {type,title,items};
 }
 if(type==='links'){const items=keepObserved(arr(x.items,3),i=>link(i,e));if(!items.length)throw Error('Empty links');return {type,title,items};}
 if(type==='table'||type==='products'){
 const columns=texts(x.columns,8),rankingColumn=str(x.rankingColumn,80);
 if(columns.length<3||!columns.includes(rankingColumn))throw Error('Comparison needs 3 columns including ranking fact');
 // Link and photo are rendered separately; cells contain name, price and other comparison facts.
 if(type==='products'&&columns[0]!=='Name'&&columns[0]!=='Nome')throw Error('Product name must be first');
 if(type==='products'&&!columns.some(c=>/price|prezzo/i.test(c)))throw Error('Product price needs its own column');
 const rows=keepObserved(arr(x.rows,10),v=>{const r=obj(v),cells=texts(r.cells,8),l=link(r.link,e);if(cells.length!==columns.length||cells.some(c=>c.length>160))throw Error('Invalid table cells');return {cells,link:l,photo:type==='products'?photo(r.photo,l.url,e):undefined};});
 if(!rows.length)throw Error('Empty comparison');return {type,title,columns,rankingColumn,rows,comment:str(x.comment,300)};
 }
 if(type==='images'){
 if(!e.imageRequest)throw Error('Images were not requested');
 const items=arr(x.items,e.imageCount||2).map(v=>{const i=obj(v),url=safeUrl(i.url);if(!e.photos.has(url))throw Error('Unverified image');return {url,alt:str(i.alt,200)};});
 if(!items.length)throw Error('Empty images');return {type,title,items};
 }
 if(type==='summary')return {type,title,markdown:str(x.markdown,24000)};
 if(type==='template')return {type,title,text:str(x.text,24000),...(x.subject?{subject:str(x.subject,200)}:{})};
 if(type==='code')return {type,title,language:str(x.language,40),code:str(x.code,30000)};
 if(type==='order')return {type,title,merchant:str(x.merchant,120),items:arr(x.items,30).map(v=>{const i=obj(v);return {name:str(i.name,200),price:str(i.price,80)};}),fees:texts(x.fees,15),total:str(x.total,80),payment:str(x.payment,120)}; // Approval must be supplied by a trusted checkout executor, never model text.
 if(type==='files'||type==='page'){const items=arr(x.items,5).map(v=>{const i=obj(v),url=safeUrl(i.url);if(!e.artifacts.has(url))throw Error('Artifact does not exist');return {url,label:str(i.label,120),...(type==='files'&&e.files?.has(url)?{file:e.files.get(url)}:{})};});if(!items.length)throw Error('Empty artifacts');return {type,title,items};}
 throw Error('Unknown card type');
}
export function validateResponse(raw:unknown,requestId:string,e:Evidence):{reply:PublicReply;notes:Notes}{
 const x=obj(normalizeDelivery(raw),'deliver_response input (an object with notes and sends)'),n=lenientNotes(x.notes);
 const notes:Notes={facts:arr(lenList(n.facts,60),60).flatMap(v=>{const f=obj(v,'notes.facts[] item'),fact=str(f.fact,2000),given=lenList(f.sources,8);const sources=given.flatMap(u=>{try{return [observed(u,e)];}catch(error){if(error instanceof UnobservedUrl)return [];throw error;}});/* A claim whose every source was unobserved is dropped; it must not turn into an unsourced note. */if(given.length&&!sources.length)return [];return [{fact,sources}];}),caveats:texts(lenList(n.caveats,15),15),alternatives:texts(lenList(n.alternatives,10),10)};
 const input=arr(Array.isArray(x.sends)?x.sends.slice(0,2):x.sends,2);if(!input.length)throw Error('Missing answer');
 const sends=input.map((v,i):Send=>{const s=obj(v,'sends[] item ({type,text,cards:[]})'),type=s.type,text=tidyBubble(str(s.text,2000));
 if(!['answer','question','fix'].includes(String(type)))throw Error('Progress belongs in the status card');
 if(!text||text.split(/\s+/u).length>BUBBLE_MAX_WORDS)throw Error('Bubble must be plain text, one paragraph, at most '+BUBBLE_MAX_WORDS+' words');
 if(type==='fix'&&(!s.corrects||!e.answerIds.has(String(s.corrects))))throw Error('Correction needs an existing answer');
 const options=Array.isArray(s.options)&&s.options.length?texts(s.options.slice(0,3),3):undefined;
 if(type==='question'&&(text.match(/\?/g)||[]).length>3)throw Error('Ask at most three short questions');
 return {id:`${requestId}:${i}`,type:type as Send['type'],answersTo:[requestId,...(Array.isArray(s.resolves)?s.resolves.filter((id):id is string=>typeof id==='string'&&!!e.pendingIds?.has(id)&&id!==requestId):[])],text,cards:arr(Array.isArray(s.cards)?s.cards.slice(0,4):s.cards,4).flatMap(c=>{try{return [validateCard(c,e)];}catch(error){if(error instanceof UnobservedUrl)return [];throw error;}}),...(options?{options}:{}),...(type==='fix'?{corrects:String(s.corrects)}:{})};});
 if(sends.length>1&&sends.some(s=>s.type!=='answer'))throw Error('Only two separately asked subjects may use two answer bubbles');
 return {reply:{sends},notes};
}
export const responseTool={name:'deliver_response',description:'Deliver the final user-facing result. Write private evidence notes FIRST, then sends. Exactly one answer envelope for this request; two answer bubbles only if the user asked two distinct questions. Use question when essential input is missing. No other prose after this tool.',input_schema:{type:'object',properties:{notes:{type:'object',properties:{facts:{type:'array',items:{type:'object',properties:{fact:{type:'string'},sources:{type:'array',items:{type:'string'}}},required:['fact','sources']}},caveats:{type:'array',items:{type:'string'}},alternatives:{type:'array',items:{type:'string'}}},required:['facts','caveats','alternatives']},sends:{type:'array',minItems:1,maxItems:2,items:{type:'object',properties:{type:{enum:['answer','question','fix']},text:{type:'string'},options:{type:'array',items:{type:'string'}},corrects:{type:'string'},resolves:{type:'array',items:{type:'string'}},cards:{type:'array',items:{type:'object',additionalProperties:true}}},required:['type','text','cards']}}},required:['notes','sends']}};
export const responseInstructions=`Always finish with deliver_response, never free-form text. Write notes first: sourced facts, caveats, alternatives; notes are private. Each fact.sources entry must be an absolute observed http(s) URL, never a citation ID, message ID or source label. User-provided facts use sources: []; do not invent URLs for them. Bubbles: answer first, usually 25 to 45 words, hard maximum 70, one paragraph, no headings, lists, bold, URLs, tool names, paths or narrated research. A bubble is friendly and useful, never curt; put the details in cards. One answer bubble; two only for two distinct questions. One pick, one reason, at most one backup. A question asks only essential missing details and offers up to three brief options. When answering an earlier outstanding question, include resolves:[its requestId] so the ledger closes it. A fix references a known answer ID only for a decision-changing error. Do not append generic further-reading cards. Result cards include their own observed source links. Cards follow each bubble; no prose after cards. Bubble names the content without repeating it and offers a next step only when the user's action is needed. Deliver actual results, not counts or completion announcements.
Card schemas (all require type,title): discovery {items:[{title,description,link:{label,url},photo?:url}]} for 1–6 articles, venues or research findings; retrieve each linked page, only verified own-page photos. facts {source:{label,url},items:[{label,value,detail?}],detail?} for 1–6 key facts from one retrieved source, such as weather or delivery information; preserve exact values and state data freshness in detail when known. schedule {items:[{title,when,location,price?,link:{label,url}}]} for 1–6 sourced dated options, appointments or itinerary entries; selection only sends a preference, never means booked. Do not invent availability, confirmations, receipts or QR codes. Use table/products for numerical or hard-filter comparisons. links {items:[{label,url}]} 1–3 actionable observed URLs; table/products {columns:[strings],rankingColumn,rows:[{cells:[strings],link:{label,url},photo?:url}],comment} min3 data columns, rankingColumn must be among them, link rendered separately, max10 rows, concise cells, one-sentence pick comment. Products columns start Nome or Name, then price as own column; photo inserted second automatically. Only verified own-page photos; omit otherwise. images {items:[{url,alt}]} only explicitly requested; default2, never invented imagery. summary {markdown} for plans, itineraries, briefings or long reading. template {subject?,text} raw copyable words for the user to send. code {language,code} complete runnable block. order {merchant,items:[{name,price}],fees:[strings],total,payment} sourced merchant values only; Approval IDs come only from trusted executor events, never model output. files/page {items:[{label,url}]} only real registered deliverables from create_artifact or saved browser downloads, never fabricate. Browser PDF files use the exact returned local attachment URL; metadata is supplied by the server. Never put Markdown links in summary; use separate actionable links card if appropriate. Preserve sourced prices, dates and names exactly. If missing critical data, ask instead of inventing. The image registry is empty; use placeholders, not unrelated photos. For generated files or mini-websites call create_artifact first, then use its URL. Generated formats are CSV, TXT and JSON. Retrieve existing PDF documents through run_browser_task and return the saved file URLs; never recreate an official document.`;
