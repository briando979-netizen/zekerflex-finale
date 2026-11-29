import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De vaste zinnen van /sales-partner (29 nov 2026): het aanmeldformulier (components/marketing/SalesPartnerForm.tsx, een
// clientonderdeel met useSiteT(); de pagina vertaalt ze via <SiteZinnen>) en de lijsten stappen en vragen uit lib/sales-partner.ts.
// Puur bestand.
// ---------------------------------------------------------------------------

export const SALES_PARTNER_FORM_TEKSTEN = {
  vinkjeNodig: vt("Zet het vinkje voor akkoord."),
  mislukt: vt("Versturen mislukt. Probeer het later opnieuw."),
  netwerkfout: vt("Netwerkfout. Probeer het later opnieuw."),
  bedankt: vt("Bedankt — we nemen contact op"),
  bedanktTekst: vt("Je aanmelding staat genoteerd. We bellen of mailen je doorgaans binnen één werkdag om je op weg te helpen."),
  kop: vt("Meld je aan als sales-partner"),
  intro: vt("Geen vaste uren, geen target — je verdient uit resultaat. Laat je gegevens achter."),
  naam: vt("Naam"),
  email: vt("E-mail"),
  telefoon: vt("Telefoon"),
  optioneel: vt("(optioneel)"),
  regio: vt("Regio"),
  regioVoorbeeld: vt("bv. Groningen, Randstad…"),
  ervaring: vt("Ervaring met sales / je netwerk"),
  ervaringVoorbeeld: vt("bv. horeca-ondernemers in mijn regio, 3 jaar accountmanagement…"),
  motivatie: vt("Motivatie"),
  motivatieVoorbeeld: vt("Vertel kort waarom je dit wilt doen."),
  akkoord: vt("Ik ga akkoord dat ZekerFlex contact met me opneemt over deze aanmelding."),
  versturen: vt("Versturen…"),
  verstuurKnop: vt("Aanmelding versturen"),
} as const;

/** Alle zinnen van het formulier bij elkaar, voor <SiteZinnen>. */
export const SALES_PARTNER_FORM_ZINNEN: readonly string[] = Object.values(SALES_PARTNER_FORM_TEKSTEN);

/**
 * De stappen (HOW_IT_WORKS) en vragen (SALES_PARTNER_FAQ) uit lib/sales-partner.ts, zoals ze met de huidige bedragen luiden: de
 * pagina vertaalt ze met tx(zin) (de zin is de sleutel). Verandert een bedrag of een tekst daar, dan faalt
 * tests/sales-partner-teksten.test.ts tot deze lijst weer gelijk is.
 */
export const SALES_PARTNER_LIJST_ZINNEN: readonly string[] = [
  vt("1. Breng een opdrachtgever binnen"),
  vt("Jij benadert bedrijven die flexkrachten of zzp'ers nodig hebben en zet ze op ZekerFlex. Wij helpen met demo, onboarding en verificatie."),
  vt("2. Ze draaien hun eerste klus"),
  vt("Zodra de eerste dienst is gewerkt en goedgekeurd, heeft ZekerFlex fee verdiend — en krijg jij je aanbrengbonus."),
  vt("3. Je verdient door, elke maand"),
  vt("Zolang die klant flexkrachten inhuurt, krijg jij 20% van de €3,50/uur platformfee — 12 maanden lang, maandelijks uitbetaald."),
  vt("Wanneer word ik betaald?"),
  vt("Je aanbrengbonus van €100 krijg je zodra jouw opdrachtgever zijn eerste klus heeft laten uitvoeren. De doorlopende commissie (20% van de fee) wordt maandelijks uitbetaald over de daadwerkelijk gewerkte uren — dus alleen uit geld dat ZekerFlex echt heeft verdiend."),
  vt("Wat verdien ik ongeveer?"),
  vt("Dat schaalt met hoe actief je klanten zijn. Eén klant die twee mensen 40 uur/week laat werken is ~320 uur/maand → ~€224 per maand uit die ene klant, een jaar lang. Meerdere klanten stapelen op."),
  vt("Zijn er kosten of vaste uren?"),
  vt("Nee. Je werkt als zzp'er, bepaalt zelf je uren en tempo, en er is geen target of boete. Je investeert je tijd; wij betalen uit resultaat."),
  vt("Kan ik ook freelancers aanbrengen?"),
  vt("Ja. Voor elke freelancer die je aanbrengt en die zijn eerste klus voltooit, krijg je €25."),
  vt("Hoe word ik uitbetaald?"),
  vt("Als zzp'er via maandelijkse (self-billing) facturatie. Je ziet je aangebrachte klanten, hun uren en je commissie terug in je partner-overzicht."),
];
