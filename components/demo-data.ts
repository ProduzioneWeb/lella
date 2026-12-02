export type Audience = "personal" | "business";
export type ScenarioId = "rome" | "week" | "suppliers" | "proposal";
export type Scenario = {
  id: ScenarioId;
  audience: Audience;
  title: string;
  description: string;
  prompt: string;
  answer: string;
  query: string;
  steps: string[];
  result: string;
  suggestion: string;
};
export const scenarios: Scenario[] = [
  {
    id: "rome",
    audience: "personal",
    title: "Un weekend a Roma",
    description: "Hotel, posizione e condizioni",
    prompt:
      "Trova un hotel a Roma per due notti. Vicino al centro, con colazione. Budget: 250 € a notte.",
    answer:
      "Parto da posizione, colazione e budget. Ti preparo un confronto delle opzioni.",
    query: "Hotel a Roma · 2 notti · colazione inclusa",
    steps: [
      "Imposto i criteri",
      "Confronto le opzioni",
      "Preparo il riepilogo",
    ],
    result: "Tre opzioni, nello stesso posto.",
    suggestion: "Confronta le opzioni",
  },
  {
    id: "week",
    audience: "personal",
    title: "Organizza la settimana",
    description: "Impegni e tempo per te",
    prompt:
      "Aiutami a organizzare la settimana. Devo finire un progetto, fare la spesa e trovare tempo per allenarmi.",
    answer:
      "Divido gli impegni in blocchi, lasciando spazio tra un’attività e l’altra.",
    query: "La tua settimana · lavoro e tempo personale",
    steps: [
      "Raccolgo gli impegni",
      "Distribuisco le attività",
      "Preparo la settimana",
    ],
    result: "Un programma da adattare ai tuoi ritmi.",
    suggestion: "Rivedi il programma",
  },
  {
    id: "suppliers",
    audience: "business",
    title: "Confronta tre fornitori",
    description: "Servizi, tempi e preventivi",
    prompt:
      "Devo rinnovare il sito del mio studio. Confronta tre possibili fornitori: servizi, tempi e budget.",
    answer: "Raccolgo gli elementi utili per decidere e li metto a confronto.",
    query: "Fornitori · sito web · confronto preventivi",
    steps: [
      "Definisco i criteri",
      "Confronto le proposte",
      "Preparo il confronto",
    ],
    result: "Tre proposte, con le differenze in evidenza.",
    suggestion: "Apri il confronto",
  },
  {
    id: "proposal",
    audience: "business",
    title: "Prepara una proposta",
    description: "Dagli appunti a una bozza",
    prompt:
      "Prepara una bozza di proposta per il nuovo sito del cliente. Includi obiettivi, fasi del progetto e prossimi passi.",
    answer:
      "Organizzo la proposta in tre parti. Potrai rivedere ogni dettaglio prima di condividerla.",
    query: "Proposta · nuovo sito web · prima bozza",
    steps: ["Organizzo gli appunti", "Scrivo la bozza", "Preparo la revisione"],
    result: "La prima bozza è pronta da rivedere.",
    suggestion: "Leggi la bozza",
  },
];
export const hotels = [
  {
    name: "Hotel Artemide",
    area: "Centro storico",
    price: "220 €",
    feature: "Colazione inclusa",
    note: "Una posizione centrale per muoversi a piedi.",
    photo: 0,
  },
  {
    name: "Palazzo Manfredi",
    area: "Vista Colosseo",
    price: "245 €",
    feature: "Terrazza panoramica",
    note: "Una vista speciale, nella fascia alta del budget.",
    photo: 1,
  },
  {
    name: "The First Arte",
    area: "Tridente",
    price: "198 €",
    feature: "Camere di design",
    note: "La proposta più contenuta tra gli esempi mostrati.",
    photo: 2,
  },
];
export const suppliers = [
  {
    name: "Forma Studio",
    service: "Design + sviluppo",
    time: "6 settimane",
    price: "4.800 €",
  },
  {
    name: "Linea Digital",
    service: "Sviluppo + assistenza",
    time: "5 settimane",
    price: "4.200 €",
  },
  {
    name: "Nord Lab",
    service: "Strategia + design",
    time: "8 settimane",
    price: "5.600 €",
  },
];
export const week = [
  {
    day: "Lunedì",
    time: "09:00 — 11:00",
    title: "Lavoro sul progetto",
    detail: "Due ore senza interruzioni",
    type: "work",
  },
  {
    day: "Mercoledì",
    time: "18:30 — 19:30",
    title: "Allenamento",
    detail: "Uno spazio solo per te",
    type: "life",
  },
  {
    day: "Venerdì",
    time: "17:30 — 18:15",
    title: "Spesa settimanale",
    detail: "Chiudi la settimana con calma",
    type: "life",
  },
];
