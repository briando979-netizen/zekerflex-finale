// ---------------------------------------------------------------------------
// De filters van Klussen onthouden, per toestel (24 dec 2026, eigenaar: "dingen onthouden, opslaan"). Wie een sortering, een plaats met
// afstand, weekdagen, het soort klus of een snel filter koos, begon bij elk bezoek opnieuw. Nu staat de laatste keuze er weer.
//
// Bewust niet onthouden: het zoekwoord en losse datums (die zijn bij een volgend bezoek verlopen en verbergen dan alles), en het
// minimumtarief en de branches (die komen al uit de voorkeuren van de werker op de server). Puur bestand: het scherm en de test lezen het.
// ---------------------------------------------------------------------------

export const FILTER_SLEUTEL = "zf:klussen-filters";

export const ONTHOUD_SORTERINGEN = ["aanbevolen", "match", "soonest", "pay", "near"] as const;
export type OnthoudSortering = (typeof ONTHOUD_SORTERINGEN)[number];
/** De snelle filters die blijven gelden: "morgen" en "weekend" schuiven vanzelf mee met de dag. */
export const ONTHOUD_SNEL = ["favorites", "replacement", "free", "tomorrow", "weekend"] as const;
export const ONTHOUD_TYPEN = ["freelance", "uitzend"] as const;
export type OnthoudType = (typeof ONTHOUD_TYPEN)[number];

export interface OnthoudenPlaats {
  lat: number;
  lng: number;
  label: string;
  /** 60 = overal */
  maxKm: number;
}

export interface OnthoudenFilters {
  sort: OnthoudSortering | null;
  quick: string[];
  weekdagen: number[];
  typen: OnthoudType[];
  loc: OnthoudenPlaats | null;
}

const isLijst = (v: unknown): v is unknown[] => Array.isArray(v);
const eindig = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function plaatsVan(v: unknown): OnthoudenPlaats | null {
  if (v === null || typeof v !== "object") return null;
  const p = v as Record<string, unknown>;
  if (!eindig(p.lat) || !eindig(p.lng) || !eindig(p.maxKm) || typeof p.label !== "string") return null;
  if (Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180 || p.maxKm < 1 || p.maxKm > 60) return null;
  return { lat: p.lat, lng: p.lng, label: p.label.slice(0, 120), maxKm: p.maxKm };
}

/** Leest wat de browser bewaarde. Alles wat niet klopt (oude versie, met de hand aangepast) valt weg; onleesbaar geeft null. */
export function leesFilters(raw: string | null | undefined): OnthoudenFilters | null {
  if (!raw) return null;
  let d: unknown;
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (d === null || typeof d !== "object") return null;
  const o = d as Record<string, unknown>;
  const sort = (ONTHOUD_SORTERINGEN as readonly unknown[]).includes(o.sort) ? (o.sort as OnthoudSortering) : null;
  const quick = isLijst(o.quick) ? ONTHOUD_SNEL.filter((k) => (o.quick as unknown[]).includes(k)) : [];
  const weekdagen = isLijst(o.weekdagen) ? [...new Set(o.weekdagen.filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= 6))] : [];
  const typen = isLijst(o.typen) ? ONTHOUD_TYPEN.filter((k) => (o.typen as unknown[]).includes(k)) : [];
  return { sort, quick: [...quick], weekdagen, typen: [...typen], loc: plaatsVan(o.loc) };
}

/** De tekst die de browser bewaart. */
export function schrijfFilters(f: OnthoudenFilters): string {
  return JSON.stringify({ sort: f.sort, quick: f.quick, weekdagen: f.weekdagen, typen: f.typen, loc: f.loc });
}
