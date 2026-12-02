"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  ArrowRight,
  Check,
  ChevronRight,
  Search,
  Globe2,
  CalendarDays,
  BriefcaseBusiness,
  FileText,
  MessageCircle,
  BrainCircuit,
  Play,
  Pause,
  RotateCcw,
  PanelLeft,
  MapPin,
  Coffee,
  ShieldCheck,
  X,
} from "lucide-react";
import { Mascot } from "./mascot";
import {
  scenarios,
  hotels,
  suppliers,
  week,
  type Audience,
  type ScenarioId,
  type Scenario,
} from "./demo-data";

type Pane = "chat" | "activities" | "memory";
type Detail = { kind: "compare" } | { kind: "item"; index: number } | null;
const tabs: { id: Pane; label: string }[] = [
  { id: "chat", label: "Chat" },
  { id: "activities", label: "Attività" },
  { id: "memory", label: "Memoria" },
];
const scenarioIcons = {
  rome: Globe2,
  week: CalendarDays,
  suppliers: BriefcaseBusiness,
  proposal: FileText,
};

function ResultCards({
  item,
  onDetail,
}: {
  item: Scenario;
  onDetail: (detail: Detail) => void;
}) {
  if (item.id === "rome")
    return (
      <div className="hotel-results">
        {hotels.map((hotel, index) => (
          <button
            className="hotel-result"
            key={hotel.name}
            onClick={() => onDetail({ kind: "item", index })}
            aria-label={`Dettagli ${hotel.name}`}
          >
            <span
              className={`hotel-photo hotel-photo-${index}`}
              aria-hidden="true"
            />
            <span className="hotel-content">
              <strong>{hotel.name}</strong>
              <span>
                <MapPin size={11} />
                {hotel.area}
              </span>
              <span>
                <Coffee size={11} />
                {hotel.feature}
              </span>
              <span className="hotel-bottom">
                <span>
                  <b>{hotel.price}</b>
                  <small> / notte · esempio</small>
                </span>
                <ArrowUpRight size={15} />
              </span>
            </span>
          </button>
        ))}
      </div>
    );
  if (item.id === "week")
    return (
      <div className="agenda-results">
        {week.map((entry, index) => (
          <button
            className="agenda-entry"
            key={entry.day}
            onClick={() => onDetail({ kind: "item", index })}
          >
            <span className={`agenda-mark ${entry.type}`}>
              {["LUN", "MER", "VEN"][index]}
            </span>
            <span>
              <small>{entry.time}</small>
              <strong>{entry.title}</strong>
              <span>{entry.detail}</span>
            </span>
            <ChevronRight size={14} />
          </button>
        ))}
      </div>
    );
  if (item.id === "suppliers")
    return (
      <div className="supplier-results">
        <div className="supplier-heading">
          <span>FORNITORE</span>
          <span>TEMPI</span>
          <span>BUDGET</span>
        </div>
        {suppliers.map((supplier, index) => (
          <button
            key={supplier.name}
            onClick={() => onDetail({ kind: "item", index })}
            aria-label={`Dettagli ${supplier.name}`}
          >
            <span>
              <strong>{supplier.name}</strong>
              <small>{supplier.service}</small>
            </span>
            <span>{supplier.time}</span>
            <span>
              {supplier.price}
              <ArrowUpRight size={12} />
            </span>
          </button>
        ))}
        <small>Aziende e importi inventati per questa demo.</small>
      </div>
    );
  return (
    <button
      className="proposal-result"
      onClick={() => onDetail({ kind: "compare" })}
    >
      <span className="document-symbol">
        <FileText size={25} />
      </span>
      <span>
        <strong>Proposta per il nuovo sito</strong>
        <span>Obiettivi · Fasi · Prossimi passi</span>
        <small>BOZZA DA RIVEDERE</small>
      </span>
      <ArrowUpRight size={18} />
    </button>
  );
}

function Details({
  detail,
  item,
  onClose,
  onChoose,
}: {
  detail: Detail;
  item: Scenario;
  onClose: () => void;
  onChoose: (value: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (detail && !dialog.current?.open) dialog.current?.showModal();
    else if (!detail) dialog.current?.close();
  }, [detail]);
  const index = detail?.kind === "item" ? detail.index : null;
  return (
    <dialog
      ref={dialog}
      className="detail-dialog"
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      aria-labelledby="detail-title"
    >
      <div className="dialog-content">
        <div className="dialog-top">
          <span>DEMO INTERATTIVA · DATI DI ESEMPIO</span>
          <button
            className="icon-button"
            aria-label="Chiudi dettagli"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        </div>
        <h2 id="detail-title">
          {item.id === "rome"
            ? index !== null
              ? hotels[index].name
              : "Le opzioni, a confronto."
            : item.id === "week"
              ? "Una settimana da rivedere."
              : item.id === "suppliers"
                ? "Tre proposte a confronto."
                : "Proposta per il nuovo sito"}
        </h2>
        {item.id === "rome" &&
          (index !== null ? (
            <>
              <div
                className={`detail-photo hotel-photo hotel-photo-${index}`}
                aria-hidden="true"
              />
              <p>{hotels[index].note}</p>
              <dl className="detail-facts">
                <div>
                  <dt>Zona</dt>
                  <dd>{hotels[index].area}</dd>
                </div>
                <div>
                  <dt>Prezzo di esempio</dt>
                  <dd>{hotels[index].price} / notte</dd>
                </div>
                <div>
                  <dt>Dettaglio</dt>
                  <dd>{hotels[index].feature}</dd>
                </div>
              </dl>
            </>
          ) : (
            <div className="comparison-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Hotel</th>
                    <th>Zona</th>
                    <th>Esempio / notte</th>
                  </tr>
                </thead>
                <tbody>
                  {hotels.map((h) => (
                    <tr key={h.name}>
                      <th>{h.name}</th>
                      <td>{h.area}</td>
                      <td>{h.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        {item.id === "week" && (
          <div className="dialog-agenda">
            {week.map((entry) => (
              <div key={entry.day}>
                <span>
                  {entry.day} · {entry.time}
                </span>
                <strong>{entry.title}</strong>
                <p>{entry.detail}</p>
              </div>
            ))}
          </div>
        )}
        {item.id === "suppliers" && (
          <div className="comparison-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fornitore</th>
                  <th>Servizi</th>
                  <th>Tempi</th>
                  <th>Budget</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.name}>
                    <th>{s.name}</th>
                    <td>{s.service}</td>
                    <td>{s.time}</td>
                    <td>{s.price}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {item.id === "proposal" && (
          <div className="proposal-document">
            <span>PROPOSTA DI PROGETTO / BOZZA</span>
            <h3>Un sito più chiaro, per chi ti cerca.</h3>
            <h4>Obiettivi</h4>
            <p>
              Presentare i servizi dello studio e rendere semplice richiedere un
              primo contatto.
            </p>
            <h4>Fasi del progetto</h4>
            <ol>
              <li>Raccolta dei contenuti e definizione della struttura.</li>
              <li>Proposta grafica e revisione condivisa.</li>
              <li>Sviluppo, verifica e preparazione al lancio.</li>
            </ol>
            <h4>Prossimo passo</h4>
            <p>Confermare ambito, budget e calendario prima di procedere.</p>
          </div>
        )}
        <div className="dialog-notice">
          <ShieldCheck size={16} />
          <p>
            Questi sono esempi illustrativi. La demo non verifica disponibilità,
            non prenota, non salva eventi e non invia documenti.
          </p>
        </div>
        <button
          className="button primary-button dialog-confirm"
          onClick={() => {
            onChoose(
              item.id === "rome" && index !== null
                ? hotels[index].name
                : item.id === "proposal"
                  ? "Bozza rivista"
                  : "Confronto completato",
            );
            onClose();
          }}
        >
          Conferma scelta nella demo <Check size={15} />
        </button>
      </div>
    </dialog>
  );
}

export function ProductDemo({
  audience,
  onAudience,
}: {
  audience: Audience;
  onAudience: (value: Audience) => void;
}) {
  const [choices, setChoices] = useState<Record<Audience, ScenarioId>>({
    personal: "rome",
    business: "suppliers",
  });
  const item = scenarios.find((s) => s.id === choices[audience])!;
  const [pane, setPane] = useState<Pane>("chat");
  const [step, setStep] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [detail, setDetail] = useState<Detail>(null);
  const [chosen, setChosen] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [sidebar, setSidebar] = useState(false);
  const [memory, setMemory] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const sidebarButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setStep(2);
    setPlaying(false);
    setChosen("");
    setNotice("");
    setDetail(null);
    setPane("chat");
    setMemory(true);
  }, [item.id]);
  useEffect(() => {
    setQuery("");
  }, [audience]);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step === 2) setPlaying(false);
      else setStep((previous) => previous + 1);
    }, 1200);
    return () => clearTimeout(timer);
  }, [playing, step]);
  useEffect(() => {
    if (!sidebar) return;
    const panel = document.getElementById("demo-sidebar");
    const frame = requestAnimationFrame(() =>
      panel?.querySelector<HTMLInputElement>("input")?.focus(),
    );
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebar(false);
        requestAnimationFrame(() => sidebarButton.current?.focus());
      }
      if (event.key === "Tab" && panel) {
        const elements = Array.from(
          panel.querySelectorAll<HTMLElement>(
            "button:not([disabled]), input, a[href]",
          ),
        ).filter((element) => element.getClientRects().length);
        const first = elements[0];
        const last = elements[elements.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    const desktop = window.matchMedia("(min-width: 681px)");
    const onResize = () => {
      if (desktop.matches) setSidebar(false);
    };
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [sidebar]);

  function chooseScenario(id: ScenarioId) {
    setChoices((previous) => ({ ...previous, [audience]: id }));
    setPane("chat");
    setSidebar(false);
  }
  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step === 2) setStep(0);
    setPlaying(true);
    setChosen("");
    setNotice("");
    setPane("chat");
  }
  function send(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim().toLowerCase();
    if (!text) return;
    const match: ScenarioId | null = /hotel|roma|weekend|viaggio/.test(text)
      ? "rome"
      : /settimana|agenda|impegni/.test(text)
        ? "week"
        : /fornitor|preventiv|confront/.test(text)
          ? "suppliers"
          : /proposta|bozza|document/.test(text)
            ? "proposal"
            : null;
    if (match) {
      const selected = scenarios.find((s) => s.id === match)!;
      setChoices((previous) => ({ ...previous, [selected.audience]: match }));
      onAudience(selected.audience);
      setPane("chat");
      setDraft("");
      setNotice("");
      setStep(2);
      setPlaying(false);
      setChosen("");
    } else
      setNotice(
        "Questa demo mostra quattro esempi: hotel a Roma, settimana, fornitori e proposta. Scegline uno nelle attività oppure scrivilo qui. Il messaggio resta nel tuo browser.",
      );
  }
  function changePane(next: Pane) {
    setPane(next);
    setSidebar(false);
  }
  function tabKey(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? 2
          : (index + (event.key === "ArrowRight" ? 1 : -1) + 3) % 3;
    setPane(tabs[next].id);
    document.getElementById(`demo-tab-${tabs[next].id}`)?.focus();
  }
  const visible = scenarios.filter(
    (s) =>
      s.audience === audience &&
      `${s.title} ${s.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <section
      className="product-demo"
      id="demo"
      aria-label="Prova interattiva di Lella"
    >
      {sidebar && (
        <button
          className="sidebar-scrim"
          aria-label="Chiudi pannello attività"
          onClick={() => setSidebar(false)}
        />
      )}
      <aside
        id="demo-sidebar"
        className={`demo-sidebar ${sidebar ? "is-open" : ""}`}
      >
        <div className="sidebar-identity">
          <span className="space-avatar">
            {audience === "personal" ? "P" : "B"}
          </span>
          <div>
            <strong>Il tuo spazio</strong>
            <span>{audience === "personal" ? "Personale" : "Business"}</span>
          </div>
          <button
            className="sidebar-close icon-button"
            aria-label="Chiudi attività"
            onClick={() => {
              setSidebar(false);
              requestAnimationFrame(() => sidebarButton.current?.focus());
            }}
          >
            <X size={17} />
          </button>
        </div>
        <div className="sidebar-search" role="search">
          <Search size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cerca nelle attività"
            aria-label="Cerca nelle attività demo"
          />
        </div>
        <div className="sidebar-section-title">
          <span>Le tue attività</span>
          <span>{visible.length}</span>
        </div>
        <div className="task-list">
          {visible.map((s) => {
            const Icon = scenarioIcons[s.id];
            return (
              <button
                key={s.id}
                className={item.id === s.id ? "selected" : ""}
                aria-pressed={item.id === s.id}
                onClick={() => chooseScenario(s.id)}
              >
                <span className="task-icon">
                  <Icon size={17} />
                </span>
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.description}</small>
                </span>
                <ChevronRight size={12} />
              </button>
            );
          })}
          {!visible.length && (
            <p className="search-empty">
              Nessuna attività trovata.
              <button onClick={() => setQuery("")}>Mostra tutte</button>
            </p>
          )}
        </div>
        <div className="sidebar-context">
          <div className="sidebar-section-title">
            <span>
              {audience === "personal" ? "Il tuo quotidiano" : "Il tuo lavoro"}
            </span>
          </div>
          <div className="context-line">
            <CalendarDays size={16} />
            <div>
              <strong>
                {audience === "personal"
                  ? "Un po’ di spazio in più"
                  : "Un progetto alla volta"}
              </strong>
              <p>
                {audience === "personal"
                  ? "Viaggi, impegni, cose da organizzare."
                  : "Ricerche, confronti, documenti."}
              </p>
            </div>
          </div>
          <div className="context-line">
            <BrainCircuit size={16} />
            <div>
              <strong>Il contesto resta qui</strong>
              <p>Una conversazione, dall’inizio alla scelta.</p>
            </div>
          </div>
        </div>
        <div className="sidebar-switch">
          <span>Due spazi. La stessa Lella.</span>
          <button
            onClick={() => {
              onAudience(audience === "personal" ? "business" : "personal");
              setSidebar(false);
              setQuery("");
            }}
          >
            Scopri Lella {audience === "personal" ? "Business" : "Personal"}
            <ArrowRight size={14} />
          </button>
        </div>
        <div className="sidebar-foot">
          <span className="demo-dot" />
          <span>Ambiente dimostrativo</span>
          <ShieldCheck size={13} />
        </div>
      </aside>
      <div className="demo-workspace" inert={sidebar || undefined}>
        <div className="workspace-toolbar">
          <button
            ref={sidebarButton}
            className="icon-button sidebar-toggle"
            onClick={() => setSidebar(!sidebar)}
            aria-expanded={sidebar}
            aria-controls="demo-sidebar"
            aria-label={
              sidebar ? "Chiudi elenco attività" : "Apri elenco attività"
            }
          >
            <PanelLeft size={19} />
          </button>
          <span className="workspace-location">
            {audience === "personal" ? "Spazio personale" : "Spazio Business"}
            <ChevronRight size={12} />
            <span>{item.title}</span>
          </span>
          <div
            className="workspace-tabs"
            role="tablist"
            aria-label="Viste di Lella"
          >
            {tabs.map((tab, index) => (
              <button
                role="tab"
                id={`demo-tab-${tab.id}`}
                aria-selected={pane === tab.id}
                aria-controls="demo-panel"
                tabIndex={pane === tab.id ? 0 : -1}
                key={tab.id}
                onClick={() => changePane(tab.id)}
                onKeyDown={(event) => tabKey(event, index)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="workspace-demo-label">
            <span /> DEMO
          </span>
        </div>
        <div
          className="workspace-body"
          id="demo-panel"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={`demo-tab-${pane}`}
        >
          {pane === "chat" && (
            <div className="conversation" key={item.id}>
              <div className="chat-date">
                {audience === "personal" ? "LELLA PERSONAL" : "LELLA BUSINESS"}
                <span />
                UN ESEMPIO DA ESPLORARE
              </div>
              <div className="chat-user">
                <div>{item.prompt}</div>
                <span className="user-avatar">Tu</span>
              </div>
              <div className="chat-assistant">
                <Mascot decorative />
                <div className="assistant-content">
                  <p className="assistant-bubble">{item.answer}</p>
                  <div className="browser-and-progress">
                    <div className="browser-preview">
                      <div className="browser-toolbar">
                        <Globe2 size={13} />
                        <strong>
                          {item.id === "week"
                            ? "Pianificazione"
                            : item.id === "proposal"
                              ? "Documento di lavoro"
                              : "Browser di Lella"}
                        </strong>
                        <span>SIMULAZIONE</span>
                      </div>
                      <div className="browser-search">
                        <Search size={12} />
                        {item.query}
                      </div>
                      <div className="browser-content">
                        {item.id === "rome" ? (
                          <>
                            <div className="browser-hotel-strip">
                              {hotels.map((h) => (
                                <div key={h.name}>
                                  <span
                                    className={`hotel-photo hotel-photo-${h.photo}`}
                                  />
                                  <span>{h.name}</span>
                                </div>
                              ))}
                            </div>
                            <span className="browser-footnote">
                              Posizione, servizi, budget. Tutto a confronto.
                            </span>
                          </>
                        ) : item.id === "week" ? (
                          <div className="mini-agenda">
                            {["L", "M", "M", "G", "V"].map((day, i) => (
                              <div key={i}>
                                <span>{day}</span>
                                <i />
                                <i className={i % 2 ? "muted" : ""} />
                              </div>
                            ))}
                          </div>
                        ) : item.id === "suppliers" ? (
                          <div className="mini-suppliers">
                            {suppliers.map((s) => (
                              <div key={s.name}>
                                <span>{s.name}</span>
                                <span>{s.service}</span>
                                <Check size={11} />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="mini-document">
                            <span>PROPOSTA DI PROGETTO</span>
                            <strong>Il nuovo sito dello studio.</strong>
                            <p>Obiettivi, fasi e prossimi passi.</p>
                          </div>
                        )}
                      </div>
                    </div>
                    <ol
                      className="execution-steps"
                      aria-label="Passaggi della demo"
                    >
                      {item.steps.map((label, index) => (
                        <li key={label}>
                          <button
                            aria-label={label}
                            aria-pressed={step === index}
                            onClick={() => {
                              setStep(index);
                              setPlaying(false);
                            }}
                          >
                            <span className={index <= step ? "complete" : ""}>
                              {index < step || step === 2 ? (
                                <Check size={11} />
                              ) : index === step ? (
                                <span className="step-active" />
                              ) : null}
                            </span>
                            {label}
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>
              {step === 2 ? (
                <div className="chat-assistant result-message">
                  <Mascot decorative />
                  <div className="assistant-content">
                    <p className="result-intro">{item.result}</p>
                    <ResultCards item={item} onDetail={setDetail} />
                    <div className="result-actions">
                      <button
                        className="small-primary"
                        onClick={() => setDetail({ kind: "compare" })}
                      >
                        {item.suggestion}
                        <ArrowUpRight size={13} />
                      </button>
                      <button
                        onClick={() => {
                          setDraft(item.prompt);
                          input.current?.focus();
                        }}
                      >
                        Modifica richiesta
                      </button>
                      <button
                        className="replay-button"
                        onClick={play}
                        aria-label="Rivedi i passaggi della demo"
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
                    <p className="result-disclaimer">
                      {item.id === "rome"
                        ? "Prezzi e informazioni illustrativi, non verificati in tempo reale."
                        : "Dati dimostrativi. Nessuna attività viene eseguita online."}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="step-feedback" aria-live="polite">
                  <span className="demo-dot" />
                  {item.steps[step]}
                  <span>Passaggio illustrativo {step + 1} di 3</span>
                </div>
              )}
              {chosen && (
                <div className="choice-confirmation" role="status">
                  <Check size={15} />
                  <div>
                    <strong>{chosen}</strong>
                    <p>
                      Scelta confermata nella demo. Nessuna azione reale è stata
                      eseguita.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
          {pane === "activities" && (
            <div className="workspace-page">
              <span className="overline">TUTTO NELLO STESSO POSTO</span>
              <h2>Le tue attività.</h2>
              <p>In questa demo puoi esplorare due esempi per ogni spazio.</p>
              <div className="activity-table">
                {scenarios
                  .filter((s) => s.audience === audience)
                  .map((s) => (
                    <button key={s.id} onClick={() => chooseScenario(s.id)}>
                      <span className="activity-state">
                        <Check size={13} />
                      </span>
                      <span>
                        <strong>{s.title}</strong>
                        <small>{s.description}</small>
                      </span>
                      <span>Esempio</span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
              </div>
              <div className="workspace-note">
                <ShieldCheck size={18} />
                <p>
                  Il prodotto è in sviluppo. Queste attività non rappresentano
                  operazioni già eseguite.
                </p>
              </div>
            </div>
          )}
          {pane === "memory" && (
            <div className="workspace-page">
              <span className="overline">IL CONTESTO, CON IL TUO PERMESSO</span>
              <h2>Non ripartire da zero.</h2>
              <p>
                Un esempio di come potrai controllare ciò che Lella ricorda.
              </p>
              {memory ? (
                <div className="memory-list">
                  <div>
                    <span>Spazio</span>
                    <strong>
                      {audience === "personal" ? "Personale" : "Business"}
                    </strong>
                  </div>
                  <div>
                    <span>Lingua preferita</span>
                    <strong>Italiano</strong>
                  </div>
                  <div>
                    <span>Attività attuale</span>
                    <strong>{item.title}</strong>
                  </div>
                  <button onClick={() => setMemory(false)}>
                    Cancella i dati di esempio <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="memory-empty" role="status">
                  <BrainCircuit size={24} />
                  <strong>Memoria vuota.</strong>
                  <p>I dati di esempio sono stati rimossi da questa vista.</p>
                  <button onClick={() => setMemory(true)}>
                    Ripristina l’esempio <RotateCcw size={13} />
                  </button>
                </div>
              )}
              <div className="workspace-note">
                <ShieldCheck size={18} />
                <p>
                  Nessun dato personale viene salvato dalla demo. Gli spazi
                  Personal e Business sono pensati per avere memorie separate.
                </p>
              </div>
            </div>
          )}
        </div>
        <div className="workspace-compose">
          <div className="compose-status">
            <span>
              <span className="status-dot" />
              {playing
                ? "Riproduzione della demo"
                : pane === "chat"
                  ? "Puoi provare un’altra richiesta"
                  : "Le tue informazioni, sotto controllo"}
            </span>
            <button onClick={play}>
              {playing ? <Pause size={12} /> : <Play size={12} />}{" "}
              {playing ? "Pausa" : "Riproduci i passaggi"}
            </button>
          </div>
          <form className="composer" onSubmit={send}>
            <MessageCircle size={17} />
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={500}
              placeholder={
                audience === "personal"
                  ? "Prova: «Organizza la settimana»"
                  : "Prova: «Prepara una proposta»"
              }
              aria-label="Scrivi una richiesta nella demo"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Invia richiesta alla demo"
            >
              <ArrowUp size={19} />
            </button>
          </form>
          <p className="composer-notice" role={notice ? "status" : undefined}>
            {notice ||
              "Demo locale · Nessuna ricerca, prenotazione o invio reale."}
          </p>
        </div>
      </div>
      <Details
        detail={detail}
        item={item}
        onClose={() => setDetail(null)}
        onChoose={setChosen}
      />
    </section>
  );
}
