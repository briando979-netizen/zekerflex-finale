// ---------------------------------------------------------------------------
// Welke bijlagen gingen er met een mail mee? (12 dec 2026, eigenaar: "ik wil dat ZekerFlex-mail in het beheer ook bijlagen
// toont".) Het logboek van verzonden mail (lib/mail/store.ts) bewaarde alleen de tekst, dus een factuur als pdf was daar
// onzichtbaar. Van elke mail staan hier de naam, het soort en de grootte van de bijlagen. De inhoud wordt alleen bewaard
// (lib/mail/bijlagen-opslag.ts) van een mail die een beheerder zelf schreef: die opent hij later in het logboek. Loonstroken,
// e-facturen en andere bijlagen die het systeem zelf verstuurt horen niet nog eens in het logboek en staan al elders.
// Puur, zodat de verzender, het beheerscherm en de test het delen.
// ---------------------------------------------------------------------------

export interface BijlageInLog {
  naam: string;
  soort: string;
  bytes: number;
  /** de inhoud staat op het opslagvolume en is in het beheer te openen */
  bewaard?: boolean;
}

/** Van welke soorten mail de inhoud van de bijlagen bewaard wordt: alleen wat een beheerder zelf schreef en verstuurde. */
const MET_INHOUD: ReadonlySet<string> = new Set(["admin-bericht", "sales-outreach"]);
export const bewaartInhoud = (kind: string | undefined): boolean => MET_INHOUD.has(kind ?? "");

interface BijlageBron {
  filename: string;
  contentType?: string | undefined;
  content: string | Uint8Array;
}

/** Hooguit zoveel bijlagen in het logboek; meer staat er nooit op een mail uit het opstelscherm (5). */
const MAX_IN_LOG = 20;

/** De bijlagen van een mail als regels voor het logboek: naam zonder regeleinden, soort, grootte in bytes. */
export function bijlagenVoorLog(bijlagen: readonly BijlageBron[] | undefined): BijlageInLog[] {
  return (bijlagen ?? []).slice(0, MAX_IN_LOG).map((b) => ({
    naam: b.filename.replace(/[\r\n"]/g, "").slice(0, 160) || "bijlage",
    soort: (b.contentType ?? "application/octet-stream").slice(0, 120),
    bytes: typeof b.content === "string" ? new TextEncoder().encode(b.content).length : b.content.length,
  }));
}

/** Een grootte zoals een mens hem leest: 66 kB, 1,2 MB. */
export function grootteTekst(bytes: number): string {
  const n = Math.max(0, Math.floor(Number(bytes) || 0));
  if (n < 1000) return `${n} bytes`;
  if (n < 1_000_000) return `${Math.round(n / 1000)} kB`;
  return `${(n / 1_000_000).toFixed(1).replace(".", ",")} MB`;
}

/** Wat het beheerscherm leest uit een bewaard bericht: alleen regels die kloppen, nooit iets anders. */
export function leesBijlagenUitLog(waarde: unknown): BijlageInLog[] {
  if (!Array.isArray(waarde)) return [];
  return waarde
    .filter((b): b is BijlageInLog => Boolean(b) && typeof b === "object" && typeof (b as BijlageInLog).naam === "string" && Number.isFinite((b as BijlageInLog).bytes))
    .map((b) => ({ naam: b.naam, soort: typeof b.soort === "string" ? b.soort : "application/octet-stream", bytes: b.bytes, ...(b.bewaard === true ? { bewaard: true } : {}) }));
}
