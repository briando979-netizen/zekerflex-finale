// ---------------------------------------------------------------------------
// Typen, vaste adressen en pure hulpjes van het hulpcentrum (components/app/HulpCentrum.tsx).
// Los van lib/hulp/teksten.ts, zodat de browser niet alle vijf talen meekrijgt.
// ---------------------------------------------------------------------------

export interface HulpLink {
  href: string;
  label: string;
}

export interface HulpVraag {
  id: string;
  v: string;
  a: string;
  link?: HulpLink;
}

export interface HulpNieuws {
  id: string;
  /** dag in Amsterdam, JJJJ-MM-DD (voor de volgorde en de stip) */
  dag: string;
  /** dezelfde dag voluit, in de taal van de werker */
  datum: string;
  titel: string;
  tekst: string;
  link?: HulpLink;
}

export interface HulpTeksten {
  knop: string;
  titel: string;
  onder: string;
  zoek: string;
  sluit: string;
  terug: string;
  tabs: { home: string; hulp: string; nieuws: string };
  home: {
    vragen: [string, string];
    handleidingen: [string, string];
    chat: [string, string];
    mail: [string, string];
    feedback: [string, string];
    /** de ZekerFlex community (/community, COMMUNITY_URL) */
    community: [string, string];
    status: { titel: string; ok: string; traag: string; storing: string; onbekend: string };
  };
  hulp: { titel: string; leeg: string; vraagHet: string; alles: string };
  feedback: { titel: string; uitleg: string; veld: string; plaatshouder: string; stuur: string; bezig: string; klaar: string; fout: string; teKort: string };
  nieuws: { titel: string; nieuw: string };
  vragen: HulpVraag[];
  nieuwsItems: HulpNieuws[];
  /** de regel om de rondleiding opnieuw te starten (alleen de versie voor bedrijven; werkers hebben die in hun woordenlijst, lib/i18n/freelancer.ts) */
  rondleiding?: readonly [string, string];
  /**
   * zoeken in de kennisbank op de website (alleen de versie voor bedrijven; de lijst zelf komt uit lib/hulp/kennis-werkgever.ts).
   * De kennisbank is alleen Nederlands: `taal` is het label daarvoor in een app die een andere taal toont.
   */
  kennis?: { titel: string; alles: string; taal?: string };
}

/**
 * Een vraag of artikel uit de kennisbank op de website, compact voor het hulpcentrum van bedrijven (lib/hulp/kennis-werkgever.ts):
 * de kennisbank zelf blijft op de server, de browser krijgt alleen dit.
 */
export interface HulpKennis {
  id: string;
  /** de vraag of de titel van het artikel, zoals op de website (Nederlands) */
  titel: string;
  /** waar het staat, bijv. "Een dienst plaatsen" of "Wet DBA · Uren en tarief" */
  bron: string;
  href: string;
  /** extra woorden om op te vinden (de kopjes en het begin van het antwoord); niet getoond */
  zoek: string;
}

/** Het Helpcentrum voor opdrachtgevers op de website (app/(marketing)/kennis/werkgevers, inhoud in lib/kennis/werkgevers-help.ts). */
export const KENNIS_WERKGEVERS = "/kennis/werkgevers";

/** Het gesprek met ZekerFlex Support openen (components/chat/InboxPage.tsx leest ?support=1). */
export const SUPPORT_CHAT = "/dashboard/berichten?support=1";
/** Hetzelfde voor een bedrijf (de werkgeversapp): de chat is dezelfde, onder /werkgever. */
export const SUPPORT_CHAT_WERKGEVER = "/werkgever/berichten?support=1";
/** Zolang de onboarding loopt, is de chat dicht (lib/onboarding/werker-poort.ts): dan mailen. */
export const SUPPORT_MAIL = "mailto:support@zekerflex.com";

/**
 * De ZekerFlex community, op de site zelf (22 nov 2026, eigenaar; lib/community). Was een Google Groep die leeg bleef en waar
 * bezoekers "geen toegang" zagen. Een interne link: geen nieuw tabblad.
 */
export const COMMUNITY_URL = "/community";
/** localStorage: id van het nieuwste nieuwsbericht dat de werker heeft gezien. */
export const HULP_NIEUWS_GEZIEN = "zf-hulp-nieuws";

/** Kleine letters zonder accenten, voor het zoeken (ą → a, ș → s; Cyrillisch blijft). */
function plat(s: string): string {
  return s.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase();
}

/** Vragen waarin elk woord van de zoekterm voorkomt (in de vraag of het antwoord). Leeg = alles. */
export function zoekVragen(vragen: HulpVraag[], zoekterm: string): HulpVraag[] {
  const woorden = plat(zoekterm).split(/\s+/).filter((w) => w.length > 1);
  if (woorden.length === 0) return vragen;
  return vragen.filter((v) => {
    const tekst = plat(`${v.v} ${v.a}`);
    return woorden.every((w) => tekst.includes(w));
  });
}

/**
 * Vragen en artikelen uit de kennisbank waarin elk woord van de zoekterm voorkomt (titel, rubriek of zoektekst); die met alle woorden
 * in de titel eerst, hoogstens `max`. Zonder zoekterm niets: dan toont het hulpcentrum alleen zijn eigen vragen.
 */
export function zoekKennis(items: readonly HulpKennis[], zoekterm: string, max = 5): HulpKennis[] {
  const woorden = plat(zoekterm).split(/\s+/).filter((w) => w.length > 1);
  if (woorden.length === 0 || max <= 0) return [];
  const inTitel: HulpKennis[] = [];
  const elders: HulpKennis[] = [];
  for (const k of items) {
    const titel = plat(k.titel);
    if (woorden.every((w) => titel.includes(w))) inTitel.push(k);
    else {
      const alles = `${titel} ${plat(k.bron)} ${plat(k.zoek)}`;
      if (woorden.every((w) => alles.includes(w))) elders.push(k);
    }
  }
  return [...inTitel, ...elders].slice(0, max);
}

/** Is er nieuws dat de werker nog niet zag? `gezien` = het id van het nieuwste bericht bij de vorige keer kijken. */
export function heeftNieuwsOngezien(nieuws: HulpNieuws[], gezien: string | null): boolean {
  const nieuwste = nieuws[0];
  return Boolean(nieuwste && nieuwste.id !== gezien);
}
