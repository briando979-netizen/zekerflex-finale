// ---------------------------------------------------------------------------
// De map "Verzonden" in de klantenservice (27 dec 2026, eigenaar: "ik wil uitgaande mails zien"). Het verzendlog
// (lib/mail/store.ts, KV "mail-sent:<id>") bevat de volledige inhoud van elke mail die ZekerFlex verstuurt, ook
// inloglinks, wachtwoordlinks en codes. Een medewerker mag daar nooit iets mee kunnen (een resetlink is een sleutel tot
// het account), dus dit bestand maakt er een veilige rij van:
// - een mail die een persoonlijke link of code bevat (soort verificatie, wachtwoord, code, uitnodiging, …) toont geen tekst;
// - in de andere mails wordt elke link "[link: host]" (geen pad, geen token), een lange sleutel en een losse code van zes
//   cijfers verdwijnen, ook uit het onderwerp;
// - nooit de html, nooit de inhoud van een bijlage (alleen de naam).
// Puur bestand: ook de tests lezen het.
// ---------------------------------------------------------------------------

export type VerzondenStand = "verstuurd" | "mislukt" | "afgemeld" | "teruggekaatst" | "eigen-postbus";

export interface VerzondenRij {
  id: string;
  at: string;
  aan: string[];
  onderwerp: string;
  soort: string;
  stand: VerzondenStand;
  /** de tekst zonder links, sleutels en codes; null als de mail een persoonlijke link of code bevat */
  tekst: string | null;
  bijlagen: string[];
}

/** Het deel van een record uit het verzendlog dat we lezen (lib/mail/store.ts SentRecord). */
export interface VerzondenBron {
  id?: unknown;
  at?: unknown;
  to?: unknown;
  subject?: unknown;
  text?: unknown;
  kind?: unknown;
  delivered?: unknown;
  transport?: unknown;
  error?: unknown;
  suppressed?: unknown;
  bounce?: unknown;
  attachments?: unknown;
}

/** Soorten mail met een persoonlijke link of code: daarvan tonen we nooit de tekst. */
export const GEHEIME_SOORT = /verif|reset|wachtwoord|password|code|otp|uitnodig|invite|passkey|token|magic|login|inlog|tweestap|2fa|overdracht|welcome|account/i;

const LINK = /https?:\/\/[^\s<>"')\]]+/gi;
const LANGE_SLEUTEL = /\b[A-Za-z0-9_-]{24,}\b/g;
const CODE = /\b\d{6}\b/g;
export const MAX_TEKST = 6000;

function hostVan(url: string): string {
  try {
    return new URL(url).hostname || "?";
  } catch {
    return "?";
  }
}

/** Haalt links, lange sleutels en codes van zes cijfers uit een tekst. */
export function schermAf(tekst: string): string {
  return tekst
    .replace(LINK, (url) => `[link: ${hostVan(url)}]`)
    .replace(LANGE_SLEUTEL, "[verborgen]")
    .replace(CODE, "••••••");
}

function standVan(r: VerzondenBron): VerzondenStand {
  if (typeof r.suppressed === "string" && r.suppressed) return "afgemeld";
  if (r.bounce && typeof r.bounce === "object") return "teruggekaatst";
  if (typeof r.error === "string" && r.error) return "mislukt";
  if (r.transport === "mailbox") return "eigen-postbus";
  return r.delivered === false ? "mislukt" : "verstuurd";
}

/** Eén record uit het verzendlog als veilige rij; null bij een onbruikbaar record. */
export function veiligeVerzonden(r: VerzondenBron): VerzondenRij | null {
  const id = typeof r.id === "string" ? r.id : "";
  const at = typeof r.at === "string" ? r.at : "";
  if (!id || !at) return null;
  const soort = typeof r.kind === "string" ? r.kind : "";
  const aan = Array.isArray(r.to) ? r.to.filter((a): a is string => typeof a === "string") : [];
  const onderwerp = schermAf(typeof r.subject === "string" ? r.subject : "");
  const ruw = typeof r.text === "string" ? r.text : "";
  const tekst = GEHEIME_SOORT.test(soort) ? null : schermAf(ruw.length > MAX_TEKST ? `${ruw.slice(0, MAX_TEKST)}…` : ruw);
  const bijlagen = Array.isArray(r.attachments)
    ? r.attachments.map((b) => (b && typeof b === "object" && typeof (b as { naam?: unknown }).naam === "string" ? (b as { naam: string }).naam : "")).filter(Boolean)
    : [];
  return { id, at, aan, onderwerp, soort, stand: standVan(r), tekst, bijlagen };
}

export const STAND_LABEL: Record<VerzondenStand, string> = {
  verstuurd: "Verstuurd",
  mislukt: "Mislukt",
  afgemeld: "Niet verstuurd: afgemeld",
  teruggekaatst: "Teruggekaatst",
  "eigen-postbus": "Alleen in eigen postbus",
};

/** Een e-mailadres om op te zoeken: kort, met een @, geen spaties. */
export function zoekAdres(v: string | null): string | null {
  const a = (v ?? "").trim().toLowerCase();
  return a.length >= 3 && a.length <= 200 && a.includes("@") && !/\s/.test(a) ? a : null;
}
