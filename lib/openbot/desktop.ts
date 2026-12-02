import {randomBytes} from 'node:crypto';
import type {Locator,Page} from 'playwright-core';
import type {Session} from '../browser-session';
import {selectDesktopControl} from './client';
/** Only native select controls with an already validated observed option are eligible. */
export async function desktopSelect(session:Session,page:Page,target:Locator,value:string){
 if(session.provider!=='openbot'||session.manual||session.awaitingLogin||session.expires<=Date.now()||!session.browser.contexts().some(c=>c.pages().includes(page)))throw Error('Desktop fallback unavailable in this session');
 const valid=await target.evaluate((n,value)=>n instanceof HTMLSelectElement&&!n.disabled&&Array.from(n.options).some(o=>!o.disabled&&o.label===value),value);
 if(!valid)throw Error('Desktop selection must match a current native option');
 const marker='lella-select-'+randomBytes(16).toString('hex');
 const original=await target.getAttribute('aria-label');const labelledby=await target.getAttribute('aria-labelledby');
 try{
  await page.bringToFront();
  await target.evaluate((n,marker)=>{n.removeAttribute('aria-labelledby');n.setAttribute('aria-label',marker);},marker);
  await selectDesktopControl(session.id,marker,value);
  if(await target.evaluate(n=>(n as HTMLSelectElement).selectedOptions[0]?.label)!==value)throw Error('Desktop selection was not retained');
 }finally{await target.evaluate((n,attrs)=>{for(const [key,value] of Object.entries(attrs))if(value===null)n.removeAttribute(key);else n.setAttribute(key,value);},{'aria-label':original,'aria-labelledby':labelledby}).catch(()=>{});}
}
