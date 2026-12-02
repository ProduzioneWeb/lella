'use client';
import {useWorkspaceFetch} from './workspace-context';
import {useEffect,useId,useRef,useState} from 'react';
import {Phone,Mic,MicOff,PhoneOff} from 'lucide-react';
import {ensureOwnerSession} from '../lib/client-session';
import {VoiceTranscript} from '../lib/voice-transcript';
export function VoiceCall({active,disabled,onTask}:{active:boolean;disabled:boolean;onTask:(text:string)=>Promise<string>}){
 const fetch=useWorkspaceFetch(),panelId=useId();

 const [open,setOpen]=useState(false),[state,setState]=useState<'idle'|'connecting'|'live'>('idle'),[muted,setMuted]=useState(false),[seconds,setSeconds]=useState(0),[error,setError]=useState('');
 const peer=useRef<RTCPeerConnection|null>(null),stream=useRef<MediaStream|null>(null),channel=useRef<RTCDataChannel|null>(null),audio=useRef<HTMLAudioElement|null>(null),generation=useRef(0),timer=useRef<ReturnType<typeof setInterval>|null>(null),task=useRef(onTask),starting=useRef(false);
 task.current=onTask;
 function stop(){generation.current++;starting.current=false;if(timer.current)clearInterval(timer.current);timer.current=null;try{if(channel.current?.readyState==='open')channel.current.send(JSON.stringify({type:'session.close'}));}catch{}channel.current?.close();peer.current?.close();stream.current?.getTracks().forEach(t=>t.stop());if(audio.current){audio.current.pause();audio.current.srcObject=null;}peer.current=null;stream.current=null;channel.current=null;setState('idle');setMuted(false);}
 useEffect(()=>()=>stop(),[]);
 useEffect(()=>{if(!active){stop();setOpen(false);}},[active]);
 async function start(){
  if(starting.current||peer.current)return;starting.current=true;const token=++generation.current;setError('');setState('connecting');setSeconds(0);
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('La voce richiede HTTPS o localhost e un microfono.');
   const media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
   if(token!==generation.current){media.getTracks().forEach(t=>t.stop());return;}stream.current=media;
   const pc=new RTCPeerConnection();peer.current=pc;media.getTracks().forEach(t=>pc.addTrack(t,media));
   const output=new Audio();output.autoplay=true;audio.current=output;pc.ontrack=e=>{output.srcObject=e.streams[0];void output.play().catch(()=>{setError('Audio bloccato dal browser. Termina e riavvia la chiamata.');stop();});};
   const dc=pc.createDataChannel('live-events');channel.current=dc;const transcript=new VoiceTranscript(),delegated=new Set<string>();let working=false;
   const send=(id:string,content:string)=>{if(token===generation.current&&dc.readyState==='open')dc.send(JSON.stringify({type:'session.commentary.append',delegation_id:id,content:content.slice(0,1000)}));};
   dc.onmessage=async message=>{
    if(token!==generation.current)return;
    let event;try{event=JSON.parse(message.data);}catch{return;}
    if(event.type==='session.input_transcript.delta')transcript.add(event);
    if(event.type==='session.closed'){stop();return;}
    if(event.type==='error'){setError('Errore nella connessione vocale. Riavvia la chiamata.');stop();return;}
    if(event.type!=='session.delegation.created'||delegated.has(event.delegation.id))return;
    const id=event.delegation.id;delegated.add(id);
    await new Promise(resolve=>setTimeout(resolve,350));if(token!==generation.current)return;
    const text=transcript.take(event.offset_ms);
    if(!text){send(id,'Richiesta incompleta. Chiedi di ripeterla.');return;}
    if(working){send(id,'Un’attività è già in corso. Questa nuova richiesta non è stata eseguita.');return;}
    working=true;try{send(id,await task.current(text));}catch{send(id,'Attività interrotta. Controlla lo stato nella chat.');}finally{working=false;}
   };
   dc.onopen=()=>{if(token!==generation.current)return;setState('live');const began=Date.now();timer.current=setInterval(()=>{const elapsed=Math.floor((Date.now()-began)/1000);setSeconds(elapsed);if(elapsed>=300){stop();setError('Chiamata terminata dopo 5 minuti. Le attività restano nella chat.');}},1000);};
   pc.onconnectionstatechange=()=>{if(token===generation.current&&['failed','disconnected'].includes(pc.connectionState)){stop();setError('Connessione audio interrotta. Puoi richiamare.');}};
   await pc.setLocalDescription(await pc.createOffer());await ensureOwnerSession();
   const response=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sdp:pc.localDescription?.sdp}),signal:AbortSignal.timeout(30000)});const data=await response.json();
   if(token!==generation.current)return;if(!response.ok)throw Error(data.error||'Voce non disponibile.');await pc.setRemoteDescription({type:'answer',sdp:data.sdp});
   setTimeout(()=>{if(token===generation.current&&dc.readyState!=='open'){stop();setError('Connessione audio scaduta. Riprova.');}},15000);
  }catch(cause){if(token!==generation.current)return;stop();setError(cause instanceof Error?cause.message:'Impossibile aprire il microfono.');}
 }
 return <div className="aw-voice"><button type="button" className="aw-result-action" disabled={disabled&&!open} aria-label="Parla con Lella" title="Parla con Lella · conversazione vocale" aria-controls={open?panelId:undefined} aria-expanded={open} onClick={()=>{if(open)stop();setOpen(!open);}}><Phone size={20} aria-hidden="true"/><span className="aw-voice-label">Parla con Lella</span></button>{open&&<div id={panelId} className="aw-voice-strip"><div><strong><span role="status">{state==='live'?'In chiamata':state==='connecting'?'Connessione…':'Voce con Lella'}</span>{state==='live'&&<span role="timer" aria-live="off">{` · ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}</span>}</strong><p>Audio elaborato da OpenAI. Chiusura dopo 5 minuti; usa i moduli riservati per dati sensibili.</p></div>{state==='idle'?<button type="button" className="aw-result-action" disabled={disabled} onClick={()=>void start()}>Avvia chiamata</button>:<><button type="button" className="aw-result-action" disabled={state!=='live'} aria-label={muted?'Attiva microfono':'Disattiva microfono'} aria-pressed={muted} onClick={()=>{stream.current?.getAudioTracks().forEach(t=>{t.enabled=muted;});setMuted(!muted);}}>{muted?<MicOff size={20}/>:<Mic size={20}/>}</button><button type="button" className="aw-result-action" onClick={stop}><PhoneOff size={20}/> Termina</button></>}{error&&<p role="alert">{error}</p>}</div>}</div>;
}
