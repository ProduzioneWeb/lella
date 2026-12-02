import {randomBytes,createHash} from 'node:crypto';
import type {Page,Locator} from 'playwright-core';
type Control={id:string;label:string;href?:string;context?:string;tag:string;role:string;type:string;options:string[];selectedOption?:string;expanded?:boolean;checked?:boolean;hasPopup?:boolean};
type Bound={page:Page;url:string;locator:Locator;control:Control;identity:string};
function controlIdentity(n:Element){return JSON.stringify({tag:n.tagName,type:n.getAttribute("type"),role:n.getAttribute("role"),name:n.getAttribute("name"),id:n.id,label:n.getAttribute("aria-label"),title:n.getAttribute("title"),imageLabels:Array.from(n.querySelectorAll("img[alt]")).map(img=>img.getAttribute("alt")),labelledby:n.getAttribute("aria-labelledby"),href:n.getAttribute("href"),text:["INPUT","TEXTAREA","SELECT"].includes(n.tagName)?null:n.textContent?.trim().slice(0,300)});}
const bindings=new Map<string,Bound>();
export async function observeControls(page:Page){
 for(const [id,b] of bindings)if(b.page===page||b.page.isClosed())bindings.delete(id);
 const out:Control[]=[];
 for(const frame of page.frames())for(const node of await frame.locator('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=option],[role=combobox],[role=tab],[role=radio],[role=checkbox],[role=gridcell],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=treeitem],[aria-haspopup],[role=switch] ').filter({visible:true}).or(frame.locator('input[type=radio],input[type=checkbox]')).all()){
  if(out.length>=150)break;if(!await node.isEnabled({timeout:1000}).catch(()=>false))continue;
  let target=node;
  if(!await node.isVisible()){
   // Styled native choices often hide the input and expose its associated label.
   const type=await node.getAttribute('type');if(type!=='radio'&&type!=='checkbox')continue;
   const inputId=await node.getAttribute('id');if(!inputId)continue;
   const label=frame.locator('label').filter({visible:true});let found=false;
   for(const candidate of await label.all())if(await candidate.getAttribute('for')===inputId){target=candidate;found=true;break;}
   if(!found)continue;
  }
  const control=await node.evaluate(n=>{const e=n as HTMLInputElement;const labelNode=e.labels?.[0]?.cloneNode(true) as HTMLElement|undefined;labelNode?.querySelectorAll('input,select,textarea,button').forEach(child=>child.remove());return {selectedOption:n.tagName==='SELECT'?(n as HTMLSelectElement).selectedOptions[0]?.label:undefined,href:n.tagName==='A'?(n as HTMLAnchorElement).href:undefined,context:n.tagName==='A'?(n.closest('tr,p,li,strong')?.textContent||'').trim().slice(0,700):undefined,expanded:n.hasAttribute('aria-expanded')?n.getAttribute('aria-expanded')==='true':undefined,checked:n.hasAttribute('aria-checked')?n.getAttribute('aria-checked')==='true':e.type==='checkbox'||e.type==='radio'?e.checked:undefined,hasPopup:!!n.getAttribute('aria-haspopup')&&n.getAttribute('aria-haspopup')!=='false',label:(labelNode?.textContent||(n.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>n.ownerDocument.getElementById(id)?.textContent||'').join(' ').trim()||n.getAttribute('aria-label')||n.getAttribute('placeholder')||n.textContent?.trim()||n.getAttribute('title')||Array.from(n.querySelectorAll('img[alt]')).map(img=>img.getAttribute('alt')).join(' ')||'').trim().slice(0,160),tag:n.tagName,role:n.getAttribute('role')||'',type:n.getAttribute('type')||'',options:n.tagName==='SELECT'?Array.from((n as HTMLSelectElement).options).filter(o=>!o.disabled&&!(o.parentElement instanceof HTMLOptGroupElement&&o.parentElement.disabled)).map(o=>o.label).slice(0,50):[]};});
  if(/password/.test(control.type)||/one-time-code|cc-/.test(await node.getAttribute('autocomplete')||''))continue;
  const id=randomBytes(12).toString('hex');out.push({id,...control});bindings.set(id,{page,url:page.url(),locator:target,identity:await target.evaluate(controlIdentity),control:{id,...control}});
 }
 return out;
}
export function boundControl(page:Page,id:string){const b=bindings.get(id);if(!b||b.page!==page||b.url!==page.url())throw Error('Page changed; observe again');return b;}
export async function pageDigest(page:Page){
 // Bind approval to the actual form state, not just static labels. Hash locally;
 // neither field values nor this snapshot are exposed to the model or persisted.
 const frames=[];
 for(const frame of page.frames())frames.push({url:frame.url(),text:(await frame.locator('body').innerText()).replace(/\s+/g,' ').trim(),fields:await frame.locator('input,select,textarea,[contenteditable=true]').evaluateAll(nodes=>nodes.map(n=>{const e=n as HTMLInputElement;return {tag:n.tagName,type:e.type,name:e.name,value:n.hasAttribute('contenteditable')?n.textContent:e.value,checked:e.checked,disabled:e.disabled,selected:n.tagName==='SELECT'?Array.from((n as HTMLSelectElement).selectedOptions).map(o=>o.value):undefined};}))});
 return createHash('sha256').update(page.url()+'\n'+JSON.stringify(frames)).digest('hex');
}
const consequential=/pay\b|paga|acquista|buy\b|place order|ordina|conferma|confirm|submit|invia|send\b|delete|elimina|cancel|annulla|subscribe|iscriv|reset|crea account|sign up|trade|sell|vendi/i;
export async function controlAction(page:Page,id:string,action:string,value?:string,selectFallback?:(target:Locator,value:string)=>Promise<void>){
 const {locator:target,control:c,identity}=boundControl(page,id);
 if(await target.count()!==1||!await target.isVisible()||!await target.isEnabled()||await target.evaluate(controlIdentity)!==identity)throw Error("Control changed; observe again before acting");
 if(action==='fill'||action==='select'){
  const auto=await target.getAttribute('autocomplete')||'';if(/password|one-time-code|cc-/.test(auto)||/password|otp|codice.*verifica|card number|numero.*carta|cvv|cvc/i.test(c.label)||c.type==='password')throw Error('Use the secure form for secrets');
  if(!value||value.length>1000)throw Error('A supplied value is required');
  if(c.tag==='SELECT'){if(!c.options.includes(value))throw Error('Choose an enabled option from the current observation');try{await target.selectOption({label:value},{timeout:8000});}catch(error){if(!selectFallback)throw error;const selected=await target.evaluate(n=>(n as HTMLSelectElement).selectedOptions[0]?.label);if(selected!==value)await selectFallback(target,value);}const selected=await target.evaluate(n=>(n as HTMLSelectElement).selectedOptions[0]?.label);if(selected?.trim()!==value.trim())throw Error('Selection did not match');}
  else {if(action==='select')throw Error('Custom dropdown: click its opener, observe the expanded options, then click the matching observed option.');await target.fill(value,{timeout:8000});if(await target.inputValue()!==value)throw Error('Field did not retain the supplied value');}return {changed:true};
 }
 if(action==='press'){if(!['ArrowDown','ArrowUp','Escape','Tab'].includes(value||''))throw Error('Unsupported key; submission requires approval');await target.press(value!);return {changed:true};}
 if(action!=='click')throw Error('Unsupported action');
 const form=await target.evaluate(n=>{const f=n.closest('form') as HTMLFormElement|null;return {form:!!f,method:f?.method||'',search:!!f&&(f.getAttribute('role')==='search'||!!f.querySelector('input[type=search],[role=searchbox],[role=search]')),action:f?.action||'',href:(n as HTMLAnchorElement).href||''};});
 const submit=await target.evaluate(n=>n instanceof HTMLButtonElement?n.type==='submit':n instanceof HTMLInputElement?n.type==='submit':false);
 // An acknowledgement of a service-status notice is not a form submission.
 // Require dialog context and a single acknowledgement, not just an 'OK' label.
 const informationalNotice=/^(ok|ho capito|chiudi|close)$/i.test(c.label)&&await target.evaluate(n=>{
  const dialog=n.closest('[role=dialog],[role=alertdialog],dialog,.ui-dialog');
  if(!dialog)return false;
  // Oracle APEX labels even informational alerts with a generic 'Confirmation' title.
  const content=dialog.cloneNode(true) as HTMLElement;
  content.querySelectorAll('.ui-dialog-title,.a-AlertMessage-title').forEach(title=>{if(/^confirmation$/i.test(title.textContent?.trim()||''))title.remove();});
  const text=content.textContent||'';
  const notice=/rallentament|servizi.{0,60}(?:temporaneamente|manutenzione)|service.{0,40}(?:delay|maintenance)|temporarily unavailable/i.test(text);
  const commitment=/confermi|confermare|confirm|inviare|submit|pagare|payment|acquist|eliminare|delete|revocare|autorizz|consent|accett.{0,20}(?:termini|condizioni)/i.test(text);
  const buttons=Array.from(dialog.querySelectorAll('button,[role=button],input[type=submit]')).filter(e=>(e as HTMLElement).getClientRects().length>0&&!/^(close|chiudi)$/i.test(e.getAttribute('aria-label')||''));
  const fields=dialog.querySelector('input:not([type=hidden]):not([type=button]):not([type=submit]),select,textarea');
  const actualSubmit=n instanceof HTMLButtonElement?n.type==='submit'&&!!n.form:n instanceof HTMLInputElement&&n.type==='submit'&&!!n.form;
  return notice&&!commitment&&!fields&&!actualSubmit&&buttons.length===1;
 });
 // Rejecting optional cookies is safe only with observed cookie-banner context.
 const cookieRejection=/^(decline|reject|reject all|rifiuta|rifiuta tutti|continue without accepting|continua senza accettare)$/i.test(c.label)&&await target.evaluate(n=>{
  let container=n.parentElement;
  for(let depth=0;container&&container.tagName!=='BODY'&&depth<8;depth++,container=container.parentElement){
   const text=container.textContent||'';
   if(text.length<6000&&/cookies?/i.test(text)&&/preferences|preferenze|advertis|pubblicit|personaliz|optional|opzionali/i.test(text))return true;
  }
  return false;
 });
 const continuation=/^(next|continue|avanti|continua|prosegui|continue to (?:payment|shipping|delivery)|vai al pagamento|procedi al checkout)$/i.test(c.label);
 // A plain link to checkout is navigation, not the final payment submission.
 // PosteID's dashboard links to the renewal form; this link does not submit payment.
 const renewalLink=c.tag==='A'&&/^paga$/i.test(c.label)&&(()=>{try{const u=new URL(form.href);return u.origin==='https://posteid.poste.it'&&['/rinnovo/rinnovo.shtml','/rinnovo_prelogin.shtml'].includes(u.pathname)&&!u.search;}catch{return false;}})();
 const checkoutLink=renewalLink||c.tag==='A'&&!!form.href&&/^https?:/.test(form.href)&&/^(continue to payment|vai al pagamento|procedi al checkout)$/i.test(c.label)&&!/delete|logout|confirm|submit/i.test(form.href);
 if(!checkoutLink&&(consequential.test(c.label)||/checkout|payment|delete|logout/.test(form.href)))return {approval:true};
 const disclosure=await target.evaluate(n=>n.tagName==='SUMMARY'||n.hasAttribute('aria-expanded')||!!n.getAttribute('aria-haspopup')&&n.getAttribute('aria-haspopup')!=='false');
 const calendar=await target.evaluate(n=>!!n.closest('[role=grid],[role=listbox]'));
 const safeSearch=form.form&&form.search&&form.method.toLowerCase()==='get';
 if(submit&&form.form&&!safeSearch&&!cookieRejection)return {approval:true};
 if(!informationalNotice&&!cookieRejection&&c.tag!=='A'&&c.tag!=='SELECT'&&!disclosure&&!['option','tab','radio','checkbox','combobox','gridcell','menuitem','menuitemradio','menuitemcheckbox','treeitem','switch'].includes(c.role)&&!(c.tag==='INPUT'&&!['button','submit','reset'].includes(c.type))&&!safeSearch&&!continuation&&!calendar&&!/^(\d{1,2}|next|back|avanti|indietro|close|chiudi|menu|reject all|rifiuta tutti|rifiuta i cookie non tecnici|rifiuta (?:tutti )?i cookie|reject optional cookies|solo necessari|impostazioni cookie|cookie settings|accedi|entra con spid|entra con cie|continue with google|continua con google|poste ?id|aruba ?id|namirial|spiditalia|sielte ?id|infocert|lepida|intesa ?id|utilizza il servizio|accedi al servizio|mostra.*|apri.*|seleziona.*|scegli.*)$/i.test(c.label))return {approval:true};
 await target.scrollIntoViewIfNeeded();await target.click({timeout:10000});await page.waitForLoadState('domcontentloaded',{timeout:8000}).catch(()=>{});return {changed:true};
}
