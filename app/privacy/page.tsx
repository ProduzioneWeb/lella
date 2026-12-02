import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy — Lella",
  robots: { index: false, follow: false },
};
export default function Privacy() {
  return (
    <main className="privacy-page">
      <Link href="/">← Torna a Lella</Link>
      <span className="section-kicker mt-12">PROGETTO IN SVILUPPO</span>
      <h1>Privacy, con chiarezza.</h1>
      <div className="privacy-status">
        <strong>Informativa in preparazione. Iscrizioni disattivate.</strong>
        <p>
          La lista d’attesa non è ancora aperta e il modulo non raccoglie dati.
          Questa pagina descrive il flusso previsto; non sostituisce
          l’informativa che sarà disponibile prima dell’apertura.
        </p>
      </div>
      <h2>I dati previsti per la lista d’attesa</h2>
      <p>
        Indirizzo email, preferenza per uso personale o professionale ed
        eventuale descrizione dell’attività che vorresti delegare.
        All’iscrizione saranno registrate la data del consenso e la versione
        dell’informativa.
      </p>
      <h2>Perché saranno utilizzati</h2>
      <p>
        Per gestire gli inviti all’accesso anticipato e le comunicazioni
        relative alla lista d’attesa di Lella. Nessuna iscrizione automatica a
        newsletter promozionali.
      </p>
      <h2>Come funziona questo sito oggi</h2>
      <p>
        La demo è illustrativa: non naviga sul web, non prenota e non invia
        messaggi. La preferenza per il tema chiaro o scuro viene conservata solo
        nel tuo browser. Non sono integrati strumenti di analytics o cookie
        pubblicitari; i caratteri sono serviti insieme al sito.
      </p>
      <h2>Prima dell’apertura</h2>
      <p>
        Il titolare dovrà completare e verificare l’informativa, includendo:
      </p>
      <ul>
        <li>Identità, indirizzo e contatti del titolare del trattamento.</li>
        <li>
          Base giuridica, tempi di conservazione e modalità di revoca del
          consenso.
        </li>
        <li>
          Fornitori, responsabili, luogo di trattamento ed eventuali
          trasferimenti.
        </li>
        <li>
          Diritti degli interessati, modalità di esercizio e autorità di
          controllo.
        </li>
        <li>
          Misure antiabuso, dati tecnici trattati dal servizio di hosting e
          relativa conservazione.
        </li>
      </ul>
      <p>
        Il flusso predisposto utilizza Supabase e un identificativo tecnico
        derivato dall’indirizzo IP per limitare gli invii ripetuti. Il database
        non riceve l’indirizzo IP in chiaro. Configurazione, pulizia degli
        identificativi e tempi effettivi di conservazione devono essere
        verificati prima del lancio.
      </p>
      <p className="mt-10">
        <Link href="/#waitlist">Torna alla lista d’attesa →</Link>
      </p>
    </main>
  );
}
