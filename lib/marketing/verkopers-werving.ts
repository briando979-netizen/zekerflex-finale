import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De wervingspagina voor verkopers, /werken-bij (27 dec 2026, eigenaar: "bekijk salesprofessionals.eu, zo eentje wil ik
// ook voor zekerflex"). Dezelfde opbouw als zo'n wervingssite: geschiktheidstest, rekenvoorbeeld, zo werkt het, wel/niet,
// vacaturekaarten en vragen. Wat erin staat, komt overeen met het belpakket voor verkopers
// (zekerflex-administratie/verkopers-indeed-dec2026): € 30 per bedrijf na 8 goedgekeurde uren, geen kosten om te beginnen,
// betaling binnen 14 dagen na de factuur, en eerlijk dat ZekerFlex net begonnen is. Geen verzonnen reviews of aantallen.
// De bedragen staan hier als plaatshouder ({bedrag}, {uren}); de pagina vult ze uit lib/sales-partner.ts (MODEL_C).
// Puur bestand: de clientonderdelen (VerkoperCheck, VerkoperRekenhulp) lezen hun zinnen hier ook.
// ---------------------------------------------------------------------------

/** Waar de knop "solliciteer" heen gaat: het formulier op de vacature. */
export const SOLLICITEER_PAD = "/werken-bij/verkoper#aanmelden";

/** De drie vragen van "Kom je in aanmerking?". Alle drie ja = je past bij het profiel. */
export const CHECK_VRAGEN: readonly string[] = [
  vt("Werk je als zzp'er met een KvK-nummer, of wil je je inschrijven?"),
  vt("Spreek je goed Nederlands en vind je het leuk om ondernemers te bellen of bij ze binnen te lopen?"),
  vt("Vind je het goed om per aangebracht bedrijf te verdienen, zonder vast loon?"),
];

export const CHECK_TEKSTEN = {
  ja: vt("Ja"),
  nee: vt("Nee"),
  past: vt("Je past bij ons profiel."),
  pastTekst: vt("Vul het formulier in, dan bellen we je om kennis te maken."),
  verder: vt("Ga verder met solliciteren"),
  pastNiet: vt("Dan past verkopen voor ZekerFlex nu waarschijnlijk niet."),
  pastNietTekst: vt("Liever zelf diensten draaien? Als flexwerker kies je zelf je klussen."),
  flexwerk: vt("Bekijk flexwerk"),
  nogNiet: vt("Beantwoord de drie vragen, dan zie je meteen of het past."),
} as const;

export const REKEN_TEKSTEN = {
  label: vt("Bedrijven per maand die {uren} uur laten werken"),
  perMaand: vt("per maand, exclusief btw"),
  geenBelofte: vt("Een rekenvoorbeeld, geen belofte. Je verdient pas als het bedrijf {uren} goedgekeurde uren heeft. Reken voor je eerste {bedrag} op een paar weken."),
} as const;

/** Alle zinnen van de clientonderdelen, voor <SiteZinnen>. */
export const VERKOPER_KLIENT_ZINNEN: readonly string[] = [...CHECK_VRAGEN, ...Object.values(CHECK_TEKSTEN), ...Object.values(REKEN_TEKSTEN)];

/** De branches waar een verkoper het snelst een bedrijf vindt (belpakket: geen beveiliging, daar is een vergunning voor nodig). */
export const BRANCHES: readonly { kop: string; tekst: string }[] = [
  { kop: vt("Horeca"), tekst: vt("Cafés, restaurants en hotels die in het weekend of bij een feestdag handen tekortkomen.") },
  { kop: vt("Logistiek en magazijn"), tekst: vt("Pieken in bestellingen, inventarisatie, laden en lossen.") },
  { kop: vt("Evenementen"), tekst: vt("Opbouw, afbouw, bar en garderobe bij festivals, beurzen en feesten.") },
  { kop: vt("Schoonmaak"), tekst: vt("Extra rondes, vervanging bij ziekte en opleveringen.") },
];

/** De vier punten onder het rekenvoorbeeld. */
export const VERDIENSTEN: readonly { kop: string; tekst: string }[] = [
  { kop: vt("Betaald per bedrijf"), tekst: vt("{bedrag} per bedrijf dat jij aanbracht, eenmalig, zodra het {uren} goedgekeurde uren heeft. Die uren mogen over meer diensten verdeeld zijn.") },
  { kop: vt("Eén factuur per maand"), tekst: vt("Aan het eind van de maand download je je overzicht en stuur je je factuur. Binnen 14 dagen staat het op je rekening.") },
  { kop: vt("Pitch en script staan klaar"), tekst: vt("In je salesdashboard staan de pitch van 30 seconden, de vier stappen en wat wel en niet mag.") },
  { kop: vt("Duidelijk over de kosten"), tekst: vt("Beginnen kost niets: geen licentie, geen startgeld en geen target. Je werkt wel als zzp'er met een KvK-nummer.") },
];

/** Van sollicitatie naar het eerste bedrijf. */
export const STAPPEN: readonly { kop: string; tekst: string }[] = [
  { kop: vt("Solliciteer online"), tekst: vt("Drie minuten: je naam, mail, telefoon en waar je wilt werken.") },
  { kop: vt("Kennismaking"), tekst: vt("We bellen je: wat je verdient, wat we van je vragen en of het past.") },
  { kop: vt("Je dashboard staat aan"), tekst: vt("Je krijgt een link naar je salesdashboard, met de pitch, de vier stappen en de knop om bedrijven uit te nodigen.") },
  { kop: vt("Bellen en binnenlopen"), tekst: vt("Je registreert een bedrijf, belt of loopt binnen en mailt de uitnodiging. Bij {uren} goedgekeurde uren is je {bedrag} binnen.") },
];

export const WEL: readonly string[] = [
  vt("graag belt en binnenloopt bij ondernemers"),
  vt("zelf je tijden wilt bepalen, naast je studie, baan of eigen zaak"),
  vt("ondernemers kent in Amsterdam of Rotterdam, of ze wilt leren kennen"),
  vt("als zzp'er werkt of je wilt inschrijven bij de KvK"),
  vt("liever verdient aan resultaat dan aan uren"),
  vt("eerlijk verkoopt en alleen belooft wat klopt"),
];

export const NIET: readonly string[] = [
  vt("een vast loon of uurloon zoekt"),
  vt("massamail of ongevraagde WhatsApp-berichten wilt sturen"),
  vt("korting of een gratis maand wilt beloven"),
  vt("je niet wilt inschrijven bij de KvK"),
];

/** Extra vragen, bovenop SALES_PARTNER_FAQ (lib/sales-partner.ts). */
export const EXTRA_VRAGEN: readonly { q: string; a: string }[] = [
  {
    q: vt("Is het bedrag gegarandeerd?"),
    a: vt("Nee. Je verdient {bedrag} per bedrijf dat {uren} goedgekeurde uren haalt. Komt een bedrijf niet zo ver, dan verdien je aan dat bedrijf niets. Het rekenvoorbeeld is een voorbeeld, geen belofte."),
  },
  {
    q: vt("Wat kost het om te beginnen?"),
    a: vt("Niets. Geen licentie, geen startgeld en geen abonnement. Je hebt een telefoon, internet en een gratis ZekerFlex-account nodig, en een inschrijving bij de KvK."),
  },
  {
    q: vt("Moet ik koud bellen?"),
    a: vt("Ja, je belt of loopt binnen bij zaken die je nog niet kent. Alleen bedrijven, nooit particulieren. Een eenmanszaak die in het Bel-me-niet-register staat, bel je niet."),
  },
  {
    q: vt("Kan ik vanuit huis werken?"),
    a: vt("Ja. Bellen naar zaken in Amsterdam en Rotterdam kan vanuit heel Nederland. Langsgaan kan alleen ter plekke."),
  },
  {
    q: vt("Werkt het salesdashboard op mijn telefoon of Mac?"),
    a: vt("Ja. Het dashboard is een website: het werkt op elke telefoon, tablet en computer, ook op een Mac. Je hoeft niets te installeren."),
  },
];
