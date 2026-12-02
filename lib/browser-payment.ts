import {activeBrowserPage} from './browser-active-page';
import {randomBytes} from 'node:crypto';
import type {Page} from 'playwright-core';
import {ownedBrowserSession} from './browser-session';
import {getSecure,putSecure,removeSecure} from './agent/secure-store';
function paymentFieldMetadata(nodes:Element[]){
 return nodes.flatMap((node,index)=>{
  const input=node as HTMLInputElement,style=getComputedStyle(input);
  if(input.matches(':disabled')||input.readOnly||!input.getClientRects().length||style.visibility==='hidden'||style.visibility==='collapse')return [];
  const kind=(()=>{
    const auto=(input.autocomplete||'').split(/\s+/).at(-1)||'';
    if(['cc-name','cc-number','cc-exp','cc-exp-month','cc-exp-year','cc-csc','postal-code','email'].includes(auto))return auto;
    // Legacy checkout forms often display a label without a for/id association.
    // Only use a nearby label when its container owns exactly this one input.
    const nearby:string[]=[];
    let container=input.parentElement;
    for(let depth=0;container&&depth<5;depth++,container=container.parentElement){
     if(container.querySelectorAll('input').length!==1)break;
     for(const label of container.querySelectorAll('label,span,div,p')){
      if(label.querySelector('input')||!(label as HTMLElement).innerText||(label as HTMLElement).innerText.length>100)continue;
      nearby.push((label as HTMLElement).innerText);
     }
     if(container.innerText&&container.innerText.length<=100)nearby.push(container.innerText);
    }
    const labelled=(input.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>input.ownerDocument.getElementById(id)?.innerText||'');
    const names=[...nearby,...labelled,input.name,input.id,input.getAttribute('aria-label'),input.placeholder,...Array.from(input.labels||[]).flatMap(l=>[l.innerText,...Array.from(l.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent||'')])].filter(Boolean).map(s=>s!.toLowerCase().replace(/[^a-z0-9]/g,''));
    if(input.type==='email')return 'email';
    const aliases:Record<string,string[]>={
     'email':['email','emailaddress','indirizzoemail'],
     'cc-number':['cardnumber','creditcardnumber','numerocarta','numerodellacarta','ccnumber'],
     'cc-name':['cardholder','cardholdername','intestatariocarta','intestatariodellacarta','nomeecognometitolarecarta'],
     'cc-exp':['expiry','expirydate','expirationdate','scadenza','datascadenza','scadenzammaa'],
     'cc-exp-month':['expirymonth','expirationmonth','mesescadenza'],
     'cc-exp-year':['expiryyear','expirationyear','annoscadenza'],
     'cc-csc':['cvv','cvc','cvv2','cvc2','cardsecuritycode','codicedisicurezza','cvvcvv2']
    };
    return Object.keys(aliases).find(key=>names.some(name=>aliases[key].includes(name)))||'';
  })();
  return kind?[{index,kind,empty:!input.value.trim()}]:[];
 });
}
async function paymentCandidates(page:Page){
 return Promise.all(page.frames().filter(frame=>frame.url().startsWith('https:')).map(async frame=>({frame,fields:await frame.locator('input').evaluateAll(paymentFieldMetadata)})));
}
// Choose the general-card form before collecting secrets. Never switch methods after filling.
/** Card values must travel directly to the merchant, never through Lella. */
export async function preparePayment(owner:string,liveUrl:string){
 const session=ownedBrowserSession(owner,liveUrl);
 if(!session?.awaitingLogin)throw Error('Payment session is not paused');
 const page=activeBrowserPage(session);
 if(!page||new URL(page.url()).protocol!=='https:')throw Error('HTTPS required');
 return {manual:true,payment:true,site:new URL(page.url()).hostname,fields:[],button:'Inserisci la carta sul sito'};
}
export async function fillPayment(_owner:string,_id:string,values:unknown):Promise<{filled:boolean;taskId?:string}>{
 if(Array.isArray(values))values.fill('');
 throw Error('Payment entry through Lella is disabled. Enter payment details directly on the merchant website.');
}
// Only canonical brand + last-four references are persisted. Never accept PAN/CVV.
export type PaymentReference={id:string;origin:string;label:string;brand:string;last4:string;preferred:boolean;created:number};
export function maskedCard(label:string){
 const match=/^(visa|mastercard|amex|american express|maestro|discover|diners|jcb)\s*(?:(?:ending in|termina con|finale)\s*|[•*·xX…-]+\s*)?(\d{4})$/i.exec(label.trim());
 if(!match)return null;return {brand:match[1].toUpperCase(),last4:match[2],label:match[1].toUpperCase()+' •••• '+match[2]};
}
export function listPayments(owner:string):PaymentReference[]{return (getSecure<PaymentReference[]>(owner,'payment-references')||[]).flatMap(r=>{const card=maskedCard(r.label);if(!card)return [];try{const u=new URL(r.origin);if(u.protocol!=='https:'||u.username||u.password)return [];return [{...r,...card,origin:u.origin,preferred:r.preferred===true,created:r.created||0}];}catch{return [];}});}
export function rememberPayment(owner:string,origin:string,label:string){const card=maskedCard(label),url=new URL(origin);if(url.protocol!=='https:'||url.username||url.password||!card)return false;const records=listPayments(owner);const prior=records.find(r=>r.origin===url.origin&&r.label===card.label);const record:PaymentReference={id:prior?.id||randomBytes(16).toString('hex'),origin:url.origin,...card,preferred:true,created:prior?.created||Date.now()};putSecure(owner,'payment-references',[...records.filter(r=>r.id!==record.id).map(r=>r.origin===record.origin?{...r,preferred:false}:r),record]);return true;}
export function savedPayment(owner:string,origin:string){return listPayments(owner).find(r=>r.origin===new URL(origin).origin&&r.preferred);}
export function preferPayment(owner:string,id:string){const records=listPayments(owner),record=records.find(r=>r.id===id);if(!record)throw Error('Payment reference not found');putSecure(owner,'payment-references',records.map(r=>r.origin===record.origin?{...r,preferred:r.id===id}:r));}
export function deletePayment(owner:string,id:string){const records=listPayments(owner),record=records.find(r=>r.id===id);if(record)removeSecure(owner,'payment:'+record.origin);putSecure(owner,'payment-references',records.filter(r=>r.id!==id));}

// Return only presence, never field values, to the worker.
export async function needsCardEntry(page:Page){return (await paymentCandidates(page)).some(({fields})=>fields.some(field=>field.kind==='cc-number'&&field.empty));}
