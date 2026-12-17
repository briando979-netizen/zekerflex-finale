// ---------------------------------------------------------------------------
// Zelf opnieuw een selfie maken voordat een mens kijkt (17 dec 2026, eigenaar: "laat de werker zelf opnieuw een selfie maken
// als de score onder de grens ligt maar de rest goed is"). Puur bestand: wanneer is een nieuwe selfie zinvol, en hoe vaak.
//
// Gemeten over 60 dagen (110 controles met foto's): 6 van de 110 bleven onder 36,3% en een mens keurde er 4 van goed; vaak
// lag het aan licht of een pasfoto van 40 pixels, niet aan de persoon. Een nieuwe selfie kost de werker een
// halve minuut en de beheerder een controle. Hooguit twee keer; daarna beslist een mens, zoals altijd. Onder 36,3% keurt de
// automaat nooit zelf goed: een nieuwe selfie kan alleen de uitslag verbeteren, nooit de regels versoepelen.
// ---------------------------------------------------------------------------

import { kvDelete, kvDeleteStale, kvGet, kvSet } from "@/lib/storage/kv";

/** Zo vaak mag een werker na een uitslag zelf een nieuwe selfie maken, voordat een mens beslist. */
export const SELFIE_OPNIEUW_MAX = 2;

export type HerkansingReden =
  /** de score ligt onder 36,3% (de uitslag "anders") */
  | "laag"
  /** op de selfie was geen bruikbaar gezicht te zien (te klein, te onscherp, te donker, meer dan één gezicht) */
  | "onduidelijk"
  /** de tweede selfie liet het hoofd niet goed draaien (niet gedraaid, platgedrukt, te onzeker, niet recht) */
  | "beweging";

/** Wat van de gezichtscontrole nodig is om te bepalen of een nieuwe selfie zinvol is. */
export interface HerkansingFeiten {
  oordeel: string;
  technisch: boolean;
  probleem?: "pasfoto" | "selfie" | undefined;
  beweging: { oordeel: string };
}

/** De bewegingsuitslagen die een nieuwe selfie kan verhelpen (niet: een andere persoon, of niet beoordeeld). */
const BEWEGING_HERSTELBAAR = new Set(["niet-gedraaid", "onnatuurlijk", "te-onzeker", "geen-gezicht", "niet-recht"]);

/**
 * Waarom een nieuwe selfie zinvol is, of `null`. Een storing (`technisch`) hoort hier nooit bij: dan is het niet aan de werker
 * (die controle wordt later vanzelf opnieuw geprobeerd, lib/onboarding/gezicht-later.ts), en bij een pasfoto die niet te
 * gebruiken was helpt een nieuwe selfie niet.
 */
export function herkansingReden(g: HerkansingFeiten): HerkansingReden | null {
  if (g.technisch) return null;
  if (g.oordeel === "anders") return "laag";
  if (g.oordeel === "onbruikbaar") return g.probleem === "selfie" ? "onduidelijk" : null;
  if ((g.oordeel === "zelfde" || g.oordeel === "twijfel") && BEWEGING_HERSTELBAAR.has(g.beweging.oordeel)) return "beweging";
  return null;
}

// ---- hoeveel keer al opnieuw (per werker, een paar uur) ----

export const SELFIE_POGING_PREFIX = "id-selfie-opnieuw:";
const SLEUTEL = (userId: string) => `${SELFIE_POGING_PREFIX}${userId}`;
/** een teller die zo lang niet bijgewerkt is, telt niet meer (en de opruimtaak wist hem) */
export const SELFIE_POGING_GELDIG_MS = 2 * 60 * 60_000;

interface Teller {
  n: number;
  op: string;
}

/** Hoe vaak deze werker al opnieuw een selfie moest maken; een storing in de opslag telt als "al vaak": dan beslist een mens. */
export async function selfiePogingen(userId: string, nu: Date = new Date()): Promise<number> {
  try {
    const t = await kvGet<Teller>(SLEUTEL(userId));
    if (!t || typeof t.n !== "number" || typeof t.op !== "string") return 0;
    return nu.getTime() - new Date(t.op).getTime() <= SELFIE_POGING_GELDIG_MS ? Math.max(0, Math.floor(t.n)) : 0;
  } catch {
    return SELFIE_OPNIEUW_MAX;
  }
}

/** Eén poging erbij; geeft het nieuwe aantal terug. */
export async function telSelfiePoging(userId: string, nu: Date = new Date()): Promise<number> {
  const n = (await selfiePogingen(userId, nu)) + 1;
  await kvSet(SLEUTEL(userId), { n, op: nu.toISOString() } satisfies Teller);
  return n;
}

/** Na een uitslag die blijft staan (goedgekeurd of naar een mens): de teller weg. Best effort. */
export async function wisSelfiePogingen(userId: string): Promise<void> {
  await kvDelete(SLEUTEL(userId)).catch(() => undefined);
}

/** Voor de opruimtaak: tellers die twee uur niet bijgewerkt zijn. */
export async function ruimSelfiePogingenOp(nu: Date = new Date()): Promise<number> {
  return kvDeleteStale(SELFIE_POGING_PREFIX, new Date(nu.getTime() - SELFIE_POGING_GELDIG_MS));
}
