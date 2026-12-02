# Lella — ricostruzione dell'ULTIMA landing page

Usa **soltanto** `reference/ULTIMA-LANDING.png` come riferimento visivo primario. Non utilizzare mockup precedenti.

## Obiettivo
Implementa con Next.js, TypeScript, Tailwind e componenti React una landing page italiana premium, responsive e accessibile. Non inserire lo screenshot intero come immagine di sfondo: ricostruisci struttura, tipografia, layout, testi, pulsanti, card, demo e animazioni come elementi reali. Le immagini in `sections/` sono ritagli del mockup per un confronto visivo e NON asset separati originali.

## Struttura nell'ordine esatto
1. Header e hero scuro, mascotte, demo chat/browser, CTA accesso anticipato.
2. Il problema: «La tua vita digitale è un altro lavoro» e finestre fluttuanti.
3. Dimostrazione browser e chat: «Da una semplice richiesta a risultati reali».
4. Due card fotografiche «Per te» e «Per il business».
5. «Non un altro chatbot. Un’assistente che agisce» e quattro feature card.
6. Memoria: UI chat + pannello preferenze.
7. Sicurezza e FAQ.
8. CTA finale scura con mascotte e form waitlist.
9. Integra **la nuova sezione Apple Watch** tra Personal/Business e differenziatori: «Non devi nemmeno prendere il telefono. Un messaggio vocale dal tuo polso. Lella pensa al resto.» Usa `WatchCard` e segnala «In sviluppo». Il riferimento fotografico non include un livello Apple Watch isolabile: ricrealo come UI.

## Componenti riutilizzabili
`components/LellaComponents.tsx`: Button, Badge, Card, Mascot, VoiceWave, WatchCard, FAQ, Waitlist. CSS in `components/lella.css`. Usali come base, migliorali per fedeltà. Le foto e i pannelli sovrapposti nello screenshot NON sono file sorgente separabili: ricrea gli elementi con CSS/HTML o crea nuove risorse originali. Non sostenere che i ritagli siano layer modificabili.

## Interazioni
CTA scrolla alla waitlist. FAQ espandibile. Demo chat e browser sono anteprime, non simulare attività vere senza backend. Waitlist richiede email, consenso privacy separato e API persistente; nessun messaggio di successo fittizio. Animazioni leggere e prefers-reduced-motion. Aggiungi light/dark mode se non altera il riferimento visivo di base. No loghi di terzi non autorizzati, statistiche inventate, testimonial finti o funzionalità già disponibili non verificate.

## Qualità
Esegui build, lint, controlli responsive a 375px/768px/1440px, screenshot comparativi, contrasto e keyboard navigation. Consegna elenco delle differenze ancora presenti rispetto al mockup; non promettere il 100% pixel-perfect perché la sorgente è un'immagine raster 770×2043 e contiene dettagli sintetici.
