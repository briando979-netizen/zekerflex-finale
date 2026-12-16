// De teksten van de pagina "Machtiging" (/dashboard/machtiging), 16 dec 2026. Puur bestand: de Nederlandse standaard staat
// hier; de andere talen in lib/machtiging/teksten-talen.ts, gekoppeld aan lib/i18n/freelancer.ts (machtiging). {datum} vult het
// scherm in. De zin "Je hebt je machtiging … ingetrokken" waarmee een klus wordt geweigerd staat in lib/machtiging/poort.ts
// (MACHTIGING_INGETROKKEN) en lib/i18n/fouten.ts ("machtiging.ingetrokken").

export const MACHTIGING_NL = {
  /** BCP 47-tag voor datums */
  locale: "nl-NL",
  menu: "Machtiging",
  titel: "Machtiging om te factureren",
  uitleg: "Je geeft ZekerFlex een machtiging om voor jou te factureren. Zodra je opdrachtgever je uren heeft goedgekeurd, maakt ZekerFlex de factuur op jouw naam en stuurt die naar je opdrachtgever. ZekerFlex zet de betaling daarna door naar jou.",
  factuurInzien: "Je ziet elke factuur in je account, bij het facturenoverzicht. Klopt er iets niet? Meld het binnen 14 dagen via info@zekerflex.com.",
  facturenLink: "Naar het facturenoverzicht",
  stand: "Stand",
  actief: "Actief",
  ingetrokken: "Ingetrokken",
  actiefSinds: "Je machtiging is actief sinds {datum}.",
  actiefSindsOnbekend: "Je machtiging is actief.",
  ingetrokkenOp: "Je hebt je machtiging ingetrokken op {datum}.",
  ingetrokkenOpOnbekend: "Je hebt je machtiging ingetrokken.",
  gevolgActief: "Je kunt klussen aannemen.",
  gevolgIngetrokken: "Je kunt nu geen nieuwe klussen aannemen en er niet op reageren. Klussen die je al hebt gewerkt of aangenomen, worden gewoon gefactureerd en uitbetaald.",
  intrekUitleg: "Trek je de machtiging in, dan kun je geen nieuwe klussen meer aannemen. Klussen die je al hebt gewerkt of aangenomen, worden nog steeds gefactureerd en uitbetaald. Je kunt de machtiging later opnieuw geven.",
  intrekKnop: "Machtiging intrekken",
  bevestigTitel: "Machtiging intrekken?",
  bevestigTekst: "Daarna kun je geen nieuwe klussen aannemen, tot je de machtiging opnieuw geeft.",
  bevestigJa: "Ja, intrekken",
  bevestigNee: "Nee, annuleren",
  opnieuwUitleg: "Wil je weer klussen aannemen? Geef de machtiging dan opnieuw.",
  opnieuwKnop: "Machtiging opnieuw geven",
  bezig: "Een moment…",
  mislukt: "Het is niet gelukt. Probeer het opnieuw.",
  offline: "Geen verbinding. Probeer het opnieuw.",
  ingetrokkenKlaar: "Je machtiging is ingetrokken.",
  opnieuwKlaar: "Bedankt, je machtiging is weer actief.",
  mailUitleg: "Liever per e-mail? Stuur een bericht naar info@zekerflex.com.",
};

export type MachtigingTeksten = typeof MACHTIGING_NL;
