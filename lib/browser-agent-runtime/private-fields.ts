import type {Locator} from 'playwright-core';
/** Bind to field semantics and form destination, never to the entered values. */
export async function privateFieldIdentity(target:Locator){return target.evaluate(n=>{const e=n as HTMLInputElement;return JSON.stringify({origin:n.ownerDocument.location.origin,tag:n.tagName,type:e.type,name:e.name,id:e.id,autocomplete:e.autocomplete,label:e.labels?.[0]?.textContent,placeholder:e.placeholder,action:e.form?.action,method:e.form?.method});});}
export async function privateFieldIdentities(fields:{target:Locator}[]){return Promise.all(fields.map(f=>privateFieldIdentity(f.target)));}
export async function validatePrivateFields(fields:{target:Locator}[],identities:string[]){for(let i=0;i<fields.length;i++)if(!await fields[i].target.isVisible()||!await fields[i].target.isEnabled()||await privateFieldIdentity(fields[i].target)!==identities[i])throw Error('Modulo riservato: i campi o la destinazione sono cambiati. Riapri la scheda.');}
