'use client';
import {useEffect,useState} from 'react';
import {Eye,EyeOff,LogOut} from 'lucide-react';
import {PortalMark} from './portal-brand';
type Mode='login'|'signup'|'magic';
function clearLocalHistory(){for(const key of Object.keys(localStorage))if(key.startsWith('lella-'))localStorage.removeItem(key);}
async function account(body:Record<string,unknown>){const response=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Accesso non riuscito. Riprova.');return result as {ok?:boolean;sent?:boolean;confirmationRequired?:boolean};}
function enterApp(){clearLocalHistory();location.replace(location.pathname.startsWith('/app/accedi')?'/app':location.pathname+location.search);}
export function AccountAccess(){
 const [mode,setMode]=useState<Mode>('magic'),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[sentTo,setSentTo]=useState(''),[cooldown,setCooldown]=useState(0),[reveal,setReveal]=useState(false);
 useEffect(()=>{
  // Magic-link and email-confirmation redirects carry the provider token in the URL fragment.
  const hash=new URLSearchParams(location.hash.slice(1));const accessToken=hash.get('access_token'),failure=hash.get('error_description');
  if(!accessToken&&!failure)return;history.replaceState(null,'',location.pathname+location.search);
  if(failure){setMessage('Il link non è valido o è scaduto. Richiedine uno nuovo.');return;}
  setBusy(true);setMessage('Accesso in corso…');
  account({action:'token',accessToken}).then(enterApp).catch(error=>{setMessage(error instanceof Error?error.message:'Accesso non riuscito.');setBusy(false);});
 },[]);
 useEffect(()=>{if(cooldown<=0)return;const timer=setTimeout(()=>setCooldown(c=>c-1),1000);return()=>clearTimeout(timer);},[cooldown]);
 const switchMode=(next:Mode)=>{setMode(next);setMessage('');setSentTo('');setReveal(false);};
 const sendLink=async(email:string)=>{await account({action:'magic',email});setSentTo(email.trim().toLowerCase());setCooldown(30);};
 const title=sentTo?'Controlla la tua email':mode==='signup'?'Crea il tuo account':mode==='login'?'Accedi con la password':'Accedi a Lella';
 const lead=sentTo?'':mode==='magic'?'Inserisci la tua email: ti inviamo un link per entrare, senza password.':mode==='signup'?'Scegli una password di almeno 8 caratteri.':'Usa l’email e la password del tuo account.';
 return <main className="lg-page"><div className="lg-glow" aria-hidden="true"/><div className="lg-arch" aria-hidden="true"><img src="/images/portal/mark-dimensional-v2.svg" alt=""/></div>
 <div className="lg-shell"><a className="lg-brand" href="/" aria-label="Lella, torna al sito"><PortalMark/><span className="portal-wordmark-text">lella<span>.</span></span></a>
 <section className="lg-card" aria-labelledby="lg-title"><h1 id="lg-title">{title}</h1>{lead&&<p className="lg-lead">{lead}</p>}
 {sentTo?<form onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage('');const data=new FormData(event.currentTarget);try{await account({action:'otp',email:sentTo,code:data.get('code')});enterApp();}catch(error){setMessage(error instanceof Error?error.message:'Codice non valido.');}finally{setBusy(false);}}}>
  <p className="lg-lead">Abbiamo inviato un link a <strong>{sentTo}</strong>. Aprilo da questo dispositivo oppure, se l’email contiene un codice, inseriscilo qui sotto.</p>
  <label className="lg-field"><span>Codice</span><input className="lg-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" maxLength={12} placeholder="••••••" required/></label>
  <button type="submit" className="lg-primary" disabled={busy}>{busy?'Attendi…':'Verifica codice'}</button>
  <div className="lg-links"><button type="button" className="lg-link" disabled={busy||cooldown>0} onClick={async()=>{setBusy(true);setMessage('');try{await sendLink(sentTo);setMessage('Link inviato di nuovo.');}catch(error){setMessage(error instanceof Error?error.message:'Invio non riuscito. Riprova.');}finally{setBusy(false);}}}>{cooldown>0?`Rinvia il link (${cooldown}s)`:'Rinvia il link'}</button><button type="button" className="lg-link" disabled={busy} onClick={()=>switchMode('magic')}>Usa un’altra email</button></div>
 </form>:<form onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage('');const data=new FormData(event.currentTarget);const email=String(data.get('email')||'');try{
  if(mode==='magic'){await sendLink(email);return;}
  const result=await account({action:mode,email,password:data.get('password')});
  if(result.confirmationRequired){setMessage('Controlla la tua email e conferma l’indirizzo: il link ti riporterà qui.');setMode('login');}else enterApp();
 }catch(error){setMessage(error instanceof Error?error.message:'Accesso non riuscito. Riprova.');}finally{setBusy(false);}}}>
  <label className="lg-field"><span>Email</span><input name="email" type="email" autoComplete="email" inputMode="email" placeholder="nome@esempio.it" required maxLength={254}/></label>
  {mode!=='magic'&&<label className="lg-field"><span>Password</span><span className="lg-password"><input name="password" type={reveal?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} minLength={8} maxLength={256} required/><button type="button" className="lg-reveal" aria-label={reveal?'Nascondi la password':'Mostra la password'} aria-pressed={reveal} onClick={()=>setReveal(v=>!v)}>{reveal?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>}
  <button type="submit" className="lg-primary" disabled={busy}>{busy?'Attendi…':mode==='login'?'Accedi':mode==='signup'?'Crea account':'Inviami il link'}</button>
 </form>}
 {message&&<p className="lg-message" role="status">{message}</p>}
 {!sentTo&&<div className="lg-links">{mode==='magic'?<><button type="button" className="lg-link" disabled={busy} onClick={()=>switchMode('login')}>Accedi con la password</button><button type="button" className="lg-link" disabled={busy} onClick={()=>switchMode('signup')}>Crea un account</button></>:<><button type="button" className="lg-link" disabled={busy} onClick={()=>switchMode('magic')}>Accedi con un link via email</button><button type="button" className="lg-link" disabled={busy} onClick={()=>switchMode(mode==='login'?'signup':'login')}>{mode==='login'?'Crea un account':'Ho già un account'}</button></>}</div>}
 </section><p className="lg-foot">Le tue conversazioni e i tuoi documenti restano nel tuo account. <a href="/privacy">Privacy</a></p></div></main>;}
/** Ends the hosted session and returns to the sign-in page. */
export async function logoutAccount(){const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(!r.ok)throw Error('Uscita non riuscita. Riprova.');clearLocalHistory();location.replace('/app/accedi');}
export function AccountChip({email}:{email:string}){const [error,setError]=useState(''),[busy,setBusy]=useState(false);return <div className="lc-account-chip"><span className="lc-account-email" title={email}>{email}</span><button type="button" className="lc-logout" disabled={busy} onClick={async()=>{setBusy(true);try{await logoutAccount();}catch(e){setError(e instanceof Error?e.message:'Uscita non riuscita. Riprova.');setBusy(false);}}} aria-label="Esci dall’account" title="Esci"><LogOut size={18}/><span>Esci</span></button>{error&&<span role="alert" className="lc-account-error">{error}</span>}</div>;}

export function SignOutPanel({email}:{email:string}){const [error,setError]=useState(''),[busy,setBusy]=useState(false);return <div className="lc-signout"><p>Sei collegata come <strong>{email}</strong>.</p><button type="button" className="aw-result-action lc-action-primary" disabled={busy} onClick={async()=>{setBusy(true);try{await logoutAccount();}catch(e){setError(e instanceof Error?e.message:'Uscita non riuscita. Riprova.');setBusy(false);}}}><LogOut size={18}/>Esci dall’account</button>{error&&<p role="alert">{error}</p>}</div>;}
