import {bookingReviewProblem} from './agent/booking-review';
import {activeBrowserPage} from './browser-active-page';
import {randomBytes} from 'node:crypto';
import {getSecure,putSecure} from './agent/secure-store';
import {boundControl,pageDigest} from './browser-controls';
import {ownedBrowserSession,restoreOwnerSessions} from './browser-session';
import type {Page} from 'playwright-core';
export type OrderDetails={items:{name:string;quantity:string;price:string}[];fees:string[];total:string;payment:string;currency:string;merchant?:string;delivery?:string;appointment?:string;recurring?:string;itinerary?:string;travellers?:string;conditions?:string};
export type BrowserApproval={threadId?:string;id:string;liveUrl:string;url:string;site:string;label:string;digest:string;status:'pending'|'executing'|'submitted'|'confirmed'|'uncertain'|'expired'|'cancelled';expires:number;order?:OrderDetails;receipt?:string;confirmationUrl?:string;kind:'action'|'payment'|'trade'};
const cache=new Map<string,{page:Page;target:ReturnType<typeof boundControl>['locator']}>();
export function approvals(owner:string){return getSecure<BrowserApproval[]>(owner,'approvals')||[];}
function save(owner:string,a:BrowserApproval){putSecure(owner,'approvals',[...approvals(owner).filter(x=>x.id!==a.id).slice(-29),a]);}
export async function requestApproval(owner:string,liveUrl:string,page:Page,element:string,order?:OrderDetails,threadId?:string){
 const b=boundControl(page,element);const text=(await page.locator('body').innerText()).replace(/\s+/g,' ');
 const payment=/checkout|payment|purchase|pagamento/i.test(page.url())||(/total|totale/i.test(text)&&/visa|mastercard|paypal|pagamento|payment method/i.test(text))||/pay\b|paga|acquista|buy\b|place order|ordina|complete purchase|conferma.*acquisto/i.test(b.control.label),trade=/trade|stock|crypto|compra.*azioni|vendi.*azioni/i.test(b.control.label);
 if(approvals(owner).some(a=>a.url===page.url()&&a.label===b.control.label&&['executing','uncertain','submitted'].includes(a.status)))throw Error('An earlier submission has an unverified outcome. Verify its result before another submission.');
 for(const key of ['merchant','delivery','appointment','recurring'] as const){const value=order?.[key];if(value&&(value.length>500||!text.includes(value)))throw Error('Material details must match the current page');}
 if(payment&&/delivery address|shipping address|indirizzo di (?:consegna|spedizione)/i.test(text)&&!order?.delivery)throw Error('Read the delivery address before approval');
 if(/prenota|book appointment|confirm booking/i.test(b.control.label)&&!order?.appointment)throw Error('Read the exact service, date, time and appointment location before approval');
 if((payment||trade)&&/per month|al mese|ogni mese|rinnovo automatico|auto.renew|recurring/i.test(text)&&!order?.recurring)throw Error('Read recurring charge terms before approval');
 if(payment){const problem=bookingReviewProblem(text,order);if(problem)throw Error(problem);}
 if(payment||trade){if(approvals(owner).some(a=>a.site===new URL(page.url()).hostname&&['executing','uncertain','submitted'].includes(a.status)))throw Error('An earlier payment may already have been submitted. Check order history before any new payment.');if(!order||!order.items?.length||order.items.length>30||!order.total||!order.payment||!order.currency)throw Error('Read exact order items, fees, total, currency and payment method before requesting approval');if(!/^[A-Z]{3}$/.test(order.currency)||!(text.includes(order.currency)||order.currency==='EUR'&&text.includes('€')||order.currency==='GBP'&&text.includes('£')))throw Error('Currency must be explicit on the merchant page');for(const v of [...order.items.flatMap(i=>[i.name,i.quantity,i.price]),...order.fees,order.total,order.payment])if(typeof v!=='string'||!v.trim()||v.length>250||!text.includes(v))throw Error('Order details must match the current merchant page');}
 const a:BrowserApproval={threadId,id:randomBytes(24).toString('hex'),liveUrl,url:page.url(),site:new URL(page.url()).hostname,label:b.control.label,digest:await pageDigest(page),status:'pending',expires:Date.now()+300000,kind:trade?'trade':payment?'payment':'action',...(order?{order}: {})};save(owner,a);cache.set(a.id,{page,target:b.locator});return a;
}
export async function approveAction(owner:string,id:string){
 let a=approvals(owner).find(x=>x.id===id);if(!a)throw Error('Approval not found');
 if(a.status!=='pending')return a;
 if(a.expires<Date.now()){a.status='expired';save(owner,a);return a;}
 // Claim synchronously before awaiting I/O: concurrent taps can never click twice.
 a.status='executing';save(owner,a);
 try{
  await restoreOwnerSessions(owner);const session=ownedBrowserSession(owner,a.liveUrl);if(!session)throw Error('Session expired');if(session.manual||session.workerBusy)throw Error('Return browser control before approving');
  const page=activeBrowserPage(session)!;if(page.url()!==a.url||await pageDigest(page)!==a.digest){a.status='expired';save(owner,a);return a;}
  const bound=cache.get(a.id);const target=bound?.page===page?bound.target:page.getByRole('button',{name:a.label,exact:true});if(await target.count()!==1||!await target.isVisible()||!await target.isEnabled())throw Error('Control changed');
  // Submission is never retried, including after disconnects or a process restart.
  const beforeText=await page.locator('body').innerText();a.status='uncertain';save(owner,a);await target.click({timeout:10000});await page.waitForLoadState('domcontentloaded',{timeout:10000}).catch(()=>{});
  const content=await page.locator('body').innerText();const receipt=content.match(/(?:confirmation number|booking reference|booking number|reservation number|PNR|order number|numero (?:ordine|conferma|prenotazione)|codice prenotazione)\s*[:#]?\s*([A-Z0-9-]{4,40})/i)?.[1];
  const newReceipt=receipt&&!beforeText.includes(receipt)?receipt:undefined;a.status=newReceipt?'confirmed':'submitted';a.receipt=newReceipt;a.confirmationUrl=page.url();save(owner,a);cache.delete(id);return a;
 }catch{a.status='uncertain';save(owner,a);return a;}
}
export function cancelApproval(owner:string,id:string){const a=approvals(owner).find(x=>x.id===id);if(!a||a.status!=='pending')throw Error('Approval not pending');a.status='cancelled';save(owner,a);return a;}
