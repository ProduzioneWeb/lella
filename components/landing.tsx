"use client";
import { useEffect, useState } from "react";
import { useLandingMotion } from "./use-landing-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Sun,
  Moon,
  Check,
  Globe2,
  FileText,
  Search,
  ShieldCheck,
  Eye,
  Database,
  LockKeyhole,
  MessageCircle,
  Sparkles,
  PlayCircle,
} from "lucide-react";
import { DigitalClutter, MemoryPreview, featureItems } from "./marketing-art";
import Image from "next/image";
import { Mascot } from "./mascot";
import { InteractiveCard } from "./interactive-card";
import { PhoneScrollHero } from "./ui/phone-scroll-hero";
import { PhoneFlightPreview } from "./phone-flight-preview";
import { SunsetHero } from "./sunset-hero";
import { TaskCarousel } from "./task-carousel";
import { PassportDemo } from "./passport-demo";
import { WatchPreview } from "./watch-preview";
import { ProductDemo } from "./product-demo";
import { Waitlist } from "./waitlist";
import { SegmentControl } from "./segment-control";
import { faqs } from "./faqs";
import type { Audience } from "./demo-data";

export function Landing({ registrationsOpen }: { registrationsOpen: boolean }) {
  useLandingMotion();
  const [audience, setAudience] = useState<Audience>("personal");
  const [dark, setDark] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [faq, setFaq] = useState<number | null>(null);
  useEffect(() => {
    setDark(document.documentElement.dataset.theme !== "light");
    document.documentElement.dataset.reference = new URLSearchParams(window.location.search).get("reference") === "true" ? "true" : "false";
  }, []);
  function exploreDemo(value: Audience = "personal") {
    setAudience(value);
    setDemoOpen(true);
    requestAnimationFrame(() => {
      const target=document.getElementById("interactive-demo");
      target?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",block:"start"});
      target?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
    });
  }
  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("lella-theme-v2", next ? "dark" : "light");
    } catch {
      /* Usable without browser storage. */
    }
  }
  return (
    <div className="site-shell direction-shell master-shell">
      <a className="skip-link" href="#main">
        Vai al contenuto
      </a>
      <header className="site-header night-surface">
        <a className="wordmark" href="#top" aria-label="Lella, inizio pagina">
          <Mascot decorative />lella<span>.</span>
        </a>
        <nav className="main-navigation" aria-label="Navigazione principale"><a href="#funzionalita">Funzionalità</a><a href="#come-funziona">Come funziona</a><a href="#personal">Per te</a><a href="#business">Per il business</a><a href="#sicurezza">Sicurezza</a><a href="#domande" onClick={() => setFaq(4)}>Prezzi</a><a href="#domande">FAQ</a></nav>
        <div className="site-header-actions">
          <button
            className="icon-button theme-button"
            onClick={toggleTheme}
            aria-label={dark ? "Passa al tema chiaro" : "Passa al tema scuro"}
          >
            <Sun className="sun-icon" size={17} />
            <Moon className="moon-icon" size={17} />
          </button>
          <a className="login-preview" href="/app" title="Apri la piattaforma Lella">Accedi</a>
          <a className="header-cta" href="#waitlist">
            <span>Lista d’attesa</span>
            <ArrowUpRight size={15} />
          </a>
        </div>
      </header>
      <main id="main">
        <SunsetHero onExplore={exploreDemo}/>
        <section className="problem-section content-width"><div className="marketing-heading"><span className="overline">IL PROBLEMA</span><h2>La tua vita digitale<br />è un altro lavoro.</h2><p>Decine di tab aperte, email a cui rispondere, appuntamenti da organizzare. Le piccole cose si accumulano e ti rubano tempo ed energia.</p><a className="pill-link" href="#demo-section">Scopri come Lella cambia tutto <ArrowRight size={14}/></a></div><DigitalClutter onExplore={()=>exploreDemo()} /></section>
        <TaskCarousel onExplore={exploreDemo}/>
        <section className="four-steps content-width" id="come-funziona"><div className="marketing-heading"><h2>Come funziona.</h2><p>In quattro semplici passaggi.</p></div><div className="steps-grid">{[{Icon:MessageCircle,title:"1. Chiedi",text:"Scrivi, parla o carica un file o una foto."},{Icon:Sparkles,title:"2. Lella si occupa di tutto",text:"Trova le informazioni, prepara i documenti e compila i moduli."},{Icon:PlayCircle,title:"3. Tu approvi",text:"Controlli e confermi con un tap."},{Icon:Check,title:"4. Lella agisce",text:"Completa il compito e ti aggiorna sui prossimi passi."}].map(({Icon,title,text})=><div key={title}><span className="step-icon"><Icon size={28}/></span><h3>{title}</h3><p>{text}</p></div>)}</div></section>
        <section className="reference-demo night-surface" id="demo-section" aria-labelledby="demo-heading"><PhoneScrollHero labelledBy="demo-heading" overlap={12} titleComponent={<div className="marketing-heading"><span className="overline">GUARDA LELLA IN AZIONE</span><h2 id="demo-heading">Da una semplice richiesta<br />a risultati reali.</h2><p>Lella è progettata per navigare sul web, confrontare opzioni e completare attività, mostrandoti ogni passaggio e chiedendoti conferma quando serve.</p><button className="pill-link" aria-expanded={demoOpen} aria-controls="interactive-demo" onClick={()=>setDemoOpen(!demoOpen)}>{demoOpen ? "Chiudi la demo" : "Guarda la demo"} <ArrowRight size={14}/></button><small className="demo-concept-note">Anteprima illustrativa · In sviluppo</small></div>}><PhoneFlightPreview onExplore={()=>exploreDemo()}/></PhoneScrollHero><div id="interactive-demo" hidden={!demoOpen} className="interactive-demo-wrap"><SegmentControl className="audience-switch" label="Scegli il tuo spazio" value={audience} onChange={setAudience}/><div className="product-frame"><ProductDemo audience={audience} onAudience={setAudience}/></div></div></section>
        <PassportDemo />
        <section className="marketing-worlds content-width" id="per-chi">
          
          <div className="world-columns">
            <article id="personal"><div className="world-photo personal-photo"><Image className="world-portrait" src="/images/lella-personal-portrait.webp" alt="Una donna consulta il telefono a casa." fill sizes="(max-width: 680px) 400px, 320px" quality={90} /><Mascot decorative className="world-photo-mascot" /></div><div className="world-card-copy"><span className="overline">PER TE</span><h3>La tua vita,<br />più semplice.</h3><p>Viaggi da organizzare, acquisti da confrontare, impegni da incastrare. Una mano per le cose che riempiono la giornata.</p><ul><li>Prenota viaggi e hotel</li><li>Organizza appuntamenti</li><li>Confronta prodotti e prezzi</li><li>Compila moduli e pratiche</li><li>Trova ristoranti ed esperienze</li></ul><a href="#demo-section" onClick={e => {e.preventDefault();exploreDemo("personal");}}>Esplora Personal <ArrowUpRight size={16} /></a></div></article>
            <article id="business"><div className="world-photo business-photo"><Image className="world-portrait" src="/images/lella-business-portrait.webp" alt="Un professionista lavora al computer." fill sizes="(max-width: 680px) 400px, 320px" quality={90} /><Mascot decorative className="world-photo-mascot" /></div><div className="world-card-copy"><span className="overline">PER IL BUSINESS</span><h3>Un team di agenti AI.<br />Una sola conversazione.</h3><p>Ricerche, confronti e documenti. Agenti specializzati pensati per alleggerire le attività ripetitive e dare spazio al tuo lavoro.</p><ul><li>Ricerca di mercato e competitor</li><li>Lead generation e outreach</li><li>Gestione email e documenti</li><li>Analisi dati e report</li><li>Prenotazioni e organizzazione</li><li>Integrazione con i tuoi strumenti</li></ul><a href="#demo-section" onClick={e => {e.preventDefault();exploreDemo("business");}}>Esplora Business <ArrowUpRight size={16} /></a></div></article>
          </div>
        </section>
        <section className="watch-band night-surface" id="apple-watch"><div className="watch-layout content-width"><div className="marketing-heading"><span className="overline">ANCHE SU APPLE WATCH</span><h2>Non devi nemmeno<br /> prendere il telefono.</h2><p>Un messaggio vocale dal tuo polso.<br />Lella pensa al resto.</p><a className="pill-link" href="#watch-concept">Scopri Lella su Apple Watch <ArrowRight size={14}/></a><span className="watch-development">In sviluppo</span></div><div id="watch-concept"><WatchPreview /></div></div></section>
        <section className="feature-section content-width"><div className="marketing-heading"><span className="overline">COSA RENDE LELLA DIVERSA</span><h2>Non un altro chatbot.<br />Un’assistente che agisce.</h2><p>Una conversazione per collegare ricerche, attività e contesto. Con il tuo controllo, a ogni passo importante.</p><a className="text-link" href="#funzionalita">Scopri tutte le funzionalità →</a></div><div className="feature-grid">{featureItems.map(({icon:Icon,title,text})=><InteractiveCard as="article" key={title} title={title} description={text} items={["Funzionalità in sviluppo", "Esplora i passaggi nella demo locale"]} onExplore={()=>exploreDemo(title === "Agenti specializzati" ? "business" : "personal")}><Icon size={23} /><div><h3>{title}</h3><p>{text}</p></div></InteractiveCard>)}</div></section>
        <div className="memory-band night-surface"><section className="marketing-memory content-width" id="memoria"><div className="marketing-heading"><span className="overline">LA TUA MEMORIA</span><h2>Non dovrai più<br />ripeterti.</h2><p>Lella è pensata per ricordare le tue preferenze, i progetti e il tuo modo di lavorare. Potrai vedere, modificare e cancellare le informazioni salvate.</p><a className="pill-link" href="#memoria" onClick={e=>{e.preventDefault();document.querySelector<HTMLButtonElement>(".memory-conversation .card-hit-area")?.click();}}>Scopri come funziona →</a></div><MemoryPreview /></section></div>
        <section className="marketing-trust content-width" id="sicurezza"><div className="marketing-heading"><span className="overline">SICUREZZA</span><h2>La tua privacy,<br />al primo posto.</h2><p>Permessi chiari e controllo dei dati sono al centro del progetto.</p><a href="/privacy">Leggi lo stato della privacy <ArrowUpRight size={14} /></a></div><div className="security-grid">{[{Icon:LockKeyhole,title:"Accessi gestiti da te",text:"Il progetto prevede accessi diretti, senza password in chat."},{Icon:Eye,title:"Il tuo controllo",text:"La tua conferma per le azioni importanti."},{Icon:Database,title:"Memoria trasparente",text:"Informazioni da vedere, modificare e cancellare."},{Icon:ShieldCheck,title:"Spazi separati",text:"Contesti distinti per la vita e il lavoro."}].map(({Icon,title,text})=><InteractiveCard as="article" key={title} title={title} description={text} items={["Nessun servizio esterno è collegato alla demo.", "La waitlist è chiusa in attesa della verifica di database e privacy.", "Le funzioni descritte sono in sviluppo."]}><Icon size={27}/><h3>{title}</h3><p>{text}</p></InteractiveCard>)}</div></section>
        <section className="standalone-faq content-width"><div className="marketing-heading"><span className="overline">FAQ</span><h2>Domande<br />frequenti.</h2></div>            <div className="faq-list" id="domande">
              <h3>Prima di iniziare.</h3>
              {faqs.map(([question, answer], index) => (
                <div className="faq-item" data-open={faq === index} key={question}>
                  <h4>
                    <button
                      aria-expanded={faq === index}
                      aria-controls={`faq-answer-${index}`}
                      id={`faq-question-${index}`}
                      onClick={() => setFaq(faq === index ? null : index)}
                    >
                      {question}
                      <span className="faq-toggle" aria-hidden="true"><span/><span/></span>
                    </button>
                  </h4>
                  <div
                    id={`faq-answer-${index}`}
                    role="region"
                    aria-labelledby={`faq-question-${index}`}
                    hidden={faq !== index}
                  >
                    <p>{answer}</p>
                  </div>
                </div>
              ))}
            </div>
</section>
        <div className="closing-band night-surface reference-closing">        <section className="access-section content-width" id="waitlist">
          <div className="access-copy">
            <Mascot decorative className="closing-cloud" /><span className="overline">IL PROSSIMO PASSO</span>
            <h2>
              Il tuo tempo merita di meglio.
              <br />
              <span>Arriva Lella.</span>
            </h2>
            <p>
              Stiamo costruendo l’assistente per la tua vita e il tuo lavoro.{" "}
              {registrationsOpen
                ? "Lascia la tua email per ricevere un invito all’accesso anticipato."
                : "Le iscrizioni apriranno quando tutto sarà pronto."}
            </p>
            <div className="access-facts">
              <span>
                <Check size={14} /> Personal e Business
              </span>
              <span>
                <Check size={14} /> Iscrizione gratuita
              </span>
            </div>
          </div>
          <Waitlist
            compact
            open={registrationsOpen}
            audience={audience}
            onAudience={setAudience}
          />
        </section></div>
      </main>
      <footer className="site-footer content-width">
        <a className="wordmark" href="#top">
          lella<span>.</span>
        </a>
        <span>© {new Date().getFullYear()} Lella · Progetto in sviluppo</span>
        <a href="/privacy">
          Privacy <ArrowUpRight size={12} />
        </a>
        <a href="#top" className="footer-top-link">
          Torna su <ArrowRight size={13} />
        </a>
      </footer>
    </div>
  );
}
