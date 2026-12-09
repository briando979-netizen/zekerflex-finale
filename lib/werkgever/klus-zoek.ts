import { amsterdamToUtc } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Zoeken en filteren in het klussenoverzicht van een bedrijf (app/werkgever/diensten, 9 dec 2026). Naast titel en locatie
// ook op de naam van een werker (ingepland of met een open reactie) en op de kostenplaats, en op een periode (van/tot, in
// Nederlandse tijd). Alles staat in de querystring (?q=&van=&tot=), dus de pagina blijft een servercomponent.
// Privacy: de pagina geeft voor wie alleen reageerde de naam zoals die er al staat (voornaam en eerste letter van de
// achternaam, lib/werkgever/naam.ts); zoeken op een volledige achternaam vindt dus alleen wie al is ingepland.
// Puur bestand: de pagina en de test (tests/klus-zoek.test.ts) gebruiken hetzelfde.
// ---------------------------------------------------------------------------

export interface KlusVoorZoek {
  title: string;
  branch: { name: string; city: string };
  kostenplaats: string | null;
  /** de namen die het bedrijf bij deze klus al ziet: ingeplande werkers voluit, reacties ingekort */
  werkers: readonly string[];
}

const schoon = (s: string) => s.toLocaleLowerCase("nl-NL").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

/** Past de klus bij de zoekopdracht? Elk woord moet ergens voorkomen (titel, vestiging, plaats, kostenplaats of een werker). */
export function klusPastBijZoek(k: KlusVoorZoek, zoek: string): boolean {
  const woorden = schoon(zoek).split(" ").filter(Boolean);
  if (!woorden.length) return true;
  const velden = [k.title, k.branch.name, k.branch.city, k.kostenplaats ?? "", ...k.werkers].map(schoon);
  return woorden.every((w) => velden.some((v) => v.includes(w)));
}

/** Een dag uit de querystring ("2026-12-09"), alleen als die echt bestaat; anders null. */
export function leesDag(raw: unknown): string | null {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const [y, m, d] = v.split("-").map(Number) as [number, number, number];
  if (y < 2000 || y > 2100) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? v : null;
}

/** Van en tot in de goede volgorde (wie ze omdraait, krijgt toch de periode ertussen). */
export function periode(van: string | null, tot: string | null): { van: string | null; tot: string | null } {
  if (van && tot && van > tot) return { van: tot, tot: van };
  return { van, tot };
}

/**
 * De grenzen voor de database: vanaf het begin van de van-dag tot het begin van de dag ná de tot-dag (tot en met), in
 * Nederlandse tijd (de server draait in UTC). Zonder van of tot ontbreekt die grens.
 */
export function periodeGrenzen(van: string | null, tot: string | null): { gte?: Date; lt?: Date } {
  const dag = (s: string, plus = 0) => {
    const [y, m, d] = s.split("-").map(Number) as [number, number, number];
    const t = new Date(Date.UTC(y, m - 1, d + plus));
    return amsterdamToUtc(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  };
  return { ...(van ? { gte: dag(van) } : {}), ...(tot ? { lt: dag(tot, 1) } : {}) };
}

/** Het adres van een tabblad met de filters die aan staan (lege filters vallen weg). */
export function dienstenAdres(tab: string, f: { q?: string; van?: string | null; tot?: string | null }): string {
  const p = new URLSearchParams({ tab });
  if (f.q) p.set("q", f.q);
  if (f.van) p.set("van", f.van);
  if (f.tot) p.set("tot", f.tot);
  return `/werkgever/diensten?${p.toString()}`;
}
