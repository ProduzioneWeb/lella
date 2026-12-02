"use client";
import {useWorkspaceFetch} from './workspace-context';
import {useEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,ChevronRight,CreditCard,Eye,EyeOff,LockKeyhole,Mail,ShieldCheck,Smartphone,X} from 'lucide-react';
import {PortalMark} from './portal-brand';
import './secure-browser-form.css';
type Challenge={documents?:boolean;id:string;site:string;fields:{id:string;kind:string;accept?:string;maxBytes?:number;label?:string;maxLength?:number;pattern?:string;numeric?:boolean;required?:boolean;options?:{label:string;value:string}[]}[];button:string;phone?:boolean;payment?:boolean;personal?:boolean;stage?:string};
const labels:Record<string,string>={'cc-number':'Numero carta','cc-name':'Intestatario','cc-exp':'Scadenza','cc-exp-month':'Mese','cc-exp-year':'Anno','cc-csc':'Codice di sicurezza','email':'Email per il pagamento','postal-code':'CAP di fatturazione','otp':'Codice di verifica','password':'Password','username':'Email o nome utente'};
export function SecureBrowserForm({liveUrl,busy,onSubmitted,payment:paymentHint,onManual}:{onManual?:()=>void;liveUrl:string;payment?:boolean;busy?:boolean;onSubmitted:(taskId?:string)=>void}){
 const fetch=useWorkspaceFetch();

 const [challenge,setChallenge]=useState<Challenge|null>(null),[pending,setPending]=useState(false),[error,setError]=useState(''),[needsManual,setNeedsManual]=useState(false);
 const [expanded,setExpanded]=useState(false),[revealed,setRevealed]=useState<Record<string,boolean>>({});
 const form=useRef<HTMLFormElement>(null),trigger=useRef<HTMLButtonElement>(null),prepared=useRef(''),generation=useRef(0);
 const dialog=useRef<HTMLDialogElement>(null);
 const contentId=useId();
 const payment=challenge?.payment??paymentHint;
 const otp=challenge?.fields.some(f=>f.kind==='otp');
 const Icon=payment?CreditCard:otp?ShieldCheck:Mail;
 const personal=challenge?.personal;
 const documents=challenge?.documents;
 const compact=Boolean(personal&&!otp&&challenge&&challenge.fields.length>=4);
 const title=documents?'Documenti richiesti':personal&&!otp?'Dati richiesti dal sito':payment?'Dati carta':otp?'Codice di verifica':challenge?.phone?'Conferma sul telefono':challenge?.fields.some(f=>f.kind==='password')?'Email e password':challenge?.fields.length?'Accesso al sito':'Verifica della pagina';
 const subtitle=documents?'Allega i file richiesti dal portale':personal&&!otp?'Compila il modulo riservato':payment?'Inserisci i dati di pagamento':otp?'Inserisci il codice ricevuto':challenge?.phone?'Approva sul tuo dispositivo':'Inserisci le tue credenziali';
 useEffect(()=>{const key=liveUrl+':'+Boolean(paymentHint);if(!busy&&prepared.current!==key){prepared.current=key;form.current?.reset();setExpanded(false);setRevealed({});void prepare();}},[paymentHint,busy,liveUrl]);
 useEffect(()=>{if(expanded)dialog.current?.showModal();else dialog.current?.close();},[expanded]);
 useEffect(()=>{if(expanded&&challenge&&!pending)form.current?.querySelector<HTMLInputElement>('input')?.focus({preventScroll:true});},[expanded,challenge,pending]);
 useEffect(()=>()=>{generation.current++;prepared.current='';},[]);
 async function prepare(){
  const request=++generation.current;
  setError('');setNeedsManual(false);setChallenge(null);
  if(!window.isSecureContext){setError('Per inserire dati riservati dal telefono, apri Lella tramite HTTPS.');return;}
  setPending(true);
  try{const r=await fetch('/api/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:paymentHint?'payment-prepare':'auth-prepare',liveUrl})});const result=await r.json();if(request!==generation.current)return;if(!r.ok)throw Error(result.error||'');if(result.manual){setNeedsManual(true);return;}setChallenge(result);}
  catch(e){if(request!==generation.current)return;setError(e instanceof Error&&e.message?e.message:'Non riesco a collegare i campi del sito. Riprova quando la pagina è pronta.');setNeedsManual(true);}
  finally{if(request===generation.current)setPending(false);}
 }
 function collapse(){form.current?.reset();setRevealed({});setExpanded(false);dialog.current?.close();trigger.current?.focus();}
 return <section className="lella-secure" data-expanded={expanded} data-manual={needsManual&&!expanded} aria-label={personal?'Dati riservati':payment?'Pagamento sicuro':'Accesso sicuro'} onKeyDown={e=>{if(e.key==='Escape'&&expanded&&!pending){e.preventDefault();e.stopPropagation();collapse();}}}>
  {challenge&&<button ref={trigger} type="button" className="lella-secure-trigger" aria-expanded={expanded} aria-controls={contentId} disabled={busy||pending} onClick={()=>{setExpanded(true);setRevealed({});void prepare();}}>
   <span className="lella-secure-icon"><Icon size={26}/></span><span><strong>{title}</strong><span>{pending?'Preparazione…':subtitle}</span><small><LockKeyhole size={12}/>Modulo riservato</small></span><ChevronRight size={20}/>
  </button>}
  <dialog ref={dialog} id={contentId} className="lella-secure-dialog" data-compact={compact} aria-label={title} onCancel={e=>{e.preventDefault();if(!pending)collapse();}}>{expanded&&<div className="lella-secure-content">
   <div className="lella-secure-toolbar"><button type="button" aria-label="Torna alla scheda" disabled={pending} onClick={collapse}><ArrowLeft size={20}/></button><button type="button" aria-label="Chiudi modulo riservato" disabled={pending} onClick={collapse}><X size={20}/></button></div>
   <div className="lella-secure-art" aria-hidden="true"><span className="lella-secure-prop">{otp?<Smartphone/>:<Icon/>}</span><PortalMark/></div>
   <h3>{documents?'Allega i documenti':personal&&!otp?'Inserisci i dati richiesti':payment?'Aggiungi il metodo di pagamento':otp?'Inserisci il codice di verifica':'Inserisci le tue credenziali'}</h3>
   <p className="lella-secure-site">{challenge?.phone?`Approva la richiesta nell’app sul tuo telefono per ${challenge.site}, poi continua.`:challenge?`${personal||documents?'Modulo di':payment?'Pagamento su':'Accesso a'} ${challenge.site}`:'Collegamento al modulo del sito…'}</p>
   {pending&&!challenge&&<p role="status">Preparazione…</p>}
   {challenge&&<form ref={form} onSubmit={async e=>{
    e.preventDefault();setPending(true);setError('');const data=new FormData(e.currentTarget);const remember=data.get('remember')==='on';const values=challenge.fields.map(f=>String(data.get(f.id)||''));if(documents)data.set('challengeId',challenge.id);form.current?.reset();setRevealed({});
    try{const r=await fetch(documents?'/api/browser/documents':'/api/browser',{method:'POST',headers:documents?undefined:{'Content-Type':'application/json'},body:documents?data:JSON.stringify({action:personal?'personal-submit':payment?'payment-fill':'auth-submit',challengeId:challenge.id,values,remember})});const result=await r.json();if(!r.ok)throw Error(typeof result.error==='string'&&result.error.startsWith('Modulo riservato:')?result.error:'');if(result.next){setChallenge(result.next);setExpanded(true);}else{setChallenge(null);setExpanded(false);onSubmitted(result.taskId);}}
    catch(e){setChallenge(null);setError(e instanceof Error&&e.message?e.message:payment?'Inserimento non completato. Riapri il modulo e riprova.':'Accesso non completato. Riapri il modulo e riprova.');setNeedsManual(true);}
    finally{values.fill('');setPending(false);}
   }}>
    <div className="lella-secure-fields">{challenge.fields.map(f=>{
     const secret=f.kind==='password'||f.kind==='cc-csc',label=f.label||labels[f.kind]||'Email o nome utente',id=contentId+f.id;
     return <div className="lella-secure-field" data-short={['cc-exp','cc-exp-month','cc-exp-year','cc-csc'].includes(f.kind)} data-kind={f.kind} data-compact-short={/^(nome|cognome|civico|zona|data di nascita|first name|last name)$/i.test(label.trim())} data-wide={/indirizzo|address|^via$/i.test(label)} key={f.id}>
      <label htmlFor={id}>{f.kind==='cc-csc'?'CVV':label}{f.numeric&&f.maxLength===1?' (una cifra)':''}{f.kind==='file'&&f.maxBytes?` (max ${Math.round(f.maxBytes/1024)} KB)`:''}</label><div className="lella-secure-input">{f.kind==='file'?<input id={id} aria-label={label} name={f.id} type="file" accept={f.accept||'.pdf,.png,.jpg,.jpeg'} required={f.required} disabled={pending} onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.setCustomValidity(file&&f.maxBytes&&file.size>f.maxBytes?'Il file supera il limite del sito.':'');}}/>:f.kind==='select'?<select id={id} aria-label={label} name={f.id} required={f.required} disabled={pending}>{f.options?.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input id={id} aria-label={label} name={f.id} required={f.required??true} maxLength={f.maxLength??512} pattern={f.pattern} type={secret&&!revealed[f.id]?'password':f.kind==='email'?'email':f.kind==='date'?'date':f.kind==='tel'?'tel':'text'} inputMode={f.numeric?'numeric':['cc-number','cc-csc','otp','cc-exp-month','cc-exp-year'].includes(f.kind)?'numeric':undefined} autoComplete={f.kind==='email'?'email':f.kind.startsWith('cc-')||f.kind==='postal-code'?f.kind:f.kind==='otp'?'one-time-code':f.kind==='password'?'current-password':personal?'off':'username'} placeholder={f.kind==='cc-exp'?'MM/AA':undefined} spellCheck={false} autoCapitalize="none" disabled={pending}/>}
       {secret&&<button type="button" aria-label={`${revealed[f.id]?'Nascondi':'Mostra'} ${label.toLowerCase()}`} aria-pressed={Boolean(revealed[f.id])} disabled={pending} onClick={()=>setRevealed(previous=>({...previous,[f.id]:!previous[f.id]}))}>{revealed[f.id]?<EyeOff size={20}/>:<Eye size={20}/>}</button>}
      </div>
     </div>;
    })}</div>
    {personal&&!otp&&<label className="lella-secure-remember"><input name="remember" type="checkbox"/>Ricorda questi dati nel profilo cifrato per questo sito</label>}
    {documents&&<p className="lella-secure-privacy">I file selezionati saranno trasferiti a {challenge.site}. La pratica non viene inviata.</p>}
    {!payment&&challenge.fields.some(f=>f.kind==='password')&&<label className="lella-secure-remember"><input name="remember" type="checkbox"/>Ricorda questo accesso nel vault cifrato locale</label>}
    <p className="lella-secure-privacy"><LockKeyhole size={16}/>I dati non vengono salvati nella chat né inviati al modello AI.</p>
    {payment&&<details className="lella-secure-details"><summary>Come vengono usati i dati</summary><p>Numero carta e codice di sicurezza non vengono conservati da Lella. Dopo l’inserimento, conferma il riepilogo prima del pagamento. Puoi ricordare nel Portafoglio il riferimento a una carta già salvata dal commerciante.</p></details>}
    <button type="submit" className="lella-secure-submit" disabled={pending}>{pending?'Invio…':challenge.button}<ArrowRight size={20}/></button>
   </form>}
  </div>}
  {expanded&&needsManual&&<div className="lella-secure-recovery"><button type="button" className="aw-result-action" disabled={busy||pending} onClick={prepare}>Rileva campi</button><button type="button" className="aw-result-action" disabled={busy||pending} onClick={()=>{collapse();onManual?.();}}>Apri browser</button></div>}
  {expanded&&error&&<p className="lella-secure-error" role="alert">{error}</p>}
  </dialog>
  {!challenge&&pending&&<p className="lella-secure-error" role="status">Verifico i campi della pagina…</p>}
  {!expanded&&needsManual&&<div className="lella-secure-recovery"><button type="button" className="aw-result-action" disabled={busy||pending} onClick={prepare}>{pending?'Verifico i campi…':'Rileva campi'}</button><button type="button" className="aw-result-action" disabled={busy||pending} onClick={onManual}>Apri browser</button></div>}
  {!expanded&&error&&<p className="lella-secure-error" role="alert">{error}</p>}
 </section>;
}
