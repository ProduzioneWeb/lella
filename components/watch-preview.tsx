"use client";
import { useState } from "react";
import { Check, Mic, ArrowRight } from "lucide-react";
import Image from "next/image";
import { Mascot } from "./mascot";

const stages = ["Parla con Lella", "Sto ascoltando…", "Ho capito!", "3 opzioni da valutare"];
export function WatchPreview() {
  const [step,setStep]=useState(0);
  return <div className="watch-preview"><div className="watch-hardware"><Image src="/images/master/watch-hardware.webp" alt="Concept Apple Watch con Lella" fill sizes="(max-width: 600px) 200px, 260px"/><div className="watch-live-panel"><div className="watch-case"><span className="watch-time">10:09</span><Mascot decorative /><strong>{stages[step]}</strong>{step===0?<button aria-label="Prova il concept vocale" onClick={()=>setStep(1)}><Mic size={20}/></button>:step===1?<><div className="voice-wave" aria-hidden="true">{[12,28,18,42,31,48,22,37,17,28,10].map((h,i)=><i key={i} style={{height:h}} />)}</div><button onClick={()=>setStep(2)}>Continua <ArrowRight size={13}/></button></>:step===2?<><small>Ristoranti per una cena a Milano.</small><button onClick={()=>setStep(3)}>Vedi esempio</button></>:<><small>Risultati illustrativi sul telefono.</small><button onClick={()=>setStep(0)}>Ricomincia</button></>}</div></div></div><div className="watch-sequence">{[1,2,3].map((n)=><button className="watch-step" key={n} aria-pressed={step===n} onClick={()=>setStep(n)}><span className="watch-time">10:09</span>{n===1?<div className="voice-wave" aria-hidden="true">{[14,30,20,45,28,38,15].map((h,i)=><i key={i} style={{height:h}}/>)}</div>:<Mascot decorative />}<strong>{stages[n]}</strong><small>{n===1?"Un messaggio vocale.":n===2?"Cerco ristoranti per una cena a Milano.":"La scelta resta tua."}</small>{n===3&&<span className="watch-result">Vedi sul telefono</span>}</button>)}</div><div className="watch-caption"><span><Mic size={12}/> Detta attività al volo</span><span><Check size={12}/> Approva le azioni</span><span>Concept interattivo · Nessun audio registrato</span></div></div>;
}
