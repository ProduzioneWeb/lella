'use client';
import {useEffect,useState} from 'react';
import {LogOut} from 'lucide-react';
type Mode='login'|'signup'|'magic';
function clearLocalHistory(){for(const key of Object.keys(localStorage))if(key.startsWith('lella-'))localStorage.removeItem(key);}
async function account(body:Record<string,unknown>){const response=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||'Accesso non riuscito. Riprova.');return result as {ok?:boolean;sent?:boolean;confirmationRequired?:boolean};}
function enterApp(){clearLocalHistory();location.replace(location.pathname.startsWith('/app/accedi')?'/app':location.pathname+location.search);}
export function AccountAccess(){
 const [mode,setMode]=useState<Mode>('login'),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[sentTo,setSentTo]=useState('');
 useEffect(()=>{
  // Magic-link and email-confirmation redirects carry the provider token in the URL fragment.
  const hash=new URLSearchParams(location.hash.slice(1));const accessToken=hash.get('access_token'),failure=hash.get('error_description');
  if(!accessToken&&!failure)return;history.replaceState(null,'',location.pathname+location.search);
  if(failure){setMessage('Il link non è valido o è scaduto. Richiedine uno nuovo.');return;}
  setBusy(true);setMessage('Accesso in corso…');
  account({action:'token',accessToken}).then(enterApp).catch(error=>{setMessage(error instanceof Error?error.message:'Accesso non riuscito.');setBusy(false);});
 },[]);
 const switchMode=(next:Mode)=>{setMode(next);setMessage('');setSentTo('');};
 return <main className="aw-client aw-account"><section className="aw-panel"><h1>{mode==='signup'?'Crea il tuo account':'Entra in Lella'}</h1><p>Le tue conversazioni e i tuoi documenti, nel tuo account.</p>
 {mode==='magic'&&sentTo?<form onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage('');const data=new FormData(event.currentTarget);try{await account({action:'otp',email:sentTo,code:data.get('code')});enterApp();}catch(error){setMessage(error instanceof Error?error.message:'Codice non valido.');}finally{setBusy(false);}}}>
  <p role="status">Ti abbiamo inviato un link di accesso a {sentTo}. Aprilo da questo dispositivo oppure, se l’email contiene un codice, inseriscilo qui.</p>
  <label>Codice<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,12}" maxLength={12} required/></label>
  <button type="submit" className="aw-result-action" disabled={busy}>{busy?'Attendi…':'Verifica codice'}</button>
 </form>:<form onSubmit={async event=>{event.preventDefault();setBusy(true);setMessage('');const data=new FormData(event.currentTarget);const email=String(data.get('email')||'');try{
  if(mode==='magic'){await account({action:'magic',email});setSentTo(email.trim().toLowerCase());return;}
  const result=await account({action:mode,email,password:data.get('password')});
  if(result.confirmationRequired){setMessage('Controlla la tua email e conferma l’indirizzo: il link ti riporterà qui.');setMode('login');}else enterApp();
 }catch(error){setMessage(error instanceof Error?error.message:'Accesso non riuscito. Riprova.');}finally{setBusy(false);}}}>
  <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
  {mode!=='magic'&&<label>Password<input name="password" type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={8} maxLength={256} required/></label>}
  <button type="submit" className="aw-result-action" disabled={busy}>{busy?'Attendi…':mode==='login'?'Accedi':mode==='signup'?'Crea account':'Inviami il link'}</button>
 </form>}
 <button type="button" className="aw-result-action" disabled={busy} onClick={()=>switchMode(mode==='magic'?'login':'magic')}>{mode==='magic'?'Usa email e password':'Accedi con un link via email'}</button>
 {mode!=='magic'&&<button type="button" className="aw-result-action" disabled={busy} onClick={()=>switchMode(mode==='login'?'signup':'login')}>{mode==='login'?'Crea un account':'Ho già un account'}</button>}
 {message&&<p role="status">{message}</p>}</section></main>;}
export function AccountLogout({email}:{email:string}){const [error,setError]=useState('');return <div className="aw-account-bar"><span>{email}</span><button type="button" className="aw-result-action" onClick={async()=>{try{const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});if(!r.ok)throw Error();clearLocalHistory();location.replace('/app/accedi');}catch{setError('Uscita non riuscita. Riprova.');}}}><LogOut size={16}/>Esci</button>{error&&<span role="alert">{error}</span>}</div>;}
