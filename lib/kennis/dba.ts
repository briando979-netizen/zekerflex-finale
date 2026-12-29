// ---------------------------------------------------------------------------
// Wet DBA-kenniscentrum voor opdrachtgevers. Q&A over schijnzelfstandigheid,
// gezag, handhaving en hoe ZekerFlex het risico klein houdt. Ontmerkt: geen
// namen van andere platforms of partners; bedragen volgen het ZekerFlex-model
// (€3,50/uur platformfee, uitbetaalkeuze 4% / 2% / 0%).
// Algemene informatie — geen juridisch of fiscaal advies.
// ---------------------------------------------------------------------------

export interface DbaItem {
  q: string;
  /** lead answer (1–3 sentences) */
  a: string;
  /** optional supporting points, each as "Label: uitleg" */
  points?: string[];
  /** optional call-to-action link shown under the answer */
  link?: { href: string; label: string };
}

export interface DbaGroup {
  category: string;
  blurb: string;
  items: DbaItem[];
}

export const BELASTINGDIENST_CHECKLIST = {
  title: "Hoe bereid je je als bedrijf voor op een bezoek van de Belastingdienst?",
  intro: "Geen paniek. Zorg dat je dossier op orde is.",
  points: [
    {
      label: "Modelovereenkomst",
      text: "Leg de afspraken over de opdracht schriftelijk vast. Een modelovereenkomst op zichzelf bepaalt niet hoe de arbeidsrelatie wordt beoordeeld; de praktijk telt mee.",
    },
    {
      label: "Bewijs",
      text: "Bewaar de afspraken en leg vast hoe het werk daadwerkelijk wordt uitgevoerd. Een KvK- of btw-nummer en afspraken over vervanging zijn op zichzelf geen bewijs dat de arbeidsrelatie zelfstandigheid is.",
    },
    {
      label: "Checklist",
      text: "Gebruik de Wet DBA-monitor in je ZekerFlex-dashboard om te zien of een samenwerking risico loopt.",
    },
    {
      label: "Logboek",
      text: "Elke opdracht heeft een volledig digitaal dossier: wie, wanneer, welk tarief, welke overeenkomst en hoe de check-in verliep. Daarmee toon je aan hoe de samenwerking in de praktijk werkte.",
    },
  ],
};

export const DBA_GROUPS: DbaGroup[] = [
  {
    category: "De basisbegrippen",
    blurb: "De termen die de Belastingdienst gebruikt, in gewone taal.",
    items: [
      {
        q: "Wat is een 'fictieve dienstbetrekking'?",
        a: "Dat betekent dat iemand op papier freelancer is, maar dat de wet zegt: dit lijkt zó erg op een werknemer dat we het toch als loondienst behandelen.",
        points: [
          "Het gevolg: je moet alsnog loonbelasting en premies afdragen (een naheffing).",
          "Voorkomen: zorg dat de freelancer echt vrij is in hoe die het werk doet, voor meerdere opdrachtgevers werkt en zich mag laten vervangen.",
        ],
      },
      {
        q: "Wat zijn de 'ondernemerscriteria'?",
        a: "Dat is het lijstje dat de Belastingdienst afvinkt om te bepalen of iemand echt ondernemer is.",
        points: [
          "De belangrijkste punten: werkt de freelancer voor meerdere opdrachtgevers, loopt die risico (geen werk = geen geld) en doet die eigen investeringen?",
          "Via ZekerFlex: we stimuleren freelancers om voor verschillende opdrachtgevers te werken, en het merendeel doet dat ook.",
        ],
      },
      {
        q: "Waar kijkt een rechter naar om te bepalen of iemand werknemer is?",
        a: "Naar hoe het werk in de praktijk gaat, niet naar wat er op papier staat of wat jullie bedoelden. De Hoge Raad noemde in het Deliveroo-arrest (24 maart 2023) de punten hieronder. Ze worden samen gewogen; geen enkel punt beslist alleen.",
        points: [
          "Aard en duur: wat voor werk is het, en hoe lang duurt de samenwerking?",
          "Werk en werktijden: wie bepaalt hoe het werk gaat en wanneer er gewerkt wordt?",
          "Inbedding: hoort het werk, en de persoon, bij de vaste organisatie van het bedrijf?",
          "Persoonlijk werk: moet de freelancer het zelf doen, of mag die zich laten vervangen?",
          "Het contract: hoe zijn de afspraken tot stand gekomen? Kon de freelancer meepraten over de voorwaarden?",
          "De beloning: hoe wordt het bedrag bepaald (per uur of per opdracht, wie kiest het)?",
          "De hoogte: hoeveel verdient de freelancer? Het uurtarief is dus één punt van de lijst.",
          "Risico: loopt de freelancer echt ondernemersrisico (geen werk is geen geld, eigen kosten)?",
          "Ondernemer: gedraagt de freelancer zich als ondernemer, met meerdere opdrachtgevers, eigen klanten zoeken, een eigen naam en een eigen belastingaangifte als ondernemer?",
          "Bron: Hoge Raad 24 maart 2023, ECLI:NL:HR:2023:443. De rechter noemt deze punten 'onder meer'; ook andere omstandigheden kunnen meetellen.",
        ],
      },
      {
        q: "Geldt de VAR (Verklaring Arbeidsrelatie) nog?",
        a: "Nee. De VAR is in 2016 afgeschaft. Je kunt geen VAR-verklaring meer opvragen bij een freelancer.",
        points: [
          "Wat er nu is: de Wet DBA en bestaande modelovereenkomsten. De Belastingdienst beoordeelt sinds 6 september 2024 geen nieuwe modelovereenkomsten meer. Bestaande goedgekeurde overeenkomsten kunnen tot en met 31 december 2029 worden gebruikt, mits partijen in de praktijk volgens de afspraken werken.",
        ],
      },
      {
        q: "Waarom zijn een btw-id en KvK-nummer belangrijk?",
        a: "Dat zijn de bewijsstukken dat iemand voor de Belastingdienst een ondernemer is: een btw-id laat zien dat iemand belasting afdraagt over de omzet, een KvK-inschrijving dat iemand officieel als bedrijf staat geregistreerd.",
        points: [
          "ZekerFlex kan gegevens vragen die nodig zijn voor betalingen en wettelijke rapportages. De UBD-regeling is geen algemene vrijstelling van btw-verplichtingen en kent geen vaste 'eerste drie klussen'-regel.",
        ],
      },
      {
        q: "Wat is 'doorlening' of 'vrije vervanging'?",
        a: "Het ultieme bewijs van onafhankelijkheid: een freelancer mag, als die zelf niet kan, iemand anders sturen om het werk te doen. Een werknemer in loondienst mag dat nooit.",
        points: [
          "Op ZekerFlex: kan een freelancer een klus niet doen, dan regelt die via het platform een vervanger. De factuur komt op naam van de persoon die het werk daadwerkelijk heeft gedaan.",
        ],
      },
    ],
  },
  {
    category: "Gezag, instructies en inbedding",
    blurb: "De grens tussen 'sturen op resultaat' en 'leidinggeven aan personeel'.",
    items: [
      {
        q: "Wat is 'aanwijzingsbevoegdheid'?",
        a: "Dat gaat over wie de baas is. Je mag instructies geven over het resultaat, maar niet over hoe iemand het precies moet doen.",
        points: [
          "Mag wel: 'De vrachtwagen moet om 17:00 uur leeg zijn' of 'De gasten moeten tevreden zijn'.",
          "Mag niet: 'Je moet deze schoenen aan, eerst je linkerhand gebruiken en pauze houden als ik het zeg'. Dat is leidinggeven aan personeel.",
        ],
      },
      {
        q: "Wanneer is een instructie geven 'fout'?",
        a: "Er is verschil tussen wat er moet gebeuren en hoe het moet gebeuren.",
        points: [
          "Doelgericht (goed): 'De bar moet om 17:00 uur open zijn en de gasten moeten tevreden zijn.'",
          "Gezag (vermijden): 'Doe eerst je linkerschoen aan, neem deze looproute en zeg precies deze zinnen.'",
          "Tip: geef instructies over het eindresultaat, niet over elke stap in het proces.",
        ],
      },
      {
        q: "Moeten freelancers hun werktijden zelf kunnen bepalen?",
        a: "In de basis wel — dat hoort bij vrijheid. In de praktijk begint een evenement of horecadienst natuurlijk op een vast tijdstip, en dat is logisch.",
        points: [
          "Het verschil: een freelancer schrijft zich in op een klus waarbij begin- en eindtijd vermeld staan en kiest daar dus zelf voor. Een werknemer wordt ingeroosterd door de baas.",
        ],
      },
      {
        q: "Wat bedoelen ze met 'inbedding in de organisatie'?",
        a: "Een chic woord voor: hoort de freelancer bij het meubilair? Doet die exact hetzelfde werk als je vaste medewerkers, draagt die bedrijfskleding, gaat die mee met teamuitjes en staat die in het vaste rooster?",
        points: [
          "De oplossing: behandel een freelancer als een externe expert of tijdelijke kracht en geef die de ruimte om het werk op de eigen manier te doen.",
        ],
      },
      {
        q: "Als freelancers hetzelfde werk doen als vast personeel, mag dat dan?",
        a: "Ja, dat mag, maar let op de 'inbedding'. Als een freelancer exact hetzelfde doet als een werknemer, zij-aan-zij staat, meegaat met teamuitjes en dezelfde bonussen krijgt, lijkt het op loondienst.",
        points: [
          "De oplossing: zorg dat het werk tijdelijk is (een piek of ziekte) of dat de freelancer specifieke expertise heeft. Behandel de freelancer als externe expert, niet als eigen personeel.",
        ],
      },
    ],
  },
  {
    category: "Uren en tarief",
    blurb: "Wat er klopt van de bekende vuistregels — en wat niet.",
    items: [
      {
        q: "Is de grens van 650 uur werken nog van toepassing?",
        a: "Er is geen harde wet die zegt dat je stopt bij 650 uur. Het is een hulpmiddel: werk je heel veel uren voor één opdrachtgever, dan lijk je meer op een werknemer.",
        points: [
          "ZekerFlex-signaal: je krijgt een melding als een freelancer richting de 600 uur voor één opdrachtgever gaat. Zo blijft de samenwerking scherp; de freelancer blijft zelf verantwoordelijk.",
        ],
      },
      {
        q: "Geldt er een tariefgrens voor freelancers?",
        a: "Ja, vanaf 1 januari 2027. Werkt een freelancer voor € 39 of minder per uur (bruto), dan gaat de wet ervan uit dat er een arbeidsovereenkomst is. Het is geen verbod: een lager tarief mag, maar dan moet jij als opdrachtgever kunnen aantonen dat het echt zelfstandig werk is.",
        points: [
          "Bron: de wet over het rechtsvermoeden op basis van een uurtarief (Staatsblad 2026, 158) en het bericht van de Rijksoverheid van 18 december 2026. De wet geldt formeel vanaf 31 december 2026; die ene dag is de grens € 38, vanaf 1 januari 2027 € 39.",
          "Het bedrag gaat mee met de verhogingen van het minimumloon, dus kijk elk jaar opnieuw.",
          "Zoek je mensen voor een lager uurloon? Dan is werken via een uitzendbureau, dat dan de werkgever is, de gebruikelijke weg.",
        ],
      },
      {
        q: "Wat is het 'rechtsvermoeden'?",
        a: "Werkt een freelancer voor € 39 of minder per uur, dan wordt vermoed dat hij of zij in loondienst werkt. De freelancer kan zich daarop beroepen, bijvoorbeeld bij de rechter; de opdrachtgever moet dan bewijzen dat er geen arbeidsovereenkomst is.",
        points: [
          "Het gebeurt niet vanzelf: het speelt pas als de freelancer zich erop beroept. Niet iedereen onder de grens is automatisch werknemer.",
          "Het verandert niets aan de regels waarmee wordt beoordeeld of iemand als zelfstandige werkt (Rijksoverheid, 18 december 2026).",
          "Werkt iemand voor een particulier (niet voor een bedrijf), dan geldt het vermoeden niet.",
        ],
      },
      {
        q: "Mag werk via een platform onder € 39 per uur nog?",
        a: "Ja. Het rechtsvermoeden is geen minimumtarief en geen verbod, ook niet voor werk via een platform. Wel geldt het vermoeden net zo goed: zegt de freelancer later dat hij of zij eigenlijk werknemer was, dan moet de opdrachtgever het tegendeel aantonen.",
        points: [
          "Wat telt: hoe het werk in de praktijk gaat, met de punten van de Hoge Raad (zie 'Waar kijkt een rechter naar' bij de basisbegrippen). Het tarief is daar één van.",
          "Een platform haalt het vermoeden niet weg: de afspraak blijft tussen het bedrijf en de freelancer.",
          "Via ZekerFlex: jij kiest het tarief en de freelancer kan een tegenbod doen. Ligt het tarief op of onder de grens, dan zie je dat bij het plaatsen, samen met wat een werknemer in die branche kost. Je kunt de klus dan nog steeds plaatsen.",
          "Zoek je vast mensen voor een laag uurloon, onder leiding en in je rooster? Dan past loondienst of een uitzendbureau beter.",
        ],
      },
    ],
  },
  {
    category: "Risico's en handhaving",
    blurb: "Wie draait ergens voor op, en hoe streng is de Belastingdienst in 2026?",
    items: [
      {
        q: "Bij wie liggen de risico's: bij de freelancer of de opdrachtgever?",
        a: "De Belastingdienst kijkt primair naar de opdrachtgever. Is er toch sprake van loondienst, dan klopt de fiscus bij jou aan voor de naheffing van loonheffing en premies.",
        points: [
          "De freelancer loopt het risico fiscale voordelen (zoals de zelfstandigenaftrek) kwijt te raken.",
          "ZekerFlex helpt: de juiste contracten, checks aan de poort (ID-check, KvK/btw) en een volledig digitaal dossier per opdracht.",
        ],
      },
      {
        q: "Wat zijn de risico's als het wél schijnzelfstandigheid is?",
        a: "Stelt de Belastingdienst vast dat sprake is van loondienst, dan kan de opdrachtgever correctieverplichtingen en naheffingsaanslagen voor loonheffingen krijgen.",
        points: [
          "In 2026 legt de Belastingdienst geen verzuimboetes op voor schijnzelfstandigheid. Vergrijpboetes zijn sinds 1 januari 2026 wel mogelijk als aan de voorwaarden daarvoor is voldaan.",
          "Vanaf 2027: de minister zegde in december 2026 toe dat er ook daarna geen verzuimboetes komen tot de Zelfstandigenwet ingaat. Naheffingen en vergrijpboetes blijven mogelijk; na de zomer van 2027 volgt een evaluatie.",
        ],
      },
      {
        q: "Wat is een verzuimboete, en wat is het verschil met een vergrijpboete?",
        a: "Een verzuimboete is een boete voor een bepaalde overtreding zonder dat opzet hoeft te worden bewezen. Een vergrijpboete kan worden opgelegd bij opzet of grove schuld; dat is niet hetzelfde als alleen fraude.",
        points: [
          "De bewijslast voor een vergrijpboete ligt hoger, maar de bedragen ook.",
        ],
      },
      {
        q: "Gaan er in 2026 en 2027 dingen veranderen in de handhaving?",
        a: "Sinds 1 januari 2025 geldt het handhavingsmoratorium niet meer. In 2026 legt de Belastingdienst nog geen verzuimboetes op, maar vergrijpboetes zijn wel mogelijk. Dat blijft zo in 2027, tot de Zelfstandigenwet ingaat (toezegging van de minister, december 2026).",
        points: [
          "Bij vastgestelde schijnzelfstandigheid kan de Belastingdienst correctieverplichtingen en naheffingsaanslagen opleggen.",
          "De beoordeling hangt af van de feiten en omstandigheden en van hoe partijen in de praktijk samenwerken.",
        ],
      },
    ],
  },
  {
    category: "Wetgeving en politiek",
    blurb: "Wat er op tafel ligt en wat dat nu voor je betekent.",
    items: [
      {
        q: "Wat is de laatste stand van zaken rondom nieuwe wetten (zoals VBAR)?",
        a: "Van het wetsvoorstel VBAR is één deel wet geworden: het rechtsvermoeden bij een laag uurtarief. Dat geldt vanaf 1 januari 2027 (formeel vanaf 31 december 2026). Het deel dat zou verduidelijken wanneer iemand wel of geen werknemer is, is uit het voorstel gehaald.",
        points: [
          "Wat betekent dit nu? Let vanaf 1 januari 2027 op het uurtarief van freelancers: bij € 39 of minder geldt het rechtsvermoeden (zie 'Uren en tarief'). Verder blijven de gewone regels gelden, zoals gezag, inbedding en ondernemerschap.",
        ],
      },
      {
        q: "Welke wetsvoorstellen liggen er nu op tafel?",
        a: "Het kabinet werkt aan een Zelfstandigenwet: regels om vooraf te toetsen of iemand echt als zelfstandige werkt. Dat is nog een voorstel, geen wet.",
        points: [
          "Planning: het kabinet wil de Zelfstandigenwet op zijn vroegst in 2028 invoeren. Tot die tijd kan het voorstel nog veranderen.",
          "Het rechtsvermoeden bij een laag uurtarief is een aparte wet en geldt al vanaf 1 januari 2027 (formeel vanaf 31 december 2026).",
        ],
      },
    ],
  },
  {
    category: "Werken via ZekerFlex — praktisch",
    blurb: "Onboarding, tarieven, betaling en je zorgplicht.",
    items: [
      {
        q: "Hoe werkt de onboarding voor een freelancer precies?",
        a: "Een freelancer mag pas starten als we zeker weten wie het is.",
        points: [
          "Aanmelden: account aanmaken in de app.",
          "ID-check: paspoort of ID-kaart scannen (geen rijbewijs). Onze partner checkt de identiteit én of iemand in Nederland mag werken.",
          "Profiel vullen: foto, ervaring en skills.",
          "Starten: controleer in je account welke registratie- en belastinggegevens voor jouw werkvorm nodig zijn.",
          "Btw: of je een btw-id nodig hebt en btw moet berekenen hangt af van je situatie, niet van een algemeen aantal klussen.",
        ],
      },
      {
        q: "Hoe zit het met buitenlandse freelancers?",
        a: "Iedereen mag via ons werken, mits die in Nederland mag werken.",
        points: [
          "EU/EER-burgers: welkom, met een geldig paspoort/ID en een BSN.",
          "Niet-EU: een verblijfsvergunning met de tekst 'Arbeid vrij toegestaan'.",
          "Let op: studenten van buiten de EU mogen vaak alleen in loondienst werken (met tewerkstellingsvergunning). Dat ondersteunen we niet als freelance-platform.",
        ],
      },
      {
        q: "Mag een freelancer werken met een BV?",
        a: "Nee. Op ZekerFlex werk je als eenmanszaak. Het platform en de modelovereenkomsten zijn ingericht op de natuurlijke persoon die zelf het werk doet. Met een BV of VOF kun je (nog) geen account aanmaken.",
      },
      {
        q: "Wat is factoring (directe betaling)?",
        a: "Dat betekent dat ZekerFlex het geld voorschiet. De freelancer kan kiezen om de betaalopdracht direct na goedkeuring of binnen 3 werkdagen te laten indienen, tegen een fee, in plaats van te wachten tot jij betaalt. De bank kan daarna extra verwerkingstijd nodig hebben.",
        points: [
          "Voor jou: je betaalt gewoon binnen de afgesproken termijn (bijvoorbeeld 14 of 30 dagen) aan ZekerFlex. Je merkt er niets van, maar je freelancer is extra blij.",
        ],
      },
      {
        q: "Wat is het verschil tussen uurtarief en platformfee?",
        a: "Het uurtarief is wat de freelancer verdient (bijvoorbeeld € 19 per uur). De platformkosten zijn wat jij als opdrachtgever aan ZekerFlex betaalt voor het platform en de service: € 3,50 per gewerkt uur.",
        points: [
          "Op de factuur zie je het uurtarief én de platformkosten apart. Helder en transparant.",
        ],
      },
      {
        q: "Wat is mijn 'zorgplicht' als opdrachtgever?",
        a: "Je bent verantwoordelijk voor een veilige werkplek voor iedereen die bij je over de vloer komt. De Arbowet geldt ook voor freelancers: zorg dat ze veilig kunnen werken en veiligheidsinstructies krijgen.",
        points: [
          "Verzekering: ZekerFlex biedt op dit moment geen verzekering; freelancers regelen zelf een aansprakelijkheidsverzekering. Vraag er gerust naar voordat de klus begint.",
        ],
      },
    ],
  },
  {
    category: "Waarom kiezen mensen hiervoor?",
    blurb: "Flexibel werken is voor veel mensen een bewuste keuze.",
    items: [
      {
        q: "Waarom kiezen jongeren voor deze manier van werken?",
        a: "Jongeren willen vrijheid. Volgens onderzoek van de Universiteit Maastricht vindt een ruime meerderheid flexibiliteit en autonomie belangrijker dan een vast contract.",
        points: [
          "Ze combineren werk met studie of hobby's.",
          "Ze bepalen zelf waar, wanneer en hoeveel ze werken.",
          "Het is een bewuste keuze: geen slachtoffer, maar ondernemer.",
        ],
      },
    ],
  },
];

/** Flattened for schema.org FAQPage / search. */
export function dbaFaqFlat(): { q: string; a: string }[] {
  return DBA_GROUPS.flatMap((g) =>
    g.items.map((it) => ({
      q: it.q,
      a: it.points ? `${it.a} ${it.points.join(" ")}` : it.a,
    })),
  );
}
