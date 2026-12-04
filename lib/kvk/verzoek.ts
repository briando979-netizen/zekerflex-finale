// ---------------------------------------------------------------------------
// De werker vraagt zelf om een KVK-controle met de hand (3 dec 2026, eigenaar: "als het KVK-tegoed op is moet de onboarding de
// optie geven het met de hand te doen als het mislukt"; anders haken werkers af of kiezen ze uitzendkracht). Lukt de automatische
// controle in stap 3 van de aanmelding niet, dan kiest de werker "Met de hand laten controleren en verder" en gaat hij door. Het
// verzoek staat in Beheer → KVK-controle; een beheerder zoekt het nummer op kvk.nl en keurt het daar goed
// (lib/kvk/handmatig-server.ts). De beheerders krijgen een push.
//   kvk-verzoek:werker:<userId> → KvkVerzoek (per gebruiker: in ERASABLE_KV_PREFIXES)
// Dit bestand is puur (geen prisma of kv): de browser laadt de typen. Het schrijven staat in lib/kvk/verzoek-server.ts.
// ---------------------------------------------------------------------------

export const KVK_VERZOEK_PREFIX = "kvk-verzoek:werker:";

/** Waarom de automatische controle niet lukte. */
export const KVK_MISLUKT_REDENEN = ["tegoed", "storing", "niet-gevonden", "dubbel"] as const;
export type KvkMisluktReden = (typeof KVK_MISLUKT_REDENEN)[number];

/** Wat stap 3 van de aanmelding over het KVK-nummer terugkrijgt; null = geen KVK-nummer ingevuld (of een btw-nummer). */
export type KvkUitkomst = { stand: "geldig" } | { stand: "mislukt"; reden: KvkMisluktReden };

export interface KvkVerzoek {
  kvkNumber: string;
  reden: KvkMisluktReden;
  /** ISO: wanneer de werker het vroeg (blijft staan als hij hetzelfde nummer nog eens instuurt) */
  op: string;
}

export function isMisluktReden(v: unknown): v is KvkMisluktReden {
  return typeof v === "string" && (KVK_MISLUKT_REDENEN as readonly string[]).includes(v);
}

/** Wat Beheer bij het verzoek zet. */
export const VERZOEK_LABEL: Record<KvkMisluktReden, string> = {
  tegoed: "Vraagt om controle met de hand (KVK-tegoed op)",
  storing: "Vraagt om controle met de hand (register onbereikbaar)",
  "niet-gevonden": "Vraagt om controle met de hand (niet gevonden of niet actief)",
  dubbel: "Nummer staat al op een ander account",
};

/**
 * De reden van een mislukte controle in de aanmelding. `fout`: wat de controle gooide (null = er kwam een antwoord, maar de
 * inschrijving is niet geldig). `limiet` uit kvkLimietVan (lib/kvk/tegoed.ts), `code` de code van een AppError.
 */
export function redenVanMislukt(i: { limiet: "tegoed" | "minuut" | null; code: string | null; fout: boolean }): KvkMisluktReden {
  if (!i.fout) return "niet-gevonden";
  if (i.limiet === "tegoed") return "tegoed";
  if (i.limiet === "minuut") return "storing";
  // het register zei "bestaat niet" of "klopt niet": de werker kan het nummer verbeteren, of het met de hand laten bekijken
  if (i.code === "NOT_FOUND" || i.code === "VALIDATION_FAILED" || i.code === "PRECONDITION_FAILED") return "niet-gevonden";
  return "storing";
}

/**
 * De reden die bij het verzoek komt te staan. "dubbel" bepaalt alleen de server (het nummer staat op een ander profiel); een
 * andere reden van de werker is alleen een label voor Beheer, dus die nemen we over als hij geldig is.
 */
export function verzoekReden(i: { opEigenProfiel: boolean; opAnderProfiel: boolean; gevraagd: unknown }): KvkMisluktReden | null {
  if (!i.opEigenProfiel) return i.opAnderProfiel ? "dubbel" : null;
  return isMisluktReden(i.gevraagd) && i.gevraagd !== "dubbel" ? i.gevraagd : "storing";
}

/**
 * De teksten van het paneel "met de hand" (components/app/KvkHandPaneel.tsx): in de aanmelding uit lib/i18n/auth.ts
 * (onb.kvkHand), op Belasting & werkvorm uit lib/i18n/freelancer.ts (fiscaalForm.kvkHand).
 */
export interface KvkHandTeksten {
  titel: string;
  /** de kop bij een nummer dat al bij een ander account hoort (4 dec 2026, eigenaar) */
  titelDubbel: string;
  reden: Record<KvkMisluktReden, string>;
  uitleg: string;
  knop: string;
  /** de knop bij "dubbel": het verzoek naar Beheer en dan de supportchat */
  contact: string;
  aanpassen: string;
  bezig: string;
}

/**
 * De stand van het KVK-nummer op Belasting & werkvorm (4 dec 2026, eigenaar: daar ook "met de hand"): gecontroleerd, mislukt
 * (met de reden, zoals in de aanmelding) of met de hand aangevraagd. null = geen nummer, of een nummer dat (nog) niet op het
 * profiel staat en ook niet bij een ander account hoort.
 */
export type KvkStandWerker =
  | { stand: "geldig" }
  | { stand: "mislukt"; reden: KvkMisluktReden; nummer: string }
  | { stand: "handmatig"; nummer: string };

/**
 * Puur: de stand uit wat er bekend is, zonder de KVK-dienst te vragen. `heeftInschrijving`: de KVK gaf een antwoord maar de
 * inschrijving is niet actief; `inWacht`: dit nummer wacht op de herkansing (tegoed op of minuutlimiet); `opgegeven`: het
 * nummer waar de herkansing op opgaf (niet gevonden of ongeldig).
 */
export function standVanWerkerKvk(i: {
  nummer: string;
  profielNummer: string | null;
  profielGeldig: boolean;
  heeftInschrijving: boolean;
  opAnderProfiel: boolean;
  verzoek: KvkVerzoek | null;
  inWacht: boolean;
  opgegeven: string | null;
}): KvkStandWerker | null {
  if (!/^\d{8}$/.test(i.nummer)) return null;
  if (i.profielNummer === i.nummer && i.profielGeldig) return { stand: "geldig" };
  if (i.verzoek?.kvkNumber === i.nummer) return { stand: "handmatig", nummer: i.nummer };
  if (i.profielNummer !== i.nummer) return i.opAnderProfiel ? { stand: "mislukt", reden: "dubbel", nummer: i.nummer } : null;
  const reden: KvkMisluktReden = i.inWacht ? "tegoed" : i.heeftInschrijving || i.opgegeven === i.nummer ? "niet-gevonden" : "storing";
  return { stand: "mislukt", reden, nummer: i.nummer };
}

/** Komt er een push aan de beheerders? Alleen bij een nieuw verzoek, niet als de werker hetzelfde nummer nog eens instuurt. */
export function isNieuwVerzoek(oud: KvkVerzoek | null, kvkNumber: string): boolean {
  return !oud || oud.kvkNumber !== kvkNumber;
}
