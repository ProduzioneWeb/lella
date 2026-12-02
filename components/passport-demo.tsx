"use client";

import { useState } from "react";
import { Check, CheckCircle2, Globe2, LockKeyhole, ArrowRight, RotateCcw, MessageCircle, ShieldCheck } from "lucide-react";
import { Mascot } from "./mascot";

const offices = ["Milano", "Roma", "Torino"];
const dates = ["14 maggio", "16 maggio", "20 maggio"];

export function PassportDemo() {
  const [office, setOffice] = useState("Milano");
  const [date, setDate] = useState("14 maggio");
  const [time, setTime] = useState("09:30");
  const [confirmed, setConfirmed] = useState(false);
  function reset() { setConfirmed(false); }
  return (
    <section className="passport-section content-width" id="passaporto" aria-labelledby="passport-heading">
      <header className="passport-heading">
        <div><span className="passport-eyebrow">UN ESEMPIO CONCRETO</span><h2 id="passport-heading">Guarda Lella in azione.</h2><p>Dal rinnovo del passaporto a un appuntamento da confermare. Una richiesta, tutti i passaggi davanti a te.</p></div>
        <a href="#passport-office" className="passport-demo-link" onClick={() => { reset(); }}>Prova la demo <ArrowRight size={16}/></a>
      </header>
      <div className="passport-stage">
        <aside className="passport-chat" aria-label="Conversazione di esempio sul passaporto">
          <div className="passport-request"><span className="passport-user"><MessageCircle size={19}/></span><div><strong>Tu</strong><p>Voglio rinnovare il passaporto.<br/>Pensaci tu.</p></div></div>
          <div className="passport-answer"><Mascot decorative/><p>Ti aiuto a organizzare i documenti e a confrontare gli appuntamenti. Prima di procedere, decidi tu.</p></div>
          <ul className="passport-checklist"><li><Check/> Richiesta raccolta</li><li><Check/> Documenti da verificare</li><li><Check/> Appuntamenti di esempio</li></ul>
          <div className="passport-chat-update" role="status">{confirmed ? "Ho preparato il riepilogo della tua scelta. Questa è una simulazione: nessun appuntamento è stato prenotato." : "Scegli una sede, una data e un orario per provare il prossimo passaggio."}</div>
          <div className="passport-composer"><span>Scrivi a Lella…</span><span aria-hidden="true"><MessageCircle size={18}/></span></div>
        </aside>
        <div className="passport-browser">
          <div className="passport-browser-bar"><span/><span/><span/><div><LockKeyhole size={11}/> Anteprima illustrativa · Nessun sito collegato</div></div>
          <div className="passport-browser-body">
            <div className="passport-form-heading"><ShieldCheck size={27}/><div><strong>Passaporto</strong><span>Prenotazione · Demo Lella</span></div></div>
            <form className="passport-form" onSubmit={e=>{e.preventDefault();setConfirmed(true);}}>
              <div className="passport-form-step"><span className="passport-step-number">1</span><label htmlFor="passport-office">Seleziona la questura<select id="passport-office" value={office} onChange={e=>{setOffice(e.target.value);reset();}}>{offices.map(v=><option key={v}>{v}</option>)}</select></label></div>
              <div className="passport-form-step"><span className="passport-step-number">2</span><div><label htmlFor="passport-date">Scegli data e orario</label><div className="passport-date-row"><select id="passport-date" value={date} onChange={e=>{setDate(e.target.value);reset();}}>{dates.map(v=><option key={v} value={v}>{v} · esempio</option>)}</select><select aria-label="Orario dell’appuntamento di esempio" value={time} onChange={e=>{setTime(e.target.value);reset();}}>{["09:30","11:00","14:30"].map(v=><option key={v}>{v}</option>)}</select></div></div></div>
              <div className="passport-form-step"><span className="passport-step-number">3</span><div><span>Controlla e conferma</span><button type="submit" className="passport-confirm">{confirmed ? "Scelta confermata nella demo" : "Conferma nella demo"}<Check size={15}/></button></div></div>
            </form>
          </div>
        </div>
        <div className="passport-art" aria-hidden="true"><div className="passport-book"><span>REPUBBLICA ITALIANA</span><Globe2/><strong>PASSAPORTO</strong><small>FACSIMILE</small></div><Mascot decorative className="passport-mascot"/></div>
        <div className={`passport-confirmation ${confirmed ? "is-confirmed" : ""}`} aria-live="polite"><span className="passport-confirmation-icon"><CheckCircle2 size={34}/></span><div><strong>{confirmed ? "Appuntamento simulato" : "Il tuo appuntamento, in anteprima"}</strong><p>{date} · ore {time}<br/>Questura di {office}</p><small>{confirmed ? "Nessuna prenotazione reale effettuata" : "In attesa della tua conferma"}</small>{confirmed && <button onClick={reset}><RotateCcw size={12}/> Modifica la scelta</button>}</div></div>
      </div>
      <p className="passport-disclaimer">Demo illustrativa. Date e disponibilità sono esempi; Lella non è collegata alla Polizia di Stato e non effettua prenotazioni.</p>
    </section>
  );
}
