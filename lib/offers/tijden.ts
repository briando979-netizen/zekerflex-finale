// Andere werktijden bij een reactie (9 dec 2026): een werker kan bij "Flexibel" een deel van de klus voorstellen, bijvoorbeeld
// 10:00–14:00 bij een klus van 09:00 tot 17:00. Dat voorstel staat los in de reactie (CounterOffer.voorgesteld,
// lib/offers/store.ts), zodat het bedrijf het als tijden ziet en niet als losse tekst. De klus zelf verandert er nooit door:
// kiest het bedrijf de werker, dan blijven de tijden van de klus gelden tot ze samen iets anders afspreken.
// Puur: geen database, geen klok. Tijden zijn "HH:MM" in Nederlandse tijd (zoals amsterdamClock ze geeft).

export interface VoorgesteldeTijden {
  van: string;
  tot: string;
}

export type TijdenFout = "vorm" | "buiten" | "volgorde";

export type TijdenUitkomst = { ok: true; tijden: VoorgesteldeTijden | null } | { ok: false; fout: TijdenFout };

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DAG = 24 * 60;

/** "09:30" → 570; iets anders → null. */
export function minutenVan(hhmm: string): number | null {
  const m = HHMM.exec(hhmm);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Hoe lang de klus duurt in minuten, ook over middernacht (22:00–06:00 = 480). Gelijke tijden = een hele dag. */
function lengte(van: number, tot: number): number {
  return (tot - van + DAG) % DAG || DAG;
}

/**
 * Past het voorstel binnen de klus? Over middernacht telt het vanaf de begintijd van de klus (klus 22:00–06:00, voorstel
 * 23:00–03:00 = goed). Het voorstel "de hele klus" geeft `tijden: null`: dan is er niets anders voorgesteld.
 */
export function controleerTijden(klus: VoorgesteldeTijden, voorstel: VoorgesteldeTijden): TijdenUitkomst {
  const kv = minutenVan(klus.van);
  const kt = minutenVan(klus.tot);
  const vv = minutenVan(voorstel.van);
  const vt = minutenVan(voorstel.tot);
  if (kv === null || kt === null || vv === null || vt === null) return { ok: false, fout: "vorm" };
  const duur = lengte(kv, kt);
  const begin = (vv - kv + DAG) % DAG;
  // een eindtijd gelijk aan de begintijd van de klus is alleen goed als de klus precies een hele dag duurt
  const eindRuw = (vt - kv + DAG) % DAG;
  const eind = eindRuw === 0 && duur === DAG ? DAG : eindRuw;
  if (begin >= duur || eind > duur) return { ok: false, fout: "buiten" };
  if (eind <= begin) return { ok: false, fout: "volgorde" };
  if (begin === 0 && eind === duur) return { ok: true, tijden: null };
  return { ok: true, tijden: { van: voorstel.van, tot: voorstel.tot } };
}

/** Een bewaard voorstel uit KV alleen gebruiken als het er echt zo uitziet (oude reacties hebben het veld niet). */
export function geldigeTijden(v: unknown): VoorgesteldeTijden | null {
  if (!v || typeof v !== "object") return null;
  const { van, tot } = v as { van?: unknown; tot?: unknown };
  if (typeof van !== "string" || typeof tot !== "string") return null;
  if (minutenVan(van) === null || minutenVan(tot) === null || van === tot) return null;
  return { van, tot };
}

/** "10:00–14:00" (met een gedachtestreepje, zoals de klustijden elders). */
export const tijdenLabel = (t: VoorgesteldeTijden): string => `${t.van}–${t.tot}`;
