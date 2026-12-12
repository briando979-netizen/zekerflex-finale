import {
  MODEL_A,
  MODEL_B,
  MODEL_C,
  MODEL_KORT,
  MODEL_KORT_EN,
  MODEL_LABEL,
  STATUS_LABEL,
  STATUS_LABEL_EN,
  STATUS_UITLEG,
  type BedrijfStatus,
  type PartnerModel,
} from "@/lib/sales-partners/model";

// ---------------------------------------------------------------------------
// Teksten van het partnerdashboard (/partner) in het Nederlands en het Engels (27 nov 2026: de eerste partner leest
// Engels). De taal volgt het taalcookie van de app (zf_locale): Nederlands bij "nl" of zonder keuze, anders Engels (net
// als het werkgeversdeel). Puur bestand: de pagina geeft het tekstblok als gewone tekst door aan het formulier (client),
// met plaatshouders ({naam}, {velden}, {bedrag}, …) die vulIn() invult.
// ---------------------------------------------------------------------------

export type PartnerTaal = "nl" | "en";

export const partnerTaal = (locale: string | undefined | null): PartnerTaal => (!locale || locale === "nl" ? "nl" : "en");

/** "{naam} is geregistreerd." + { naam: "X" } → "X is geregistreerd." */
export function vulIn(tekst: string, waarden: Record<string, string | number>): string {
  return tekst.replace(/\{(\w+)\}/g, (heel, k: string) => (Object.hasOwn(waarden, k) ? String(waarden[k]) : heel));
}

export interface FormulierTeksten {
  velden: { bedrijfsnaam: string; kvk: string; contactnaam: string; email: string; telefoon: string };
  modelLegend: string;
  modelLabel: Record<PartnerModel, string>;
  vulNogIn: string;
  hetModel: string;
  geregistreerd: string;
  controleer: string;
  dubbel: string;
  mislukt: string;
  bezig: string;
  knop: string;
}

export interface PartnerTeksten {
  dateLocale: string;
  skipLink: string;
  naarApp: string;
  uitloggen: string;
  taal: string;
  titel: string;
  geenPartner: string;
  /** de zaken van de klantenservice van de eigen bedrijven (lib/zaken): alleen nummer, soort en stand */
  zaken: { titel: string; uitleg: string; leeg: string; nummer: string; bedrijf: string; soort: string; stand: string; geopend: string; bron: { chat: string; geschil: string; telefoon: string; mail: string }; status: { open: string; geescaleerd: string; opgelost: string } };
  intro: string;
  kpi: { bedrijven: string; actief: string; uren: string; commissie: string; commissieSub: string };
  hoeTitel: string;
  hoeStappen: string[];
  regelsTitel: string;
  regels: string[];
  formTitel: string;
  formUitleg: string;
  tabelTitel: string;
  tabelLeeg: string;
  kop: { bedrijf: string; status: string; model: string; uren: string; verdiend: string };
  geregistreerdOp: string;
  tot: string;
  betaaldeUrenVan: string;
  /** model C: "{uren} van {n} goedgekeurde uren" */
  gewerkteUrenVan: string;
  leadGeldig: string;
  uitbetaalbaar: string;
  gratisUren: string;
  statusLabel: Record<BedrijfStatus, string>;
  statusUitleg: Record<BedrijfStatus, string>;
  modelKort: Record<PartnerModel, string>;
  exportTitel: string;
  exportUitleg: string;
  maand: string;
  download: string;
  formulier: FormulierTeksten;
  fout: { geenPartner: string; kvk: string; verzoek: string; maand: string };
}

const INFO = "info@zekerflex.com";

export const PARTNER_TEKSTEN: Record<PartnerTaal, PartnerTeksten> = {
  nl: {
    dateLocale: "nl-NL",
    skipLink: "Naar hoofdinhoud",
    naarApp: "Naar de app",
    uitloggen: "Uitloggen",
    taal: "Taal",
    titel: "Partnerdashboard",
    geenPartner: "Dit dashboard is voor sales partners van ZekerFlex. Ben je partner geworden en zie je dit toch? Mail dan naar",
    zaken: {
      titel: "Zaken van jouw bedrijven",
      uitleg: "Vragen en geschillen van de bedrijven die jij aanbracht, bij de klantenservice van ZekerFlex. Je ziet het nummer en de stand, niet de inhoud. Noem het nummer als je er met ZekerFlex over belt of mailt.",
      leeg: "Er lopen geen zaken van jouw bedrijven.",
      nummer: "Zaak",
      bedrijf: "Bedrijf",
      soort: "Soort",
      stand: "Stand",
      geopend: "Geopend",
      bron: { chat: "Chat", geschil: "Geschil over uren", telefoon: "Telefoon", mail: "E-mail" },
      status: { open: "Open", geescaleerd: "Bij ZekerFlex", opgelost: "Opgelost" },
    },
    intro: "Registreer de bedrijven die je naar ZekerFlex brengt en zie wat je verdient. Alle bedragen zijn exclusief btw.",
    kpi: {
      bedrijven: "Aangemelde bedrijven",
      actief: "Actieve klanten",
      uren: "Gewerkte uren via jouw klanten",
      commissie: "Opgebouwde commissie (excl. btw)",
      commissieSub: "Klaar om te factureren: {klaar} · wacht op betaling klant: {wacht}",
    },
    hoeTitel: "Zo werkt het",
    hoeStappen: [
      "Registreer een bedrijf hieronder vóórdat het zich aanmeldt op ZekerFlex. Elke nieuwe registratie is een lead van € 30.",
      "Het bedrijf maakt zelf een gratis account op zekerflex.com/bedrijven. ZekerFlex koppelt dat account aan jouw registratie: de status wordt dan Aangemeld.",
      "Het bedrijf plaatst klussen, werkers doen de diensten en het bedrijf keurt de uren goed: de status wordt Actief en je ziet de uren oplopen.",
      `Heeft het bedrijf ${MODEL_C.naGewerkteUren} goedgekeurde uren, dan is de lead geldig en zijn je € 30 klaar om te factureren. Download aan het eind van de maand je overzicht en stuur je factuur naar ` +
        INFO +
        ".",
    ],
    regelsTitel: "De afspraken",
    regels: [
      `€ 30,00 per lead, eenmalig: de lead is geldig zodra het bedrijf ${MODEL_C.naGewerkteUren} goedgekeurde uren heeft laten werken. Dan krijg je betaald.`,
      "Een bedrijf dat via jou komt, krijgt geen gratis eerste maand. Beloof die dus niet.",
      "Een bedrijf dat al op ZekerFlex staat of al door een ander is geregistreerd, telt niet. Geen resultaat, geen vergoeding.",
      `Registreerde je een bedrijf vóór 12 december 2026 met model A (€ 1,00 per gewerkt uur, ${MODEL_A.maanden} maanden) of model B (€ 100,00 na ${MODEL_B.naBetaaldeUren} betaalde uren)? Dan blijft dat model voor dat bedrijf gelden.`,
    ],
    formTitel: "Nieuw bedrijf registreren",
    formUitleg: "Je krijgt € 30 per lead zodra het bedrijf een account op ZekerFlex heeft, wij het aan jouw registratie koppelen en er 8 goedgekeurde uren zijn gewerkt.",
    tabelTitel: "Jouw bedrijven",
    tabelLeeg: "Je hebt nog geen bedrijven geregistreerd.",
    kop: { bedrijf: "Bedrijf", status: "Status", model: "Model", uren: "Gewerkte uren", verdiend: "Verdiend" },
    geregistreerdOp: "geregistreerd {datum}",
    tot: "tot {datum}",
    betaaldeUrenVan: "{uren} van {n} betaalde uren",
    gewerkteUrenVan: "{uren} van {n} goedgekeurde uren",
    leadGeldig: "Lead geldig",
    uitbetaalbaar: "klaar om te factureren {bedrag}",
    gratisUren: "{uren} uur in de gratis maand (telt niet mee)",
    statusLabel: STATUS_LABEL,
    statusUitleg: STATUS_UITLEG,
    modelKort: MODEL_KORT,
    exportTitel: "Maandoverzicht voor je factuur",
    exportUitleg: "Download per maand je uren en commissie (CSV, opent in Excel). Factureer alleen het bedrag dat klaar is om te factureren: € 30 per geldige lead.",
    maand: "Maand",
    download: "Download",
    formulier: {
      velden: {
        bedrijfsnaam: "Bedrijfsnaam",
        kvk: "KvK-nummer (optioneel)",
        contactnaam: "Naam contactpersoon",
        email: "E-mailadres",
        telefoon: "Telefoonnummer",
      },
      modelLegend: "Jouw vergoeding voor dit bedrijf",
      modelLabel: MODEL_LABEL,
      vulNogIn: "Vul nog in: {velden}.",
      hetModel: "de vergoeding",
      geregistreerd: "{naam} is geregistreerd.",
      controleer: "Controleer: {velden}.",
      dubbel: "Dit bedrijf is al geregistreerd door een sales partner (zelfde KvK-nummer of e-mailadres).",
      mislukt: "Opslaan lukte niet. Probeer het opnieuw.",
      bezig: "Bezig met opslaan…",
      knop: "Bedrijf registreren",
    },
    fout: {
      geenPartner: "Het partnerdashboard is alleen voor sales partners.",
      kvk: "Een KvK-nummer heeft 8 cijfers. Laat het veld leeg als je het niet weet.",
      verzoek: "Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.",
      maand: "Kies een maand.",
    },
  },
  en: {
    dateLocale: "en-GB",
    skipLink: "Skip to main content",
    naarApp: "Open the app",
    uitloggen: "Log out",
    taal: "Language",
    titel: "Partner dashboard",
    geenPartner: "This dashboard is for ZekerFlex sales partners. Did you become a partner and still see this? Email",
    zaken: {
      titel: "Cases of your companies",
      uitleg: "Questions and disputes from the companies you brought in, handled by ZekerFlex customer service. You see the number and the status, not the content. Mention the number when you call or email ZekerFlex about it.",
      leeg: "There are no cases for your companies.",
      nummer: "Case",
      bedrijf: "Company",
      soort: "Type",
      stand: "Status",
      geopend: "Opened",
      bron: { chat: "Chat", geschil: "Dispute about hours", telefoon: "Phone", mail: "Email" },
      status: { open: "Open", geescaleerd: "With ZekerFlex", opgelost: "Solved" },
    },
    intro: "Register the companies you bring to ZekerFlex and see what you earn. All amounts exclude VAT.",
    kpi: {
      bedrijven: "Registered companies",
      actief: "Active clients",
      uren: "Hours worked through your clients",
      commissie: "Commission earned (excl. VAT)",
      commissieSub: "Ready to invoice: {klaar} · waiting for client payment: {wacht}",
    },
    hoeTitel: "How it works",
    hoeStappen: [
      "Register a company below before it signs up on ZekerFlex. Every new registration is a € 30 lead.",
      "The company creates its own free account at zekerflex.com/bedrijven. ZekerFlex links that account to your registration: the status changes to Signed up.",
      "The company posts shifts, workers do them and the company approves the hours: the status changes to Active and you see the hours add up.",
      `Once the company has ${MODEL_C.naGewerkteUren} approved hours, the lead is valid and your € 30 is ready to invoice. At the end of the month, download your overview and send your invoice to ` +
        INFO +
        ".",
    ],
    regelsTitel: "The agreement",
    regels: [
      `€ 30.00 per lead, one time: the lead is valid once the company has had ${MODEL_C.naGewerkteUren} approved hours worked. Then you get paid.`,
      "A company that comes in through you does not get a free first month. So do not promise it.",
      "A company that is already on ZekerFlex, or already registered by someone else, does not count. No cure, no pay.",
      `Did you register a company before 12 December 2026 with model A (€ 1.00 per worked hour, ${MODEL_A.maanden} months) or model B (€ 100.00 after ${MODEL_B.naBetaaldeUren} paid hours)? Then that model stays in place for that company.`,
    ],
    formTitel: "Register a new company",
    formUitleg: "You get € 30 per lead once the company has a ZekerFlex account, we link it to your registration, and 8 approved hours have been worked.",
    tabelTitel: "Your companies",
    tabelLeeg: "You have not registered any companies yet.",
    kop: { bedrijf: "Company", status: "Status", model: "Model", uren: "Hours worked", verdiend: "Earned" },
    geregistreerdOp: "registered {datum}",
    tot: "until {datum}",
    betaaldeUrenVan: "{uren} of {n} paid hours",
    gewerkteUrenVan: "{uren} of {n} approved hours",
    leadGeldig: "Lead valid",
    uitbetaalbaar: "ready to invoice {bedrag}",
    gratisUren: "{uren} hours in the free month (not counted)",
    statusLabel: STATUS_LABEL_EN,
    statusUitleg: {
      geregistreerd: "Entered by you. ZekerFlex links it to a company account once the company signs up.",
      aangemeld: "The company has a ZekerFlex account. No hours worked yet.",
      actief: "Hours have been worked at this company.",
      afgewezen: "Not approved by ZekerFlex.",
    },
    modelKort: MODEL_KORT_EN,
    exportTitel: "Monthly overview for your invoice",
    exportUitleg: "Download your hours and commission per month (CSV, opens in Excel). Only invoice the amount that is ready to invoice: € 30 per valid lead.",
    maand: "Month",
    download: "Download",
    formulier: {
      velden: {
        bedrijfsnaam: "Company name",
        kvk: "KvK number (optional)",
        contactnaam: "Contact person",
        email: "Email address",
        telefoon: "Phone number",
      },
      modelLegend: "Your fee for this company",
      modelLabel: {
        A: `Model A: € 1.00 per worked hour (first ${MODEL_A.maanden} months)`,
        B: `Model B: € 100.00 one-time bonus (after ${MODEL_B.naBetaaldeUren} paid hours)`,
        C: `€ 30.00 per lead (after ${MODEL_C.naGewerkteUren} approved hours)`,
      },
      vulNogIn: "Please fill in: {velden}.",
      hetModel: "the fee",
      geregistreerd: "{naam} has been registered.",
      controleer: "Please check: {velden}.",
      dubbel: "This company has already been registered by a sales partner (same KvK number or email address).",
      mislukt: "Saving failed. Please try again.",
      bezig: "Saving…",
      knop: "Register company",
    },
    fout: {
      geenPartner: "The partner dashboard is only for sales partners.",
      kvk: "A KvK number has 8 digits. Leave the field empty if you don't know it.",
      verzoek: "The request did not arrive properly. Refresh the page and try again.",
      maand: "Choose a month.",
    },
  },
};
