"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, X } from "lucide-react";

export function InteractiveCard({className="",as:Tag="div",title,description,items=[],editable=false,onExplore,children}:{className?:string;as?:"div"|"article";title:string;description:string;items?:string[];editable?:boolean;onExplore?:()=>void;children:ReactNode}) {
  const [open,setOpen]=useState(false);
  const [selected,setSelected]=useState(items);
  const [saved,setSaved]=useState(items);
  const ref=useRef<HTMLDialogElement>(null);
  const id=useId();
  useEffect(()=>{if(open){setSelected(saved);ref.current?.showModal();}else ref.current?.close();},[open,saved]);
  return <><Tag className={`${className} interactive-card`}>{children}<button type="button" className="card-hit-area" aria-label={`Apri ${title}`} aria-haspopup="dialog" onClick={()=>setOpen(true)}><span className="card-action-mark" aria-hidden="true"><ArrowUpRight size={13}/></span></button></Tag><dialog ref={ref} className="marketing-dialog" aria-labelledby={`${id}-title`} onCancel={()=>setOpen(false)} onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}><div className="marketing-dialog-body"><button className="dialog-dismiss" aria-label="Chiudi scheda" onClick={()=>setOpen(false)}><X size={18}/></button><span className="overline">{editable ? "MEMORIA DI ESEMPIO" : "ESPLORA LELLA"}</span><h2 id={`${id}-title`}>{title}</h2><p>{description}</p>{editable?<fieldset><legend>Informazioni da mantenere nella demo</legend>{items.map(item=><label key={item}><input type="checkbox" checked={selected.includes(item)} onChange={e=>setSelected(e.target.checked?[...selected,item]:selected.filter(x=>x!==item))}/>{item}</label>)}</fieldset>:items.length>0?<ul>{items.map(item=><li key={item}>{item}</li>)}</ul>:null}<small>{editable?"Le modifiche valgono solo in questa pagina. Nessun dato viene inviato o salvato sul server.":"Anteprima illustrativa. Nessuna prenotazione, acquisto o invio reale."}</small><div className="marketing-dialog-actions">{editable?<><button onClick={()=>{setSaved(selected);setOpen(false);}}>Salva preferenze demo</button><button className="secondary-action" onClick={()=>setSelected([])}>Deseleziona tutto</button></>:onExplore?<button onClick={()=>{setOpen(false);onExplore();}}>Apri la demo interattiva <ArrowUpRight size={14}/></button>:<button onClick={()=>setOpen(false)}>Ho capito</button>}</div></div></dialog></>;
}
