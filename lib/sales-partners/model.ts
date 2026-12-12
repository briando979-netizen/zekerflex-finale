import { amsterdamDayKey, amsterdamToUtc } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Sales partners (recruiters op commissie, 27 nov 2026, opdracht van de eigenaar). Puur: geen database, geen KV, zodat
// de tests en de schermen dezelfde rekenregels gebruiken. Een sales partner registreert bedrijven; per bedrijf kiest hij
// verplicht één model:
//   Model A: € 1,00 per gewerkt uur, de eerste 6 maanden (vanaf de eerste gewerkte dienst van dat bedrijf)
//   Model B: € 100,00 eenmalig, zodra dat bedrijf 40 betaalde uren heeft
// "Gewerkt" = goedgekeurde uren (Timesheet APPROVED of PAID). "Betaald" = de platformfactuur van die dienst is betaald.
// Geen resultaat, geen vergoeding (eigenaar, 27 nov): uren met een platformfactuur van € 0 (de gratis eerste maand van een
// bedrijf) leveren niets op, ook niet bij model B. De zes maanden van model A tellen wel vanaf de eerste dienst, gratis of
// niet. Alleen diensten vanaf de dag dat de partner het bedrijf registreerde tellen mee.
//
// Sinds 12 dec 2026 (eigenaar: "eigen sales, per lead 30 euro; na 8 uur door het bedrijf ingezet is de lead geldig en
// krijgen ze betaald", en op de vraag welke regeling: "alleen nog 30 euro"):
//   Model C: € 30,00 eenmalig per lead, zodra het bedrijf 8 goedgekeurde uren heeft (betaald of niet: de lead is dan
//            geldig en meteen uitbetaalbaar). Een bedrijf met een C-registratie krijgt geen gratis eerste maand
//            (lib/sales-partners/store.ts, leadTenantIds).
// Een nieuwe registratie krijgt altijd model C (NIEUW_MODEL); bedrijven die eerder met A of B zijn geregistreerd houden
// dat model en hun rekenregels.
// Bedragen zijn excl. btw; de partner stuurt zelf zijn zzp-factuur. Opslag: lib/sales-partners/store.ts (KV, geen migratie).
// ---------------------------------------------------------------------------

export type PartnerModel = "A" | "B" | "C";

export const MODEL_A = { centsPerUur: 100, maanden: 6 } as const;
export const MODEL_B = { bonusCents: 10_000, naBetaaldeUren: 40 } as const;
export const MODEL_C = { bonusCents: 3_000, naGewerkteUren: 8 } as const;
/** het model van elke nieuwe registratie (12 dec 2026: alleen nog € 30 per lead) */
export const NIEUW_MODEL: PartnerModel = "C";

export const MODEL_LABEL: Record<PartnerModel, string> = {
  A: "Model A: € 1,00 per gewerkt uur (eerste 6 maanden)",
  B: "Model B: € 100,00 eenmalige bonus (na 40 betaalde uren)",
  C: "€ 30,00 per lead (na 8 goedgekeurde uren)",
};
export const MODEL_KORT: Record<PartnerModel, string> = { A: "A: € 1,00 per uur", B: "B: € 100 bonus", C: "€ 30 per lead" };
/** de korte modelnaam in het Engels (partnerdashboard en maandoverzicht, lib/sales-partners/teksten.ts) */
export const MODEL_KORT_EN: Record<PartnerModel, string> = { A: "A: € 1.00 per hour", B: "B: € 100 bonus", C: "€ 30 per lead" };

/** zoveel bedrijven per partner (een rem op een volgelopen sleutel, ruim boven wat een mens registreert) */
export const MAX_BEDRIJVEN = 500;

export interface PartnerBedrijf {
  id: string;
  bedrijfsnaam: string;
  kvk: string | null;
  contactnaam: string;
  email: string;
  telefoon: string;
  model: PartnerModel;
  /** ISO; vanaf deze dag tellen de uren van dit bedrijf mee */
  aangemaaktOp: string;
  /** ISO; de laatste keer dat de partner het bedrijf vanuit het dashboard een uitnodiging mailde (null = nog niet) */
  uitgenodigdOp: string | null;
  /** het bedrijfsaccount op ZekerFlex waaraan het beheer deze registratie koppelde */
  tenantId: string | null;
  tenantNaam: string | null;
  gekoppeldOp: string | null;
  afgewezenOp: string | null;
  afwijsReden: string | null;
}

export type BedrijfStatus = "geregistreerd" | "aangemeld" | "actief" | "afgewezen";
export const STATUS_LABEL: Record<BedrijfStatus, string> = {
  geregistreerd: "Geregistreerd",
  aangemeld: "Aangemeld",
  actief: "Actief",
  afgewezen: "Afgewezen",
};
export const STATUS_UITLEG: Record<BedrijfStatus, string> = {
  geregistreerd: "Door jou ingevoerd. Mail het bedrijf de uitnodiging; meldt het zich via die link aan, dan koppelt ZekerFlex het vanzelf.",
  aangemeld: "Het bedrijf heeft een account op ZekerFlex. Nog geen gewerkte uren.",
  actief: "Er zijn uren gewerkt bij dit bedrijf.",
  afgewezen: "Niet goedgekeurd door ZekerFlex.",
};
export const STATUS_LABEL_EN: Record<BedrijfStatus, string> = {
  geregistreerd: "Registered",
  aangemeld: "Signed up",
  actief: "Active",
  afgewezen: "Rejected",
};

/** Eén goedgekeurde dienst van een bedrijf. */
export interface Dienst {
  tenantId: string;
  /** ISO, het geplande begin (de dag waarop gewerkt is) */
  start: string;
  minuten: number;
  /** de platformfactuur van deze dienst is betaald (en was meer dan € 0) */
  betaald: boolean;
  /** de platformfactuur was € 0 (de gratis eerste maand): telt niet mee voor de commissie */
  gratis: boolean;
}

export interface MaandRegel {
  minuten: number;
  betaaldeMinuten: number;
  verdiendCents: number;
  uitbetaalbaarCents: number;
}

export interface BedrijfUitkomst {
  status: BedrijfStatus;
  minuten: number;
  betaaldeMinuten: number;
  /** gewerkte minuten met een platformfactuur van € 0: tellen niet mee */
  gratisMinuten: number;
  verdiendCents: number;
  uitbetaalbaarCents: number;
  eersteDienst: string | null;
  /** model A: het einde (exclusief) van de zes maanden; anders null */
  modelAEinde: string | null;
  /** per maand ("2026-11", Amsterdamse tijd) */
  perMaand: Record<string, MaandRegel>;
}

/** "2026-11" voor een tijdstip, in Amsterdamse tijd (de server draait in UTC). */
export const maandVan = (iso: string | Date): string => amsterdamDayKey(iso).slice(0, 7);

/** Het einde (exclusief) van de zes maanden van model A: dezelfde kalenderdag zes maanden later, 00:00 in Amsterdam. */
export function modelAEinde(eersteDienst: string): string {
  const [y = 1970, m = 1, d = 1] = amsterdamDayKey(eersteDienst).split("-").map(Number);
  // amsterdamToUtc vangt een maand voorbij december en een dag voorbij het maandeinde zelf op (Date.UTC)
  return amsterdamToUtc(y, m + MODEL_A.maanden, d).toISOString();
}

/** Model A: centen voor zoveel minuten (€ 1,00 per uur), per maand afgerond. */
export const centenModelA = (minuten: number): number => Math.round((minuten * MODEL_A.centsPerUur) / 60);

const leegUitkomst = (status: BedrijfStatus): BedrijfUitkomst => ({
  status,
  minuten: 0,
  betaaldeMinuten: 0,
  gratisMinuten: 0,
  verdiendCents: 0,
  uitbetaalbaarCents: 0,
  eersteDienst: null,
  modelAEinde: null,
  perMaand: {},
});

/** Status, uren en commissie van één geregistreerd bedrijf. `diensten` mag diensten van andere bedrijven bevatten. */
export function berekenBedrijf(b: PartnerBedrijf, diensten: readonly Dienst[]): BedrijfUitkomst {
  if (b.afgewezenOp) return leegUitkomst("afgewezen");
  if (!b.tenantId) return leegUitkomst("geregistreerd");
  const vanaf = Date.parse(b.aangemaaktOp);
  const eigen = diensten
    .filter((d) => d.tenantId === b.tenantId && d.minuten > 0 && Date.parse(d.start) >= vanaf)
    .sort((x, y) => Date.parse(x.start) - Date.parse(y.start));
  const eerste = eigen[0];
  if (!eerste) return leegUitkomst("aangemeld");

  const perMaand: Record<string, MaandRegel> = {};
  const regel = (k: string): MaandRegel => (perMaand[k] ??= { minuten: 0, betaaldeMinuten: 0, verdiendCents: 0, uitbetaalbaarCents: 0 });
  let gratisMinuten = 0;
  for (const d of eigen) {
    const r = regel(maandVan(d.start));
    r.minuten += d.minuten;
    if (d.gratis) gratisMinuten += d.minuten;
    else if (d.betaald) r.betaaldeMinuten += d.minuten;
  }

  let einde: string | null = null;
  if (b.model === "A") {
    einde = modelAEinde(eerste.start);
    const eindeMs = Date.parse(einde);
    const binnen: Record<string, { minuten: number; betaald: number }> = {};
    for (const d of eigen) {
      if (Date.parse(d.start) >= eindeMs || d.gratis) continue;
      const x = (binnen[maandVan(d.start)] ??= { minuten: 0, betaald: 0 });
      x.minuten += d.minuten;
      if (d.betaald) x.betaald += d.minuten;
    }
    for (const [k, x] of Object.entries(binnen)) {
      const r = regel(k);
      r.verdiendCents = centenModelA(x.minuten);
      r.uitbetaalbaarCents = centenModelA(x.betaald);
    }
  } else if (b.model === "C") {
    // model C: de lead is geldig bij de dienst waarmee het bedrijf 8 goedgekeurde uren haalt (in volgorde van werken),
    // betaald of niet; de € 30 valt in die maand en is meteen uitbetaalbaar
    let gewerkt = 0;
    for (const d of eigen) {
      gewerkt += d.minuten;
      if (gewerkt >= MODEL_C.naGewerkteUren * 60) {
        const r = regel(maandVan(d.start));
        r.verdiendCents = MODEL_C.bonusCents;
        r.uitbetaalbaarCents = MODEL_C.bonusCents;
        break;
      }
    }
  } else {
    // model B: de bonus valt in de maand van de dienst waarmee het bedrijf 40 betaalde uren haalt (in volgorde van werken)
    let betaald = 0;
    for (const d of eigen) {
      if (!d.betaald || d.gratis) continue;
      betaald += d.minuten;
      if (betaald >= MODEL_B.naBetaaldeUren * 60) {
        const r = regel(maandVan(d.start));
        r.verdiendCents = MODEL_B.bonusCents;
        r.uitbetaalbaarCents = MODEL_B.bonusCents;
        break;
      }
    }
  }

  const regels = Object.values(perMaand);
  const som = (f: (r: MaandRegel) => number) => regels.reduce((s, r) => s + f(r), 0);
  return {
    status: "actief",
    minuten: som((r) => r.minuten),
    betaaldeMinuten: som((r) => r.betaaldeMinuten),
    gratisMinuten,
    verdiendCents: som((r) => r.verdiendCents),
    uitbetaalbaarCents: som((r) => r.uitbetaalbaarCents),
    eersteDienst: eerste.start,
    modelAEinde: einde,
    perMaand,
  };
}

export interface PartnerKpi {
  bedrijven: number;
  actief: number;
  minuten: number;
  verdiendCents: number;
  uitbetaalbaarCents: number;
}

/** De vier tellers bovenaan het partnerdashboard (afgewezen bedrijven tellen niet mee). */
export function partnerKpi(uitkomsten: readonly BedrijfUitkomst[]): PartnerKpi {
  const meetellen = uitkomsten.filter((u) => u.status !== "afgewezen");
  return {
    bedrijven: meetellen.length,
    actief: meetellen.filter((u) => u.status === "actief").length,
    minuten: meetellen.reduce((s, u) => s + u.minuten, 0),
    verdiendCents: meetellen.reduce((s, u) => s + u.verdiendCents, 0),
    uitbetaalbaarCents: meetellen.reduce((s, u) => s + u.uitbetaalbaarCents, 0),
  };
}

export const euro = (cents: number): string => `€ ${(cents / 100).toFixed(2).replace(".", ",")}`;
export const uren = (minuten: number): string => (minuten / 60).toFixed(1).replace(".", ",");

/** "2026-11" → "november 2026" (of "November 2026" in het Engels) */
export function maandLabel(maand: string, taal: "nl" | "en" = "nl"): string {
  const [y = 1970, m = 1] = maand.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString(taal === "en" ? "en-GB" : "nl-NL", { timeZone: "Europe/Amsterdam", month: "long", year: "numeric" });
}

/** De laatste `n` maanden tot en met die van `nu` ("2026-11", "2026-10", …). */
export function laatsteMaanden(nu: Date, n = 12): string[] {
  const [y = 1970, m = 1] = maandVan(nu).split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 15));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

export const isMaand = (s: string): boolean => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

// ---- invoer en opslag lezen (soepel: een kapotte regel valt weg, de rest blijft) ----

/** Een KVK-nummer: alleen de 8 cijfers; leeg of iets anders → null. */
export function normaliseerKvk(s: string | null | undefined): string | null {
  const cijfers = (s ?? "").replace(/\D/g, "");
  return cijfers.length === 8 ? cijfers : null;
}

/** De set partners (userId → sinds, ISO) uit KV. */
export function leesPartnerSet(v: unknown): Record<string, string> {
  const uit: Record<string, string> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return uit;
  for (const [k, w] of Object.entries(v as Record<string, unknown>)) if (typeof k === "string" && k && typeof w === "string") uit[k] = w;
  return uit;
}

const tekst = (v: unknown): string => (typeof v === "string" ? v : "");
const ofNull = (v: unknown): string | null => (typeof v === "string" && v ? v : null);

/** De geregistreerde bedrijven van één partner uit KV. */
export function leesBedrijven(v: unknown): PartnerBedrijf[] {
  const lijst = v && typeof v === "object" && Array.isArray((v as { bedrijven?: unknown }).bedrijven) ? (v as { bedrijven: unknown[] }).bedrijven : [];
  const uit: PartnerBedrijf[] = [];
  for (const r of lijst) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    const model = x.model === "A" || x.model === "B" || x.model === "C" ? x.model : null;
    if (!tekst(x.id) || !tekst(x.bedrijfsnaam) || !model || !tekst(x.aangemaaktOp)) continue;
    uit.push({
      id: tekst(x.id),
      bedrijfsnaam: tekst(x.bedrijfsnaam),
      kvk: ofNull(x.kvk),
      contactnaam: tekst(x.contactnaam),
      email: tekst(x.email),
      telefoon: tekst(x.telefoon),
      model,
      aangemaaktOp: tekst(x.aangemaaktOp),
      uitgenodigdOp: ofNull(x.uitgenodigdOp),
      tenantId: ofNull(x.tenantId),
      tenantNaam: ofNull(x.tenantNaam),
      gekoppeldOp: ofNull(x.gekoppeldOp),
      afgewezenOp: ofNull(x.afgewezenOp),
      afwijsReden: ofNull(x.afwijsReden),
    });
  }
  return uit;
}

/** Is dit bedrijf al geregistreerd (door wie dan ook)? Op KVK-nummer of e-mailadres; afgewezen registraties tellen niet. */
export function isAlGeregistreerd(alle: readonly PartnerBedrijf[], nieuw: { kvk: string | null; email: string }): boolean {
  const email = nieuw.email.trim().toLowerCase();
  return alle.some((b) => !b.afgewezenOp && ((nieuw.kvk !== null && b.kvk === nieuw.kvk) || (email !== "" && b.email.toLowerCase() === email)));
}

// ---- "klopt alles?": de controle van één registratie voor de verkoper (12 dec 2026) ----

export type LeadPunt = "contact" | "telefoon" | "email" | "kvk" | "uitnodiging" | "aangemeld" | "uren";

/** Wat er aan een registratie nog ontbreekt of wacht, in volgorde van de vier fases. Leeg = alles klopt. */
export function leadControle(b: PartnerBedrijf, u: Pick<BedrijfUitkomst, "status" | "minuten">): LeadPunt[] {
  const uit: LeadPunt[] = [];
  if (!b.contactnaam.trim()) uit.push("contact");
  if (!/^\+?[\d\s()-]{6,}$/.test(b.telefoon.trim())) uit.push("telefoon");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email.trim())) uit.push("email");
  if (!b.kvk) uit.push("kvk");
  if (u.status === "afgewezen") return uit;
  if (!b.tenantId) {
    if (!b.uitgenodigdOp) uit.push("uitnodiging");
    uit.push("aangemeld");
  } else if (b.model === "C" && u.minuten < MODEL_C.naGewerkteUren * 60) {
    uit.push("uren");
  }
  return uit;
}

// ---- maandoverzicht (CSV) voor de zzp-factuur van de partner ----

export interface ExportRegel {
  bedrijf: PartnerBedrijf;
  uitkomst: BedrijfUitkomst;
}

const csvVeld = (v: string): string => (/[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

const CSV_TEKST = {
  nl: {
    kop: ["Bedrijf", "KvK", "Model", "Status", "Gewerkte uren", "Betaalde uren", "Commissie verdiend (excl. btw)", "Uitbetaalbaar: klant heeft betaald (excl. btw)"],
    titel: "Maandoverzicht sales partner",
    totaal: "Totaal",
    voet: "Factureer alleen het uitbetaalbare bedrag. Bij € 30 per lead is dat het hele bedrag zodra het bedrijf 8 goedgekeurde uren heeft. Bij model A en B is het de commissie over uren waarvan de klant de factuur al betaalde; uren in de gratis eerste maand tellen daar niet mee.",
    model: MODEL_KORT,
    status: STATUS_LABEL,
  },
  en: {
    kop: ["Company", "KvK", "Model", "Status", "Hours worked", "Paid hours", "Commission earned (excl. VAT)", "Ready to invoice: client has paid (excl. VAT)"],
    titel: "Monthly overview sales partner",
    totaal: "Total",
    voet: "Only invoice the amount that is ready to invoice. For € 30 per lead that is the full amount once the company has 8 approved hours. For models A and B it is the commission on hours the client has already paid for; hours in the free first month do not count there.",
    model: MODEL_KORT_EN,
    status: STATUS_LABEL_EN,
  },
} as const;

/** Het maandoverzicht van één partner als CSV (puntkomma's en komma-decimalen, zoals Excel in het Nederlands verwacht). */
export function maandCsv(partner: { naam: string; email: string }, maand: string, regels: readonly ExportRegel[], taal: "nl" | "en" = "nl"): string {
  const tx = CSV_TEKST[taal];
  const kop = tx.kop;
  const rijen = regels.map(({ bedrijf, uitkomst }) => {
    const r = uitkomst.perMaand[maand] ?? { minuten: 0, betaaldeMinuten: 0, verdiendCents: 0, uitbetaalbaarCents: 0 };
    return [
      bedrijf.bedrijfsnaam,
      bedrijf.kvk ?? "",
      tx.model[bedrijf.model],
      tx.status[uitkomst.status],
      uren(r.minuten),
      uren(r.betaaldeMinuten),
      euro(r.verdiendCents),
      euro(r.uitbetaalbaarCents),
    ];
  });
  const totaal = regels.reduce(
    (s, { uitkomst }) => {
      const r = uitkomst.perMaand[maand];
      return r ? { v: s.v + r.verdiendCents, u: s.u + r.uitbetaalbaarCents } : s;
    },
    { v: 0, u: 0 },
  );
  const regelsTekst = [
    [`${tx.titel} ${maandLabel(maand, taal)}`],
    [`Partner: ${partner.naam} (${partner.email})`],
    [],
    kop,
    ...rijen,
    [],
    [tx.totaal, "", "", "", "", "", euro(totaal.v), euro(totaal.u)],
    [],
    [tx.voet],
  ];
  // BOM vooraan: dan leest Excel de letters met accenten goed
  return "﻿" + regelsTekst.map((r) => r.map((v) => csvVeld(String(v))).join(";")).join("\r\n") + "\r\n";
}
