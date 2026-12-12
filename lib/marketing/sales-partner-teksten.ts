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
  kop: vt("Meld je aan als salesmedewerker"),
  intro: vt("€ 30 per bedrijf dat jij aanbrengt en 8 uur laat werken. Geen vaste uren, geen target. Laat je gegevens achter."),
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
  vt("1. Registreer de lead"),
  vt("Je vindt een zaak die mensen tekortkomt (café, winkel, magazijn, schoonmaak) en zet hem in je salesdashboard, vóór je belt of langsgaat. Dat bedrijf is dan jouw lead."),
  vt("2. Doe de pitch en mail de uitnodiging"),
  vt("Je belt of loopt binnen, met het script uit het dashboard. Zegt de zaak ja, dan mail je vanuit het dashboard de uitnodiging. Meldt het bedrijf zich via die link aan, dan staat het vanzelf op jouw naam."),
  vt("3. Acht gewerkte uren, € 30 voor jou"),
  vt("Het bedrijf plaatst een dienst, een werker doet hem en het bedrijf keurt de uren goed. Zodra er 8 uur is gewerkt, staat je € 30 klaar om te factureren. Niet per uur, geen vast loon: per geslaagde lead."),
  vt("Wat verdien ik precies?"),
  vt("€ 30 per bedrijf dat jij aanbracht, eenmalig, zodra dat bedrijf 8 uur heeft laten werken via ZekerFlex. Tien geslaagde leads in een maand is € 300, dertig is € 900. Alle bedragen zijn exclusief btw."),
  vt("Wanneer tellen de 8 uur?"),
  vt("Zodra het bedrijf de uren heeft goedgekeurd in de app, betaald of nog niet. Let op: een bedrijf dat via een verkoper komt, krijgt geen gratis eerste maand. Beloof die dus niet."),
  vt("Word ik ook per uur of per gesprek betaald?"),
  vt("Nee. Je werkt als zzp'er en verdient per geslaagde lead. Geen vast loon, geen uurtarief, geen target en geen kosten om te beginnen."),
  vt("Wat mag ik wel en niet doen?"),
  vt("Bellen en langsgaan mag. Massamail, WhatsApp- of LinkedIn-berichten aan mensen die je niet kent mogen niet (dat is verboden reclame zonder toestemming). Beloof alleen wat op zekerflex.com staat."),
  vt("Hoe word ik uitbetaald?"),
  vt("Je ziet je leads, hun status en je verdiende bedrag in je salesdashboard. Aan het eind van de maand download je het overzicht en stuur je je zzp-factuur naar uitzendbureau@zekerflex.com. Betaling binnen 14 dagen."),
  vt("Hoe begin ik?"),
  vt("Vul hieronder je gegevens in. Wij bellen of mailen je, zetten je dashboard aan en je kunt dezelfde week beginnen. Je hebt een gratis ZekerFlex-account nodig om in te loggen."),
];
