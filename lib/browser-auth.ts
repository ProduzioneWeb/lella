import {activeBrowserPage} from './browser-active-page';
import {waitForAuthOutcome} from './browser-agent-runtime/auth-outcome';
import {privateFieldIdentities,validatePrivateFields} from './browser-agent-runtime/private-fields';
import {saveLogin,lookupLogin} from './agent/secure-store';
import {randomBytes} from 'node:crypto';
import type {Locator,Page} from 'playwright-core';
import {ownedBrowserSession,persistOwnerSessions} from './browser-session';
type Challenge={owner:string;sessionId:string;taskId?:string;identities:string[];liveUrl:string;page:Page;url:string;origin:string;expires:number;fields:{kind:string;target:Locator}[];submit?:Locator;phone?:boolean};
const state=globalThis as typeof globalThis & {lellaAuthChallenges?:Map<string,Challenge>};
const challenges=state.lellaAuthChallenges??=new Map<string,Challenge>();
export async function prepareAuth(owner:string,liveUrl:string){
 const session=ownedBrowserSession(owner,liveUrl);if(!owner||!session||session.manual||session.owner!==owner||session.liveUrl!==liveUrl||!session.awaitingLogin)throw Error('Authentication unavailable');
 const page=activeBrowserPage(session)!;
 if(new URL(page.url()).protocol!=='https:')throw Error('HTTPS required');
 const fields:Challenge['fields']=[];
 for(const frame of page.frames())for(const input of await frame.locator('input').all()){
  if(!await input.isVisible()||!await input.isEnabled()||!await input.isEditable())continue;
  const a=await input.evaluate(n=>({type:n.getAttribute('type'),auto:n.getAttribute('autocomplete'),hint:[n.getAttribute('name'),n.getAttribute('id'),n.getAttribute('aria-label'),n.getAttribute('placeholder'),(n as HTMLInputElement).labels?.[0]?.textContent].join(' ')}));
  const autocomplete=(a.auto||'').trim().split(/\s+/).at(-1);
  const kind=autocomplete==='one-time-code'||/\botp\b|verification.?code|codice.*(?:verifica|sicurezza|conferma)|security.?code/i.test(a.hint)?'otp':a.type==='password'?'password':autocomplete==='username'||a.type==='email'||/username|nome utente/i.test(a.hint)?'username':null;
  if(kind)fields.push({kind,target:input});
 }
 if(!fields.length){const text=(await Promise.all(page.frames().map(f=>f.locator('body').innerText().catch(()=>'')))).join(' ');if(!/approva.*(?:telefono|app)|approve.*(?:phone|app)|conferma.*(?:app|dispositivo)/i.test(text))return {id:'',site:new URL(page.url()).hostname,origin:new URL(page.url()).origin,fields:[] as {id:string;kind:string}[],button:'Intervieni nel browser',manual:true};const id=randomBytes(32).toString('hex');challenges.set(id,{owner,sessionId:session.id,taskId:session.taskId,identities:await privateFieldIdentities(fields),liveUrl,page,url:page.url(),origin:new URL(page.url()).origin,expires:Date.now()+120000,fields:[],phone:true});return {id,site:new URL(page.url()).hostname,origin:new URL(page.url()).origin,fields:[] as {id:string;kind:string}[],button:'Ho approvato sul telefono',phone:true};}if(fields.length>3)throw Error('Unsupported authentication form');
 const authOrigin=await fields[0].target.evaluate(n=>n.ownerDocument.location.origin);if(!authOrigin.startsWith('https:'))throw Error('HTTPS required');for(const field of fields)if(await field.target.evaluate(n=>n.ownerDocument.location.origin)!==authOrigin)throw Error('Mixed authentication origins');
 const form=fields[0].target.locator('xpath=ancestor::form');if(await form.count()!==1)throw Error('Unsupported authentication form');
 for(const field of fields)if(!await field.target.evaluate((n,form)=>n.closest('form')===form,await form.elementHandle()))throw Error('Ambiguous form');
 const action=await form.evaluate(n=>(n as HTMLFormElement).action);if(new URL(action).origin!==authOrigin)throw Error('Cross-origin authentication form is not supported');
 const buttons=form.getByRole('button',{name:/^(accedi|entra|login|log in|sign in|verifica|verify|continua|continue|conferma codice)$/i});
 const visible=[];for(const b of await buttons.all())if(await b.isVisible()&&await b.isEnabled())visible.push(b);
 if(visible.length!==1)throw Error('Unsupported authentication control');
 for(const [id,c] of challenges)if(c.expires<Date.now()||c.owner===owner&&c.liveUrl===liveUrl)challenges.delete(id);
 const id=randomBytes(32).toString('hex');challenges.set(id,{owner,sessionId:session.id,taskId:session.taskId,identities:await privateFieldIdentities(fields),liveUrl,page,url:page.url(),origin:authOrigin,expires:Date.now()+120000,fields,submit:visible[0]});
 return {id,site:new URL(authOrigin).hostname,origin:authOrigin,fields:fields.map((f,index)=>({id:String(index),kind:f.kind})),button:await visible[0].innerText()};
}
export async function submitAuth(owner:string,id:string,values:unknown,remember=false){
 const c=challenges.get(id);if(!owner||!c||c.owner!==owner||c.expires<Date.now())throw Error('Expired challenge');
 challenges.delete(id);
 const session=ownedBrowserSession(owner,c.liveUrl);if(session?.id!==c.sessionId||session?.taskId!==c.taskId||session?.workerBusy||session?.manual||!session?.awaitingLogin||session.liveUrl!==c.liveUrl||c.page.url()!==c.url)throw Error('Page changed');
 if(!Array.isArray(values)||values.length!==c.fields.length||values.some(v=>typeof v!=='string'||!v||v.length>512))throw Error('Invalid values');
 for(const field of c.fields)if(await field.target.evaluate(n=>n.ownerDocument.location.origin)!==c.origin)throw Error('Authentication origin changed');
 await validatePrivateFields(c.fields,c.identities);
 const passwordIndex=c.fields.findIndex(f=>f.kind==='password'),usernameIndex=c.fields.findIndex(f=>f.kind==='username');
 try{
  for(let i=0;i<c.fields.length;i++)await c.fields[i].target.fill(values[i]);
  if(c.submit)await c.submit.click({timeout:10000});
  await c.page.waitForLoadState('domcontentloaded',{timeout:10000}).catch(()=>{});
  const verificationIndexes=c.fields.map((f,i)=>({f,i})).filter(({f})=>f.kind!=='username'||!c.fields.some(other=>other.kind==='password'||other.kind==='otp'));
  // Phone approval is explicitly acknowledged by the user; the resumed worker checks the page.
  const outcome=c.phone?'advanced':await waitForAuthOutcome(c.page,verificationIndexes.map(({f})=>f),verificationIndexes.map(({i})=>c.identities[i]));
  if(outcome!=='advanced'){
   session.awaitingLogin=true;persistOwnerSessions(owner);
   throw Error(outcome==='rejected'?'Il sito ha rifiutato i dati. Controllali e riapri il modulo riservato.':'Il sito non ha ancora confermato il passaggio. Riapri il modulo riservato per verificare lo stato.');
  }
  if(remember&&passwordIndex>=0)saveLogin(owner,c.origin,usernameIndex>=0?values[usernameIndex]:'',values[passwordIndex]);
  session.awaitingLogin=false;persistOwnerSessions(owner);
 }finally{values.fill('');}

 return {taskId:session.taskId};
}

export async function useSavedLogin(owner:string,liveUrl:string){const session=ownedBrowserSession(owner,liveUrl);if(!session?.awaitingLogin)return false;const page=activeBrowserPage(session)!;try{const challenge=await prepareAuth(owner,liveUrl);const saved=lookupLogin(owner,challenge.origin);if(!saved||!challenge.fields.length||challenge.fields.some(f=>f.kind==='otp'))return false;const values=challenge.fields.map(f=>f.kind==='password'?saved.password:saved.username||'');if(values.some(v=>!v))return false;await submitAuth(owner,challenge.id,values);return true;}catch{return false;}}
