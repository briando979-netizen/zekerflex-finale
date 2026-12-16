// ---------------------------------------------------------------------------
// Wat een geldig EU-btw-nummer op het freelancerprofiel zet (16 dec 2026, een zzp'er uit Polen). Eén bron voor de
// onboarding (lib/onboarding/verify.ts) en het later invullen bij Zakelijke gegevens (PUT /api/me/fiscal): zonder
// KVK-nummer telt het btw-nummer als inschrijving, en het fiscale land is het land van het btw-nummer (niet het woonadres,
// lib/matching/onderneming.ts). Het land bepaalt de matching en de btw op de factuur (lib/billing/self-billing.ts: een
// werker uit Polen krijgt "btw verlegd", een werker met land NL 21%). Puur: geen prisma, geen kv.
// ---------------------------------------------------------------------------

/** Het land van het profiel (ISO) bij een VIES-landcode: Griekenland is EL in VIES maar GR bij ISO; Noord-Ierland (XI) valt onder GB. */
export function landVanVies(code: string): string {
  const c = code.toUpperCase();
  return c === "EL" ? "GR" : c === "XI" ? "GB" : c;
}

/** Een tijdelijk KVK-nummer op het profiel ("pending-…" of "vat-…"): geen echte inschrijving. */
export function isPlaatshouderKvk(kvk: string | null | undefined): boolean {
  return /^(vat|pending)-/i.test((kvk ?? "").trim());
}

/** Het KVK-nummer van een profiel dat zijn inschrijving op een btw-nummer baseert (kvkNumber is verplicht en uniek). */
export function btwPlaatshouderKvk(vatNumber: string): string {
  return `vat-${vatNumber}`;
}

/** De velden van het profiel bij een VIES-uitkomst, zoals de onboarding ze zet: nummer, geldig of niet, en het land van het nummer. */
export function viesProfielVelden(vat: { vatNumber: string; countryCode: string; status: string }): { vatNumber: string; vatValid: boolean; country: string } {
  return { vatNumber: vat.vatNumber, vatValid: vat.status === "valid", country: landVanVies(vat.countryCode) };
}

/** Wat er bovenop de btw-vlag (vatValid) van een profiel moet veranderen. */
export interface ProfielBtwExtra {
  vatNumber: string;
  country: string;
  kvkNumber: string;
}

/**
 * Wat er bij een opgeslagen btw-stand (de fiscale gegevens na de VIES-controle) op het profiel hoort, bovenop de vlag
 * `vatValid` die de route altijd synchroniseert; null = niets extra's.
 * - Een echt KVK-nummer op het profiel: alleen de vlag, zoals altijd (het land volgt dan de inschrijving).
 * - Zonder echt KVK-nummer en met een geldig EU-btw-nummer: het nummer, het land van het nummer (een Nederlands nummer
 *   houdt NL) en de plaatshouder-KVK, zoals de onboarding. Ook als de controle even onbereikbaar was maar het nummer al
 *   geldig stond: dat herstelt een profiel waar het land nooit werd gezet.
 * - Een gewist, ongeldig of nog niet gecontroleerd nummer: niets extra's (de vlag gaat uit, het land blijft).
 */
export function btwProfielExtra(profielKvk: string | null | undefined, f: { vatNumber: string | null; vatValid: boolean }): ProfielBtwExtra | null {
  if (!isPlaatshouderKvk(profielKvk)) return null;
  if (!f.vatValid || !f.vatNumber) return null;
  // het nummer is al door VIES goedgekeurd (vatValid): de eerste twee letters zijn dus een EU-landcode
  const vat = f.vatNumber.replace(/[\s.-]/g, "").toUpperCase();
  const m = /^([A-Z]{2})[A-Z0-9]{2,12}$/.exec(vat);
  if (!m) return null;
  return { vatNumber: vat, country: landVanVies(m[1] ?? ""), kvkNumber: btwPlaatshouderKvk(vat) };
}
