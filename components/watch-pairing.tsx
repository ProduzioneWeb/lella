'use client';
import {useWorkspaceFetch} from './workspace-context';
import {useState} from 'react';
import {ensureOwnerSession} from '../lib/client-session';
export function WatchPairing(){
 const fetch=useWorkspaceFetch();
const [code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);async function act(action:string){setBusy(true);setError('');try{await ensureOwnerSession();const r=await fetch('/api/watch/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});const result=await r.json();if(!r.ok)throw Error(result.error);setCode(result.code||'');if(action==='revoke')setError('Collegamenti Apple Watch rimossi.');}catch(error){setError(error instanceof Error?error.message:'Collegamento non riuscito.');}finally{setBusy(false);}}return <section className="aw-watch-pair"><h3>Apple Watch</h3><p>Apri l’app Lella sul Watch e inserisci l’indirizzo HTTPS di questo sito e il codice. Il codice vale due minuti.</p><div className="lc-actions"><button className="aw-result-action" disabled={busy} onClick={()=>act('create')}>Genera codice di collegamento</button>{code&&<p role="status"><strong>{code}</strong></p>}<button className="aw-result-action lc-action-danger" disabled={busy} onClick={()=>act('revoke')}>Scollega tutti i Watch</button></div>{error&&<p role="status">{error}</p>}</section>;}
