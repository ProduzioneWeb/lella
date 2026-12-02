import {createHash} from 'node:crypto';
import {actionFingerprint} from './browser-agent-runtime/budget';
import type {Page} from 'playwright-core';

/** Legacy portals navigate child frames while the surrounding page stays still. */
export async function browserPageText(page:Page){
 const frames=page.frames().slice(0,12),limit=Math.floor(18000/Math.max(1,frames.length));
 return (await Promise.all(frames.map(async(frame,index)=>{
  const text=(await frame.locator('body').innerText({timeout:10000})).slice(0,limit);
  return frames.length===1?text:`[Frame ${index+1}]\n${text}`;
 }))).join('\n\n');
}

export function browserObservationSignature(page:{url:string;text:string;interactive?:unknown[]},formState:unknown,downloads:Iterable<string>=[]){
 // Binding IDs are regenerated on every read: they are not evidence of progress.
 const controls=(page.interactive||[]).map(control=>{
  const {id:_,...state}=control as Record<string,unknown>;return state;
 });
 return createHash('sha256').update(JSON.stringify({url:page.url,text:page.text,controls,formState,downloads:[...downloads].sort()})).digest('hex');
}

/** Stable document/control identity: equal icon labels can belong to different rows. */
export function browserActionSignature(action:Record<string,unknown>,page:{url:string;text:string},controls:Array<{id:string;label:string;href?:unknown;context?:unknown;selectedOption?:unknown;checked?:unknown}>,downloads:string[]=[]){
 const element=controls.find(control=>control.id===action.element);
 return actionFingerprint({...action,element:element?{label:element.label,href:element.href,context:element.context}:undefined},{url:page.url,text:page.text,downloads:[...downloads].sort(),selected:controls.filter(e=>'selectedOption' in e||'checked' in e).map(e=>[e.label,e.selectedOption,e.checked])});
}
