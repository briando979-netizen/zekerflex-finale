// ---------------------------------------------------------------------------
// Vacatures per sollicitant (21 dec 2026, vlag "vacatures", standaard uit). Een bedrijf dat geen flexwerker maar een vaste of
// parttime kracht zoekt, plaatst een vacature. Werkers met een compleet profiel en een goedgekeurd ID reageren met een korte
// motivatie. Het bedrijf betaalt een vast bedrag per reactie (VACATURE_PRIJS_CENTS, exclusief btw) en kiest bij het plaatsen
// een maximum aantal reacties; bij het maximum sluit de vacature vanzelf.
//
// De prijs en het maximum staan op de vacature zelf (prijsCents, maxReacties): wat het bedrijf zag en goedkeurde, geldt, ook als
// de prijs hierna verandert. Elke reactie legt die prijs nog eens vast (prijsCents op de reactie).
//
// EERLIJK OVER WAT HIER NOG NIET KLAAR IS: deze stap maakt GEEN factuur en heeft GEEN migratie. Het bedrijf en Beheer zien alleen
// "te factureren: N reacties × € 20" (teFactureren). Het factureren zelf gaat voorlopig met de hand en komt in een latere stap
// (een eigen InvoiceType, met migratie). Geen enkele tekst belooft dus een factuur "vanzelf"; de tekst voor het bedrijf zegt
// alleen: "Je krijgt hiervoor een factuur van ZekerFlex."
//
// Dit bestand is puur (geen prisma, kv of zod): de regels, los te testen, en ook bruikbaar in de browser voor de controle van het
// formulier. De opslag staat in lib/vacatures/opslag.ts, de feiten over een werker en wat de schermen krijgen in
// lib/vacatures/overzicht.ts.
// ---------------------------------------------------------------------------

/** De sleutel van de schakelaar in lib/flags: uit = geen pagina's, geen API, geen menu-ingang. */
export const VACATURES_VLAG = "vacatures";

/** € 20 exclusief btw per reactie. */
export const VACATURE_PRIJS_CENTS = 2_000;

export const MAX_REACTIES_STANDAARD = 10;
export const MAX_REACTIES_MIN = 1;
export const MAX_REACTIES_MAX = 50;

/** De motivatie van een werker: een korte tekst, geen "ja, graag". */
export const MOTIVATIE_MIN = 40;
export const MOTIVATIE_MAX = 1200;

export const TITEL_MIN = 5;
export const TITEL_MAX = 100;
export const OMSCHRIJVING_MIN = 40;
export const OMSCHRIJVING_MAX = 4_000;
export const PLAATS_MIN = 2;
export const PLAATS_MAX = 80;
export const LOON_MAX = 120;
export const UREN_MIN = 1;
export const UREN_MAX = 60;

export const SOORTEN = ["vast", "parttime", "bijbaan"] as const;
export type VacatureSoort = (typeof SOORTEN)[number];
export const isSoort = (v: unknown): v is VacatureSoort => typeof v === "string" && (SOORTEN as readonly string[]).includes(v);

export type VacatureStatus = "open" | "gesloten";

export interface Vacature {
  id: string;
  tenantId: string;
  titel: string;
  omschrijving: string;
  plaats: string;
  soort: VacatureSoort;
  urenPerWeek?: number;
  /** vrije tekst, bijvoorbeeld "€ 2.400 tot € 2.800 per maand"; geen bedrag dat ZekerFlex zelf uitrekent */
  loonTekst?: string;
  status: VacatureStatus;
  /** wat een reactie kost (centen, exclusief btw), vastgelegd bij het plaatsen */
  prijsCents: number;
  maxReacties: number;
  aantalReacties: number;
  /** de gebruiker die de vacature plaatste: de contactpersoon voor de melding bij een nieuwe reactie */
  geplaatstDoor: string;
  at: string;
  geslotenAt?: string;
  /** voor de opslag: telt bij elke wijziging na het plaatsen op, zodat twee gelijktijdige wijzigingen elkaar nooit overschrijven */
  versie?: number;
}

export interface VacatureReactie {
  vacatureId: string;
  userId: string;
  /** zoals een bedrijf een werker voor de match ziet: de voornaam en de eerste letter van de achternaam (lib/werkgever/naam.ts) */
  naam: string;
  /** de woonplaats (alleen de plaatsnaam, lib/geo/woonplaats.ts); ontbreekt als die niet te bepalen is */
  plaats?: string;
  motivatie: string;
  /** hoe het bedrijf de werker kan benaderen; de werker leest vóór het reageren dat het bedrijf dit ziet (lib/i18n/vacatures.ts, delenHint) */
  telefoon?: string;
  email?: string;
  at: string;
  /** wat deze reactie het bedrijf kost: de prijs van de vacature op het moment van reageren */
  prijsCents: number;
}

// --- geld ------------------------------------------------------------------------------------------------------------

/** "20" of "20,50": een bedrag in euro's voor in een zin ("€ {bedrag}"). */
export function euroTekst(cents: number): string {
  const heel = Math.round(cents) / 100;
  return heel.toFixed(2).replace(".", ",").replace(",00", "");
}

/** Wat er te factureren is voor deze reacties: elk telt voor de prijs die er bij het reageren op is vastgelegd. */
export function teFactureren(reacties: readonly Pick<VacatureReactie, "prijsCents">[]): { aantal: number; totaalCents: number } {
  return { aantal: reacties.length, totaalCents: reacties.reduce((som, r) => som + Math.max(0, Math.round(r.prijsCents)), 0) };
}

// --- een vacature plaatsen -----------------------------------------------------------------------------------------------

/** Wat het formulier of de API aanlevert (nog niet gecontroleerd). */
export interface VacatureInvoer {
  titel: string;
  omschrijving: string;
  plaats: string;
  soort: string;
  urenPerWeek?: number | null | undefined;
  loonTekst?: string | null | undefined;
  maxReacties?: number | undefined;
  /** het vinkje: het bedrijf gaat akkoord met de prijs per reactie */
  akkoordPrijs?: boolean | undefined;
  /** de prijs die het bedrijf op het scherm zag; wijkt hij af van de prijs nu, dan moet het bedrijf hem opnieuw zien */
  gezienPrijsCents?: number | undefined;
}

export interface NieuweVacature {
  titel: string;
  omschrijving: string;
  plaats: string;
  soort: VacatureSoort;
  urenPerWeek?: number;
  loonTekst?: string;
  maxReacties: number;
}

export type VacatureVeld = "titel" | "omschrijving" | "plaats" | "soort" | "urenPerWeek" | "loonTekst" | "maxReacties" | "akkoordPrijs" | "gezienPrijs";

export type VacatureControle = { ok: true; waarde: NieuweVacature } | { ok: false; veld: VacatureVeld; fout: string };

/** Een regel tekst: overbodige witruimte weg, en nooit een nulteken (Postgres weigert dat in JSON). */
export function schoneRegel(s: string): string {
  return s.split("\u0000").join("").replace(/\s+/g, " ").trim();
}

/** Een tekst met alinea's: regeleindes blijven, witruimte wordt netjes. */
export function schoneTekst(s: string): string {
  return s
    .split("\u0000")
    .join("")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const nee = (veld: VacatureVeld, fout: string): VacatureControle => ({ ok: false, veld, fout });

/**
 * Controleert en maakt schoon wat een bedrijf invult. De meldingen zijn Nederlands (de server zegt ze door); een scherm in een
 * andere taal kiest zelf zijn tekst bij `veld`.
 */
export function valideerVacature(i: VacatureInvoer): VacatureControle {
  const titel = schoneRegel(i.titel);
  if (titel.length < TITEL_MIN || titel.length > TITEL_MAX) return nee("titel", `De titel moet tussen ${TITEL_MIN} en ${TITEL_MAX} tekens lang zijn.`);
  const omschrijving = schoneTekst(i.omschrijving);
  if (omschrijving.length < OMSCHRIJVING_MIN || omschrijving.length > OMSCHRIJVING_MAX) {
    return nee("omschrijving", `De omschrijving moet tussen ${OMSCHRIJVING_MIN} en ${OMSCHRIJVING_MAX} tekens lang zijn.`);
  }
  const plaats = schoneRegel(i.plaats);
  if (plaats.length < PLAATS_MIN || plaats.length > PLAATS_MAX) return nee("plaats", `Vul de plaats in (${PLAATS_MIN} tot ${PLAATS_MAX} tekens).`);
  if (!isSoort(i.soort)) return nee("soort", "Kies vast, parttime of bijbaan.");

  const uren = i.urenPerWeek;
  if (uren !== undefined && uren !== null && (!Number.isInteger(uren) || uren < UREN_MIN || uren > UREN_MAX)) {
    return nee("urenPerWeek", `Uren per week: een heel getal van ${UREN_MIN} tot ${UREN_MAX}, of laat het leeg.`);
  }
  const loon = i.loonTekst === undefined || i.loonTekst === null ? "" : schoneRegel(i.loonTekst);
  if (loon.length > LOON_MAX) return nee("loonTekst", `Het loon mag hooguit ${LOON_MAX} tekens zijn.`);

  const max = i.maxReacties ?? MAX_REACTIES_STANDAARD;
  if (!Number.isInteger(max) || max < MAX_REACTIES_MIN || max > MAX_REACTIES_MAX) {
    return nee("maxReacties", `Kies een maximum van ${MAX_REACTIES_MIN} tot ${MAX_REACTIES_MAX} reacties.`);
  }
  if (i.gezienPrijsCents !== undefined && i.gezienPrijsCents !== VACATURE_PRIJS_CENTS) {
    return nee("gezienPrijs", "De prijs per reactie is veranderd. Laad de pagina opnieuw en kijk de prijs na.");
  }
  if (i.akkoordPrijs !== true) return nee("akkoordPrijs", "Vink eerst aan dat je akkoord gaat met de prijs per reactie.");

  return {
    ok: true,
    waarde: {
      titel,
      omschrijving,
      plaats,
      soort: i.soort,
      ...(uren !== undefined && uren !== null ? { urenPerWeek: uren } : {}),
      ...(loon ? { loonTekst: loon } : {}),
      maxReacties: max,
    },
  };
}

/** Het maximum dat dit bedrijf kan gaan kosten (exclusief btw): alle toegestane reacties tegen de prijs van de vacature. */
export function maxKostenCents(v: Pick<Vacature, "prijsCents" | "maxReacties">): number {
  return v.prijsCents * v.maxReacties;
}

// --- reageren -------------------------------------------------------------------------------------------------------------

export type MotivatieControle = { ok: true; tekst: string } | { ok: false; reden: "kort" | "lang" };

/** De motivatie van een werker, schoongemaakt; te kort of te lang geeft de reden. */
export function valideerMotivatie(invoer: string): MotivatieControle {
  const tekst = schoneTekst(invoer);
  if (tekst.length < MOTIVATIE_MIN) return { ok: false, reden: "kort" };
  if (tekst.length > MOTIVATIE_MAX) return { ok: false, reden: "lang" };
  return { ok: true, tekst };
}

/** Waarom een werker (nu) niet op een vacature kan reageren. */
export type NietReageren = "eigen-bedrijf" | "dicht" | "al-gereageerd" | "geblokkeerd" | "profiel" | "id";

/** De meldingen in het Nederlands (de API zegt ze door); de werkersapp toont zijn eigen vertaling bij de code. */
export const REDEN_TEKST: Record<NietReageren, string> = {
  "eigen-bedrijf": "Je kunt niet reageren op een vacature van je eigen bedrijf.",
  dicht: "Deze vacature is gesloten.",
  "al-gereageerd": "Je hebt al op deze vacature gereageerd.",
  geblokkeerd: "Je account kan op dit moment niet reageren op vacatures.",
  profiel: "Rond eerst je profiel af om op een vacature te reageren.",
  id: "Je ID moet eerst zijn goedgekeurd om op een vacature te reageren.",
};

export const isNietReageren = (v: unknown): v is NietReageren => typeof v === "string" && Object.hasOwn(REDEN_TEKST, v);

/** De feiten over een werker en zijn reactie; lib/vacatures/overzicht.ts verzamelt ze, deze regels beslissen. */
export interface ReageerFeiten {
  userId: string;
  /** de bedrijven waar deze gebruiker beheerder of manager is */
  eigenTenantIds: readonly string[];
  /** heeft al een reactie op deze vacature */
  alGereageerd: boolean;
  /** de onboarding van de werker is af (dezelfde poort als bij reageren op een klus) */
  profielCompleet: boolean;
  /** de identiteit is goedgekeurd (kycStatus VERIFIED, zoals bij reageren op een klus) */
  idGoedgekeurd: boolean;
  /** het profiel staat op de zwarte lijst (dezelfde vlag als bij reageren op een klus) */
  geblokkeerd?: boolean;
}

/** Het open maximum is bereikt of de status is dicht: geen plek meer. */
export function isDicht(v: Pick<Vacature, "status" | "aantalReacties" | "maxReacties">): boolean {
  return v.status !== "open" || v.aantalReacties >= v.maxReacties;
}

/** Mag deze werker nu reageren? Zo niet, met de eerste reden die telt. */
export function magReageren(v: Vacature, f: ReageerFeiten): { ok: true } | { ok: false; reden: NietReageren } {
  if (v.geplaatstDoor === f.userId || f.eigenTenantIds.includes(v.tenantId)) return { ok: false, reden: "eigen-bedrijf" };
  if (isDicht(v)) return { ok: false, reden: "dicht" };
  if (f.alGereageerd) return { ok: false, reden: "al-gereageerd" };
  if (f.geblokkeerd) return { ok: false, reden: "geblokkeerd" };
  if (!f.profielCompleet) return { ok: false, reden: "profiel" };
  if (!f.idGoedgekeurd) return { ok: false, reden: "id" };
  return { ok: true };
}

/**
 * De vacature na één nieuwe reactie: de teller omhoog, en bij het maximum sluit hij vanzelf. De aanroeper (opslag.ts) controleert
 * eerst of er nog plek is.
 */
export function naReactie(v: Vacature, nu: Date = new Date()): Vacature {
  const aantalReacties = v.aantalReacties + 1;
  if (aantalReacties >= v.maxReacties) return { ...v, aantalReacties, status: "gesloten", geslotenAt: nu.toISOString() };
  return { ...v, aantalReacties };
}

/** De vacature na sluiten door het bedrijf. Al gesloten blijft zoals hij was (het tijdstip van het eerste sluiten blijft staan). */
export function naSluiten(v: Vacature, nu: Date = new Date()): Vacature {
  if (v.status === "gesloten") return v;
  return { ...v, status: "gesloten", geslotenAt: nu.toISOString() };
}

// --- wat de schermen krijgen -------------------------------------------------------------------------------------------------

/** Een reactie zoals het bedrijf haar ziet: zonder het interne gebruikers-id van de werker. */
export interface BedrijfReactie {
  naam: string;
  plaats?: string;
  motivatie: string;
  telefoon?: string;
  email?: string;
  at: string;
  prijsCents: number;
}

/** Een vacature met zijn reacties, voor het scherm van het bedrijf. */
export interface BedrijfVacature {
  vacature: Vacature;
  reacties: BedrijfReactie[];
  teFactureren: { aantal: number; totaalCents: number };
}

/** Een open vacature zoals een werker hem ziet. `reden` is null als hij mag reageren, anders waarom niet. */
export interface WerkerVacature {
  id: string;
  titel: string;
  omschrijving: string;
  bedrijf: string;
  plaats: string;
  soort: VacatureSoort;
  urenPerWeek?: number;
  loonTekst?: string;
  at: string;
  gereageerd: boolean;
  reden: NietReageren | null;
}

/** Een eerdere reactie van de werker, ook op een vacature die inmiddels dicht is. */
export interface WerkerReactie {
  vacatureId: string;
  titel: string;
  bedrijf: string;
  at: string;
  open: boolean;
}

export function bedrijfReactie(r: VacatureReactie): BedrijfReactie {
  return {
    naam: r.naam,
    ...(r.plaats ? { plaats: r.plaats } : {}),
    motivatie: r.motivatie,
    ...(r.telefoon ? { telefoon: r.telefoon } : {}),
    ...(r.email ? { email: r.email } : {}),
    at: r.at,
    prijsCents: r.prijsCents,
  };
}
