'use client';
import {useWorkspaceFetch} from './workspace-context';
import {useEffect,useState} from 'react';
import type {Profile} from '../lib/agent/profile';
const blank:Profile={name:'',city:'',country:'',timezone:'',language:'Italiano',preferences:'',providers:''};
export function OnboardingProfile({onDone}:{onDone:()=>void}){
 const fetch=useWorkspaceFetch();

 const [profile,setProfile]=useState<Profile>(blank),[consent,setConsent]=useState(false),[status,setStatus]=useState('Caricamento…'),[busy,setBusy]=useState(true);
 useEffect(()=>{let active=true;(async()=>{try{await fetch('/api/chat/session',{method:'POST'});const r=await fetch('/api/profile');if(!r.ok)throw Error('Profilo non disponibile. Riprova.');const data=await r.json();if(active){setProfile(data.profile||{...blank,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone});setStatus('');}}catch(e){if(active)setStatus(e instanceof Error?e.message:'Errore');}finally{if(active)setBusy(false);}})();return()=>{active=false;};},[]);
 function field(key:keyof Profile,label:string,placeholder:string){return <label key={key}>{label}<input disabled={busy} autoComplete={key==='name'?'given-name':key==='city'?'address-level2':key==='country'?'country-name':'off'} value={profile[key]} placeholder={placeholder} maxLength={200} onChange={e=>setProfile(p=>({...p,[key]:e.target.value}))}/></label>;}
 return <form className="aw-profile-form" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const r=await fetch('/api/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({profile,consent})});const data=await r.json();if(!r.ok)throw Error(data.error);localStorage.setItem('lella-onboarding-seen','true');onDone();}catch(e){setStatus(e instanceof Error?e.message:'Salvataggio non riuscito');}finally{setBusy(false);}}}>
 <p>Preferenze facoltative. Aggiungi o modifica solo ciò che vuoi far usare a Lella.</p>
 <div className="aw-profile-grid">{field('name','Come ti chiami?','Nome preferito')}{field('city','Città abituale','Milano')}{field('country','Paese','Italia')}{field('timezone','Fuso orario','Europe/Rome')}{field('language','Lingua preferita','Italiano')}{field('providers','Servizi preferiti','Compagnia aerea, hotel, negozio…')}</div>
 <label>Preferenze abituali<textarea disabled={busy} value={profile.preferences} maxLength={1000} onChange={e=>setProfile(p=>({...p,preferences:e.target.value}))} placeholder="Ad esempio: per i viaggi di lavoro preferisco il treno, se il tragitto è sotto le 3 ore."/></label>
 <p className="aw-muted">La città abituale aiuta con ricerche e servizi locali. La posizione del dispositivo si può condividere dal pannello Meteo, solo quando serve: non viene seguita in background. Sulla connessione Wi-Fi HTTP inserisci la città manualmente; il GPS richiede HTTPS.</p>
 <p className="aw-muted">Non inserire password, documenti o dati di pagamento. I servizi preferiti non collegano automaticamente gli account.</p>
 <label className="aw-profile-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>Salva questi dati sul Mac e usali per personalizzare le richieste a Lella. I dati salvati vengono condivisi con il provider AI configurato quando usi la chat.</label>
 {status&&<p role="status">{status}</p>}<div className="aw-answer-options"><button className="aw-result-action lc-action-primary" type="submit" disabled={busy||!consent}>Salva preferenze</button><button className="aw-result-action" type="button" onClick={()=>{localStorage.setItem('lella-onboarding-seen','true');onDone();}}>Non ora</button><button type="button" className="aw-result-action" onClick={()=>{setProfile(blank);setStatus('Campi svuotati. Salva per rimuovere i dati dal profilo.');}}>Svuota profilo</button></div>
 </form>;
}
