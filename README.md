# Lella — marketing website

Landing page italiana con Next.js 15, React 19, TypeScript, Tailwind CSS 4 e Supabase. Sorgenti recuperati da `lella-website.zip`; nessuna integrazione Lovable.

## Avvio locale

```sh
npm ci
cp .env.example .env.local  # solo se il file non esiste già
npm run dev -- --hostname 127.0.0.1
```

Apri http://127.0.0.1:3000. Usa un Node LTS compatibile con `package.json`.

```sh
npm run lint
npm run build
npm run start -- --hostname 127.0.0.1
# In un secondo terminale, con waitlist disattivata:
npm test
```

Non eseguire `next dev` e `next build` contemporaneamente: condividono `.next`.

## Interfaccia

- Mascotte 3D derivata dalla brand sheet fornita, superfici graphite e accenti viola e font Manrope/DM Sans serviti localmente.
- Tema persistente, inizializzato prima del rendering per evitare il flash del tema errato.
- Landing completa con hero, Personal/Business, mobile, memoria e controllo; demo interattiva in una sezione dedicata, animazioni di ingresso leggere e supporto a `prefers-reduced-motion`.
- Quattro scenari illustrativi: hotel, agenda, fornitori e proposta. Passaggi manuali, riproduzione/pausa, confronto e dettagli.
- La chat riconosce parole chiave locali: non usa un modello AI e non invia richieste o testi a servizi esterni. Prezzi, aziende e risultati sono esempi.
- Selezione Personal/Business trasferita dai CTA al modulo; FAQ e menu accessibili da tastiera.
- Nessuna testimonianza, statistica, prenotazione o risultato reale inventato.

## Stato attuale: non pubblicare

Supabase non è ancora configurato. La privacy non contiene ancora i dati del titolare. Il form è disabilitato, l’API rifiuta le iscrizioni e il sito ha `noindex` di default. Nessun deploy è stato eseguito.

## Attivazione waitlist, solo dopo verifica

1. Creare un progetto Supabase dedicato. Eseguire `supabase.sql`, quindi `tests/supabase-smoke.sql` su un ambiente di prova. Il secondo script usa una transazione con rollback. Verifica inserimenti, duplicati, limite invii e privilegi.
2. Configurare URL e service-role key **solo sul server**, senza prefisso `NEXT_PUBLIC_`. Non inserire credenziali nel repository. `.env.local` è ignorato da Git.
3. Impostare `SITE_ORIGIN` all’origine canonica esatta, senza slash finale. L’API confronta l’header Origin con questo valore.
4. Configurare `WAITLIST_IP_HEADER` con un header a IP singolo che il proxy del proprio hosting sovrascrive. Verificare che un client non possa contraffarlo né raggiungere l’origine aggirando il proxy. Non esiste un valore predefinito sicuro per tutti gli hosting.
5. Generare `WAITLIST_HASH_SECRET` con `openssl rand -hex 32`. Il server invia al database soltanto un HMAC dell’IP con rotazione giornaliera. La funzione limita a cinque tentativi per finestra di un’ora. Non sostituisce una protezione edge contro traffico distribuito.
6. Configurare una pulizia giornaliera di `waitlist_attempts` più vecchi di 24 ore (ad esempio Supabase Cron). Il codice ripulisce anche durante gli invii; senza job periodico i record possono restare oltre 24 ore quando non arrivano richieste. Specificare la conservazione effettiva nell’informativa.
7. Completare e sostituire la pagina `/privacy` con dati reali del titolare, contatto, base giuridica, conservazione, fornitori/trasferimenti, dati tecnici/antiabuso, diritti e revoca. Definire la procedura di cancellazione. La pagina attuale dichiara esplicitamente che l’apertura non è avvenuta: va aggiornata prima di cambiare i flag.
8. Impostare `PRIVACY_VERSION` e `PRIVACY_APPROVED=true` solo dopo questa verifica. In staging, attivare `WAITLIST_ENABLED=true` e testare un’iscrizione autorizzata dall’interfaccia fino al database, normalizzazione email, duplicati, Personal/Business, consenso, errori, timeout e limite invii. Eliminare i dati di prova.
9. Solo dopo tutti i controlli, approvare il lancio e impostare `SITE_LAUNCH_APPROVED=true`. Il flag modifica i robots, **non pubblica il sito**.

L’API restituisce successo solo per `ok` ricevuto dalla funzione database. I duplicati restituiscono la stessa risposta senza modificare i dati esistenti. Non invia email di conferma: nessun provider email è collegato. Le verifiche locali non dimostrano che il progetto Supabase remoto sia configurato correttamente.

## File principali

- `components/landing.tsx`: struttura, tema e selezione Personal/Business.
- `components/product-demo.tsx` e `components/demo-data.ts`: interfaccia interattiva e scenari locali.
- `components/waitlist.tsx` e `components/faqs.ts`: modulo e domande frequenti.
- `components/mascot.tsx`: avatar 3D ottimizzato dalla brand sheet.
- `app/globals.css`: interfaccia della demo e temi.
- `app/direction.css`: direzione visiva con sezioni lavanda, hero e chiusura scure.
- `components/marketing-art.tsx`: composizioni HTML illustrative per hero, contesto e memoria.
- `app/api/waitlist/route.ts`: validazione, origine, timeout e RPC Supabase.
- `supabase.sql`: schema, privilegi, funzione atomica di iscrizione/limitazione.
- `tests/waitlist.test.mjs`: test HTTP della modalità chiusa e dei payload non validi.

## Verifiche browser

Lo script `tests/browser-checks.js` è una funzione per Playwright CLI (non un test `@playwright/test`). Con il server locale acceso:

```sh
npx --yes --package @playwright/cli playwright-cli --session lella open http://127.0.0.1:3000
npx --yes --package @playwright/cli playwright-cli --session lella run-code --filename=tests/browser-checks.js
```

Restituisce le verifiche delle interazioni e le eventuali violazioni axe; salva schermate in `output/playwright/` (ignorato da Git). I controlli automatici di accessibilità non sostituiscono un audit manuale completo.

## Direzione visiva aggiornata

Il riferimento è ora il concept desktop scuro fornito dall’utente: superfici graphite, accenti viola luminosi, tipografia misurata e prodotto protagonista. La demo è realizzata in HTML interattivo e si adatta al mobile. Le miniature degli hotel provengono dal riferimento desktop fornito. Le revisioni precedenti sono archiviate in `design/archive/`.

La mascotte è stata ricreata dalla brand sheet con il tool integrato imagegen, con alpha trasparente verificato, poi ottimizzata in WebP per il sito. Asset: `public/images/lella-mascot.webp`; originale: `design/lella-mascot-source.png`; prompt completo: `design/mascot-prompt.txt`.

## Riferimento visivo approvato

La direzione segue il riferimento «Lella: Il tuo tempo, semplificato»: hero scuro con luce lavanda, contenuti luminosi, anteprime a livelli, memoria e chiusura scure. Il file `public/images/lella-aurora.webp` è un background generato con image_gen e ottimizzato a circa 52 KB. Il prompt è in `design/aurora-prompt.txt`. La demo rimane una sezione della landing. Le illustrazioni HTML sono concept, non integrazioni attive.

## Ultimo kit fornito

Il kit originale è in `design/imported/lella-ultima-codex/`. `app/reference.css` segue l’ultimo riferimento: bande scure alternate, card fotografiche, Apple Watch, FAQ a due colonne e form compatto. Il concept Watch non usa il microfono. La demo completa si espande con «Guarda la demo». Le differenze dalla sorgente raster sono documentate in `design/reference-fidelity.md`.

## Card interattive

Le anteprime hotel, voli, browser, email, calendario, documenti e funzionalità aprono schede native accessibili. Le card Personal/Business sono link a tutta superficie verso la demo corretta. La memoria contiene preferenze modificabili solo per la sessione della pagina; nessun dato viene inviato. `tests/card-checks.js` verifica le interazioni, il ritorno del focus, il click sulle fotografie e il dialogo su mobile.

`components/task-carousel.tsx` adds a keyboard-accessible, touch-scrollable Personal/Business gallery; `app/expanded-reference.css` defines the fullscreen desktop hero and larger section scale. `tests/carousel-checks.js` verifies viewport height, arrow navigation, task dialogs and demo handoff.

### Reusable UI components
The phone scroll primitive lives in `components/ui/phone-scroll-hero.tsx`; Lella screen content is in `components/phone-flight-preview.tsx`, styles in `app/phone-scroll.css`. Framer Motion supplies transform interpolation. `components.json`, the `@/*` alias and `lib/utils.ts` provide shadcn-compatible structure for future registry imports. Tailwind v4 and TypeScript were already configured.

## Local application — current behavior

Open `/app` for continuous chat, projects and panels. Anthropic handles reasoning and search/fetch; Browserbase is an escalation for interactive tasks. Login/OTP inputs stay below the read-only browser. Consequential browser actions require a page-bound approval card. Nothing has been published.

### Run

```sh
npm install
npm run build
npm run start -- --hostname 127.0.0.1
# In a second terminal, from this directory:
npm run worker
```

Keep both processes running for routines to execute with the page closed. The worker is not an installed system service. It processes one research/drafting task at a time and cannot buy, sign in, book or send messages. Interactive actions continue in foreground chat with approval.

- Keep Anthropic and Browserbase configuration in `.env.local`. API credit is required; exhausted credit has an explicit error.
- Settings → **Attività programmate**: create, pause, resume and delete routines.
- Scheduling uses restricted five-field cron: hourly, daily or weekly, with an explicit IANA timezone. A repeated DST hour executes once. Catch-up is capped at five minutes; a long outage does not replay old routines in a burst.
- Results are stored and delivered to the relevant thread. Exactly identical routine outputs are suppressed; this is not semantic relevance detection.
- Interrupted jobs are surfaced, never automatically replayed. Cancellation prevents late delivery.

### Hosted deployment

For real users on Vercel with Supabase Auth and Postgres storage, see `DEPLOY.md` (`LELLA_STORAGE=supabase`). The notes below describe the local preview.

### Persistence and isolation

History (500 messages per thread), private response notes (24 hours), generated files, routines and jobs are encrypted under `.local/secure`, scoped to the local HttpOnly owner cookie. History also has a browser-local offline copy. Parallel history saves merge by ID without overwriting existing messages. Files survive server restarts, capped at 200 per owner.

This cookie identity is **not authenticated account access**. The encryption key is local, not KMS-wrapped. Do not expose the server publicly. Supabase authentication, multi-user database storage and production abuse controls still need implementation/configuration. Projects and panels remain browser-local; no cross-device sync is claimed.

### Optional code execution

Docker must be running. Prepare the image explicitly:

```sh
docker pull python:3.12-alpine
```

Set `LELLA_SANDBOX_ENABLED=true` and restart. The `run_code` tool executes Python without networking or host mounts, as an unprivileged user, with a read-only root filesystem, 256 MB RAM, 32 processes, 60 seconds and 64 KB output limits. No credentials are injected into the container. Generated stdout can become a download through `create_artifact`. Docker availability is checked through execution; the tool fails closed if unavailable.

### Verification

```sh
npm run lint
npm test                 # local server required for HTTP checks
node tests/runtime-ui.mjs
```

See `IMPLEMENTATION.md` for the brief mapping and remaining production requirements. `ROUTING.md` covers browser routing and approvals.

### Browser locale e intervento manuale

Il browser usa Chrome locale per impostazione predefinita, senza Browserbase. Installa Google Chrome e avvia il server. Facoltativamente imposta `LELLA_BROWSER_PROVIDER=local` e `LELLA_CHROME_CHANNEL=chrome` in `.env.local`. Per tornare al servizio remoto imposta `LELLA_BROWSER_PROVIDER=browserbase` con le relative credenziali.

Quando appare **Azione richiesta**, usa il modulo sicuro oppure **Intervieni nel browser**. Lella resta ferma durante il controllo manuale; **Ho finito, continua** riprende la stessa attività. Credenziali e codici non vanno scritti in chat. Sul telefono questi controlli richiedono un collegamento HTTPS al server, non il proxy LAN HTTP.

Verifiche ripetibili senza prenotazioni reali o Browserbase:
- `node tests/local-browser-flow.mjs`: Chrome reale, sito e decisioni del modello controllati; login, OTP, handoff, ripresa e conferma.
- `node tests/checkout-controls-ui.mjs`: pagamento simulato, totale modificato e doppio invio.
- `node tests/browser-handoff-ui.mjs`: con il server avviato, controlli dell'interfaccia desktop/mobile e screenshot.
- `node tests/cie-local-check.mjs`: test opzionale con API Anthropic reale e portale pubblico; si ferma prima dell'accesso e della prenotazione.

### Link and document previews
Chat link/page/file results use `ResultPreviewStack`: a desktop pair overlaps, while mobile uses native horizontal scrolling. Public website metadata is fetched through the authenticated `/api/link-preview` route, with validated and pinned public IPv4 destinations, bounded HTML responses, redirect checks and a short per-owner metadata cache. Missing previews remain labelled site/file placeholders.

PDF first pages render lazily in the browser using the locally bundled PDF.js worker and the existing protected attachment endpoint. Private PDFs are not sent to a thumbnail service. Original download bytes and inline-open actions are preserved. Verification and synthetic screenshots: `docs/verification/preview-stacks-2026-11-20.md`.
