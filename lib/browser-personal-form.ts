import {personalKey,rememberedPersonal,rememberPersonal} from './agent/private-profile';
import {activeBrowserPage} from './browser-active-page';
import {readProfile} from './agent/profile';
import {codeDeliveryConfirmed,isCodeDeliveryConfirmation} from './agent/code-delivery';
import {privateFieldIdentities,validatePrivateFields} from './browser-agent-runtime/private-fields';
import {randomBytes} from 'node:crypto';
import type {Locator,Page} from 'playwright-core';
import {ownedBrowserSession,persistOwnerSessions} from './browser-session';
const otpPattern=/\botp\b|one.time.code|codice.*(?:conferma|verifica|sicurezza)|verification.?code/i;
// Provider preferences are public choices, not the patient's private identity.
export const isProviderPreference=(label:string)=>/\b(?:medico|medici|doctor|physician|pediatra|pediatrician)\b/i.test(label)&&/nome|cognome|name|preferenz|preference|scelta|choose/i.test(label);
const personalPattern=/nome|cognome|fiscale|nascita|indirizzo|cellulare|first.?name|last.?name|birth|address/i;
type Field={maxLength?:number;pattern?:string;numeric?:boolean;invalid?:boolean;target:Locator;kind:string;label:string;required:boolean;options?:{label:string;value:string}[]};
type Challenge={owner:string;sessionId:string;taskId?:string;identities:string[];liveUrl:string;page:Page;url:string;fields:Field[];send?:Locator;stage:'details'|'otp';expires:number};
const root=globalThis as typeof globalThis & {lellaPersonalChallenges?:Map<string,Challenge>;lellaCodeDelivery?:Map<string,{url:string;expires:number}>};
const challenges=root.lellaPersonalChallenges??=new Map<string,Challenge>();
const deliveries=root.lellaCodeDelivery??=new Map<string,{url:string;expires:number}>();
const delivered=(owner:string,sessionId:string,url:string)=>{const d=deliveries.get(owner+':'+sessionId);return !!d&&d.url===url&&d.expires>Date.now();};
async function inspect(page:Page){
 const fields:Field[]=[];let recognised=0;let otpEntered=false;
 for(const frame of page.frames())for(const target of await frame.locator('input,select,textarea').all()){
  if(!await target.isVisible()||!await target.isEnabled())continue;
  const a=await target.evaluate(n=>{const e=n as HTMLInputElement;return {tag:n.tagName,maxLength:e.maxLength,pattern:e.pattern,numeric:e.type==='number'||e.classList.contains('apex-item-number'),type:e.type,readOnly:e.readOnly,required:e.required,filled:!!e.value,invalid:!e.validity.valid,auto:e.autocomplete,label:(e.labels?.[0]?.textContent||e.getAttribute('aria-label')||e.placeholder||e.name||'').trim(),options:n.tagName==='SELECT'?Array.from((n as HTMLSelectElement).options).filter(o=>!o.disabled).map(o=>({label:o.text,value:o.value})):undefined};});
  if(a.readOnly||['hidden','submit','button','reset','checkbox','radio','file','password'].includes(a.type))continue;
  if(isProviderPreference(a.label))continue;
  if(personalPattern.test(a.label))recognised++;
  if(a.filled&&otpPattern.test(a.label+' '+a.auto))otpEntered=true;
  if(a.filled&&!a.invalid)continue;
  if(!a.label)continue;
  const kind=otpPattern.test(a.label+' '+a.auto)?'otp':a.tag==='SELECT'?'select':a.type==='email'?'email':a.type==='date'?'date':a.type==='tel'?'tel':'text';
  fields.push({target,kind,maxLength:a.maxLength>0?a.maxLength:undefined,pattern:a.pattern||(a.numeric&&a.maxLength===1?'[0-9]':undefined),numeric:a.numeric,invalid:a.invalid,label:a.label.slice(0,160),required:a.required,options:a.options});
 }
 return {fields,recognised,otpEntered};
}
/** Restore only explicit label/value facts; never guess identity from city/country defaults. */
export async function fillKnownPersonalFields(page:Page,owner:string,known:unknown){
 const profile=readProfile(owner);const normalize=(v:string)=>v.toLocaleLowerCase('it').trim().replace(/\s+/g,' ');
 const facts=Array.isArray(known)?known.filter((v):v is string=>typeof v==='string'):[];
 const values=new Map<string,Set<string>>();
 for(const fact of facts){const match=fact.match(/^([^:]{2,80}):\s*(.{1,200})$/);if(match){const key=normalize(match[1]);const set=values.get(key)||new Set<string>();set.add(match[2].trim());values.set(key,set);}}
 if(profile?.name)for(const label of ['nome e cognome','full name'])if(!values.has(label))values.set(label,new Set([profile.name]));
 const saved=rememberedPersonal(owner,new URL(page.url()).origin);
 let filled=0;
 for(const field of (await inspect(page)).fields){
  if(field.kind==='otp'||field.kind==='select'||field.invalid&&await field.target.inputValue())continue;
  const key=personalKey(field.label);const candidates=key&&saved[key]?new Set([saved[key]]):values.get(normalize(field.label));if(candidates?.size!==1)continue;
  const value=[...candidates][0];if(await field.target.inputValue()===value)continue;await field.target.fill(value);await field.target.dispatchEvent('change');await field.target.blur();if(await field.target.evaluate(n=>(n as HTMLInputElement).validity.valid)&&await field.target.getAttribute('aria-invalid')!=='true')filled++;else await field.target.fill('');
 }
 return filled;
}
export async function needsPersonalEntry(page:Page){const s=await inspect(page);return s.recognised>=2&&s.fields.some(f=>f.invalid||f.kind==='otp'||f.kind==='email'||f.kind==='tel'||personalPattern.test(f.label));}
export async function preparePersonalForm(owner:string,liveUrl:string){
 const session=ownedBrowserSession(owner,liveUrl);
 if(!session||session.workerBusy||!session.awaitingLogin) return null;
 const page=activeBrowserPage(session);if(!page||!page.url().startsWith('https:'))return null;
 await fillKnownPersonalFields(page,owner,[]);
 const scan=await inspect(page);if(scan.recognised<2||!scan.fields.length)return null;
 const details=scan.fields.filter(f=>f.kind!=='otp');const fields=details.length?details:scan.fields.filter(f=>f.kind==='otp');
 if(fields.length>40)return null;
 if(!scan.otpEntered&&fields.filter(f=>!f.invalid&&personalPattern.test(f.label)).length>=2)deliveries.delete(owner+':'+session.id);
 const origin=new URL(page.url()).origin;
 for(const field of fields){if(await field.target.evaluate(n=>n.ownerDocument.location.origin)!==origin)return null;}
 // Only the explicit code-request action is delegated here, never a form submit.
 const form=fields[0].target.locator('xpath=ancestor::form');
 if(await form.count()!==1)return null;
 const handle=await form.elementHandle();
 for(const f of fields)if(!await f.target.evaluate((n,form)=>n.closest('form')===form,handle))return null;
 const action=await form.evaluate(n=>(n as HTMLFormElement).action);if(new URL(action).origin!==origin)return null;
 const sendButtons=form.getByRole('button',{name:/^(?:invia(?:mi)?|richiedi|send|request).*(?:sms|codice|code)/i});
 const sends=[];for(const b of await sendButtons.all())if(await b.isVisible()&&await b.isEnabled())sends.push(b);
 for(const [id,c] of challenges)if(c.expires<Date.now()||c.owner===owner&&c.liveUrl===liveUrl)challenges.delete(id);
 const needsCodeRequest=!details.length&&!scan.otpEntered&&sends.length===1&&!delivered(owner,session.id,page.url())&&!codeDeliveryConfirmed(await page.locator('body').innerText());
 if(needsCodeRequest)fields.splice(0,fields.length);
 const id=randomBytes(32).toString('hex'),stage=details.length||needsCodeRequest?'details':'otp';
 if(stage==='otp'&&sends.length&&!delivered(owner,session.id,page.url())&&!codeDeliveryConfirmed(await page.locator('body').innerText()))throw Error('Modulo riservato: invio del codice non confermato dal sito. Controlla il cellulare e richiedi il codice nel browser.');
 const requestCode=stage==='details'&&sends.length===1&&!scan.otpEntered&&!delivered(owner,session.id,page.url());
 challenges.set(id,{owner,sessionId:session.id,taskId:session.taskId,identities:await privateFieldIdentities(fields),liveUrl,page,url:page.url(),fields,stage,send:requestCode?sends[0]:undefined,expires:Date.now()+(stage==='otp'?120000:300000)});
 return {id,personal:true,stage,site:new URL(page.url()).hostname,fields:fields.map(({target,...f},i)=>({...f,id:String(i)})),button:stage==='otp'?'Inserisci codice':requestCode?(fields.length?'Inserisci dati e richiedi SMS':'Richiedi il codice SMS'):'Inserisci dati nel sito'};
}
export async function submitPersonalForm(owner:string,id:string,values:unknown,remember=false){
 const c=challenges.get(id);if(!c||c.owner!==owner||c.expires<Date.now())throw Error('Modulo riservato: riapri la scheda, è scaduta.');challenges.delete(id);
 const session=ownedBrowserSession(owner,c.liveUrl);if(!session||session.id!==c.sessionId||session.taskId!==c.taskId||session.workerBusy||!session.awaitingLogin||c.page.url()!==c.url)throw Error('Modulo riservato: la pagina è cambiata. Riapri la scheda.');
 if(!Array.isArray(values)||values.length!==c.fields.length||values.some((v,i)=>typeof v!=='string'||v.length>512||c.fields[i].required&&!v))throw Error('Modulo riservato: controlla i campi richiesti.');
 try{
  await validatePrivateFields(c.fields,c.identities);
  for(let i=0;i<c.fields.length;i++){const f=c.fields[i];if(f.maxLength&&values[i].length>f.maxLength)throw Error('Modulo riservato: '+f.label+' accetta al massimo '+f.maxLength+' caratteri.');if(f.numeric&&f.maxLength===1&&!/^[0-9]$/.test(values[i]))throw Error('Modulo riservato: '+f.label+' richiede una sola cifra (0–9), non il nome della zona.');}
  for(const f of c.fields)if(!await f.target.isVisible()||!await f.target.isEnabled()||await f.target.evaluate(n=>n.ownerDocument.location.origin)!==new URL(c.url).origin)throw Error('Modulo riservato: i campi sono cambiati. Riapri la scheda.');
  for(let i=0;i<c.fields.length;i++){const f=c.fields[i];if(f.kind==='select'){if(!f.options?.some(o=>o.value===values[i]))throw Error('Modulo riservato: scelta non disponibile.');await f.target.selectOption(values[i]);}else {await f.target.fill(values[i]);await f.target.dispatchEvent('change');await f.target.focus();await f.target.blur();}}
  for(let i=0;i<c.fields.length;i++)if(values[i]&&(await c.fields[i].target.inputValue()!==values[i]||!await c.fields[i].target.evaluate(n=>(n as HTMLInputElement).validity.valid)||await c.fields[i].target.getAttribute('aria-invalid')==='true'))throw Error('Modulo riservato: il sito non ha accettato un campo. Controlla i dati e riprova.');
  if(remember&&c.stage==='details')rememberPersonal(owner,c.url,c.fields.map((f,i)=>({label:f.label,value:values[i]})));
  if(c.send){
   let nativeConfirmed=false;
   const confirmNative=async(dialog:import('playwright-core').Dialog)=>{if(dialog.type()==='alert'&&codeDeliveryConfirmed(dialog.message())){nativeConfirmed=true;await dialog.accept();}else if(dialog.type()==='confirm'&&isCodeDeliveryConfirmation(dialog.message()))await dialog.accept();};
   c.page.on('dialog',confirmNative);
   try{await c.send.click({timeout:10000});
   // Wait for the actual site's result, not merely the always-visible OTP input.
   let confirmed=nativeConfirmed;
   let confirmationClicked=false;
   for(let attempt=0;attempt<24;attempt++){
    if(nativeConfirmed){confirmed=true;break;}
    // Read the success message before dismissing it. Never mistake it for
    // another request-to-send confirmation.
    for(const frame of c.page.frames())for(const modal of await frame.locator('[role="dialog"],[role="alertdialog"],dialog,[role="status"],[role="alert"]').filter({visible:true}).all()){
     if(!codeDeliveryConfirmed(await modal.innerText()))continue;
     confirmed=true;const ok=modal.getByRole('button',{name:/^ok$/i});if(await ok.count()===1&&await ok.isEnabled())await ok.click({timeout:3000});
    }
    if(confirmed)break;
    let clickedRequest=false;
    if(!confirmationClicked){
     for(const frame of c.page.frames())for(const modal of await frame.locator('[role="dialog"],[role="alertdialog"],dialog').filter({visible:true}).all()){
      if(!isCodeDeliveryConfirmation(await modal.innerText()))continue;
      const buttons=modal.getByRole('button',{name:/^(?:ok|sì|si|yes|conferma|confirm)$/i});
      if(await buttons.count()===1&&await buttons.isEnabled()){await buttons.click({timeout:3000});confirmationClicked=true;clickedRequest=true;break;}
     }
    }
    if(clickedRequest){await c.page.waitForTimeout(100);continue;}
    if(codeDeliveryConfirmed(await c.page.locator('body').innerText())){confirmed=true;break;}
    await c.page.waitForTimeout(500);
   }
   if(!confirmed)throw Error('Modulo riservato: il sito non ha confermato l’invio del codice. Controlla il numero di cellulare e gli eventuali errori nel browser. Non ho richiesto un secondo SMS.');
   deliveries.set(owner+':'+session.id,{url:c.page.url(),expires:Date.now()+300000});
   for(const [key,value] of deliveries)if(value.expires<Date.now())deliveries.delete(key);
   }finally{c.page.off('dialog',confirmNative);}
  }
  // Keep the same paused browser while the next secure step is prepared.
  session.manual=false;session.manualRequired=false;persistOwnerSessions(owner);
  const next=await preparePersonalForm(owner,c.liveUrl);
  if(next)return {next,taskId:session.taskId};
  session.awaitingLogin=false;persistOwnerSessions(owner);return {taskId:session.taskId};
 }finally{values.fill('');}
}
