// ---------------------------------------------------------------------------
// Het aanbod voor salesmensen van ZekerFlex (12 dec 2026, besluit eigenaar: "per lead, niet per uur"). Dit voedt de
// wervingspagina /sales-partner en de aanmelding /api/sales-partner. De rekenregels van de commissie zelf staan in
// lib/sales-partners/model.ts (MODEL_C): € 30 eenmalig per aangebracht bedrijf zodra dat bedrijf 8 gewerkte uren heeft.
// Kernprincipe blijft: ZekerFlex betaalt alleen uit resultaat, nooit vooraf en nooit per gewerkt uur van de verkoper.
// Puur bestand (geen database, geen KV): de pagina, de tests en de lijst vertaalbare zinnen gebruiken dezelfde bedragen.
// ---------------------------------------------------------------------------

import { MODEL_C } from "@/lib/sales-partners/model";

export const PLATFORM_FEE_PER_HOUR_EUR = 3.5; // wat de opdrachtgever per gewerkt uur betaalt (lib/pricing/tiers.ts)

export const SALES_PARTNER = {
  /** per aangebracht bedrijf, eenmalig */
  perLeadEur: MODEL_C.bonusCents / 100,
  /** zoveel goedgekeurde uren moet dat bedrijf hebben laten werken */
  naGewerkteUren: MODEL_C.naGewerkteUren,
  /** de postbus voor salesmensen: aanmelding, vragen en facturen */
  mailbox: "uitzendbureau@zekerflex.com",
} as const;

/** Indicatief: wat zoveel geslaagde leads per maand opleveren. */
export function perMaandEur(leadsPerMaand: number): number {
  return Math.round(leadsPerMaand * SALES_PARTNER.perLeadEur);
}

export interface PayStep {
  title: string;
  body: string;
}

export const HOW_IT_WORKS: PayStep[] = [
  { title: "1. Registreer de lead", body: "Je vindt een zaak die mensen tekortkomt (café, winkel, magazijn, schoonmaak) en zet hem in je salesdashboard, vóór je belt of langsgaat. Dat bedrijf is dan jouw lead." },
  { title: "2. Doe de pitch en mail de uitnodiging", body: "Je belt of loopt binnen, met het script uit het dashboard. Zegt de zaak ja, dan mail je vanuit het dashboard de uitnodiging. Meldt het bedrijf zich via die link aan, dan staat het vanzelf op jouw naam." },
  { title: "3. Acht gewerkte uren, € 30 voor jou", body: "Het bedrijf plaatst een dienst, een werker doet hem en het bedrijf keurt de uren goed. Zodra er 8 uur is gewerkt, staat je € 30 klaar om te factureren. Niet per uur, geen vast loon: per geslaagde lead." },
];

export const SALES_PARTNER_FAQ: { q: string; a: string }[] = [
  { q: "Wat verdien ik precies?", a: "€ 30 per bedrijf dat jij aanbracht, eenmalig, zodra dat bedrijf 8 uur heeft laten werken via ZekerFlex. Tien geslaagde leads in een maand is € 300, dertig is € 900. Alle bedragen zijn exclusief btw." },
  { q: "Wanneer tellen de 8 uur?", a: "Zodra het bedrijf de uren heeft goedgekeurd in de app, betaald of nog niet. Let op: een bedrijf dat via een verkoper komt, krijgt geen gratis eerste maand. Beloof die dus niet." },
  { q: "Word ik ook per uur of per gesprek betaald?", a: "Nee. Je werkt als zzp'er en verdient per geslaagde lead. Geen vast loon, geen uurtarief, geen target en geen kosten om te beginnen." },
  { q: "Wat mag ik wel en niet doen?", a: "Bellen en langsgaan mag. Massamail, WhatsApp- of LinkedIn-berichten aan mensen die je niet kent mogen niet (dat is verboden reclame zonder toestemming). Beloof alleen wat op zekerflex.com staat." },
  { q: "Hoe word ik uitbetaald?", a: "Je ziet je leads, hun status en je verdiende bedrag in je salesdashboard. Aan het eind van de maand download je het overzicht en stuur je je zzp-factuur naar uitzendbureau@zekerflex.com. Betaling binnen 14 dagen." },
  { q: "Hoe begin ik?", a: "Vul hieronder je gegevens in. Wij bellen of mailen je, zetten je dashboard aan en je kunt dezelfde week beginnen. Je hebt een gratis ZekerFlex-account nodig om in te loggen." },
];
