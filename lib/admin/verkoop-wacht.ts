import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Verkoop: wat wacht er op een mens? (14 nov 2026)
//
// Eén bron voor de tellingen die zowel Admin → Te doen (owner-todos.ts) als de
// kaart "Verkoop: dit wacht op jou" op het beheerstartscherm gebruiken: geen
// tweede waarheid. Alleen aantallen en het oudste aantal dagen, nooit namen of
// adressen. ZekerFlex verstuurt niets van dit alles vanzelf: concept-mails
// (REVIEW-modus) gaan pas weg als een mens op "Verstuur nu" drukt. De gratis
// scans en de websitevoorstellen zijn op 22 nov 2026 weggehaald (fase C).
// ---------------------------------------------------------------------------

const DAG = 86_400_000;

/** Een concept-mail telt als wachtend na zoveel dagen (de motor maakt ze dagelijks). */
export const CONCEPT_WACHT_DAGEN = 3;

export interface Wachtend {
  aantal: number;
  /** hoe lang het oudste al wacht, in hele dagen (0 als er niets wacht) */
  oudsteDagen: number;
}

const dagenGeleden = (at: number, now: number) => Math.floor((now - at) / DAG);
const samenvatten = (dagen: number[]): Wachtend => ({ aantal: dagen.length, oudsteDagen: dagen.length ? Math.max(...dagen) : 0 });

/**
 * Outreach-concepten die al CONCEPT_WACHT_DAGEN of langer op een mens wachten (status DRAFT of
 * APPROVED, lib/sales/outreach.ts). Alleen goedkeuren verstuurt niets; "Verstuur nu" wel. null = kon niet kijken.
 */
export async function wachtendeConcepten(now = Date.now()): Promise<Wachtend | null> {
  try {
    const rows = await prisma.salesOutreach.findMany({
      where: { status: { in: ["DRAFT", "APPROVED"] } },
      select: { createdAt: true },
    });
    return samenvatten(rows.map((r) => dagenGeleden(r.createdAt.getTime(), now)).filter((d) => d >= CONCEPT_WACHT_DAGEN));
  } catch {
    return null;
  }
}

/**
 * Warme leads zonder concept: een vacaturesignaal (careers-crawl) en een e-mailadres, nog niet
 * benaderd en zonder concept-mail. De motor schrijft daar bij de volgende ronde zelf een concept voor,
 * of een mens doet het via "Concept-mail schrijven". null = kon niet kijken.
 */
export async function warmeLeadsZonderConcept(now = Date.now()): Promise<Wachtend | null> {
  try {
    const rows = await prisma.salesLead.findMany({
      where: {
        vacancySignal: { not: null },
        suppressed: false,
        status: { in: ["NEW", "ENRICHED"] },
        OR: [{ contactEmail: { not: null } }, { discoveredEmail: { not: null } }],
        outreach: { none: {} },
      },
      select: { createdAt: true },
    });
    return samenvatten(rows.map((r) => dagenGeleden(r.createdAt.getTime(), now)));
  } catch {
    return null;
  }
}

/**
 * Bronnen waar een bedrijf zelf om contact vroeg (de snelle aanvraag en de klus zonder account op /klus-plaatsen, de demo-aanvraag):
 * daar moet een mens terugbellen. 30 dec 2026: de eerste echte aanvraag (24 dec) lag zes dagen stil, omdat er alleen één push
 * kwam tussen tientallen serveralarmen. Nu staat hij elke ochtend bovenaan "dit wacht op jou" tot hij een andere status heeft.
 */
export const AANVRAAG_BRONNEN = ["klus-aanvraag", "demo-request"] as const;
/** Zo lang telt een onbeantwoorde aanvraag mee; daarna blijft hij gewoon in Beheer → Sales staan. */
export const AANVRAAG_TELT_DAGEN = 30;

/** Wanneer de bedrijfsaanvragen binnenkwamen die nog op een eerste antwoord wachten (status NEW). null = kon niet kijken. */
export async function openBedrijfsaanvragen(now = Date.now()): Promise<Date[] | null> {
  try {
    const rows = await prisma.salesLead.findMany({
      where: { source: { in: [...AANVRAAG_BRONNEN] }, status: "NEW", suppressed: false, createdAt: { gte: new Date(now - AANVRAAG_TELT_DAGEN * DAG) } },
      select: { createdAt: true },
    });
    return rows.map((r) => r.createdAt);
  } catch {
    return null;
  }
}

/** Dezelfde aanvragen als telling voor de kaart. null = kon niet kijken. */
export async function bedrijfsaanvragenZonderAntwoord(now = Date.now()): Promise<Wachtend | null> {
  const datums = await openBedrijfsaanvragen(now);
  return datums ? samenvatten(datums.map((d) => dagenGeleden(d.getTime(), now))) : null;
}

export type VerkoopSoort = "aanvragen" | "concepten" | "warm";

export interface VerkoopItem {
  id: VerkoopSoort;
  label: string;
  aantal: number;
  oudsteDagen: number;
  /** waar de eigenaar het afhandelt: de juiste tab of het juiste filter */
  href: string;
  /** één zin: wat je daar doet */
  doen: string;
}

export interface VerkoopWacht {
  /** alleen soorten met iets te doen, de oudste eerst */
  items: VerkoopItem[];
  totaal: number;
  /** soorten die nu niet te lezen waren (nooit als 0 tonen) */
  onbekend: VerkoopSoort[];
}

export interface VerkoopStand {
  /** aanvragen van bedrijven zonder antwoord; weggelaten = niet gekeken */
  aanvragen?: Wachtend | null | undefined;
  concepten: Wachtend | null;
  warm: Wachtend | null;
}

const SOORT: Record<VerkoopSoort, { label: (n: number) => string; href: string; doen: string }> = {
  aanvragen: {
    label: (n) => `${n} ${n === 1 ? "aanvraag" : "aanvragen"} van een bedrijf zonder antwoord`,
    href: "/admin/sales?weergave=leads&filter=NEW",
    doen: "Bel vandaag nog: het nummer staat bij de aanvraag. Geef hem daarna een andere status, dan verdwijnt hij hier.",
  },
  concepten: {
    label: (n) => `${n} concept-mail${n === 1 ? "" : "s"}`,
    href: "/admin/sales?weergave=leads&filter=wacht",
    doen: "Lees het concept en kies 'Verstuur nu'; alleen goedkeuren verstuurt niets.",
  },
  warm: {
    label: (n) => `${n} warme lead${n === 1 ? "" : "s"} zonder concept`,
    href: "/admin/sales?weergave=leads&filter=ENRICHED",
    doen: "Open vacature en e-mailadres gevonden; kies 'Concept-mail schrijven' of wacht op de ronde van de motor.",
  },
};

/** Puur: van de tellingen naar de kaart. Soorten zonder werk vallen weg; onleesbare soorten staan apart. */
export function verkoopItems(stand: VerkoopStand): VerkoopWacht {
  const items: VerkoopItem[] = [];
  const onbekend: VerkoopSoort[] = [];
  const voeg = (id: VerkoopSoort, w: Wachtend | null | undefined) => {
    if (!w) {
      onbekend.push(id);
      return;
    }
    if (w.aantal <= 0) return;
    const s = SOORT[id];
    items.push({ id, label: s.label(w.aantal), aantal: w.aantal, oudsteDagen: w.oudsteDagen, href: s.href, doen: s.doen });
  };
  if (stand.aanvragen !== undefined) voeg("aanvragen", stand.aanvragen);
  voeg("concepten", stand.concepten);
  voeg("warm", stand.warm);
  // een bedrijf dat zelf om contact vroeg gaat altijd voor; daarna de oudste
  items.sort((a, b) => Number(b.id === "aanvragen") - Number(a.id === "aanvragen") || b.oudsteDagen - a.oudsteDagen || b.aantal - a.aantal);
  return { items, totaal: items.reduce((n, i) => n + i.aantal, 0), onbekend };
}

/** Alles in één keer, voor het beheerstartscherm. Een leesfout per soort houdt de rest niet tegen. */
export async function verkoopWacht(now = Date.now()): Promise<VerkoopWacht> {
  const [concepten, warm, aanvragen] = await Promise.all([wachtendeConcepten(now), warmeLeadsZonderConcept(now), bedrijfsaanvragenZonderAntwoord(now)]);
  return verkoopItems({ aanvragen, concepten, warm });
}
