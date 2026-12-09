// ---------------------------------------------------------------------------
// "Bewaard voor later" (9 dec 2026): het pure deel, zodat de knop (components/werkgever/BewaarKnop.tsx), de lijst op
// /werkgever/bewaard en de opslag (lib/employer/relations.ts) dezelfde regels delen en een test ze zonder database naloopt.
// Een bedrijf bewaart een werker die op een klus reageerde, met een korte eigen notitie, om hem later uit te nodigen.
// ---------------------------------------------------------------------------

/** De notitie bij "bewaard voor later" is kort: een paar woorden om je te herinneren waarom. */
export const BEWAARD_NOTITIE_MAX = 140;

/** De notitie zoals hij wordt opgeslagen: witruimte eraf, hooguit BEWAARD_NOTITIE_MAX tekens, leeg wordt undefined. */
export function bewaardNotitie(raw: string | null | undefined): string | undefined {
  const schoon = (raw ?? "").replace(/\s+/g, " ").trim().slice(0, BEWAARD_NOTITIE_MAX).trim();
  return schoon ? schoon : undefined;
}

function normaal(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Past een bewaarde werker bij de zoekopdracht? Elk woord moet in de naam of de notitie staan (hoofdletters en accenten tellen niet). */
export function bewaardPastBijZoek(w: { naam: string; notitie?: string | undefined }, zoek: string): boolean {
  const woorden = normaal(zoek).split(/\s+/).filter(Boolean);
  if (woorden.length === 0) return true;
  const hooi = normaal(`${w.naam} ${w.notitie ?? ""}`);
  return woorden.every((w2) => hooi.includes(w2));
}
