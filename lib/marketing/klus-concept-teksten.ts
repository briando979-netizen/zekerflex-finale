import { vt, type SiteT } from "@/lib/i18n/site";
import type { ShiftCategoryKey } from "@/lib/shifts/category";
import { SJABLOON_NL, type SjabloonTeksten } from "@/lib/shifts/sjabloon-kiezer-teksten";

// ---------------------------------------------------------------------------
// De zinnen van /klus-plaatsen (29 nov 2026): het klusformulier (KlusConcept), de simulatie eronder (KlusSimulatie) en het
// formulier "Liever zonder account?" (KlusAanvraag) zijn clientonderdelen. Ze krijgen hun vertaling via useSiteT(); de pagina
// geeft precies deze zinnen mee met <SiteZinnen zinnen={KLUS_ZINNEN}>. Een zin met een waarde erin heeft een plaatshouder
// ({bedrag}, {plaats}): bedragen en tarieven worden berekend, nooit vertaald. Puur bestand: de onderdelen importeren het ook.
// ---------------------------------------------------------------------------

export const KLUS_CONCEPT_TEKSTEN = {
  // wat we van de website overnamen
  logoVan: vt("Logo van {naam}"),
  functieIngevuld: vt("functie: {functie}"),
  plaatsIngevuld: vt("plaats: {plaats}"),
  omschrijvingIngevuld: vt("een omschrijving over je bedrijf"),
  wijVulden: vt("We vulden in: {lijst}."),
  weinigGevonden: vt("We vonden je website, maar konden er weinig uit halen."),
  functieKiesZelf: vt("Welke functie past, kies je hieronder zelf."),
  klopt: vt("Klopt iets niet? Pas het hieronder aan."),
  andereWebsite: vt("Andere website"),
  websiteNietGelezen: vt("We konden je website nu niet lezen. Vul je klus hieronder zelf in."),
  geenVerbinding: vt("Geen verbinding. Controleer je internet en probeer het opnieuw."),
  // het websiteformulier
  websiteKop: vt("Heb je een website? Dan maken we je klus op maat."),
  websiteUitleg: vt("We lezen de voorpagina en vullen je bedrijfsnaam, de plaats en een passende functie alvast in."),
  websiteLezen: vt("We lezen je website…"),
  websiteKnop: vt("Lees mijn website"),
  geenWebsite: vt("Geen website? Vul je klus hieronder gewoon zelf in."),
  // de velden
  watMoetEr: vt("Wat moet er gebeuren?"),
  kiesFunctie: vt("Kies een functie"),
  naamKlus: vt("Naam van de klus"),
  naamKlusVoorbeeld: vt("Bijv. Opbouw beursstand"),
  omschrijving: vt("Omschrijving"),
  waarWanneer: vt("Waar en wanneer?"),
  plaats: vt("Plaats"),
  plaatsVoorbeeld: vt("Bijv. Utrecht"),
  datum: vt("Datum"),
  van: vt("Van"),
  tot: vt("Tot"),
  pauze: vt("Pauze"),
  geenPauze: vt("Geen pauze"),
  minuten: vt("{p} minuten"),
  hoeveelTarief: vt("Hoeveel en voor welk tarief?"),
  aantalMensen: vt("Aantal mensen"),
  uurtarief: vt("Uurtarief van de kracht"),
  minimum: vt("Het minimum is {bedrag}; daarmee rekenen we."),
  hogerTarief: vt("Een hoger tarief vult je klus sneller."),
  // de kaart en de kosten
  jouwBedrijf: vt("Jouw bedrijf"),
  jeKlus: vt("Je klus"),
  zoZietHij: vt("Zo ziet je klus eruit"),
  zoZienKrachten: vt("Zo zien krachten hem in de ZekerFlex-app."),
  eenPersoon: vt("{n} persoon · {uren} uur per persoon"),
  meerMensen: vt("{n} mensen · {uren} uur per persoon"),
  loonKracht: vt("Loon kracht"),
  loonKrachten: vt("Loon krachten"),
  platformEersteMaand: vt("Platformkosten, eerste maand gratis"),
  totaalEersteMaand: vt("Totaal in je eerste maand, excl. btw"),
  platformUren: vt("Platformkosten, {uren} uur"),
  totaalExcl: vt("Totaal excl. btw"),
  eersteMaandUitleg: vt("Je eerste maand betaal je geen platformkosten, vanaf je eerste dienst. Daarna € 3,50 per gewerkt uur: voor deze klus {bedrag}."),
  aanbod: vt("{aantal} krachten met een ZekerFlex-profiel wonen binnen 25 km van {plaats}."),
  // de knop en wat eronder staat
  geduld: vt("Even geduld…"),
  plaatsKnopWerkgever: vt("Zet deze klus klaar in je account"),
  plaatsKnop: vt("Plaats deze klus met een gratis account"),
  hintVul: vt("Vul de functie, de plaats en een datum vanaf vandaag in."),
  hintWerkgever: vt("Je komt meteen bij Nieuwe dienst, met deze klus al ingevuld. Kies daar je vestiging."),
  hintBrowser: vt("Je klus wacht in deze browser. Na het aanmelden staat hij klaar bij Diensten → Nieuwe dienst. Je betaalt pas als er gewerkt is."),
  // wat er nog ontbreekt: precies de zinnen van conceptOntbreekt (lib/klusconcept/concept.ts), alle combinaties
  vulFunctie: vt("Vul nog in: de functie (of een naam voor de klus)."),
  vulPlaats: vt("Vul nog in: de plaats."),
  vulDatum: vt("Vul nog in: een datum."),
  vulFunctiePlaats: vt("Vul nog in: de functie (of een naam voor de klus) en de plaats."),
  vulFunctieDatum: vt("Vul nog in: de functie (of een naam voor de klus) en een datum."),
  vulPlaatsDatum: vt("Vul nog in: de plaats en een datum."),
  vulAlles: vt("Vul nog in: de functie (of een naam voor de klus), de plaats en een datum."),
  datumVerleden: vt("Kies een datum vanaf vandaag."),
  eindtijd: vt("De eindtijd moet na de begintijd liggen, met ruimte voor de pauze."),
} as const;

/** De functiekiezer (components/app/SjabloonGalerij.tsx): precies de Nederlandse teksten van SJABLOON_NL (lib/shifts/sjabloon-kiezer-teksten.ts). */
export const SJABLOON_TEKSTEN = {
  zoekLabel: vt("Zoek een functie"),
  zoekPlaceholder: vt("Zoek een functie, bijv. kok of magazijn"),
  brancheLabel: vt("Branche"),
  alleBranches: vt("Alle branches"),
  veelgekozen: vt("Veelgekozen"),
  toonAlle: vt("Toon alle {n} functies"),
  toonMinder: vt("Toon minder"),
  // 29 dec 2026 (eigenaar): "vanaf" las als een minimum, en dat is er sinds 26 dec niet meer; het is het voorstel van het sjabloon
  vanaf: vt("voorstel: {bedrag} per uur"),
  gevondenEen: vt("1 functie gevonden"),
  gevondenMeer: vt("{n} functies gevonden"),
  geenResultaat: vt("Geen functie gevonden voor “{zoek}”."),
  eigen: vt("Of vul het zelf in"),
} as const;

/** De branches in de kiezer, en meteen die van de kaart in de simulatie (shiftCategory(…).label heeft dezelfde woorden). */
export const SJABLOON_BRANCHES: Readonly<Record<ShiftCategoryKey, string>> = {
  retail: vt("Retail"),
  horeca: vt("Horeca"),
  logistiek: vt("Logistiek"),
  productie: vt("Productie & industrie"),
  schoonmaak: vt("Schoonmaak"),
  evenement: vt("Evenement"),
  promotie: vt("Promotie & sales"),
  beveiliging: vt("Beveiliging"),
  zorg: vt("Zorg"),
  kinderopvang: vt("Kinderopvang & onderwijs"),
  kantoor: vt("Kantoor"),
  bouw: vt("Bouw & techniek"),
  auto: vt("Auto & fiets"),
  agrarisch: vt("Land- & tuinbouw"),
  algemeen: vt("Overig"),
};

/** De teksten van de functiekiezer in de taal van de bezoeker; wat niet vertaald is, blijft zoals SJABLOON_NL het heeft. */
export function sjabloonTeksten(tx: SiteT): SjabloonTeksten {
  const branches = Object.fromEntries(Object.entries(SJABLOON_BRANCHES).map(([sleutel, nl]) => [sleutel, tx(nl)])) as Record<ShiftCategoryKey, string>;
  return {
    ...SJABLOON_NL,
    zoekLabel: tx(SJABLOON_TEKSTEN.zoekLabel),
    zoekPlaceholder: tx(SJABLOON_TEKSTEN.zoekPlaceholder),
    brancheLabel: tx(SJABLOON_TEKSTEN.brancheLabel),
    alleBranches: tx(SJABLOON_TEKSTEN.alleBranches),
    veelgekozen: tx(SJABLOON_TEKSTEN.veelgekozen),
    toonAlle: tx(SJABLOON_TEKSTEN.toonAlle),
    toonMinder: tx(SJABLOON_TEKSTEN.toonMinder),
    vanaf: tx(SJABLOON_TEKSTEN.vanaf),
    gevondenEen: tx(SJABLOON_TEKSTEN.gevondenEen),
    gevondenMeer: tx(SJABLOON_TEKSTEN.gevondenMeer),
    geenResultaat: tx(SJABLOON_TEKSTEN.geenResultaat),
    eigen: tx(SJABLOON_TEKSTEN.eigen),
    branches,
  };
}

export const KLUS_SIMULATIE_TEKSTEN = {
  // de vijf stappen
  stap1Kop: vt("Je klus staat online"),
  stap1Tekst: vt("Krachten zien hem meteen in de app, met jouw tarief en tijden."),
  stap2Kop: vt("Krachten in de buurt krijgen een melding"),
  stap2MetAantal: vt("{aantal} krachten met een ZekerFlex-profiel wonen binnen 25 km van {plaats}. Wie past, krijgt een melding."),
  stap2Zonder: vt("Wie in de buurt woont en bij de klus past, krijgt een melding op de telefoon."),
  stap3Kop: vt("Een kracht reageert"),
  stap3Tekst: vt("Je ziet het profiel: ervaring, beoordelingen en eerdere klussen."),
  stap4Kop: vt("Jij kiest wie er komt"),
  stap4Tekst: vt("Je bevestigt met één knop. De kracht krijgt meteen bericht met het adres."),
  stap5Kop: vt("Pas na het werk betaal je"),
  stap5Tekst: vt("De kracht dient de uren in en jij keurt ze goed. Pas dan komt de factuur."),
  // het telefoonscherm bij elke stap
  ontdekken: vt("Ontdekken"),
  alles: vt("Alles"),
  inDeBuurt: vt("In de buurt"),
  nieuw: vt("Nieuw"),
  eenKrachtIn: vt("Een kracht in {plaats}"),
  nu: vt("nu"),
  nieuweKlusIn: vt("Nieuwe klus in {plaats}"),
  meldingRegel: vt("{titel} bij {bedrijf} · {wanneer} · {tarief}/u"),
  reactiesOpKlus: vt("Reacties op je klus"),
  voorbeeld: vt("voorbeeld"),
  sanneCijfers: vt("★ 4,8 · 23 klussen gewerkt · 3 km"),
  ervaringIn: vt("Ervaring in {branche}"),
  idGecontroleerd: vt("ID gecontroleerd"),
  wachtOpKeuze: vt("Wacht op jouw keuze"),
  profiel: vt("Profiel"),
  aannemen: vt("Aannemen"),
  sanneKomt: vt("Sanne komt werken"),
  kregAdres: vt("Ze kreeg het adres, de route en jouw contactpersoon."),
  sanneBericht: vt("Top, ik ben er om {tijd}!"),
  welkom: vt("Welkom! Meld je bij de ingang."),
  urenVanSanne: vt("Uren van Sanne"),
  urenGewerkt: vt("{uren} uur gewerkt"),
  goedgekeurd: vt("Goedgekeurd door jou"),
  factuur: vt("Factuur"),
  loonSanne: vt("Loon Sanne"),
  platformkosten: vt("Platformkosten"),
  totaalExcl: vt("Totaal excl. btw"),
  alleenGewerkt: vt("Je betaalt alleen voor gewerkte en goedgekeurde uren."),
  // de kaart eromheen
  simulatie: vt("Simulatie"),
  zoGaatHet: vt("Zo gaat het als je klus online staat"),
  uitleg: vt("Met jouw klus van hierboven. De kracht in dit voorbeeld (Sanne) is verzonnen; zo ziet het er straks in het echt uit."),
  vorige: vt("Vorige"),
  pauze: vt("Pauze"),
  opnieuw: vt("Opnieuw afspelen"),
  speelAf: vt("Speel af"),
  volgende: vt("Volgende"),
  stapVan: vt("Stap {n} van {totaal}: {kop}. {tekst}"),
  voorbeeldscherm: vt("Voorbeeldscherm: {kop}"),
  // shiftCategory(…).label van een klus zonder branche (de lijst met branches staat in SJABLOON_BRANCHES)
  algemeen: vt("Algemeen"),
} as const;

export const KLUS_AANVRAAG_TEKSTEN = {
  versturenMislukt: vt("Versturen lukte niet. Probeer het opnieuw, of mail ons op sales@zekerflex.com."),
  geenVerbinding: vt("Geen verbinding. Controleer je internet en probeer het opnieuw."),
  dank: vt("Dank je, {naam}. We nemen binnen één werkdag contact met je op en zetten je klus samen met je online."),
  liever: vt("Liever zonder account?"),
  laatAchter: vt("Laat je naam en nummer achter. Wij nemen contact op en zetten je klus samen met je online."),
  zetOnline: vt("Zet mijn klus voor me online"),
  kop: vt("Wij zetten je klus voor je online"),
  klusGaatMee: vt("De klus hierboven gaat mee. Telefoon of e-mail is genoeg."),
  naam: vt("Je naam"),
  bedrijf: vt("Bedrijf"),
  telefoon: vt("Telefoonnummer"),
  email: vt("Of je e-mailadres"),
  geduld: vt("Even geduld…"),
  stuur: vt("Stuur mijn klus"),
  privacy: vt("We gebruiken je gegevens alleen om over deze klus contact met je op te nemen. Zie de {privacy}."),
  privacyverklaring: vt("privacyverklaring"),
  // wat er nog ontbreekt: precies de zinnen van aanvraagOntbreekt (lib/klusconcept/aanvraag.ts)
  vulNaam: vt("Vul je naam in."),
  vulBedrijf: vt("Vul de naam van je bedrijf in."),
  vulContact: vt("Vul je telefoonnummer of e-mailadres in, dan kunnen we je bereiken."),
  telefoonFout: vt("Dit telefoonnummer klopt niet. Controleer het, of vul je e-mailadres in."),
  emailFout: vt("Dit e-mailadres klopt niet. Controleer het, of vul je telefoonnummer in."),
} as const;

/** Alle zinnen van /klus-plaatsen voor <SiteZinnen>: het formulier, de functiekiezer, de simulatie en de aanvraag. */
/** Het voorbeeldkaartje (components/marketing/KlusKaart.tsx), zoals de werker de klus in de app ziet. */
export const KLUS_KAART_TEKSTEN = {
  perUur: vt("{bedrag} / uur"),
  verdien: vt("Verdien ~ {bedrag}"),
  uren: vt("{uren} uur"),
} as const;

export const KLUS_ZINNEN: readonly string[] = [
  ...Object.values(KLUS_KAART_TEKSTEN),
  ...Object.values(KLUS_CONCEPT_TEKSTEN),
  ...Object.values(SJABLOON_TEKSTEN),
  ...Object.values(SJABLOON_BRANCHES),
  ...Object.values(KLUS_SIMULATIE_TEKSTEN),
  ...Object.values(KLUS_AANVRAAG_TEKSTEN),
];
