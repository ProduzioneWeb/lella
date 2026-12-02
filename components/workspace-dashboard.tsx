'use client';
import {useWorkspaceFetch,useWorkspace} from './workspace-context';
import {useEffect,useState} from 'react';
import {CalendarDays,SquarePen,Circle} from 'lucide-react';

import {ensureOwnerSession} from '../lib/client-session';
import type {Job,Routine} from '../lib/runtime/jobs';
export function WorkspaceDashboard({name,onNavigate}:{name:string;onNavigate:(s:string)=>void}){
 const fetch=useWorkspaceFetch(),workspace=useWorkspace();

 const [jobs,setJobs]=useState<Job[]>([]),[routines,setRoutines]=useState<Routine[]>([]),[status,setStatus]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(false);
 useEffect(()=>{let live=true;const load=async()=>{try{await ensureOwnerSession();const r=await fetch('/api/tasks');if(!r.ok)throw Error();const d=await r.json();if(live){setJobs(d.jobs||[]);setRoutines(d.routines||[]);setError(false);}}catch{if(live)setError(true);}finally{if(live)setLoading(false);}};void load();const timer=setInterval(load,30000);const task=(e:Event)=>{if((e as CustomEvent).detail.workspace===workspace)setStatus((e as CustomEvent).detail.status||'');};window.addEventListener('lella-task-display',task);return()=>{live=false;clearInterval(timer);window.removeEventListener('lella-task-display',task);};},[]);
 const current=jobs.find(j=>j.state==='running'||j.state==='queued');const scheduled=routines.filter(r=>{if(!r.enabled)return false;const day=r.cron.split(' ')[4];if(day==='*')return true;const weekday=new Intl.DateTimeFormat('en',{weekday:'short',timeZone:r.timezone||'Europe/Rome'}).format(new Date());return Number(day)===['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(weekday);});
 return <div className="portal-dashboard"><section className="portal-welcome portal-card"><div className="portal-art lr-greeting-art" aria-hidden="true"><img src="/images/portal/approved-workspace-reference.png" alt=""/></div><button className="portal-edit" aria-label="Modifica profilo" onClick={()=>onNavigate('Profilo')}><SquarePen size={18}/></button><div><small>{workspace==='personal'?'IL TUO SPAZIO PERSONALE':'IL TUO SPAZIO DI LAVORO'}</small><h1>{new Date().getHours()<18?'Buongiorno':'Buonasera'}{name?` ${name}`:''},</h1><p>ecco la tua giornata.</p></div></section>
 <section className="portal-card portal-today"><header><CalendarDays/><h2>Oggi</h2><span>{scheduled.length} attività</span></header>{loading?<p>Caricamento…</p>:error?<button onClick={()=>onNavigate('Attività programmate')}>Controlla le attività</button>:scheduled.length?scheduled.slice(0,3).map(r=><button key={r.id} onClick={()=>onNavigate('Attività programmate')}><i/><span>{r.title}</span><time>{r.cron.split(' ')[1]==='*'?'Ogni ora':`${r.cron.split(' ')[1].padStart(2,'0')}:${r.cron.split(' ')[0].padStart(2,'0')}`}</time></button>):<p className="portal-empty-note">Nessuna attività programmata.</p>}</section>
 <section className="portal-card portal-running"><header><Circle/><h2>Attività in corso</h2></header><p role="status">{status||current?.prompt||'Nessuna attività in corso'}</p>{(status||current)&&<div className="portal-progress" role="status" aria-label="Attività in corso"><span/></div>}</section>
</div>;
}
