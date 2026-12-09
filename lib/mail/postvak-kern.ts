// ---------------------------------------------------------------------------
// Beheer → Mailbox: de pure regels van het postvak (ook voor de browser). Welke acties er op een bericht kunnen,
// welke IMAP-vlag daarbij hoort, hoe de lijst gefilterd wordt en hoe een antwoord of doorgestuurd bericht begint.
// Er wordt nooit een mail verwijderd: "afhandelen" verplaatst hem naar de map Afgehandeld.
// ---------------------------------------------------------------------------

export const POSTVAK_ACTIES = ["gelezen", "ongelezen", "ster", "geen-ster", "afhandelen", "terugzetten"] as const;
export type PostvakActie = (typeof POSTVAK_ACTIES)[number];

/** De map waar een afgehandelde mail heen gaat (wordt aangemaakt als hij ontbreekt). */
export const AFGEHANDELD_MAP = "Afgehandeld";

/** De eigen mappen die Beheer kan openen naast het postvak in: sleutel in het adres → naam op de mailserver. */
export const POSTVAK_MAPPEN = { afgehandeld: AFGEHANDELD_MAP } as const;
export type PostvakMap = keyof typeof POSTVAK_MAPPEN;
/** De naam op de mailserver bij ?map=…; undefined voor het postvak in (of een onbekende waarde). */
export function mapVan(waarde: string | null | undefined): string | undefined {
  return waarde && Object.hasOwn(POSTVAK_MAPPEN, waarde) ? POSTVAK_MAPPEN[waarde as PostvakMap] : undefined;
}

/** Bijlagen bij een nieuw bericht: hooguit zoveel bestanden en zoveel bytes samen. */
export const BIJLAGEN_MAX_AANTAL = 5;
export const BIJLAGEN_MAX_BYTES = 8 * 1024 * 1024;

/** Zoveel berichten toont het postvak eerst, en hooguit na "Meer laden". */
export const POSTVAK_EERST = 50;
export const POSTVAK_MAX = 200;

/** De IMAP-opdracht bij een actie; null voor afhandelen en terugzetten (dat is verplaatsen, geen vlag). */
export function vlagOpdracht(actie: PostvakActie): string | null {
  if (actie === "gelezen") return "+FLAGS (\\Seen)";
  if (actie === "ongelezen") return "-FLAGS (\\Seen)";
  if (actie === "ster") return "+FLAGS (\\Flagged)";
  if (actie === "geen-ster") return "-FLAGS (\\Flagged)";
  return null;
}

/** Alleen gelezen, ster en beantwoord mogen gezet of weggehaald worden; \Deleted nooit, dus er verdwijnt niets. */
export function geldigeVlag(opdracht: string): boolean {
  return /^[+-]FLAGS \(\\(Seen|Flagged|Answered)( \\(Seen|Flagged|Answered))*\)$/.test(opdracht);
}

export const POSTVAK_FILTERS =["alles", "ongelezen", "ster", "onbeantwoord"] as const;
export type PostvakFilter = (typeof POSTVAK_FILTERS)[number];
export const POSTVAK_FILTER_TEKST: Record<PostvakFilter, string> = {
  alles: "Alles",
  ongelezen: "Ongelezen",
  ster: "Met ster",
  onbeantwoord: "Nog beantwoorden",
};

export interface PostvakRegel {
  subject: string | null;
  fromName: string | null;
  fromAddress: string | null;
  seen: boolean;
  answered?: boolean;
  flagged?: boolean;
}

/** De berichten die bij het filter en de zoektekst horen (zoekt in onderwerp, naam en adres). */
export function filterPostvak<T extends PostvakRegel>(lijst: T[], filter: PostvakFilter, zoek: string): T[] {
  const q = zoek.trim().toLowerCase();
  return lijst.filter((m) => {
    if (filter === "ongelezen" && m.seen) return false;
    if (filter === "ster" && !m.flagged) return false;
    if (filter === "onbeantwoord" && m.answered) return false;
    if (!q) return true;
    return [m.subject, m.fromName, m.fromAddress].some((v) => (v ?? "").toLowerCase().includes(q));
  });
}

export function telPostvak(lijst: PostvakRegel[]): Record<PostvakFilter, number> {
  return {
    alles: lijst.length,
    ongelezen: lijst.filter((m) => !m.seen).length,
    ster: lijst.filter((m) => m.flagged).length,
    onbeantwoord: lijst.filter((m) => !m.answered).length,
  };
}

const onderwerpMet = (voorvoegsel: string, patroon: RegExp, onderwerp: string | null): string => {
  const o = (onderwerp ?? "").trim();
  return (patroon.test(o) ? o : `${voorvoegsel} ${o}`.trim()).slice(0, 200);
};
export const antwoordOnderwerp = (onderwerp: string | null): string => onderwerpMet("Re:", /^re:/i, onderwerp);
export const doorstuurOnderwerp = (onderwerp: string | null): string => onderwerpMet("Fwd:", /^(fwd?|doorgestuurd):/i, onderwerp);

/** Zoveel tekens van het oorspronkelijke bericht gaan mee in een antwoord of doorgestuurd bericht. */
const CITAAT_MAX = 4000;
const ingekort = (tekst: string): string => {
  const t = tekst.replace(/\r/g, "").trim();
  return t.length > CITAAT_MAX ? `${t.slice(0, CITAAT_MAX).trimEnd()}\n[…]` : t;
};

/** Het oorspronkelijke bericht als citaat onder een antwoord: elke regel met "> " ervoor. */
export function citaat(tekst: string, van: string, wanneer: string): string {
  const kop = wanneer ? `Op ${wanneer} schreef ${van}:` : `${van} schreef:`;
  const regels = ingekort(tekst).split("\n").map((r) => (r ? `> ${r}` : ">"));
  return `\n\n${kop}\n${regels.join("\n")}`;
}

/** Het oorspronkelijke bericht onder een doorgestuurd bericht, met wie het stuurde en wanneer. */
export function doorgestuurd(tekst: string, van: string, wanneer: string, onderwerp: string | null): string {
  const kop = ["---------- Doorgestuurd bericht ----------", `Van: ${van}`, ...(wanneer ? [`Datum: ${wanneer}`] : []), `Onderwerp: ${(onderwerp ?? "").trim() || "(geen onderwerp)"}`];
  return `\n\n${kop.join("\n")}\n\n${ingekort(tekst)}`;
}
