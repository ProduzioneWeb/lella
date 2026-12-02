'use client';
import {useWorkspaceFetch} from './workspace-context';
import {useEffect,useState} from 'react';
import {ensureOwnerSession} from '../lib/client-session';
export function PhoneHarnessConnection(){
 const fetch=useWorkspaceFetch();

 const [key,setKey]=useState(''),[saved,setSaved]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[visible,setVisible]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{let alive=true;void (async()=>{try{await ensureOwnerSession();const r=await fetch('/api/phone-harness/key',{cache:'no-store'});if(!r.ok)throw Error();const data=await r.json();if(alive){setSaved(data.saved);setReady(true);}}catch{if(alive)setError('Impossibile leggere lo stato. Chiudi e riapri Account collegati.');}})();return()=>{alive=false;};},[]);
 async function submit(action:'save'|'remove'){
 setBusy(true);setError('');setNotice('');
 try{await ensureOwnerSession();const r=await fetch('/api/phone-harness/key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...(action==='save'?{key}: {})})});const data=await r.json();if(!r.ok)throw Error(data.error);setSaved(data.saved);setKey('');setVisible(false);setNotice(action==='save'?'Chiave salvata. Il telefono non è ancora collegato.':'Chiave rimossa.');}
 catch(e){setError(e instanceof Error?e.message:'Salvataggio non riuscito.');}finally{setBusy(false);}
 }
 return <section aria-labelledby="phone-key-title"><h3 id="phone-key-title">Phone Harness</h3><p>{!ready?'Caricamento…':saved?'Chiave API salvata':'Inserisci la chiave API del tuo account Phone Harness.'}</p>
 <form onSubmit={e=>{e.preventDefault();void submit('save');}}>
 <label htmlFor="phone-api-key">Chiave API<input id="phone-api-key" type={visible?'text':'password'} autoComplete="off" spellCheck={false} autoCapitalize="none" value={key} maxLength={2048} disabled={busy||!ready} onChange={e=>setKey(e.target.value)} aria-describedby="phone-key-help" placeholder={saved?'Inserisci una nuova chiave per sostituirla':'Incolla qui la chiave API'}/></label>
 <button className="aw-result-action" type="button" aria-pressed={visible} disabled={busy} onClick={()=>setVisible(v=>!v)}>{visible?'Nascondi chiave':'Mostra chiave'}</button>
 <p id="phone-key-help">Salvata in forma cifrata sul server, separata dalla chat e dal modello AI. Il salvataggio non avvia telefoni a pagamento e non verifica la validità della chiave.</p>
 <button className="aw-result-action lc-action-primary" type="submit" disabled={busy||!ready||key.trim().length<16}>{busy?'Attendi…':'Salva chiave API'}</button>
 {saved&&<button className="aw-result-action lc-action-danger" type="button" disabled={busy} onClick={()=>void submit('remove')}>Rimuovi chiave</button>}
 </form>{notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}</section>;
}
