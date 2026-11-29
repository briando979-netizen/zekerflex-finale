import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De vaste zinnen van het sollicitatieformulier op /over-ons (components/marketing/OpenApplicationForm.tsx, 29 nov 2026). Het
// formulier is een clientonderdeel (useSiteT()); de pagina (server) vertaalt deze zinnen via <SiteZinnen>. Puur bestand.
// Wat het formulier naar de server stuurt (de interesses, de velden) blijft Nederlands en ongewijzigd.
// ---------------------------------------------------------------------------

export const SOLLICITATIE_TEKSTEN = {
  kiesBestand: vt("Kies bestand"),
  anderBestand: vt("Ander bestand"),
  geenBestand: vt("geen bestand gekozen"),
  vinkjeNodig: vt("Zet het vinkje voor akkoord om te kunnen verzenden."),
  motivatieNodig: vt("Schrijf een motivatie of upload een motivatiebrief."),
  mislukt: vt("Verzenden mislukt. Probeer het later opnieuw."),
  geenVerbinding: vt("Geen verbinding. Probeer het later opnieuw."),
  bedankt: vt("Bedankt voor je sollicitatie"),
  bedanktTekst: vt("We hebben je bericht ontvangen en sturen een bevestiging naar je e-mail. Je hoort binnen twee weken van ons."),
  naam: vt("Naam"),
  email: vt("E-mailadres"),
  telefoon: vt("Telefoon (optioneel)"),
  interesse: vt("Waar ligt je interesse?"),
  motivatie: vt("Motivatie"),
  motivatiePlaceholder: vt("Vertel kort waarom je bij ZekerFlex wilt werken en wat je meebrengt. Of laat dit leeg en upload je motivatiebrief hieronder."),
  motivatiebrief: vt("Motivatiebrief (optioneel)"),
  cv: vt("CV (optioneel)"),
  bestandstypen: vt("pdf, Word, jpg, png of txt · max 8 MB"),
  akkoord: vt("Ik ga ermee akkoord dat ZekerFlex mijn gegevens en documenten verwerkt voor deze sollicitatie. Ze worden maximaal 6 maanden bewaard en daarna verwijderd, tenzij ik eerder om verwijdering vraag via {mail}. Zie de {privacy}."),
  privacyverklaring: vt("privacyverklaring"),
  versturen: vt("Versturen…"),
  verstuurKnop: vt("Sollicitatie versturen"),
} as const;

/** De interessegebieden (lib/jobs/skills.ts, JOB_SKILLS): hetzelfde lijstje als vt()-zinnen, zodat ze vertaald te tonen zijn. */
export const SOLLICITATIE_VAARDIGHEDEN: readonly string[] = [
  vt("Softwareontwikkeling"),
  vt("Product en ontwerp"),
  vt("Data en analyse"),
  vt("Beheer van het platform"),
  vt("Klantenservice en gemeenschap"),
  vt("Verkoop en samenwerkingen"),
  vt("Marketing en teksten"),
  vt("Financiën en administratie"),
  vt("Personeel en werving"),
  vt("Wet- en regelgeving en juridisch"),
];

/** Alle zinnen van het formulier bij elkaar, voor <SiteZinnen>. */
export const SOLLICITATIE_ZINNEN: readonly string[] = [...Object.values(SOLLICITATIE_TEKSTEN), ...SOLLICITATIE_VAARDIGHEDEN];
