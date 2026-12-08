import { KIND_REGELS } from "@/lib/jongeren/regels";

// ---------------------------------------------------------------------------
// Toestemming van een ouder of voogd voor een jongere onder de 16 (7 dec 2026). Puur: los te testen.
//
// Waarom: wie jonger is dan 16 kan niet zelf een arbeidsovereenkomst sluiten (Burgerlijk Wetboek 7:612: vanaf 16 wel) en
// kan niet zelf toestemming geven voor het bewaren van zijn gegevens (Uitvoeringswet AVG: 16 jaar). Zonder bevestigde
// toestemming plant de app een jongere van 13, 14 of 15 nergens in (lib/jongeren/poort.ts).
// De ouder krijgt een mail met een eigen link, leest wat de jongere mag en bevestigt met zijn naam. Wij bewaren naam,
// mailadres en het moment; de code uit de link alleen als hash.
// ---------------------------------------------------------------------------

export interface OuderToestemming {
  naam: string;
  email: string;
  /** sha256 van de code in de link */
  codeHash: string;
  gevraagd: string;
  /** moment van bevestigen door de ouder; null = nog niet */
  bevestigd: string | null;
  /** de naam die de ouder zelf intypte bij het bevestigen */
  bevestigdNaam: string | null;
  ingetrokken: string | null;
}

/** De link blijft 14 dagen geldig; daarna vraagt de jongere een nieuwe aan. */
export const OUDER_LINK_DAGEN = 14;

export function leesOuderToestemming(v: unknown): OuderToestemming | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Record<string, unknown>;
  const tekst = (x: unknown) => (typeof x === "string" && x ? x : null);
  const naam = tekst(r.naam);
  const email = tekst(r.email);
  const codeHash = tekst(r.codeHash);
  const gevraagd = tekst(r.gevraagd);
  if (!naam || !email || !codeHash || !gevraagd) return null;
  return { naam, email, codeHash, gevraagd, bevestigd: tekst(r.bevestigd), bevestigdNaam: tekst(r.bevestigdNaam), ingetrokken: tekst(r.ingetrokken) };
}

/** Geldt de toestemming: bevestigd en niet ingetrokken. */
export function toestemmingGeldt(t: OuderToestemming | null): boolean {
  return Boolean(t && t.bevestigd && !t.ingetrokken);
}

/** Kan de ouder met deze link nog bevestigen: niet verlopen, niet ingetrokken, nog niet bevestigd. */
export function linkBruikbaar(t: OuderToestemming | null, nu: Date): boolean {
  if (!t || t.bevestigd || t.ingetrokken) return false;
  const gevraagd = Date.parse(t.gevraagd);
  return Number.isFinite(gevraagd) && nu.getTime() - gevraagd <= OUDER_LINK_DAGEN * 86_400_000;
}

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Een naam van een mens: 3 tot 80 tekens, geen cijfers, geen regeleinden, geen adres. */
export const NAAM = /^[\p{L}][\p{L} .'’-]{2,79}$/u;

/** Controleert wat de jongere invult over zijn ouder; geeft een foutzin of null. */
export function controleerOuder(naam: string, email: string, eigenEmail: string): string | null {
  // alleen een naam: letters, spaties, punt, streepje en apostrof, hooguit 80 tekens. De naam komt in de aanhef van een
  // mail van ZekerFlex aan een adres dat de jongere zelf opgeeft; een link of een extra regel hoort daar nooit in.
  if (!NAAM.test(naam.trim()) || !/\s/.test(naam.trim())) return "Vul de voornaam en achternaam van je ouder of voogd in.";
  if (email.trim().length > 200) return "Vul het e-mailadres van je ouder of voogd in.";
  if (!MAIL.test(email.trim())) return "Vul het e-mailadres van je ouder of voogd in.";
  if (email.trim().toLowerCase() === eigenEmail.trim().toLowerCase()) return "Vul het e-mailadres van je ouder of voogd in, niet dat van jezelf.";
  return null;
}

/** Wat de jongere mag, in gewone taal voor de ouder (de grenzen uit lib/jongeren/regels.ts). */
export function regelsVoorOuder(klasse: "13-14" | "15"): string[] {
  const r = KIND_REGELS[klasse];
  return [
    "Alleen licht werk dat het bedrijf geschikt heeft verklaard voor deze leeftijd: geen machines, geen gevaarlijke stoffen, niet zwaar tillen, geen kassa, geen alcohol. Er is altijd een volwassene bij.",
    r.schooldagUur === 0 ? `Niet op een schooldag. Op een andere dag hooguit ${r.vrijeDagUur} uur.` : `Op een schooldag hooguit ${r.schooldagUur} uur, op een andere dag hooguit ${r.vrijeDagUur} uur.`,
    `In een schoolweek hooguit ${r.schoolweekUur} uur, in een vakantieweek hooguit ${r.vakantieweekUur} uur.`,
    `Alleen tussen 07:00 en 19:00, niet op zondag en hooguit ${r.dagenPerWeek} dagen per week.`,
    `Hooguit ${r.vakantieweken} vakantieweken per jaar, waarvan ${r.aaneen} achter elkaar.`,
    klasse === "15" ? "In loondienst via een uitzendbureau, met minstens het wettelijke minimumjeugdloon. Nooit als zelfstandige." : "In loondienst via een uitzendbureau, met het loon dat in het contract staat (voor 13 en 14 jaar kent de wet geen minimumloon). Nooit als zelfstandige.",
  ];
}
