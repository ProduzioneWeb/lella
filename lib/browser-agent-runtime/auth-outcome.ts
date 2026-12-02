import type {Locator,Page} from 'playwright-core';
import {privateFieldIdentity} from './private-fields';
export type AuthOutcome='advanced'|'rejected'|'pending';
/** Observe only status/field metadata. Never return destination text or secret values. */
export async function inspectAuthOutcome(page:Page,fields:{target:Locator}[],identities:string[]):Promise<AuthOutcome>{
 for(const frame of page.frames()){
  const rejected=await frame.locator('[role="alert"], .error, .error-message, [aria-invalid="true"]').evaluateAll(nodes=>nodes.some(n=>{
   const e=n as HTMLElement;
   if(!e.getClientRects().length)return false;
   return e.getAttribute('aria-invalid')==='true'||/incorrect|invalid|errat|non valid|not recognized|not recognised|non riconosciut|scadut|expired/i.test(e.textContent||'');
  })).catch(()=>false);
  if(rejected)return 'rejected';
 }
 // A URL change alone is insufficient: failed logins often redirect back to login.
 if(!fields.length)return 'pending';
 for(let i=0;i<fields.length;i++){
  const same=await fields[i].target.isVisible().then(async visible=>visible&&await privateFieldIdentity(fields[i].target)===identities[i]).catch(()=>false);
  if(same)return 'pending';
 }
 return 'advanced';
}
export async function waitForAuthOutcome(page:Page,fields:{target:Locator}[],identities:string[],timeoutMs=5000):Promise<AuthOutcome>{
 const until=Date.now()+timeoutMs;
 do{const result=await inspectAuthOutcome(page,fields,identities);if(result!=='pending')return result;await new Promise(resolve=>setTimeout(resolve,200));}while(Date.now()<until);
 return 'pending';
}
