// ---------------------------------------------------------------------------
// Waar een klik heen gaat en uit welke campagne een bezoek komt (12 dec 2026, eigenaar: "hoeveel kan je traceren kwa
// bedrijven, pagina's, links, met de weergaven en kliks ervan ... en anders bouw het in"). Puur en zonder lookbehind:
// de beacon in de browser (components/analytics/AnalyticsBeacon.tsx) en de server (lib/analytics/track.ts) gebruiken
// precies deze regels.
//
// Wat we bewaren bij een klik op een link (meta.naar):
//  - een link binnen ZekerFlex: alleen het pad, zonder ?zoekdeel en zonder #anker;
//  - een link naar buiten: de site plus het pad ("play.google.com/store/apps/details"), ook zonder zoekdeel;
//  - mailto:, tel:, sms: en WhatsApp-links: alleen het soort ("mailto", "tel"), nooit het adres of nummer.
// Een padstuk van 20 of meer tekens [A-Za-z0-9_-] (een token of een id) wordt ":id", zoals in het Caddy-log. Staat er
// daarna nog een e-mailadres of een lang getal (9+ cijfers) in, dan blijft bij een externe link alleen de site over en
// valt een interne link weg.
//
// Wat we bewaren van een campagnelink (meta.bron, meta.campagne): alleen utm_source en utm_campaign in codevorm
// ([a-z0-9_-], hooguit 40 tekens), bijvoorbeeld ?utm_source=tiktok&utm_campaign=kerst. Al het andere valt weg.
// ---------------------------------------------------------------------------

const LANG_STUK = /^[A-Za-z0-9_-]{20,}$/;
const EMAIL = /[^\s@/]+@[^\s@/]+\.[a-z]{2,}/i;
const LANG_GETAL = /\d(?:[\s-]?\d){8,}/;
const MAX_DOEL = 160;
/** Sites waar het pad een telefoonnummer of een persoon is: daar alleen de site. */
const ALLEEN_SITE = new Set(["wa.me", "api.whatsapp.com", "web.whatsapp.com", "t.me"]);

export const BRON_PATROON = "^[a-z0-9][a-z0-9_-]{0,39}$";
const BRON = new RegExp(BRON_PATROON);
/** Wat de server nog aanneemt als meta.naar: een pad, een site met pad, of een soort. */
const DOEL_VORM = /^(?:\/[^\s?#]*|[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?:\/[^\s?#]*)?|mailto|tel|sms)$/;

function schoonPad(pad: string): string {
  return pad
    .split("/")
    .map((stuk) => (LANG_STUK.test(stuk) ? ":id" : stuk))
    .join("/");
}

const persoonlijk = (s: string): boolean => EMAIL.test(s) || LANG_GETAL.test(s);

/**
 * Het doel van een link zoals het bewaard mag worden, of null als er niets te bewaren valt (een anker op dezelfde
 * pagina, javascript:, een kapotte link). `basis` is het adres van de pagina waarop geklikt is.
 */
export function linkDoel(href: string | null | undefined, basis: string): string | null {
  const ruw = (href ?? "").trim();
  if (!ruw || ruw.startsWith("#")) return null;
  let url: URL;
  let thuis: URL;
  try {
    thuis = new URL(basis);
    url = new URL(ruw, thuis);
  } catch {
    return null;
  }
  if (url.protocol === "mailto:") return "mailto";
  if (url.protocol === "tel:") return "tel";
  if (url.protocol === "sms:") return "sms";
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const pad = schoonPad(url.pathname || "/");
  if (url.host === thuis.host) {
    // alleen een ander anker of zoekdeel op dezelfde pagina is geen link ergens heen
    if (url.pathname === thuis.pathname) return null;
    if (persoonlijk(pad)) return null;
    return pad.slice(0, MAX_DOEL);
  }
  const site = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!site.includes(".")) return null;
  if (ALLEEN_SITE.has(site) || persoonlijk(pad) || pad === "/") return site.slice(0, MAX_DOEL);
  return `${site}${pad}`.slice(0, MAX_DOEL);
}

/** Wat de server aanneemt als meta.naar: alleen de vorm die linkDoel maakt, zonder iets persoonlijks. */
export function schoonLinkDoel(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s || s.length > MAX_DOEL || !DOEL_VORM.test(s) || persoonlijk(s)) return null;
  if (s.split("/").some((stuk) => LANG_STUK.test(stuk))) return null;
  return s;
}

/** Is dit doel een link naar buiten ZekerFlex (een site, mailto of tel)? */
export function isExternDoel(doel: string): boolean {
  return !doel.startsWith("/");
}

/** Een campagnecode (utm_source, utm_campaign) in codevorm, of null. Hoofdletters worden klein. */
export function schoonBron(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  return BRON.test(s) ? s : null;
}

/** De campagne uit het zoekdeel van een adres ("?utm_source=tiktok&utm_campaign=kerst"); alleen geldige codes. */
export function leesCampagne(zoekdeel: string | null | undefined): { bron?: string; campagne?: string } {
  const uit: { bron?: string; campagne?: string } = {};
  if (!zoekdeel) return uit;
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(zoekdeel.slice(0, 600));
  } catch {
    return uit;
  }
  const bron = schoonBron(q.get("utm_source"));
  const campagne = schoonBron(q.get("utm_campaign"));
  if (bron) uit.bron = bron;
  if (campagne) uit.campagne = campagne;
  return uit;
}

const BOT_UA = /headless|bot\b|bot\/|crawl|spider|slurp|lighthouse|playwright|puppeteer|phantomjs|python-requests|curl\/|wget\/|node-fetch|axios\/|go-http-client/i;

/**
 * Een zoekmachine, een script of een headless browser (ook ons eigen gereedschap; 28 nov gemeten: de pieken in het
 * bezoek waren eigen HeadlessChrome). Zulke gebeurtenissen krijgen meta.bot en tellen niet mee in Weergaven & kliks.
 * Een verzoek zonder browsernaam merken we niet: dat kan ook een eigen servergebeurtenis zijn.
 */
export function isBotUa(ua: string | null | undefined): boolean {
  return Boolean(ua) && BOT_UA.test(ua ?? "");
}
