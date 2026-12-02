'use client';
import {useWorkspaceFetch} from './workspace-context';
import {Receipt,ShieldCheck,CheckCircle2,ArrowUpRight} from 'lucide-react';
import {useEffect,useState} from 'react';
import type {BrowserApproval} from '../lib/browser-approval';
export function BrowserApprovalCard({approval,onContinue}:{approval:BrowserApproval;onContinue:()=>void}){
 const fetch=useWorkspaceFetch();

 const [value,setValue]=useState(approval),[busy,setBusy]=useState(false),[error,setError]=useState(''),[remember,setRemember]=useState(false);
 useEffect(()=>{setValue(approval);},[approval]);
 const receiptUrl=(()=>{try{const u=new URL(value.confirmationUrl||'');return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:undefined;}catch{return undefined;}})();
 async function act(action:string){setBusy(true);setError('');try{const r=await fetch('/api/browser',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id:value.id,rememberPayment:remember})});if(!r.ok)throw Error();const next=(await r.json()).approval as BrowserApproval;setValue(next);}catch{setError('Non posso verificare l’esito. Non ripetere il pagamento; controlliamo prima lo stato.');}finally{setBusy(false);}}
 return <section className="aw-result-card aw-order-approval" aria-label="Conferma azione">
  <header className="lr-approval-heading">{value.status==='confirmed'?<Receipt size={24}/>:<ShieldCheck size={24}/>}<div><small>{value.status==='confirmed'?'Conferma ricevuta':'Riepilogo azione'}</small><h3>{value.site}</h3></div></header>
  <p>{value.label}</p>
  {value.order&&<><dl className="aw-order">{value.order.items.map((i,n)=><div key={n}><dt>{i.quantity} × {i.name}</dt><dd>{i.price}</dd></div>)}</dl>{value.order.fees.map((f,i)=><p key={i}>{f}</p>)}<dl className="aw-order"><div><dt>Totale</dt><dd><strong>{value.order.total} {value.order.currency}</strong></dd></div><div><dt>Pagamento</dt><dd>{value.order.payment}</dd></div></dl>
  <dl className="lr-order-details">{(['merchant','delivery','appointment','recurring','itinerary','travellers','conditions'] as const).map(key=>value.order?.[key]?<div key={key}><dt>{{merchant:'Esercente',delivery:'Consegna',appointment:'Appuntamento',recurring:'Rinnovo',itinerary:'Itinerario',travellers:'Viaggiatori',conditions:'Condizioni'}[key]}</dt><dd>{value.order[key]}</dd></div>:null)}</dl></>}
  {value.status==='pending'&&value.order&&<label className="aw-remember-login"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Preferisci questo metodo salvato su questo sito</label>}
  {value.status==='pending'?<div className="aw-approval-actions"><button className="aw-result-action" disabled={busy} onClick={()=>act('approve')}>{busy?'Verifico…':value.label}</button><button className="aw-result-action" disabled={busy} onClick={()=>act('cancel-approval')}>Annulla</button></div>:<>
   <p role="status" className="lr-receipt-status" data-confirmed={value.status==='confirmed'}>{value.status==='confirmed'&&<CheckCircle2 size={18}/>}<span>{value.status==='confirmed'?`Confermato · ${value.receipt||'Esito verificato'}`:value.status==='submitted'?'Invio effettuato. Verifichiamo la conferma.':value.status==='expired'?'La pagina o il totale sono cambiati. Serve una nuova verifica.':value.status==='cancelled'?'Azione annullata.':'Esito da verificare. Il pagamento non verrà ripetuto automaticamente.'}</span></p>
   <div className="lr-receipt-actions">{value.status==='confirmed'&&receiptUrl&&<a className="aw-result-action" href={receiptUrl} target="_blank" rel="noopener noreferrer">Apri conferma<ArrowUpRight size={16}/></a>}
   {value.status!=='cancelled'&&<button className="aw-result-action" onClick={onContinue}>{value.status==='expired'?'Verifica i nuovi dettagli':'Verifica esito'}</button>}</div>
  </>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
