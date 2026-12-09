// ---------------------------------------------------------------------------
// Persoonlijke uitnodigingen voor een klus (9 dec 2026). Een bedrijf nodigt een werker die het al kent (een favoriet of een
// lid van een van zijn groepen) persoonlijk uit voor een bestaande, open klus. De werker ziet hem bij Mijn klussen onder
// "Uitnodigingen" en krijgt een push. Een uitnodiging blijft staan tot de werker reageert of "Nee, bedankt" zegt, tot het
// bedrijf hem intrekt, of tot de klus niet meer beschikbaar is.
// Puur: de soorten, de statusregels, wanneer een klus nog beschikbaar is, de lijst per werker en het dagplafond. Zonder kv of
// prisma (tests/uitnodigingen-kern.test.ts); de opslag staat in lib/uitnodigingen/store.ts, de controles van het bedrijf in
// lib/uitnodigingen/bedrijf.ts. Ook de browser mag dit bestand laden.
// ---------------------------------------------------------------------------

export type UitnodigingStatus = "open" | "gereageerd" | "afgewezen" | "ingetrokken";

export interface Uitnodiging {
  id: string;
  shiftId: string;
  tenantId: string;
  werkerUserId: string;
  /** de gebruiker van het bedrijf die uitnodigde */
  doorUserId: string;
  /** ISO-tijdstip van de uitnodiging */
  op: string;
  status: UitnodigingStatus;
}

/** Waar de push en de werker heen gaan: Mijn klussen, meteen op het tabblad Uitnodigingen. */
export const UITNODIGINGEN_URL = "/dashboard/diensten?tab=uitnodigingen";

/** Hoeveel uitnodigingen één bedrijf per dag (Nederlandse tijd) mag versturen: een rem op misbruik, geen gewone grens. */
export const DAGPLAFOND = 50;

/** Hoeveel verwijzingen de lijst per werker hooguit bewaart (de nieuwste eerst). */
export const MAX_VERWIJZINGEN = 100;

const STATUSSEN: readonly UitnodigingStatus[] = ["open", "gereageerd", "afgewezen", "ingetrokken"];

/** Een id van een uitnodiging, klus of gebruiker zoals hij in een sleutel mag: letters, cijfers, - en _. */
export function isVeiligId(v: unknown): v is string {
  return typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);
}

/** Een record uit de opslag is pas een uitnodiging als alle velden kloppen (oude of kapotte rijen tellen niet mee). */
export function isUitnodiging(v: unknown): v is Uitnodiging {
  if (!v || typeof v !== "object") return false;
  const u = v as Partial<Record<keyof Uitnodiging, unknown>>;
  return (
    isVeiligId(u.id) &&
    isVeiligId(u.shiftId) &&
    isVeiligId(u.tenantId) &&
    isVeiligId(u.werkerUserId) &&
    typeof u.doorUserId === "string" &&
    typeof u.op === "string" &&
    typeof u.status === "string" &&
    (STATUSSEN as readonly string[]).includes(u.status)
  );
}

// --- statusregels ----------------------------------------------------------------------------------------------------

/** reageren: de werker reageerde op de klus; afwijzen: "Nee, bedankt"; intrekken: het bedrijf trekt hem in. */
export type UitnodigingActie = "reageren" | "afwijzen" | "intrekken";

const DOEL: Record<UitnodigingActie, UitnodigingStatus> = { reageren: "gereageerd", afwijzen: "afgewezen", intrekken: "ingetrokken" };

/** De status waar een actie op uitkomt. */
export function doelStatus(actie: UitnodigingActie): UitnodigingStatus {
  return DOEL[actie];
}

/** De status na een actie, of null als die actie nu niet kan: alleen een open uitnodiging verandert nog. */
export function volgendeStatus(huidig: UitnodigingStatus, actie: UitnodigingActie): UitnodigingStatus | null {
  return huidig === "open" ? DOEL[actie] : null;
}

export type GeweigerdReden = "al-open" | "afgewezen" | "gereageerd";

export type UitnodigBesluit = { soort: "nieuw" } | { soort: "opnieuw"; vorige: "ingetrokken" } | { soort: "geweigerd"; reden: GeweigerdReden };

/**
 * Mag het bedrijf deze werker (nog eens) uitnodigen voor deze klus, gezien de uitnodiging die er al ligt? Hooguit één open
 * uitnodiging per klus en werker. Na een eigen intrekking mag het opnieuw; heeft de werker al bedankt of gereageerd, dan niet
 * (geen tweede seintje voor dezelfde klus).
 */
export function magUitnodigen(bestaand: Pick<Uitnodiging, "status"> | null): UitnodigBesluit {
  if (!bestaand) return { soort: "nieuw" };
  const status = bestaand.status;
  if (status === "ingetrokken") return { soort: "opnieuw", vorige: "ingetrokken" };
  if (status === "open") return { soort: "geweigerd", reden: "al-open" };
  return { soort: "geweigerd", reden: status };
}

// --- de klus -----------------------------------------------------------------------------------------------------------

export const OPEN_KLUS_STATUSSEN = ["OPEN", "MATCHING", "PARTIALLY_FILLED"] as const;

export interface KlusStand {
  status: string;
  startsAt: Date;
  positions: number;
  /** aantal plekken dat al bezet is (toewijzingen zonder annulering) */
  bezet: number;
}

/** Beschikbaar voor een uitnodiging: open, nog niet begonnen en met een vrije plek. */
export function klusBeschikbaar(k: KlusStand, nu: Date): boolean {
  return (OPEN_KLUS_STATUSSEN as readonly string[]).includes(k.status) && k.startsAt.getTime() > nu.getTime() && k.bezet < k.positions;
}

/**
 * Komt nooit meer terug: de klus is weg, geannuleerd, afgerond of al begonnen. Dan mag de uitnodiging uit de opslag. Een volle
 * klus valt hier niet onder: zegt iemand af, dan is er weer plek en staat de uitnodiging er weer.
 */
export function klusVoorbij(k: Pick<KlusStand, "status" | "startsAt"> | null, nu: Date): boolean {
  return !k || k.status === "CANCELLED" || k.status === "COMPLETED" || k.startsAt.getTime() <= nu.getTime();
}

/** Ziet de werker deze uitnodiging bij Mijn klussen? Alleen open, bij een beschikbare klus, en nog niet op gereageerd. */
export function toonBijWerker(u: Pick<Uitnodiging, "status">, klus: KlusStand | null, nu: Date, alGereageerd: boolean): boolean {
  return u.status === "open" && !alGereageerd && klus !== null && klusBeschikbaar(klus, nu);
}

// --- de lijst per werker ---------------------------------------------------------------------------------------------

/** Een regel in de lijst van de werker: welke uitnodiging bij welke klus (het record zelf staat per klus en werker). */
export interface UitnodigingVerwijzing {
  id: string;
  shiftId: string;
}

/** De lijst uit de opslag, met alleen geldige regels. */
export function leesVerwijzingen(raw: unknown): UitnodigingVerwijzing[] {
  if (!Array.isArray(raw)) return [];
  const uit: UitnodigingVerwijzing[] = [];
  for (const r of raw as unknown[]) {
    const v = r as Partial<Record<keyof UitnodigingVerwijzing, unknown>> | null;
    if (v && isVeiligId(v.id) && isVeiligId(v.shiftId)) uit.push({ id: v.id, shiftId: v.shiftId });
  }
  return uit;
}

/** De lijst na een nieuwe uitnodiging: één regel per klus (de nieuwste wint), nieuwste eerst, hooguit `max` regels. */
export function voegVerwijzingToe(lijst: readonly UitnodigingVerwijzing[], nieuw: UitnodigingVerwijzing, max = MAX_VERWIJZINGEN): UitnodigingVerwijzing[] {
  return [nieuw, ...lijst.filter((v) => v.shiftId !== nieuw.shiftId)].slice(0, max);
}

// --- dagplafond per bedrijf --------------------------------------------------------------------------------------------

/** De teller van één bedrijf: de dag (Nederlandse tijd, "2026-12-09") en hoeveel uitnodigingen er die dag uitgingen. */
export interface PlafondStand {
  dag: string;
  n: number;
}

export function leesPlafond(raw: unknown): PlafondStand | null {
  const p = raw as Partial<PlafondStand> | null;
  return p && typeof p.dag === "string" && typeof p.n === "number" && Number.isFinite(p.n) ? { dag: p.dag, n: p.n } : null;
}

/** Hoeveel uitnodigingen dit bedrijf vandaag al verstuurde (een teller van een andere dag telt niet). */
export function telVandaag(stand: PlafondStand | null, dag: string): number {
  return stand && stand.dag === dag ? Math.max(0, stand.n) : 0;
}

/** Mag er vandaag nog één bij? */
export function binnenPlafond(stand: PlafondStand | null, dag: string, max = DAGPLAFOND): boolean {
  return telVandaag(stand, dag) < max;
}

/** De teller na één verstuurde uitnodiging. */
export function plafondNa(stand: PlafondStand | null, dag: string): PlafondStand {
  return { dag, n: telVandaag(stand, dag) + 1 };
}

// --- de kiezer van het bedrijf ---------------------------------------------------------------------------------------

/**
 * Wat het bedrijf in de kiezer bij een klus ziet: "kan" (knop Uitnodigen), "open" (al uitgenodigd), "gereageerd", "afgewezen"
 * (de werker bedankte), "ingepland" (staat al op de klus) of "alleenGroep" (een klus alleen voor een groep waar deze werker
 * niet in zit).
 */
export type KiezerStand = "kan" | "open" | "gereageerd" | "afgewezen" | "ingepland" | "alleenGroep";

export interface KiezerKlus {
  id: string;
  titel: string;
  /** ISO */
  startsAt: string;
  /** ISO */
  endsAt: string;
  stand: KiezerStand;
}

/** De stand van een klus in de kiezer uit wat er bekend is; een ingetrokken uitnodiging mag gewoon opnieuw. */
export function kiezerStand(opties: { ingepland: boolean; alleenGroepZonderWerker: boolean; uitnodiging: UitnodigingStatus | null }): KiezerStand {
  if (opties.ingepland) return "ingepland";
  if (opties.alleenGroepZonderWerker) return "alleenGroep";
  const s = opties.uitnodiging;
  return s === "open" || s === "gereageerd" || s === "afgewezen" ? s : "kan";
}
