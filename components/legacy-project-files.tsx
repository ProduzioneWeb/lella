'use client';
import {useWorkspaceFetch} from './workspace-context';
import {useEffect,useState} from 'react';
import {uploadAttachment} from './composer-tools';
type LegacyFile={id:string;project:string;name:string;blob:Blob};
// Keep the old local archive recoverable. Never automatically attach it to a public account.
export function LegacyProjectFiles({project,onImported}:{project:string;onImported:()=>Promise<void>}){
 const fetch=useWorkspaceFetch();

 const [files,setFiles]=useState<LegacyFile[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState('');
 useEffect(()=>{let active=true;void(async()=>{const account=await fetch('/api/account').then(r=>r.json());if(account.required||!indexedDB.databases)return;const databases=await indexedDB.databases();if(!databases.some(d=>d.name==='lella-files'))return;const request=indexedDB.open('lella-files');request.onsuccess=()=>{const db=request.result;if(!db.objectStoreNames.contains('files')){db.close();return;}const read=db.transaction('files').objectStore('files').getAll();read.onsuccess=()=>{if(active)setFiles((read.result as LegacyFile[]).filter(f=>f.project===project&&f.blob instanceof Blob));db.close();};read.onerror=()=>db.close();};})().catch(()=>{if(active)setError('Archivio locale non disponibile.');});return()=>{active=false;};},[project]);
 if(!files.length&&!error)return null;
 return <section><p className="aw-muted">File del precedente archivio locale. Puoi scaricarli o copiarli nell’archivio di Lella; gli originali restano su questo dispositivo.</p>{files.map(file=><div className="aw-file-row" key={file.id}><span>{file.name}</span><button className="aw-result-action" onClick={()=>{const url=URL.createObjectURL(file.blob),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Scarica</button><button className="aw-result-action" disabled={!!busy} onClick={async()=>{setBusy(file.id);try{await uploadAttachment(new File([file.blob],file.name,{type:file.blob.type}),project,fetch);await onImported();setFiles(items=>items.filter(item=>item.id!==file.id));setError('');}catch(e){setError(e instanceof Error?e.message:'Importazione non riuscita.');}finally{setBusy('');}}}>Copia in Lella</button></div>)}{error&&<p role="alert">{error}</p>}</section>;
}
