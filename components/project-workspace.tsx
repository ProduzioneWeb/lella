'use client';
import Link from 'next/link';
import {useWorkspace} from './workspace-context';
import {workspacePath} from '../lib/workspaces';
import {useState} from 'react';
import {ArrowLeft,ChevronRight,Folder,MessageCircle,Plus} from 'lucide-react';
import {type Project} from '../lib/project-workspace';
export function ProjectWorkspace({projects,projectId,onCreate,onChat,onRename}:{projects:Project[];projectId?:string;onCreate:(name:string)=>void;onChat:(project:string,name:string)=>void;onRename:(project:Project)=>void}){
 const workspace=useWorkspace(),base=workspacePath(workspace,'projects');
 const projectPath=(id:string)=>base+'/'+encodeURIComponent(id),chatPath=(id:string,chat:string)=>projectPath(id)+'/chat/'+encodeURIComponent(chat);
 const [creating,setCreating]=useState(false),[name,setName]=useState('');
 const project=projects.find(p=>p.id===projectId);
 if(projectId&&!project)return <section className="pw-page"><Link className="pw-back" href={base}><ArrowLeft size={18}/>Tutti i progetti</Link><h1>Progetto non disponibile</h1><p>Questo progetto non è disponibile in questo spazio.</p></section>;
 return <section className="pw-page" aria-labelledby="pw-title">
 {project&&<Link className="pw-back" href={base}><ArrowLeft size={18}/>Tutti i progetti</Link>}
 <div className="pw-heading"><div><h1 id="pw-title">{project?.name||'Progetti'}</h1><p>{project?'Le chat di questo progetto, ciascuna con la propria conversazione.':'Uno spazio per ogni progetto. Più chat per portarlo avanti.'}</p></div><button className="aw-result-action pw-primary" onClick={()=>project?onChat(project.id,'Nuova chat'):setCreating(true)}><Plus size={18}/>{project?'Nuova chat':'Nuovo progetto'}</button></div>
 {project&&<button className="pw-rename lc-button lc-action-quiet" onClick={()=>onRename(project)}>Rinomina progetto</button>}
 {creating&&<form className="pw-create" onSubmit={e=>{e.preventDefault();if(!name.trim())return;if(project)onChat(project.id,name.trim());else onCreate(name.trim());setName('');setCreating(false);}}><label htmlFor="pw-name">{project?'Nome della chat':'Nome del progetto'}</label><input id="pw-name" autoFocus required maxLength={80} value={name} placeholder={project?'Es. Documenti da preparare':'Es. Trasferimento a Milano'} onChange={e=>setName(e.target.value)}/><div><button type="submit" className="aw-result-action pw-primary" disabled={!name.trim()}>{project?'Crea chat':'Crea progetto'}</button><button type="button" className="aw-result-action" onClick={()=>{setCreating(false);setName('');}}>Annulla</button></div></form>}
 {project?<><h2 className="pw-list-title">Chat <span>{project.chats.length}</span></h2>{project.chats.length?<div className="pw-list">{project.chats.map(chat=><Link className="pw-row" key={chat.id} href={chatPath(project.id,chat.id)}><span className="pw-symbol"><MessageCircle size={24}/></span><span className="pw-row-copy"><strong>{chat.name}</strong><small>Apri conversazione</small></span><ChevronRight size={20}/></Link>)}</div>:<div className="pw-empty"><MessageCircle size={32}/><h2>La prima chat parte da qui.</h2><p>Crea una chat per una ricerca, una richiesta o un’attività di questo progetto.</p></div>}</>:projects.length?<div className="pw-list">{projects.map(p=><Link className="pw-row" key={p.id} href={projectPath(p.id)}><span className="pw-symbol"><Folder size={24}/></span><span className="pw-row-copy"><strong>{p.name}</strong><small>{p.chats.length} chat</small></span><ChevronRight size={20}/></Link>)}</div>:<div className="pw-empty"><Folder size={32}/><h2>Un posto per il prossimo progetto.</h2><p>Crea un progetto, poi apri tutte le chat che ti servono al suo interno.</p></div>}
 {!project&&<p className="pw-storage">I progetti appartengono allo spazio selezionato.</p>}
 </section>;
}
