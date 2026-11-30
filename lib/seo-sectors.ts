// ---------------------------------------------------------------------------
// Sectoren die hun eigen programmatische landingspagina's krijgen
// ("<sector> personeel inhuren" + per stad). Eén sjabloon
// (components/marketing/SectorLanding.tsx) rendert hub + stad-pagina's uit deze
// lijst, zodat een nieuwe sector toevoegen = één entry hieronder. Elke pagina
// combineert sector-copy met échte lokale context (lib/seo-cities.ts), dus geen
// dunne duplicaat-tekst met alleen een woord verwisseld.
// ---------------------------------------------------------------------------

export interface Sector {
  /** route-segment werkgever-kant, bv. "horeca-personeel-inhuren" */
  slug: string;
  /** route-segment werker-kant, bv. "horeca-vacatures" → /horeca-vacatures */
  workerSlug: string;
  /** korte sleutel, bv. "horeca" */
  key: string;
  /** label met hoofdletter, bv. "Horeca" */
  label: string;
  /** enkelvoudige kracht, bv. "horecakracht" (voor FAQ-copy) */
  worker: string;
  /** opsomming van rollen, bv. "bedieners, afwassers, koks, barpersoneel en runners" */
  roles: string;
  /** korte rollen-regel voor de kaartjes op de hub */
  rolesShort: string;
  /** typische piek, bv. "een drukke avond" / "een grote order" */
  peak: string;
  /** schema.org serviceType */
  serviceType: string;
  /** wat het werk inhoudt, in twee gewone zinnen, voor de werkerspagina's (geen cijfers, geen beloftes) */
  werkUitleg: string;
  /** werkerskant, de kop per stad zoals mensen zoeken ("Schoonmaakwerk en vacatures" → "… in Enschede"); standaard "<label> vacatures" */
  werkKop?: string;
  /** werkerskant, de kop van het overzicht; standaard "Werken in de <sector>: vacatures en bijbanen" */
  werkHub?: string;
  /** werkgeverskant, de kop zoals bedrijven zoeken ("Schoonmaakpersoneel inhuren"); standaard "<label> personeel inhuren" */
  inhurenKop?: string;
  /** werkgeverskant, de kop van het overzicht; standaard gelijk aan inhurenKop */
  inhurenHub?: string;
  /** werkgeverskant, het overzicht: de kop boven de functies ("Welke horecakrachten kun je inhuren?"); standaard "Welke <personeel> kun je inhuren?" */
  rollenKop?: string;
  /** werkgeverskant, het overzicht: 4 tot 7 functies, elk met wat de kracht doet, wat in de klus hoort en wanneer je hem nodig hebt (lib/seo-sector-hub.ts) */
  rollen?: SectorRol[];
  /** werkgeverskant, het overzicht: het rekenvoorbeeld onder "Wat kost het?" (lib/seo-sector-hub.ts) */
  voorbeeld?: SectorVoorbeeld;
  /**
   * Eigen vragen van deze branche (30 nov 2026), op het overzicht voor bedrijven én voor werkers: wat de wet of de branche
   * eist (diploma, VOG, vergunning). Alleen feiten met een bron; geen beloftes.
   */
  vragen?: { q: string; a: string }[];
}

/** Eén functie op het overzicht voor bedrijven: gewone zinnen, geen cijfers die we niet kunnen waarmaken. */
export interface SectorRol {
  titel: string;
  /** 2 tot 4 zinnen: wat de kracht doet, wat je in de klus zet, wanneer je hem nodig hebt */
  tekst: string;
}

/** Een klus voor het rekenvoorbeeld: het tarief komt uit de catalogus (lib/shifts/catalogus.ts), de platformkosten uit lib/pricing/tiers.ts. */
export interface SectorVoorbeeld {
  /** sleutel van een sjabloon in lib/shifts/catalogus.ts, voor het richttarief */
  sjabloon: string;
  krachten: number;
  /** gewerkte uren per kracht */
  uren: number;
  /** de klus in een stukje zin: "een drukke avond in de bediening" */
  wat: string;
}

export const SECTORS: Sector[] = [
  {
    slug: "horeca-personeel-inhuren",
    workerSlug: "horeca-vacatures",
    key: "horeca",
    label: "Horeca",
    worker: "horecakracht",
    roles: "bedieners, afwassers, koks, barpersoneel en runners",
    rolesShort: "bediening · keuken · bar · afwas",
    peak: "een drukke avond",
    serviceType: "Horeca flexwerk- en uitzendplatform",
    // 30 nov 2026: de hub voor bedrijven krijgt per functie een stuk tekst (wat de kracht doet, wat in de klus hoort, wanneer je hem nodig hebt)
    rollenKop: "Welke horecakrachten kun je inhuren?",
    rollen: [
      {
        titel: "Bediening en runners",
        tekst:
          "Bediening ontvangt gasten, neemt bestellingen op, serveert uit en rekent af. Een runner brengt vooral gerechten en drankjes van de pass en de bar naar de juiste tafel en ruimt af. Zet in je klus of de kracht eigen tafels krijgt of alleen uitserveert, met welk kassa- of bestelsysteem hij werkt en wat de kleding is. Je zoekt ze bij een volle zaal in het weekend, op een terras dat in de zomer vol zit of als er iemand uit je rooster valt.",
      },
      {
        titel: "Barmedewerkers",
        tekst:
          "Een barmedewerker tapt en schenkt, maakt eenvoudige cocktails, rekent af en houdt de bar schoon, ook als er een rij staat. Noem in de omschrijving om wat voor bar het gaat (een café, een club of een festival), of ervaring met tappen nodig is en welke kleding je verwacht. Je zet barpersoneel in op drukke avonden, bij een evenement of als je vaste barkracht er niet is. Alcohol schenken gebeurt alleen aan mensen van 18 jaar en ouder.",
      },
      {
        titel: "Barista's",
        tekst:
          "Een barista maakt koffie, thee en andere dranken op een professionele machine, schuimt melk op en zet gebak en broodjes klaar. Schrijf erbij met welke machine je werkt en of je ervaring vraagt: sommige zaken eisen dat, andere leren een kracht het snel zelf. Koffiebars en lunchrooms beginnen vroeg, dus de diensten starten vaak in de ochtend. Op zaterdag en zondag is het meestal het drukst.",
      },
      {
        titel: "Koks",
        tekst:
          "Een zelfstandig werkend kok draait een station, bereidt gerechten volgens je kaart, heeft de mise-en-place op tijd klaar en bewaakt de hygiëne (HACCP). Zet in de klus welk station het is, wat voor keuken je hebt en welke ervaring je vraagt. Een koksdiploma is niet wettelijk verplicht, dus opdrachtgevers kijken vooral naar ervaring. Je zoekt een kok als je vaste kok ziek is, bij een grote reservering of in het weekend.",
      },
      {
        titel: "Keukenhulpen",
        tekst:
          "Een keukenhulp bereidt de mise-en-place voor, wast en snijdt groenten, zet sauzen en garnituur klaar, voert de aanwijzingen van de kok uit en controleert leveringen. Vraag in de omschrijving of de kracht met een mes kan werken en noem de kleding, zoals een koksbuis en antislipschoenen. Keukenhulpen beginnen vaak eerder dan de bediening, omdat de voorbereiding vóór de service klaar moet zijn. Je zoekt ze voor een druk diner of een volle reserveringslijst.",
      },
      {
        titel: "Afwassers",
        tekst:
          "Een afwasser spoelt borden, glazen en pannen voor, haalt ze door de machine, zet schone vaat terug en maakt de spoelkeuken aan het eind schoon. Je hoeft geen ervaring te vragen: het is vaak de eerste dienst die iemand in een keuken doet. Noem antislipschoenen en dat het bij de machine warm en vochtig is. Je hebt afwassers nodig bij een druk diner, bij een groot gezelschap of in een hotel of bij een cateraar, waar ook na het ontbijt of de lunch vaat ligt.",
      },
      {
        titel: "Cateringmedewerkers",
        tekst:
          "Een cateringmedewerker bouwt buffetten op, serveert op locatie en ruimt na afloop alles op. Zet in de klus het adres, hoe laat de kracht er moet zijn om op te bouwen en wat de kleding is, bijvoorbeeld een zwarte broek en zwarte schoenen. Je hebt cateringkrachten nodig bij bedrijfsfeesten, bruiloften, vergaderlunches en evenementen, als je zelf te weinig mensen hebt om uit te serveren.",
      },
    ],
    voorbeeld: { sjabloon: "horeca", krachten: 2, uren: 6, wat: "een drukke avond in de bediening" },
    werkUitleg:
      "Je werkt in de bediening, achter de bar, in de keuken of bij de afwas, vaak 's avonds en in het weekend. Bij elke dienst zie je vooraf wat er van je gevraagd wordt, het uurtarief en hoe lang je reist.",
  },
  {
    slug: "logistiek-personeel-inhuren",
    workerSlug: "logistiek-vacatures",
    key: "logistiek",
    label: "Logistiek",
    worker: "magazijnkracht",
    roles: "orderpickers, inpakkers, heftruckchauffeurs en laders",
    rolesShort: "orderpicken · inpakken · heftruck · laden",
    peak: "een piek of een grote order",
    serviceType: "Logistiek flexwerk- en uitzendplatform",
    rollenKop: "Welke logistieke krachten kun je inhuren?",
    rollen: [
      {
        titel: "Orderpickers",
        tekst:
          "Een orderpicker verzamelt orders uit de stellingen met een handscanner of via spraak, telt en scant de producten en zet ze klaar bij het juiste dock. Zet in de klus welk systeem je gebruikt en dat veiligheidsschoenen (S3) verplicht zijn. Voor werk met een elektrische pallettruck vraag je zo nodig een instructie of certificaat. Je hebt orderpickers nodig als er meer bestellingen binnenkomen dan je team aankan, zoals rond de feestdagen of bij acties van webwinkels.",
      },
      {
        titel: "Magazijnmedewerkers",
        tekst:
          "Een magazijnmedewerker lost vrachtwagens, controleert de goederen met de pakbon, zet ze op de juiste plek in de stelling en pickt en pakt orders in. Werk op een heftruck of reachtruck vraagt een heftruckcertificaat; zonder dat werkt de kracht met de hand of een handpallettruck, en dat zet je erbij. Magazijnen beginnen op werkdagen vroeg en werken bij drukte ook 's avonds of in het weekend. In november en december is het meestal het drukst.",
      },
      {
        titel: "Inpakkers",
        tekst:
          "Een inpakker controleert producten, verpakt ze in dozen of zakken, print en plakt verzendlabels en sorteert pakketten per vervoerder. Je hoeft geen ervaring of diploma te vragen, wel nauwkeurigheid: de juiste maat, de juiste kleur, het juiste adres. Webwinkels en fulfilmentbedrijven zoeken de meeste extra inpakkers vóór Sinterklaas, Kerst en Black Friday.",
      },
      {
        titel: "Heftruckchauffeurs",
        tekst:
          "Een heftruckchauffeur laadt en lost vrachtwagens, zet pallets weg op hoogte en brengt goederen naar de productielijn of het dock. Vraag in de klus om een geldig heftruckcertificaat en noem het type truck, want voor een reachtruck of een orderpicktruck is soms een apart certificaat nodig. Je zoekt een heftruckchauffeur als je eigen chauffeur ziek of op vakantie is, of bij een piek in aanvoer of verzending.",
      },
      {
        titel: "Laders en verhuizers",
        tekst:
          "Laders en verhuizers sjouwen dozen en meubels, pakken in en laden en lossen een vrachtwagen of verhuiswagen. Noem in de omschrijving wat er verplaatst wordt, of er trappen of een lift zijn en dat werkschoenen en werkhandschoenen nodig zijn. Je hebt ze nodig bij een verhuizing, bij een grote levering of bij een lading die je met je eigen mensen niet op tijd rond krijgt.",
      },
    ],
    voorbeeld: { sjabloon: "orderpicker", krachten: 3, uren: 8, wat: "een dagdienst orderpicken" },
    // Search Console 22 nov 2026: "vacatures logistiek eindhoven", "logistieke vacatures eindhoven", "logistiek medewerker …"
    werkKop: "Logistieke vacatures",
    werkUitleg:
      "Je werkt als orderpicker, inpakker, lader of heftruckchauffeur in een magazijn of distributiecentrum, vaak in ploegen. Voor werk op een heftruck vraagt een opdrachtgever meestal een heftruckcertificaat; dat staat dan bij de dienst.",
  },
  {
    slug: "schoonmaak-personeel-inhuren",
    workerSlug: "schoonmaak-vacatures",
    key: "schoonmaak",
    label: "Schoonmaak",
    worker: "schoonmaker",
    roles: "schoonmakers, glazenwassers en huishoudelijk medewerkers",
    rolesShort: "kantoor · horeca · glas · oplevering",
    peak: "een extra opdracht",
    serviceType: "Schoonmaak flexwerk- en uitzendplatform",
    rollenKop: "Welke schoonmakers kun je inhuren?",
    rollen: [
      {
        titel: "Kantoorschoonmakers",
        tekst:
          "Een schoonmaker loopt een vaste ronde langs sanitair, keukens, kantines en vloeren, volgens de checklist die jij meegeeft. Zet in de klus welke ruimtes het zijn, hoe laat het gebouw toegankelijk is en of de kracht een sleutel of toegangspas krijgt; kijk dan goed naar de reviews. Kantoren worden vaak vroeg in de ochtend of 's avonds schoongemaakt. Je zoekt extra mensen als je vaste schoonmaker ziek is, bij een extra opdracht of bij een grote schoonmaak.",
      },
      {
        titel: "Schoonmakers voor horeca en sportscholen",
        tekst:
          "Horecazaken en sportscholen maak je meestal schoon na sluitingstijd. Beschrijf in de klus de ruimtes, zoals keuken, zaal, toiletten en kleedkamers, en of de kracht zelf middelen meekrijgt: meestal zorgt de opdrachtgever voor middelen en materiaal. Je zoekt een schoonmaker voor de dag na een evenement, na een verbouwing of als je zaak 's avonds extra druk is geweest.",
      },
      {
        titel: "Housekeeping voor hotels",
        tekst:
          "Housekeeping maakt hotelkamers schoon en op: bedden afhalen en opnieuw opmaken, badkamers poetsen en handdoeken en zeep aanvullen. Zet in de klus de checklist van je hotel, de kamers of de verdieping en wat het uniform is; een hotel rekent vaak met een vaste tijd per kamer. Je hebt extra housekeeping nodig in het weekend, in de vakantie en bij beurzen of congressen in de stad.",
      },
      {
        titel: "Glazenwassers",
        tekst:
          "Een glazenwasser wast ramen en glazen wanden met inwasser en trekker en neemt kozijnen en deuren mee. Werkt de kracht op hoogte, met een hoogwerker of een gevelinstallatie, schrijf dat dan in de klus: daarvoor vraagt een opdrachtgever meestal een bewijs, zoals een IPAF-certificaat, en op een bouwplaats soms een VCA-diploma. Winkels en kantoren laat je het liefst wassen voordat ze opengaan. In de lente en de zomer is er het meeste werk.",
      },
      {
        titel: "Opleveringsschoonmakers",
        tekst:
          "Bij opleveringsschoonmaak maakt de kracht een nieuwbouwpand of een verbouwing bouwschoon voor de oplevering. Noem in de klus het adres, de dag van de oplevering en dat veiligheidsschoenen op de bouwplaats verplicht zijn. Je zoekt extra handen als de oplevering vastligt en er in korte tijd veel schoongemaakt moet worden.",
      },
    ],
    voorbeeld: { sjabloon: "schoonmaak", krachten: 2, uren: 3, wat: "een schoonmaakronde na sluitingstijd" },
    // Search Console 22 nov 2026: "schoonmaakwerk", "werken als schoonmaker", "schoonmaak vacatures enschede",
    // "schoonmakers inhuren", "schoonmaakpersoneel inhuren"
    werkKop: "Schoonmaakwerk en vacatures",
    werkHub: "Schoonmaakwerk: werken als schoonmaker",
    inhurenKop: "Schoonmaakpersoneel inhuren",
    inhurenHub: "Schoonmakers en schoonmaakpersoneel inhuren",
    werkUitleg:
      "Je maakt kantoren, hotelkamers, horecazaken of net opgeleverde woningen schoon, voor het bedrijf dat de klus plaatst: een schoonmaakbedrijf, een hotel of een kantoor. Vaak is dat vroeg in de ochtend of 's avonds na sluitingstijd, en bij elke klus staat wat de opdrachtgever precies vraagt.",
  },
  {
    slug: "evenementen-personeel-inhuren",
    workerSlug: "evenementen-vacatures",
    key: "evenementen",
    label: "Evenementen",
    worker: "eventmedewerker",
    roles: "hosts, hostesses, op- en afbouwers, barmedewerkers en crew",
    rolesShort: "crew · bar · hosting · op- en afbouw",
    peak: "een evenement of festival",
    serviceType: "Evenementen flexwerk- en uitzendplatform",
    rollenKop: "Welke evenementenkrachten kun je inhuren?",
    rollen: [
      {
        titel: "Op- en afbouwcrew",
        tekst:
          "De crew bouwt hekken, vloeren, tenten, podiumdelen en beursstands op en breekt ze na afloop weer af. Zet in de klus het terrein, de starttijd en dat veiligheidsschoenen en werkhandschoenen verplicht zijn; voor werk op hoogte of met een heftruck vraag je een certificaat. Opbouwen gebeurt in de dagen vóór het evenement, afbouwen direct erna, vaak 's nachts of vroeg in de ochtend. Een dienst kan lang duren.",
      },
      {
        titel: "Hosts en hostesses",
        tekst:
          "Een host of hostess ontvangt gasten bij de ingang, vinkt namen af, deelt badges of programma's uit en wijst de weg. Schrijf de dresscode in de klus, welke talen je nodig hebt (op beurzen vaak Nederlands en Engels) en of de kracht sprekers of VIP-gasten begeleidt. Je zoekt hosts voor beurzen, congressen en bedrijfsfeesten, waar het programma bepaalt wanneer de dienst begint en eindigt.",
      },
      {
        titel: "Stewards",
        tekst:
          "Een steward scant tickets, doet polsbandjes om, wijst bezoekers de weg en houdt looproutes en nooduitgangen vrij. Zet in de klus de plek, de duur en dat de kracht lang buiten kan staan. Bij betaald voetbal vraagt de club een erkende stewardopleiding, bij de meeste andere evenementen niet. Stewards werken vooral in het weekend en op feestdagen, van het openen van de poort tot het laatste publiek weg is.",
      },
      {
        titel: "Barmedewerkers voor festivals en evenementen",
        tekst:
          "Barmedewerkers op een evenement tappen en schenken en rekenen af aan een bar die vaak buiten staat. Zet in de klus hoe de bar werkt, bijvoorbeeld met pin, munten of bonnen, en dat alcohol alleen aan mensen van 18 jaar en ouder gaat. Je hebt extra barpersoneel nodig als je verwacht dat het druk wordt, bij een festival of een uitverkochte avond.",
      },
      {
        titel: "Garderobemedewerkers",
        tekst:
          "Een garderobemedewerker neemt jassen en tassen aan, hangt ze op en geeft ze weer mee. Zet in de klus hoe je jassen markeert, of je met bonnetjes of een kassa werkt en hoe lang de dienst duurt. Je hebt een garderobe nodig bij concerten, galadiners en andere evenementen waar bezoekers hun jas kwijt willen.",
      },
    ],
    voorbeeld: { sjabloon: "eventcrew", krachten: 4, uren: 8, wat: "een opbouwdag voor een evenement" },
    werkHub: "Werken op evenementen: vacatures en bijbanen",
    // Search Console 22 nov 2026: "evenementen personeel inhuren" (plek 15,5); de kop als één woord, zoals de schoonmaak
    inhurenKop: "Evenementenpersoneel inhuren",
    werkUitleg:
      "Je helpt bij festivals, beurzen, concerten en bedrijfsfeesten: bij de op- en afbouw, achter de bar, bij de ingang of als host. Het werk zit vaak in het weekend en 's avonds, soms in een paar lange dagen achter elkaar.",
  },
  {
    slug: "retail-personeel-inhuren",
    workerSlug: "retail-vacatures",
    key: "retail",
    label: "Retail",
    worker: "winkelmedewerker",
    roles: "verkoopmedewerkers, vakkenvullers en kassamedewerkers",
    rolesShort: "verkoop · kassa · vakkenvullen",
    peak: "een drukke periode of uitverkoop",
    serviceType: "Retail flexwerk- en uitzendplatform",
    rollenKop: "Welke winkelmedewerkers kun je inhuren?",
    rollen: [
      {
        titel: "Vakkenvullers",
        tekst:
          "Een vakkenvuller pakt rolcontainers uit, vult de schappen, zet producten naar voren, controleert houdbaarheidsdata en ruimt dozen en folie op. Je hoeft geen ervaring te vragen, wel dat de kracht zelfstandig in een vast tempo kan werken en kan tillen. Vakkenvullen gebeurt vaak buiten de drukte: 's avonds, vroeg in de ochtend vóór opening of op zaterdag. Je zoekt extra vullers bij een actie, een nieuwe collectie of als je team het niet bijhoudt.",
      },
      {
        titel: "Kassamedewerkers",
        tekst:
          "Een kassamedewerker scant en rekent af met pin, contant geld of een cadeaukaart, helpt bij vragen over prijzen en retouren en houdt de zelfscankassa's in de gaten. Zet in de klus welk kassasysteem je hebt en dat de kracht bij alcohol en tabak naar een identiteitsbewijs vraagt. Kassadiensten volgen je openingstijden, dus op koopavond, op koopzondag en rond de feestdagen heb je vaak extra krachten nodig.",
      },
      {
        titel: "Verkoopmedewerkers",
        tekst:
          "Een verkoopmedewerker begroet klanten, adviseert, presenteert de collectie, houdt de paskamers bij en rekent af. Beschrijf wat je verkoopt, welke kennis de kracht nodig heeft en welke kleding je verwacht; sommige winkels vragen kleding uit hun eigen collectie. Je zoekt verkoopkrachten voor zaterdagen, koopavonden, de uitverkoop en de maand december.",
      },
      {
        titel: "Inventarisatiemedewerkers",
        tekst:
          "Bij een inventarisatie telt en scant de kracht je voorraad, vaak 's avonds of vroeg in de ochtend vóór de winkel opengaat. Noem in de klus de scanner of het systeem dat je gebruikt, welke ruimtes geteld worden en hoe laat het pand toegankelijk is. Je hebt extra tellers nodig bij een jaarlijkse telling, een verbouwing of de overname van een winkel.",
      },
    ],
    voorbeeld: { sjabloon: "kassa", krachten: 2, uren: 8, wat: "een drukke zaterdag aan de kassa" },
    werkUitleg:
      "Je helpt klanten op de winkelvloer, zit achter de kassa of vult de schappen, overdag, op koopavonden of in het weekend. In drukke tijden, zoals de feestdagen en de uitverkoop, zoeken winkels extra mensen.",
  },
  // 21 nov 2026 (eigenaar: "branches zoals YoungOnes", ook Promotie en Bezorging, met de regio's)
  {
    slug: "promotie-personeel-inhuren",
    workerSlug: "promotie-vacatures",
    key: "promotie",
    label: "Promotie",
    worker: "promotiemedewerker",
    roles: "promotiemedewerkers, samplers, beurspromotors en straatwervers",
    rolesShort: "sampling · beurs · winkel · straat",
    peak: "een actieweek, beurs of productlancering",
    serviceType: "Promotie flexwerk- en uitzendplatform",
    rollenKop: "Welke promotiemedewerkers kun je inhuren?",
    rollen: [
      {
        titel: "Promotiemedewerkers",
        tekst:
          "Een promotiemedewerker spreekt voorbijgangers aan, vertelt kort wat het product of de actie is en deelt folders of kortingsbonnen uit, in winkels, op beurzen of op straat. Zet in de klus waar de actie is, wat de kracht moet kunnen vertellen en welke kleding hij van jou krijgt. Promotiewerk gaat per actie, vaak van donderdag tot en met zaterdag of tijdens een beurs. Een dienst is een dagdeel of een hele dag.",
      },
      {
        titel: "Samplingmedewerkers",
        tekst:
          "Een samplingmedewerker maakt proefmonsters klaar en deelt ze uit, vertelt in een paar zinnen wat het product is en waar het te koop is, en geeft na afloop door hoe het ging. Noem de hygiëneregels van je product, zoals handschoenen, en bij alcohol dat monsters alleen worden uitgedeeld aan mensen van 18 jaar en ouder. Acties zijn vaak kort, bijvoorbeeld een ochtendspits bij een station of een middag in de supermarkt.",
      },
      {
        titel: "Beurspromotors",
        tekst:
          "Een beurspromotor ontvangt bezoekers op je stand, informeert ze en noteert contactgegevens. Zet in de klus de beurs, de dresscode (vaak zakelijke kleding), de talen en welke vragen de kracht moet kunnen beantwoorden. Je zoekt beurspromotors voor de beursdagen zelf, als je eigen team niet de hele dag op de stand kan staan.",
      },
      {
        titel: "Straatwervers",
        tekst:
          "Een straatwerver spreekt mensen op straat of aan de deur aan om donateurs of klanten te werven voor een goed doel of een bedrijf. Beschrijf in de klus de organisatie, wat de kracht wel en niet mag beloven en hoe hij zich herkenbaar maakt, bijvoorbeeld met kleding of een pas. Je zet straatwervers in voor een wervingsactie in een stad of wijk, per dag.",
      },
    ],
    voorbeeld: { sjabloon: "sampling", krachten: 3, uren: 5, wat: "een samplingmiddag in de supermarkt" },
    werkHub: "Promotiewerk: vacatures en bijbanen",
    werkUitleg:
      "Je deelt proefmonsters uit, staat op een beurs of in een winkel om een product te laten zien, of spreekt mensen aan op straat. Je werkt per actie of per dag, vaak in het weekend.",
  },
  {
    slug: "bezorging-personeel-inhuren",
    workerSlug: "bezorging-vacatures",
    key: "bezorging",
    label: "Bezorging",
    worker: "bezorger",
    roles: "bezorgers en koeriers op de fiets, scooter of in een bestelbus",
    rolesShort: "fiets · scooter · bus · pakketten",
    peak: "een drukke avond of de feestdagen",
    serviceType: "Bezorging flexwerk- en uitzendplatform",
    rollenKop: "Welke bezorgers en koeriers kun je inhuren?",
    rollen: [
      {
        titel: "Maaltijdbezorgers",
        tekst:
          "Een maaltijdbezorger haalt bestellingen op, controleert of alles compleet is en brengt ze op de fiets of de scooter naar de klant. Noem in de klus of de kracht zijn eigen vervoer meebrengt of dat van jou gebruikt, en welk rijbewijs nodig is: voor een scooter een rijbewijs AM of B. Maaltijdbezorging draait vooral 's avonds en in het weekend. Je zoekt extra mensen op drukke avonden of rond de feestdagen.",
      },
      {
        titel: "Pakketbezorgers",
        tekst:
          "Een pakketbezorger rijdt een route langs de adressen, overhandigt pakketten en legt zo nodig een handtekening of foto vast. Schrijf in de klus het gebied, of er een bestelbus is (rijbewijs B) en dat de kracht een smartphone met navigatie en mobiel internet nodig heeft. Pakketbezorging is vooral overdag. Vanaf november is het het drukst, met Sinterklaas en Kerst.",
      },
      {
        titel: "Fietskoeriers",
        tekst:
          "Een fietskoerier haalt ritten op bij een winkel, een restaurant of een depot en brengt ze op de fiets of e-bakfiets door de binnenstad. Zet in de klus of de kracht zijn eigen fiets meebrengt of een (bak)fiets van jou gebruikt. Een rijbewijs hoef je niet te vragen. Maaltijdritten zijn 's avonds en in het weekend, pakket- en documentritten overdag.",
      },
      {
        titel: "Koeriers met een bestelbus",
        tekst:
          "Een koerier met een bestelbus brengt grotere zendingen naar klanten in de regio. Zet in de klus of de kracht in jouw bus rijdt, vraag om een rijbewijs B en noem of er getild moet worden. Je zoekt een koerier als je eigen chauffeur ontbreekt of als er meer leveringen zijn dan je bus aankan.",
      },
    ],
    voorbeeld: { sjabloon: "bezorger", krachten: 4, uren: 5, wat: "een drukke avond met maaltijdbezorging" },
    // Search Console 22 nov 2026: "koerier den bosch", "bezorger 's-hertogenbosch", "bezorger inhuren"
    werkKop: "Bezorg- en koerierswerk",
    werkHub: "Werken als bezorger of koerier",
    inhurenKop: "Bezorgers en koeriers inhuren",
    werkUitleg:
      "Je bezorgt maaltijden, boodschappen of pakketten op de fiets, de scooter of in een bestelbus. Wat je nodig hebt, zoals een rijbewijs of een eigen fiets, staat bij de dienst.",
  },
  // 30 nov 2026 (eigenaar: "zorg dat alle branches er staan, bij opdrachtgever en werknemer"): de branches uit
  // lib/shifts/category.ts die nog geen eigen pagina's hadden. Korte labels, want ze staan midden in zinnen
  // ("open bouw-diensten", "voor de tuinbouw"); de volledige naam staat in het menu (lib/marketing/site-nav.ts).
  {
    slug: "productie-personeel-inhuren",
    workerSlug: "productie-vacatures",
    key: "productie",
    label: "Productie",
    worker: "productiemedewerker",
    roles: "productiemedewerkers, inpakkers, machineoperators en kwaliteitscontroleurs",
    rolesShort: "lijnwerk · inpakken · machines · kwaliteit",
    peak: "een grote order of een drukke week",
    serviceType: "Productie flexwerk- en uitzendplatform",
    rollenKop: "Welke productiemedewerkers kun je inhuren?",
    rollen: [
      {
        titel: "Productiemedewerkers aan de lijn",
        tekst:
          "Een productiemedewerker werkt aan de productielijn: producten maken, controleren, inpakken en klaarzetten voor transport. Zet in de klus wat er aan de lijn gebeurt, hoe laat de ploeg begint en welke werkkleding en veiligheidsschoenen nodig zijn. Je zoekt extra mensen bij een grote order, een seizoenspiek of als er in een ploeg mensen uitvallen.",
      },
      {
        titel: "Productiemedewerkers voedingsmiddelen",
        tekst:
          "In de voedingsmiddelenindustrie sorteert, verpakt en controleert de kracht producten volgens de hygiëneregels van je bedrijf. Schrijf in de klus welke regels gelden, zoals haarnetjes, handen wassen en geen sieraden, en of er in een koude ruimte wordt gewerkt. Extra handen zijn vaak nodig rond de feestdagen en in het oogstseizoen.",
      },
      {
        titel: "Machineoperators",
        tekst:
          "Een machineoperator stelt productiemachines in, bedient ze en houdt in de gaten of alles goed loopt. Noem in de klus om welke machines het gaat, welke ervaring je vraagt en of de kracht kleine storingen zelf mag verhelpen. Je zoekt een operator als je vaste operator ziek is of als er een extra ploeg draait.",
      },
      {
        titel: "Inpakkers",
        tekst:
          "Een inpakker pakt producten in, plakt etiketten en maakt pallets klaar voor verzending. Zet in de klus hoeveel er ongeveer ingepakt moet worden en of er zwaar getild moet worden. Inpakwerk is goed in te plannen voor een korte piek, zoals een actie of een grote levering aan een klant.",
      },
      {
        titel: "Kwaliteitscontroleurs",
        tekst:
          "Een kwaliteitscontroleur neemt steekproeven, meet en kijkt producten na, en legt afwijkingen vast volgens jouw procedure. Beschrijf in de klus wat er gecontroleerd wordt, met welke meetmiddelen en hoe afwijkingen gemeld worden. Je zoekt extra controle bij een nieuwe productie, een grote order of een audit.",
      },
    ],
    voorbeeld: { sjabloon: "productie", krachten: 3, uren: 8, wat: "een extra dagploeg aan de productielijn" },
    werkKop: "Productiewerk en vacatures",
    werkHub: "Productiewerk: werken als productiemedewerker",
    inhurenKop: "Productiepersoneel inhuren",
    werkUitleg:
      "Je werkt aan een productielijn, in de voedingsmiddelenindustrie of bij een machine: producten maken, inpakken en controleren, vaak in ploegen. Wat je nodig hebt, zoals veiligheidsschoenen of ervaring met een machine, staat bij de dienst.",
  },
  {
    slug: "bouw-personeel-inhuren",
    workerSlug: "bouw-vacatures",
    key: "bouw",
    label: "Bouw",
    worker: "vakkracht in de bouw",
    roles: "bouwplaatsmedewerkers, schilders, elektromonteurs en installatiemonteurs",
    rolesShort: "bouwplaats · schilderwerk · elektra · installatie",
    peak: "een krappe planning of een oplevering",
    serviceType: "Bouw en techniek flexwerk- en uitzendplatform",
    rollenKop: "Welke vakkrachten voor bouw en techniek kun je inhuren?",
    rollen: [
      {
        titel: "Bouwplaatsmedewerkers",
        tekst:
          "Een bouwplaatsmedewerker helpt de vakmensen op de bouwplaats: materiaal aanvoeren, sjouwen, opruimen en de werkplek veilig houden. Op een bouwplaats vraag je meestal een VCA-diploma; zet dat in de klus, samen met de beschermingsmiddelen zoals veiligheidsschoenen, helm en hesje. Je zoekt extra handen als de planning krap is of als er veel materiaal tegelijk binnenkomt.",
      },
      {
        titel: "Schilders",
        tekst:
          "Een schilder schuurt, plamuurt en schildert binnen- en buitenwerk. Zet in de klus wat er geschilderd wordt, of de kracht eigen gereedschap meebrengt en of er op een steiger of ladder wordt gewerkt. Buitenschilderwerk doe je het liefst in het droge seizoen, en dan is er ook de meeste vraag naar schilders.",
      },
      {
        titel: "Elektromonteurs",
        tekst:
          "Een elektromonteur legt elektrische installaties aan en sluit ze aan in woningen en bedrijfspanden. Vraag in de klus om een passend diploma, zoals een mbo-diploma elektrotechniek, en noem of er een VCA-diploma nodig is. Je zoekt een monteur als je eigen mensen vol zitten of bij een project dat eerder klaar moet.",
      },
      {
        titel: "Installatiemonteurs",
        tekst:
          "Een installatiemonteur legt verwarming, water en ventilatie aan en houdt die installaties bij. Zet in de klus om welke installaties het gaat, welke ervaring je vraagt en of de kracht zijn eigen gereedschap meebrengt. Rond de stookperiode en bij grote nieuwbouwprojecten is er vaak extra werk.",
      },
    ],
    voorbeeld: { sjabloon: "bouwplaats", krachten: 2, uren: 8, wat: "een dag extra handen op de bouwplaats" },
    werkKop: "Bouwvacatures",
    werkHub: "Werken in de bouw en techniek",
    inhurenKop: "Bouwpersoneel inhuren",
    werkUitleg:
      "Je helpt op de bouwplaats, schildert, of legt als monteur elektra, verwarming of water aan, bij bouw- en installatiebedrijven. Voor werk op een bouwplaats vraagt een opdrachtgever meestal een VCA-diploma; dat staat dan bij de dienst.",
  },
  {
    slug: "kantoor-personeel-inhuren",
    workerSlug: "kantoor-vacatures",
    key: "kantoor",
    label: "Administratie",
    worker: "kantoormedewerker",
    roles: "receptionisten, administratief medewerkers, klantenservicemedewerkers en data-entrymedewerkers",
    rolesShort: "receptie · administratie · klantenservice · data-entry",
    peak: "een drukke periode of een vakantie",
    serviceType: "Kantoor en administratie flexwerk- en uitzendplatform",
    rollenKop: "Welke kantoormedewerkers kun je inhuren?",
    rollen: [
      {
        titel: "Receptionisten",
        tekst:
          "Een receptionist ontvangt bezoekers, neemt de telefoon aan en handelt post en pakketjes af. Zet in de klus de openingstijden van de receptie, hoe bezoekers zich melden en welke kleding je verwacht. Je zoekt een receptionist bij ziekte of vakantie van je vaste kracht, of bij een evenement of open dag.",
      },
      {
        titel: "Administratief medewerkers",
        tekst:
          "Een administratief medewerker verwerkt facturen en documenten, voert gegevens in en houdt dossiers bij. Noem in de klus met welke programma's er gewerkt wordt en of de kracht vertrouwelijke gegevens ziet; spreek dan ook geheimhouding af. Extra hulp is vaak nodig bij een achterstand, aan het eind van het jaar of bij de overstap naar een nieuw systeem.",
      },
      {
        titel: "Klantenservicemedewerkers",
        tekst:
          "Een klantenservicemedewerker staat klanten te woord via telefoon, chat en mail en lost vragen en klachten op. Zet in de klus waar de vragen meestal over gaan, met welke systemen er gewerkt wordt en hoe het inwerken gaat. Je zoekt extra mensen bij een actie, een storing of in de drukke weken voor de feestdagen.",
      },
      {
        titel: "Data-entrymedewerkers",
        tekst:
          "Een data-entrymedewerker voert gegevens nauwkeurig in en controleert ze in het systeem van jouw bedrijf. Beschrijf in de klus om welke gegevens het gaat, hoeveel het ongeveer is en hoe de kracht toegang krijgt. Data-entry is goed in te plannen als losse klus, zoals bij de verhuizing naar een nieuw systeem of een grote inventarisatie.",
      },
    ],
    voorbeeld: { sjabloon: "receptie", krachten: 1, uren: 8, wat: "een dag op de receptie tijdens een vakantie" },
    werkKop: "Kantoorbanen en vacatures",
    werkHub: "Kantoorwerk: werken als kantoormedewerker",
    inhurenKop: "Kantoorpersoneel inhuren",
    werkUitleg:
      "Je werkt op een receptie, in de administratie of bij de klantenservice van een bedrijf: bezoekers ontvangen, gegevens verwerken of klanten helpen. Met welke programma's je werkt en wat de opdrachtgever verwacht, staat bij de dienst.",
  },
  {
    slug: "tuinbouw-personeel-inhuren",
    workerSlug: "tuinbouw-vacatures",
    key: "agrarisch",
    label: "Tuinbouw",
    worker: "kas- of oogstmedewerker",
    roles: "oogstmedewerkers, kasmedewerkers, bloemenbinders en hoveniers",
    rolesShort: "oogst · kas · bloemen · tuinen",
    peak: "de oogst of een drukke week op de veiling",
    serviceType: "Land- en tuinbouw flexwerk- en uitzendplatform",
    rollenKop: "Welke medewerkers voor land- en tuinbouw kun je inhuren?",
    rollen: [
      {
        titel: "Oogstmedewerkers",
        tekst:
          "Een oogstmedewerker plukt of snijdt groente en fruit, sorteert de oogst en zet hem in kratten klaar. Zet in de klus wat er geoogst wordt, hoe laat de dag begint en dat de kracht kleding nodig heeft die tegen weer en vuil kan. Je zoekt extra mensen als de oogst rijp is en er in korte tijd veel geplukt moet worden.",
      },
      {
        titel: "Kasmedewerkers",
        tekst:
          "Een kasmedewerker plant, topt, oogst en verpakt in de kas. Beschrijf in de klus welk gewas het is, wat de kracht precies doet en of er met een buisrailkar of een andere machine in de kas wordt gewerkt. In de kas is het hele jaar door werk, met pieken rond het planten en de oogst.",
      },
      {
        titel: "Bloemenbinders",
        tekst:
          "Een bloemenbinder sorteert bloemen, bindt boeketten en maakt ze klaar voor de veiling, de groothandel of de winkel. Zet in de klus welke boeketten het zijn, hoeveel er ongeveer gebonden moeten worden en hoe laat het werk begint. Rond Valentijnsdag, Moederdag en de feestdagen is het het drukst.",
      },
      {
        titel: "Hoveniers",
        tekst:
          "Een hovenier legt tuinen aan en onderhoudt ze: snoeien, maaien, bestraten en planten. Noem in de klus of de kracht eigen gereedschap meebrengt, of er met machines wordt gewerkt en waar het werk is. In de lente en de zomer is er het meeste werk in tuinen en groenvoorziening.",
      },
    ],
    voorbeeld: { sjabloon: "oogst", krachten: 4, uren: 7, wat: "een oogstdag op het land" },
    werkKop: "Tuinbouwvacatures",
    werkHub: "Werken in de land- en tuinbouw",
    inhurenKop: "Tuinbouwpersoneel inhuren",
    inhurenHub: "Personeel voor land- en tuinbouw inhuren",
    werkUitleg:
      "Je oogst groente of fruit, werkt in de kas, bindt bloemen of onderhoudt tuinen, vaak buiten en vroeg op de dag. Wat je nodig hebt, zoals laarzen of eigen gereedschap, staat bij de dienst.",
  },
  {
    slug: "autobranche-personeel-inhuren",
    workerSlug: "autobranche-vacatures",
    key: "auto",
    label: "Autobranche",
    worker: "medewerker in een garage of wasstraat",
    roles: "medewerkers voor de wasstraat, autopoetsers, bandenwisselaars, automonteurs en fietsenmakers",
    rolesShort: "wasstraat · poetsen · banden · monteur · fietsen",
    peak: "het bandenseizoen of een drukke zaterdag",
    serviceType: "Autobranche flexwerk- en uitzendplatform",
    rollenKop: "Welke medewerkers voor garage, wasstraat en fietsenwinkel kun je inhuren?",
    rollen: [
      {
        titel: "Medewerkers wasstraat",
        tekst:
          "Een medewerker in de wasstraat wast auto's voor, bedient de wasstraat en zuigt interieurs. Zet in de klus de openingstijden, wat er bij een wasbeurt hoort en dat waterdichte schoenen met antislipzool nodig zijn. Je zoekt extra mensen op zonnige zaterdagen, na een periode met slecht weer en in het voorjaar.",
      },
      {
        titel: "Autopoetsers",
        tekst:
          "Een autopoetser reinigt auto's grondig van binnen en buiten, voor aflevering of verkoop. Beschrijf in de klus welke behandeling je verwacht, zoals poetsen, polijsten of interieurreiniging, en welke middelen en machines er zijn. Je zoekt een poetser als er veel auto's tegelijk klaar moeten zijn voor aflevering of een verkoopactie.",
      },
      {
        titel: "Bandenwisselaars",
        tekst:
          "Een bandenwisselaar wisselt winter- en zomerbanden, balanceert wielen en controleert de bandenspanning. Zet in de klus of de kracht ervaring moet hebben met de montagemachine en de balanceermachine, en welke werkkleding nodig is. In het bandenseizoen, in het najaar en het voorjaar, is het in garages het drukst.",
      },
      {
        titel: "Automonteurs",
        tekst:
          "Een automonteur doet onderhoud en reparaties aan personenauto's. Vraag in de klus om een passend diploma, zoals een mbo-diploma autotechniek, en noem met welke merken en apparatuur er wordt gewerkt. Je zoekt een monteur als je eigen monteur ziek of met vakantie is, of als er meer werk is dan je werkplaats aankan.",
      },
      {
        titel: "Fietsenmakers",
        tekst:
          "Een fietsenmaker repareert en onderhoudt fietsen: banden plakken, remmen afstellen en versnellingen nakijken. Zet in de klus of het om gewone fietsen, e-bikes of bakfietsen gaat en welke ervaring je vraagt. In de lente en de zomer is er in de fietsenwinkel het meeste werk.",
      },
    ],
    voorbeeld: { sjabloon: "wasstraat", krachten: 2, uren: 6, wat: "een drukke zaterdag in de wasstraat" },
    inhurenKop: "Personeel voor de autobranche inhuren",
    werkUitleg:
      "Je wast en poetst auto's, wisselt banden, doet als monteur onderhoud aan auto's of repareert fietsen, bij garages, wasstraten en fietsenwinkels. Wat je nodig hebt, zoals ervaring of een diploma, staat bij de dienst.",
  },
  // Zorg, kinderopvang en beveiliging hebben wettelijke eisen. De zinnen daarover volgen de bronnen (30 nov 2026):
  // rijksoverheid.nl (voorbehouden handelingen, vergewisplicht), bigregister.nl, duo.nl (Personenregister Kinderopvang),
  // cao Kinderopvang, ondernemersplein.overheid.nl en de Beleidsregels Wpbr 2019 (beveiliging). Geen beloftes.
  {
    slug: "zorg-personeel-inhuren",
    workerSlug: "zorg-vacatures",
    key: "zorg",
    label: "Zorg",
    worker: "zorghulp",
    roles: "huishoudelijke hulpen, zorghulpen, gastvrouwen en gastheren en activiteitenbegeleiders",
    rolesShort: "huishouding · zorghulp · gastvrouw · activiteiten",
    peak: "ziekte in het team of een drukke vakantieperiode",
    serviceType: "Zorg en welzijn flexwerk- en uitzendplatform",
    rollenKop: "Welke zorg- en welzijnsmedewerkers kun je inhuren?",
    rollen: [
      {
        titel: "Huishoudelijke hulpen",
        tekst:
          "Een huishoudelijke hulp maakt schoon en ruimt op bij cliënten thuis, zodat zij zelfstandig kunnen blijven wonen. Zet in de klus de wijk, hoeveel tijd er per cliënt is en wat er wel en niet bij het werk hoort. Je zoekt extra hulp bij ziekte of vakantie in je vaste team, of als er nieuwe cliënten bijkomen.",
      },
      {
        titel: "Zorghulpen zonder medische handelingen",
        tekst:
          "Een zorghulp helpt bewoners of cliënten bij eten, aankleden en dagelijkse activiteiten, zonder medische handelingen. Voorbehouden handelingen, zoals injecteren of katheteriseren, horen niet in zo'n klus: die mag alleen een bevoegde en bekwame zorgverlener doen, of iemand in zijn opdracht. Beschrijf in de klus precies welke taken de kracht doet en wie op de afdeling het aanspreekpunt is.",
      },
      {
        titel: "Gastvrouwen en gastheren",
        tekst:
          "Een gastvrouw of gastheer ontvangt bewoners en bezoekers, brengt koffie en maaltijden rond en maakt een praatje. Zet in de klus de tijden, de afdeling en wie de kracht op de eerste dag wegwijs maakt. Je zoekt een gastvrouw bij drukte rond de maaltijden, bij een activiteit of als je vaste mensen afwezig zijn.",
      },
      {
        titel: "Activiteitenbegeleiders",
        tekst:
          "Een activiteitenbegeleider bedenkt en begeleidt activiteiten voor bewoners of cliënten, zoals spelletjes, een wandeling of een creatieve middag. Noem in de klus voor wie de activiteit is, hoeveel deelnemers er zijn en welke materialen er klaarliggen. Je zoekt extra begeleiding bij een uitje, een feestdag of als je vaste begeleider er niet is.",
      },
    ],
    voorbeeld: { sjabloon: "zorghulp", krachten: 1, uren: 6, wat: "een dagdienst als zorghulp op een afdeling" },
    werkKop: "Zorgvacatures",
    werkHub: "Werken in zorg en welzijn",
    inhurenKop: "Zorgpersoneel inhuren",
    inhurenHub: "Zorg- en welzijnspersoneel inhuren",
    werkUitleg:
      "Je helpt in de huishouding bij cliënten thuis, ondersteunt bewoners bij eten en aankleden, ontvangt bezoekers of begeleidt activiteiten, zonder medische handelingen. Of de opdrachtgever een VOG of een diploma vraagt, staat bij de dienst.",
    vragen: [
      {
        q: "Mag een flexkracht in de zorg medische handelingen doen?",
        a: "Voorbehouden handelingen, zoals injecteren, katheteriseren of medicijnen voorschrijven, mag volgens de Wet BIG alleen een bevoegde en bekwame zorgverlener doen, of iemand in zijn opdracht. Op ZekerFlex plaats je zorgklussen zonder voorbehouden handelingen, zoals huishoudelijke hulp, zorghulp, gastvrouw of activiteitenbegeleiding. Als zorgaanbieder beoordeel je zelf of iemand bekwaam is voor het werk.",
      },
      {
        q: "Is een VOG verplicht in de zorg?",
        a: "Dat hangt af van de zorg. Bij instellingen die Wlz-zorg leveren, en bij ggz-instellingen waar cliënten overnachten, is een VOG voor nieuwe medewerkers verplicht. Andere zorgaanbieders moeten op een andere manier nagaan of iemand geschikt is (de vergewisplicht). Vraagt de opdrachtgever een VOG, dan staat dat in de klus, zodat een werker het ziet voordat hij reageert.",
      },
    ],
  },
  {
    slug: "kinderopvang-personeel-inhuren",
    workerSlug: "kinderopvang-vacatures",
    key: "kinderopvang",
    label: "Kinderopvang",
    worker: "pedagogisch medewerker of overblijfkracht",
    roles: "pedagogisch medewerkers, BSO-medewerkers, overblijfkrachten en onderwijsassistenten",
    rolesShort: "dagopvang · BSO · overblijven · onderwijsassistent",
    peak: "ziekte op de groep of een schoolvakantie",
    serviceType: "Kinderopvang en onderwijs flexwerk- en uitzendplatform",
    rollenKop: "Welke medewerkers voor kinderopvang en onderwijs kun je inhuren?",
    rollen: [
      {
        titel: "Pedagogisch medewerkers (invalkrachten)",
        tekst:
          "Een pedagogisch medewerker valt in op een groep in de kinderdagopvang: spelen, eten, verschonen en de kinderen begeleiden volgens jullie pedagogisch beleid. Iedereen die in de kinderopvang werkt, ook een invalkracht of zelfstandige, moet ingeschreven staan in het Personenregister Kinderopvang en door jullie gekoppeld zijn voordat hij begint. Vraag in de klus ook om een passend diploma van minimaal mbo-niveau 3, zoals de cao Kinderopvang eist.",
      },
      {
        titel: "Medewerkers buitenschoolse opvang",
        tekst:
          "Op de buitenschoolse opvang vangt een medewerker kinderen op na schooltijd en in de vakanties: ophalen van school, spelen, sporten en samen eten. Ook voor de BSO moet de kracht ingeschreven en gekoppeld zijn in het Personenregister Kinderopvang en een passend diploma hebben. In de schoolvakanties zijn de dagen langer en is er vaak extra personeel nodig.",
      },
      {
        titel: "Overblijfkrachten (TSO)",
        tekst:
          "Een overblijfkracht houdt toezicht tijdens de lunchpauze op school en begeleidt het buitenspelen. Een school vraagt elke overblijfkracht vóór de eerste dag een VOG die niet ouder is dan twee maanden; zet dat in de klus. Overblijven is kort werk rond het middaguur, vaak op vaste dagen in de week.",
      },
      {
        titel: "Onderwijsassistenten",
        tekst:
          "Een onderwijsassistent ondersteunt de leerkracht in de klas, begeleidt kleine groepjes en zet lesmateriaal klaar. Scholen zorgen dat nieuw personeel een geldige VOG heeft voordat het begint; noem dat in de klus, samen met de groep en de lestijden. Je zoekt een assistent bij ziekte, in een drukke periode of als een groep extra begeleiding nodig heeft.",
      },
    ],
    voorbeeld: { sjabloon: "pedagogisch", krachten: 1, uren: 8, wat: "een invaldag op een groep" },
    inhurenKop: "Invalkrachten kinderopvang inhuren",
    inhurenHub: "Invalkrachten kinderopvang en onderwijs inhuren",
    werkUitleg:
      "Je valt in op een groep in de kinderopvang of de BSO, houdt toezicht tijdens het overblijven of helpt als onderwijsassistent in de klas. Voor werk in de kinderopvang moet je ingeschreven staan in het Personenregister Kinderopvang; bij elke dienst staat wat de opdrachtgever verder vraagt, zoals een diploma of een VOG.",
    vragen: [
      {
        q: "Moet een invalkracht in het Personenregister Kinderopvang staan?",
        a: "Ja. Iedereen die in de kinderopvang werkt, ook een uitzendkracht, een tijdelijke kracht of een zelfstandige, moet ingeschreven staan in het Personenregister Kinderopvang (PRK) en door de houder gekoppeld zijn voordat hij begint. Wie al is ingeschreven, hoeft bij een nieuwe opdrachtgever alleen nog gekoppeld te worden. Bij de inschrijving hoort een VOG die niet ouder is dan twee maanden.",
      },
      {
        q: "Welk diploma heeft een pedagogisch medewerker nodig?",
        a: "De cao Kinderopvang vraagt een diploma, EVC-certificaat of verklaring van minimaal mbo-niveau 3 uit de diplomalijst van de cao. Sinds 1 januari 2025 geldt ook een taaleis, en wie met baby's werkt moet daarvoor geschoold zijn, ook als invalkracht. Zet in de klus welk diploma je vraagt, zodat een werker het ziet voordat hij reageert.",
      },
      {
        q: "Kan een zzp'er invallen in de kinderopvang?",
        a: "Een zelfstandige moet net als ieder ander ingeschreven staan in het Personenregister Kinderopvang en door de houder gekoppeld zijn. Als houder moet je wel schijnzelfstandigheid voorkomen: werkt de kracht onder jouw leiding in je vaste rooster, dan past een uitzendkracht via een aangesloten uitzendbureau beter. Dit is geen juridisch advies.",
      },
    ],
  },
  {
    slug: "beveiliging-personeel-inhuren",
    workerSlug: "beveiliging-vacatures",
    key: "beveiliging",
    label: "Beveiliging",
    worker: "beveiliger",
    roles: "beveiligers, evenementenbeveiligers, horecaportiers en verkeersregelaars",
    rolesShort: "object · evenement · portier · verkeer",
    peak: "een evenement of een drukke periode",
    serviceType: "Beveiliging flexwerk- en uitzendplatform",
    rollenKop: "Welke beveiligers en verkeersregelaars kun je inhuren?",
    rollen: [
      {
        titel: "Beveiligers",
        tekst:
          "Een beveiliger bewaakt een gebouw, terrein of winkel, loopt rondes en controleert wie er binnenkomt. Hij heeft het diploma Beveiliger en toestemming van de politie, met een legitimatiebewijs dat hij tijdens het werk bij zich draagt. Beveiligingswerk valt onder de Wpbr: de kracht werkt onder een organisatie met een vergunning van Justis, of heeft als zelfstandige een eigen vergunning.",
      },
      {
        titel: "Evenementenbeveiligers",
        tekst:
          "Een evenementenbeveiliger doet toegangscontrole, fouilleert en houdt toezicht bij concerten, festivals en sportwedstrijden. Voor alleen evenementenwerk volstaat het certificaat Event Security Officer, naast de toestemming van de politie. Zet in de klus het evenement, de tijden en onder welke beveiligingsorganisatie de kracht werkt.",
      },
      {
        titel: "Horecaportiers",
        tekst:
          "Een horecaportier ontvangt gasten bij de deur, regelt de toegang en houdt de rust in en rond de zaak. Hij heeft het diploma Horecaportier of Beveiliger en toestemming van de politie. Een horecazaak die zelf portiers inzet, heeft een vergunning van Justis nodig of werkt met een beveiligingsbedrijf dat er een heeft.",
      },
      {
        titel: "Verkeersregelaars",
        tekst:
          "Een verkeersregelaar regelt het verkeer bij evenementen of wegwerkzaamheden. Een evenementenverkeersregelaar volgt een online instructie en wordt voor twaalf maanden aangesteld door de gemeente; een beroepsverkeersregelaar heeft een getuigschrift. Zet in de klus om welk soort verkeersregelaar het gaat, en waar en wanneer het werk is.",
      },
    ],
    voorbeeld: { sjabloon: "beveiliger", krachten: 2, uren: 8, wat: "een dag beveiliging bij een gebouw" },
    inhurenKop: "Beveiligers inhuren",
    werkUitleg:
      "Je bewaakt gebouwen, winkels of evenementen, staat als portier bij de deur of regelt het verkeer. Voor beveiligingswerk heb je een diploma en toestemming van de politie nodig, en je werkt onder een beveiligingsorganisatie met een vergunning of met een eigen vergunning.",
    vragen: [
      {
        q: "Wie mag beveiligers inzetten?",
        a: "Beveiligingswerk valt onder de Wet particuliere beveiligingsorganisaties en recherchebureaus (Wpbr). Een beveiliger werkt onder een organisatie met een vergunning van Justis, of werkt als zelfstandige met een eigen vergunning. Heeft jouw bedrijf geen vergunning, kies dan een beveiliger met een eigen vergunning of werk via een beveiligingsbedrijf dat er een heeft. Dit is geen juridisch advies.",
      },
      {
        q: "Welke papieren heeft een beveiliger nodig?",
        a: "Een beveiliger heeft het diploma Beveiliger of een gelijkwaardig diploma; in de horeca het diploma Horecaportier, en voor alleen evenementen volstaat het certificaat Event Security Officer. Daarnaast is toestemming van de politie nodig, na een screening, met een legitimatiebewijs dat hij tijdens het werk bij zich heeft. Een VOG is daarvoor niet nodig: de screening door de politie vervangt die.",
      },
    ],
  },
];

export function sectorBySlug(slug: string): Sector | undefined {
  return SECTORS.find((s) => s.slug === slug);
}

// De koppen per sector (22 nov 2026): zoals mensen echt zoeken (Search Console), met een gewone standaard.

/** Werkerskant per stad: "Horeca vacatures", "Schoonmaakwerk en vacatures" (+ " in <stad>"). */
export const werkKop = (s: Sector): string => s.werkKop ?? `${s.label} vacatures`;
/** Werkerskant, het overzicht: "Werken in de horeca: vacatures en bijbanen". */
export const werkHubKop = (s: Sector): string => s.werkHub ?? `Werken in de ${s.label.toLowerCase()}: vacatures en bijbanen`;
/** Werkgeverskant per stad: "Horeca personeel inhuren", "Schoonmaakpersoneel inhuren" (+ " in <stad>"). */
export const inhurenKop = (s: Sector): string => s.inhurenKop ?? `${s.label} personeel inhuren`;
/** Werkgeverskant, het overzicht. */
export const inhurenHubKop = (s: Sector): string => s.inhurenHub ?? inhurenKop(s);
/** Wat een bedrijf zoekt, midden in een zin: "schoonmaakpersoneel", "horeca personeel", "bezorgers en koeriers". */
export function personeelNaam(s: Sector): string {
  const k = inhurenKop(s).replace(/ inhuren$/, "");
  return k.charAt(0).toLowerCase() + k.slice(1);
}
/** De korte rollen als gewone opsomming: "bediening · keuken · bar · afwas" → "bediening, keuken, bar en afwas". */
export function rollenKort(s: Sector): string {
  const delen = s.rolesShort.split(" · ").map((d) => d.trim()).filter(Boolean);
  if (delen.length < 2) return delen.join("");
  return `${delen.slice(0, -1).join(", ")} en ${delen[delen.length - 1] ?? ""}`;
}
