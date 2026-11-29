import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De vaste zinnen van het nieuwsbriefformulier (components/marketing/NewsletterSignup.tsx, 29 nov 2026): in de voettekst, op
// /nieuwsbrief en op /nog-geen-18. Het formulier is een clientonderdeel (useSiteT()); de pagina's (server) vertalen deze zinnen
// via <SiteZinnen>. Puur bestand.
// ---------------------------------------------------------------------------

export const NIEUWSBRIEF_TEKSTEN = {
  vinkjeEerst: vt("Zet eerst het vinkje voor toestemming."),
  misgegaan: vt("Er ging iets mis. Probeer het later opnieuw."),
  alIngeschreven: vt("Je bent al ingeschreven — je zit goed."),
  bijnaKlaar: vt("Bijna klaar: check je inbox en bevestig je inschrijving."),
  geenVerbinding: vt("Geen verbinding. Probeer het later opnieuw."),
  emailLabel: vt("E-mailadres voor de nieuwsbrief"),
  bezig: vt("Bezig…"),
  inschrijven: vt("Inschrijven"),
  toestemming: vt("Ja, stuur me af en toe nieuws over ZekerFlex. Afmelden kan altijd."),
  zieDe: vt("Zie de {privacy}."),
  privacyverklaring: vt("privacyverklaring"),
} as const;

/** Alle zinnen van het formulier bij elkaar, voor <SiteZinnen>. */
export const NIEUWSBRIEF_ZINNEN: readonly string[] = Object.values(NIEUWSBRIEF_TEKSTEN);

/**
 * De tekst bij het vinkje op /nog-geen-18: precies JONGEREN_TOESTEMMING (lib/marketing/jongeren.ts, dat een gewone constante is en
 * dus niet door het zoekscript gevonden wordt). tests/nog-geen-18.test.ts bewaakt dat de twee gelijk blijven.
 */
export const NIEUWSBRIEF_JONGEREN_TOESTEMMING = vt("Ik ben 16 of 17 jaar en wil een bericht krijgen zodra ik via ZekerFlex aan de slag kan. Afmelden kan altijd.");
