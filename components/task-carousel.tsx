"use client";
import {useRef,useState, type CSSProperties, type KeyboardEvent} from "react";
import {ArrowLeft,ArrowRight,Landmark,ShoppingBag,CalendarDays,Plane,FileText,Headphones,Utensils,Mail,BriefcaseBusiness,ChartNoAxesCombined,Users,Search} from "lucide-react";
import {SegmentControl} from "./segment-control";
import {InteractiveCard} from "./interactive-card";
import type {Audience} from "./demo-data";
const personal=[
 {title:"Burocrazia",text:"Lella, aiutami a cambiare residenza.",icon:Landmark,art:"residence",label:"Comune di Milano",detail:"Cambio di residenza"},
 {title:"Vendi quello che non usi",text:"Lella, metti in vendita queste scarpe.",icon:ShoppingBag,art:"shoes",label:"Una seconda vita",detail:"Prepara il tuo annuncio"},
 {title:"Prenotazioni",text:"Lella, prenotami un appuntamento.",icon:CalendarDays,art:"appointment",label:"Visita di controllo",detail:"Ven 16 Mag · 09:00"},
 {title:"Viaggi",text:"Lella, trovami un volo per Tokyo.",icon:Plane,art:"travel",label:"Milano → Tokyo",detail:"Confronta le opzioni"},
 {title:"Documenti",text:"Lella, spiegami questa comunicazione.",icon:FileText,art:"document",label:"Tutto più chiaro",detail:"Un riepilogo, per te"},
 {title:"Acquisti e confronti",text:"Lella, trova il miglior prodotto per me.",icon:Headphones,art:"shopping",label:"Le tue prossime cuffie",detail:"Prezzi e caratteristiche"},
 {title:"Ristoranti",text:"Lella, organizziamo una cena fuori.",icon:Utensils,art:"appointment",label:"Un tavolo per due",detail:"La scelta resta tua"},
 {title:"Email",text:"Lella, prepara una risposta per me.",icon:Mail,art:"document",label:"Una bozza pronta",detail:"Rivedi prima di inviare"},
];
const business=[
 {title:"Ricerca di mercato",text:"Lella, confronta il mercato per il mio progetto.",icon:Search,art:"document",label:"Analisi di mercato",detail:"Fonti e punti chiave"},
 {title:"Nuovi clienti",text:"Lella, trova aziende in linea con la mia attività.",icon:Users,art:"residence",label:"La prossima opportunità",detail:"Contatti da verificare"},
 {title:"Proposte",text:"Lella, prepara una proposta commerciale.",icon:BriefcaseBusiness,art:"document",label:"La tua proposta",detail:"Pronta da rivedere"},
 {title:"Report",text:"Lella, metti in ordine questi risultati.",icon:ChartNoAxesCombined,art:"document",label:"I numeri che contano",detail:"Un riepilogo leggibile"},
 {title:"Fornitori",text:"Lella, confronta tre preventivi.",icon:ShoppingBag,art:"shopping",label:"Tre opzioni a confronto",detail:"Costi, tempi e condizioni"},
 {title:"Appuntamenti",text:"Lella, prepara il prossimo incontro.",icon:CalendarDays,art:"appointment",label:"Riunione di progetto",detail:"Agenda e prossimi passi"},
];
function TaskPreview({art,title,audience}:{art:string;title:string;audience:Audience}) {
 if(art==='shoes')return <div className="task-preview product-preview"><img src="/images/master/shoes.webp" alt="Sneakers da mettere in vendita"/><span className="market-badge">V</span></div>;
 if(art==='shopping')return <div className="task-preview product-preview"><b className="product-price">{audience==='personal'?'€129':'3 offerte'}</b><img src="/images/master/headphones.webp" alt="Cuffie a confronto"/></div>;
 if(art==='travel')return <div className="task-preview ticket-preview"><strong>Milano → Tokyo</strong><div>€682 <span>€862</span></div><Plane className="ticket-plane"/><small>Confronta i voli</small></div>;
 if(art==='appointment')return <div className="task-preview appointment-preview"><strong>{audience==='personal'?'Prenotazione':'Riunione'}</strong><span className="calendar-tag">Da approvare</span><b>Ven 16 Mag<br/>09:00</b><CalendarDays/></div>;
 if(art==='residence')return <div className="task-preview residence-preview"><strong>{audience==='personal'?'Comune di Milano':'Nuove opportunità'}</strong><span>{audience==='personal'?'Cambio di residenza':'3 aziende selezionate'}</span><Landmark/><small>Pronto da rivedere</small></div>;
 return <div className="task-preview document-preview"><span className="paper-brand">lella.</span><strong>{title==='Report'?'Report mensile':title==='Proposte'?'Proposta commerciale':title==='Ricerca di mercato'?'Analisi di mercato':'La tua sintesi'}</strong><div className="paper-lines"><i/><i/><i/><i/><i/><i/></div><span className="paper-signature">Preparato per te</span></div>;
}
export function TaskCarousel({onExplore}:{onExplore:(audience:Audience)=>void}) {
 const [audience,setAudience]=useState<Audience>("personal");
 const [active,setActive]=useState(2);
 const [instant,setInstant]=useState(false);
 const gallery=useRef<HTMLDivElement>(null);
 const items=audience==='personal'?personal:business;
 function select(index:number,keyboard=false) {
  setInstant(keyboard);
  setActive((index+items.length)%items.length);
 }
 function onKeyDown(event:KeyboardEvent<HTMLDivElement>) {
  if(event.target instanceof Element && event.target.closest('dialog')) return;
  const target=event.key==='ArrowRight'?active+1:event.key==='ArrowLeft'?active-1:event.key==='Home'?0:event.key==='End'?items.length-1:null;
  if(target===null)return;
  event.preventDefault();select(target,true);
 }
 return <section className="task-band night-surface capability-fan" id="funzionalita">
  <div className="task-layout content-width">
   <div className="marketing-heading"><span className="overline">UNA SOLA ASSISTENTE. TANTE COSE DA FARE.</span><h2>Chiedi a Lella. <br/>Al resto pensa lei.</h2><p>Le dici cosa vuoi. Lella trova le informazioni, prepara i documenti, compila i moduli, confronta le opzioni e ti mostra i migliori risultati. Tu controlli e approvi quando serve.</p><small>Scenari illustrativi · Funzioni in sviluppo</small></div>
   <div ref={gallery} className="task-gallery" role="region" aria-roledescription="carosello" aria-label="Attività di Lella" onKeyDown={onKeyDown} data-instant={instant}>
    <SegmentControl className="task-audience" label="Categorie delle attività" value={audience} onChange={value=>{setAudience(value);setActive(2);setInstant(true);}}/>
    <div className="fan-stage">
     {items.map(({title,text,icon:Icon,art},index)=>{
      let offset=(index-active+items.length)%items.length;
      if(offset>items.length/2)offset-=items.length;
      const distance=Math.abs(offset);
      const current=offset===0;
      const content=<><Icon className="task-icon" size={28}/><h3>{title}</h3><p>{text}</p><TaskPreview art={art} title={title} audience={audience}/></>;
      return <div key={`${audience}-${title}`} className="fan-slot" data-active={current} data-depth={distance} aria-hidden={distance>3||undefined} inert={distance>3||undefined} style={{'--fan-offset':offset,'--fan-depth':distance,'--fan-scale':1-distance*.065,zIndex:10-distance,opacity:distance>3?0:1} as CSSProperties}>
       {current?<InteractiveCard as="article" className="task-card" title={title} description={text} items={["Descrivi ciò che vuoi ottenere", "Controlla le informazioni raccolte", "Approva prima di procedere"]} onExplore={()=>onExplore(audience)}>{content}</InteractiveCard>:<><article className="task-card" aria-hidden="true">{content}</article><button className="fan-select" aria-label={`Mostra ${title}`} onClick={event=>{select(index,event.detail===0);requestAnimationFrame(()=>gallery.current?.querySelector<HTMLButtonElement>('.fan-slot[data-active="true"] .card-hit-area')?.focus({preventScroll:true}));}}/></>}
      </div>;
     })}
    </div>
    <div className="fan-controls"><button className="fan-arrow" aria-label="Attività precedenti" onClick={event=>select(active-1,event.detail===0)}><ArrowLeft size={18}/></button><div className="fan-dots" role="group" aria-label="Scegli un’attività">{items.map((item,index)=><button key={item.title} aria-label={`Mostra attività ${index+1}: ${item.title}`} aria-pressed={index===active} onClick={event=>select(index,event.detail===0)}><span/></button>)}</div><button className="fan-arrow" aria-label="Altre attività" onClick={event=>select(active+1,event.detail===0)}><ArrowRight size={18}/></button></div>
    <p className="fan-status" aria-live="polite" aria-atomic="true">{items[active].title} <span>{active+1} / {items.length}</span></p>
   </div>
  </div>
 </section>;
}
