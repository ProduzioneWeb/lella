import {ArrowUpRight,Check,Plane} from "lucide-react";
import {Mascot} from "./mascot";

export function PhoneFlightPreview({onExplore}:{onExplore:()=>void}) {
 return <div className="phone-flight-preview">
  <div className="phone-status" aria-hidden="true"><span>9:41</span><span>•••</span></div>
  <div className="phone-brand"><Mascot decorative/><strong>lella.</strong><span>CONCEPT</span></div>
  <p className="phone-prompt">Trovami voli per Tokyo<br/>a ottobre, per 4 giorni.</p>
  <ul className="phone-progress">{["Sto cercando le migliori opzioni…","Confronto prezzi e recensioni…","Verifico disponibilità…","Ecco i risultati perfetti per te!"].map(text=><li key={text}><Check size={12}/>{text}</li>)}</ul>
  <div className="phone-flight-results">{["682 €","745 €"].map((price,index)=><button key={price} type="button" onClick={onExplore} aria-label={`Volo ${index+1}: Milano → Tokyo, ${price}. Apri la demo`}><Plane size={20}/><span><strong>Milano → Tokyo</strong><small>12 ott – 16 ott · Esempio</small></span><b>{price}</b><ArrowUpRight size={14}/></button>)}</div>
  <button type="button" className="phone-composer" onClick={onExplore}>Chiedi qualsiasi cosa a Lella… <ArrowUpRight size={16}/></button>
  <span className="phone-home-bar" aria-hidden="true"/>
 </div>;
}
