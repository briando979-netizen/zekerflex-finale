// ---------------------------------------------------------------------------
// Een werker melden bij ZekerFlex (9 dec 2026), vanuit een reactie op een klus, de profielkaart of de lijst Bewaard.
// Het pure deel: de vaste redenen, de controle van wat het bedrijf invult en het bericht dat in het eigen gesprek van het
// bedrijf met Support komt (app/api/werkgever/werker-melden/route.ts, lib/messaging/support-ai.ts supportMelding).
// Een melding is geen blokkade en de werker krijgt er geen bericht over: een medewerker kijkt ernaar.
// ---------------------------------------------------------------------------

export const MELD_REDENEN = ["gedrag", "afspraak", "profiel", "veiligheid", "anders"] as const;
export type MeldReden = (typeof MELD_REDENEN)[number];

/** Minstens een paar woorden uitleg, en niet meer dan in één bericht past. */
export const MELD_TOELICHTING_MIN = 10;
export const MELD_TOELICHTING_MAX = 1000;

export function isMeldReden(x: unknown): x is MeldReden {
  return typeof x === "string" && (MELD_REDENEN as readonly string[]).includes(x);
}

export type MeldControle =
  | { ok: true; reden: MeldReden; toelichting: string }
  | { ok: false; fout: "reden" | "toelichting" };

/** Wat het bedrijf invulde, nagelopen: een bekende reden en een toelichting van MELD_TOELICHTING_MIN tot _MAX tekens. */
export function controleerMelding(invoer: { reden: unknown; toelichting: unknown }): MeldControle {
  if (!isMeldReden(invoer.reden)) return { ok: false, fout: "reden" };
  const toelichting = typeof invoer.toelichting === "string" ? invoer.toelichting.replace(/\r\n?/g, "\n").trim() : "";
  if (toelichting.length < MELD_TOELICHTING_MIN || toelichting.length > MELD_TOELICHTING_MAX) return { ok: false, fout: "toelichting" };
  return { ok: true, reden: invoer.reden, toelichting };
}

export interface MeldTeksten {
  berichtKop: string;
  berichtWerker: string;
  berichtKlus: string;
  berichtReden: string;
  berichtToelichting: string;
  redenen: Record<MeldReden, string>;
}

function vul(sjabloon: string, waarden: Record<string, string>): string {
  return sjabloon.replace(/\{(\w+)\}/g, (_, k: string) => waarden[k] ?? `{${k}}`);
}

/**
 * Het bericht in de supportchat: een kop, de werker (naam zoals het bedrijf hem ziet en zijn id, zodat een medewerker hem
 * terugvindt), de klus als die bekend is, de reden en de toelichting van het bedrijf.
 */
export function meldBericht(
  t: MeldTeksten,
  m: { naam: string; werkerId: string; klus?: { titel: string; id: string } | null; reden: MeldReden; toelichting: string },
): string {
  const regels = [
    t.berichtKop,
    vul(t.berichtWerker, { naam: m.naam, id: m.werkerId }),
    ...(m.klus ? [vul(t.berichtKlus, { titel: m.klus.titel, id: m.klus.id })] : []),
    vul(t.berichtReden, { reden: t.redenen[m.reden] }),
    "",
    t.berichtToelichting,
    m.toelichting,
  ];
  return regels.join("\n");
}
