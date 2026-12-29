import {
  MODEL_A,
  MODEL_B,
  MODEL_C,
  MODEL_KORT,
  MODEL_KORT_EN,
  MODEL_LABEL,
  STATUS_LABEL,
  STATUS_LABEL_EN,
  STATUS_UITLEG,
  type BedrijfStatus,
  type LeadPunt,
  type PartnerModel,
} from "@/lib/sales-partners/model";

// ---------------------------------------------------------------------------
// Teksten van het partnerdashboard (/partner) in het Nederlands en het Engels (27 nov 2026: de eerste partner leest
// Engels). De taal volgt het taalcookie van de app (zf_locale): Nederlands bij "nl" of zonder keuze, anders Engels (net
// als het werkgeversdeel). Puur bestand: de pagina geeft het tekstblok als gewone tekst door aan het formulier (client),
// met plaatshouders ({naam}, {velden}, {bedrag}, …) die vulIn() invult.
// ---------------------------------------------------------------------------

export type PartnerTaal = "nl" | "en";

export const partnerTaal = (locale: string | undefined | null): PartnerTaal => (!locale || locale === "nl" ? "nl" : "en");

/** "{naam} is geregistreerd." + { naam: "X" } → "X is geregistreerd." */
export function vulIn(tekst: string, waarden: Record<string, string | number>): string {
  return tekst.replace(/\{(\w+)\}/g, (heel, k: string) => (Object.hasOwn(waarden, k) ? String(waarden[k]) : heel));
}

export interface FormulierTeksten {
  velden: { bedrijfsnaam: string; kvk: string; contactnaam: string; email: string; telefoon: string };
  modelLegend: string;
  modelLabel: Record<PartnerModel, string>;
  vulNogIn: string;
  hetModel: string;
  geregistreerd: string;
  controleer: string;
  dubbel: string;
  mislukt: string;
  bezig: string;
  knop: string;
}

export interface PartnerTeksten {
  dateLocale: string;
  skipLink: string;
  naarApp: string;
  uitloggen: string;
  taal: string;
  titel: string;
  geenPartner: string;
  /** de zaken van de klantenservice van de eigen bedrijven (lib/zaken): alleen nummer, soort en stand */
  zaken: { titel: string; uitleg: string; leeg: string; nummer: string; bedrijf: string; soort: string; stand: string; geopend: string; bron: { chat: string; geschil: string; telefoon: string; mail: string }; status: { open: string; geescaleerd: string; opgelost: string } };
  intro: string;
  kpi: { bedrijven: string; actief: string; uren: string; commissie: string; commissieSub: string };
  hoeTitel: string;
  hoeStappen: string[];
  regelsTitel: string;
  regels: string[];
  formTitel: string;
  formUitleg: string;
  tabelTitel: string;
  tabelLeeg: string;
  kop: { bedrijf: string; status: string; model: string; uren: string; verdiend: string };
  geregistreerdOp: string;
  tot: string;
  betaaldeUrenVan: string;
  /** model C: "{uren} van {n} goedgekeurde uren" */
  gewerkteUrenVan: string;
  leadGeldig: string;
  uitbetaalbaar: string;
  gratisUren: string;
  statusLabel: Record<BedrijfStatus, string>;
  statusUitleg: Record<BedrijfStatus, string>;
  modelKort: Record<PartnerModel, string>;
  exportTitel: string;
  exportUitleg: string;
  maand: string;
  download: string;
  formulier: FormulierTeksten;
  fout: { geenPartner: string; kvk: string; verzoek: string; maand: string };
  /** de verkoopgids (12 dec 2026): wat ZekerFlex is, de pitch van 30 seconden, de vier fases en wat mag */
  gids: {
    titel: string;
    watTitel: string;
    wat: string[];
    pitchTitel: string;
    pitchUitleg: string;
    pitch: string;
    fasesTitel: string;
    fases: { titel: string; tekst: string }[];
    magTitel: string;
    mag: string[];
  };
  /** de uitnodiging per mail en de controle "klopt alles?" per registratie */
  uitnodiging: {
    knop: string;
    herinnering: string;
    bezig: string;
    gelukt: string;
    verstuurdOp: string;
    kloptAlles: string;
    punt: Record<LeadPunt, string>;
  };
  kopControle: string;
  statusUitgenodigd: string;
  /** de kijkstand: een platformbeheerder bekijkt dit dashboard (lib/sales-partners/kijkstand.ts) */
  kijk: {
    balkVoorbeeld: string;
    /** "{naam}" */
    balkVerkoper: string;
    terug: string;
    kies: string;
    voorbeeld: string;
    toon: string;
    registrerenUit: string;
    uitnodigenUit: string;
    exportUit: string;
  };
}

/** de postbus voor verkopers: facturen, vragen en de antwoorden op uitnodigingen (12 dec 2026, eigenaar) */
const INFO = "uitzendbureau@zekerflex.com";

export const PARTNER_TEKSTEN: Record<PartnerTaal, PartnerTeksten> = {
  nl: {
    dateLocale: "nl-NL",
    kijk: {
      balkVoorbeeld: "Je bekijkt dit als beheerder. Dit is een voorbeeld met verzonnen gegevens. Je kunt hier niets wijzigen.",
      balkVerkoper: "Je bekijkt dit als beheerder. Dit is het dashboard van {naam}. Je kunt hier niets wijzigen.",
      terug: "Terug naar het beheer",
      kies: "Bekijk het dashboard van",
      voorbeeld: "Voorbeeld",
      toon: "Toon",
      registrerenUit: "Registreren staat uit omdat je alleen meekijkt. De verkoper doet dit zelf.",
      uitnodigenUit: "Uit: je kijkt alleen mee.",
      exportUit: "Downloaden kan niet bij het voorbeeld: er zijn geen echte uren.",
    },
    skipLink: "Naar hoofdinhoud",
    naarApp: "Naar de app",
    uitloggen: "Uitloggen",
    taal: "Taal",
    titel: "Partnerdashboard",
    geenPartner: "Dit dashboard is voor sales partners van ZekerFlex. Ben je partner geworden en zie je dit toch? Mail dan naar",
    zaken: {
      titel: "Zaken van jouw bedrijven",
      uitleg: "Vragen en geschillen van de bedrijven die jij aanbracht, bij de klantenservice van ZekerFlex. Je ziet het nummer en de stand, niet de inhoud. Noem het nummer als je er met ZekerFlex over belt of mailt.",
      leeg: "Er lopen geen zaken van jouw bedrijven.",
      nummer: "Zaak",
      bedrijf: "Bedrijf",
      soort: "Soort",
      stand: "Stand",
      geopend: "Geopend",
      bron: { chat: "Chat", geschil: "Geschil over uren", telefoon: "Telefoon", mail: "E-mail" },
      status: { open: "Open", geescaleerd: "Bij ZekerFlex", opgelost: "Opgelost" },
    },
    intro: "Registreer de bedrijven die je naar ZekerFlex brengt en zie wat je verdient. Alle bedragen zijn exclusief btw.",
    kpi: {
      bedrijven: "Aangemelde bedrijven",
      actief: "Actieve klanten",
      uren: "Gewerkte uren via jouw klanten",
      commissie: "Opgebouwde commissie (excl. btw)",
      commissieSub: "Klaar om te factureren: {klaar} · wacht op betaling klant: {wacht}",
    },
    hoeTitel: "Zo werkt het",
    hoeStappen: [
      "Registreer een bedrijf hieronder vóórdat het zich aanmeldt op ZekerFlex. Elke nieuwe registratie is een lead van € 30.",
      "Klik bij het bedrijf op \"Uitnodiging mailen\". Het krijgt een mail met een link waarin zijn gegevens al staan. Meldt het zich via die link aan, dan wordt de status vanzelf Aangemeld.",
      "Het bedrijf plaatst klussen, werkers doen de diensten en het bedrijf keurt de uren goed: de status wordt Actief en je ziet de uren oplopen.",
      `Heeft het bedrijf ${MODEL_C.naGewerkteUren} goedgekeurde uren, dan is de lead geldig en zijn je € 30 klaar om te factureren. Download aan het eind van de maand je overzicht en stuur je factuur naar ` +
        INFO +
        ".",
    ],
    regelsTitel: "De afspraken",
    regels: [
      `€ 30,00 per lead, eenmalig: de lead is geldig zodra het bedrijf ${MODEL_C.naGewerkteUren} goedgekeurde uren heeft laten werken. Dan krijg je betaald.`,
      "Een bedrijf dat via jou komt, krijgt geen gratis eerste maand. Beloof die dus niet.",
      "Een bedrijf dat al op ZekerFlex staat of al door een ander is geregistreerd, telt niet. Geen resultaat, geen vergoeding.",
      `Registreerde je een bedrijf vóór 12 december 2026 met model A (€ 1,00 per gewerkt uur, ${MODEL_A.maanden} maanden) of model B (€ 100,00 na ${MODEL_B.naBetaaldeUren} betaalde uren)? Dan blijft dat model voor dat bedrijf gelden.`,
    ],
    formTitel: "Nieuw bedrijf registreren",
    formUitleg: "Je krijgt € 30 per lead zodra het bedrijf een account op ZekerFlex heeft, wij het aan jouw registratie koppelen en er 8 goedgekeurde uren zijn gewerkt.",
    tabelTitel: "Jouw bedrijven",
    tabelLeeg: "Je hebt nog geen bedrijven geregistreerd.",
    kop: { bedrijf: "Bedrijf", status: "Status", model: "Model", uren: "Gewerkte uren", verdiend: "Verdiend" },
    geregistreerdOp: "geregistreerd {datum}",
    tot: "tot {datum}",
    betaaldeUrenVan: "{uren} van {n} betaalde uren",
    gewerkteUrenVan: "{uren} van {n} goedgekeurde uren",
    leadGeldig: "Lead geldig",
    uitbetaalbaar: "klaar om te factureren {bedrag}",
    gratisUren: "{uren} uur in de gratis maand (telt niet mee)",
    statusLabel: STATUS_LABEL,
    statusUitleg: STATUS_UITLEG,
    modelKort: MODEL_KORT,
    exportTitel: "Maandoverzicht voor je factuur",
    exportUitleg: "Download per maand je uren en commissie (CSV, opent in Excel). Factureer alleen het bedrag dat klaar is om te factureren: € 30 per geldige lead.",
    maand: "Maand",
    download: "Download",
    formulier: {
      velden: {
        bedrijfsnaam: "Bedrijfsnaam",
        kvk: "KvK-nummer (optioneel)",
        contactnaam: "Naam contactpersoon",
        email: "E-mailadres",
        telefoon: "Telefoonnummer",
      },
      modelLegend: "Jouw vergoeding voor dit bedrijf",
      modelLabel: MODEL_LABEL,
      vulNogIn: "Vul nog in: {velden}.",
      hetModel: "de vergoeding",
      geregistreerd: "{naam} is geregistreerd.",
      controleer: "Controleer: {velden}.",
      dubbel: "Dit bedrijf is al geregistreerd door een sales partner (zelfde KvK-nummer of e-mailadres).",
      mislukt: "Opslaan lukte niet. Probeer het opnieuw.",
      bezig: "Bezig met opslaan…",
      knop: "Bedrijf registreren",
    },
    fout: {
      geenPartner: "Het partnerdashboard is alleen voor sales partners.",
      kvk: "Een KvK-nummer heeft 8 cijfers. Laat het veld leeg als je het niet weet.",
      verzoek: "Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.",
      maand: "Kies een maand.",
    },
    gids: {
      titel: "Verkoopgids",
      watTitel: "Wat is ZekerFlex (in drie zinnen)",
      wat: [
        "ZekerFlex is een app waarin bedrijven losse diensten plaatsen en werkers (zzp'ers en uitzendkrachten via een bureau) erop reageren. Het bedrijf kiest wie het wordt en keurt na afloop de uren goed.",
        "Voor het bedrijf: geen abonnement en geen vaste kosten, alleen een vast bedrag per gewerkt uur. Je betaalt pas na het werk. Beloof geen gratis eerste maand: een bedrijf dat via een verkoper komt, krijgt die niet.",
        "Er staan honderden werkers in de app, vooral in Amsterdam, Rotterdam, Den Haag en Utrecht; een deel met gecontroleerd identiteitsbewijs. Noem nooit een aantal dat je niet kunt laten zien.",
      ],
      pitchTitel: "De pitch (30 seconden)",
      pitchUitleg: "Aan de telefoon of aan de toonbank, op een rustig moment (horeca tussen 14:00 en 16:30). Eén vraag, één aanbod, één volgende stap.",
      pitch:
        "Goedemiddag, {naam} van ZekerFlex. Ik help zaken in {plaats} die soms mensen tekortkomen. Heeft u weleens een dienst die u niet gevuld krijgt? " +
        "Wij hebben een app met werkers in de buurt die losse diensten zoeken. Geen abonnement, geen vaste kosten, u betaalt alleen per gewerkt uur. " +
        "Mag ik u een uitnodiging mailen? Dan zet u uw eerste dienst in vijf minuten online, en ik bel u na om te kijken of het gelukt is.",
      fasesTitel: "De vier fases",
      fases: [
        { titel: "1. Vinden", tekst: "Zoek bedrijven die nu mensen zoeken: briefjes op de deur, vacatures voor bijbanen, drukke seizoenen. Begin in de steden waar werkers zijn. Registreer de lead hier vóór je contact opneemt." },
        { titel: "2. Gesprek", tekst: "Bel of loop binnen en doe de pitch. Vraag naar de concrete dienst: welke dag, hoeveel mensen, van hoe laat tot hoe laat, welk uurloon. Schrijf dat voor jezelf op." },
        { titel: "3. Uitnodigen en aanmelden", tekst: "Mail de uitnodiging vanuit dit dashboard. Help het bedrijf zijn eerste dienst te plaatsen, aan de telefoon of ter plekke. De status wordt Aangemeld." },
        { titel: "4. Eerste 8 uur", tekst: "Bel na de eerste dienst: is het gelukt, zijn de uren goedgekeurd? Bij 8 goedgekeurde uren is de lead geldig en is je € 30 verdiend. Een tevreden bedrijf plaatst meer: vraag of je nog een zaak mag noemen." },
      ],
      magTitel: "Wat mag en wat niet",
      mag: [
        "Bellen naar bedrijven en langsgaan mag. Een eenmanszaak die in het Bel-me-niet-register staat, bel je niet.",
        "Geen massamail en geen WhatsApp-, sms- of LinkedIn-berichten aan mensen die je niet kent: dat is in Nederland verboden voor reclame zonder toestemming.",
        "Beloof alleen wat hier staat: geen abonnement, betalen per gewerkt uur. Geen gratis maand, geen verzekering, geen garantie dat elke dienst gevuld wordt.",
        "Deel nooit gegevens van werkers met een bedrijf. Het bedrijf ziet in de app zelf wie reageert.",
      ],
    },
    uitnodiging: {
      knop: "Uitnodiging mailen",
      herinnering: "Herinnering mailen",
      bezig: "Bezig met versturen…",
      gelukt: "Uitnodiging verstuurd aan {email}.",
      verstuurdOp: "uitgenodigd {datum}",
      kloptAlles: "Alles klopt",
      punt: {
        contact: "naam contactpersoon ontbreekt",
        telefoon: "telefoonnummer klopt niet",
        email: "e-mailadres klopt niet",
        kvk: "KvK-nummer ontbreekt (handig, niet verplicht)",
        uitnodiging: "nog geen uitnodiging gemaild",
        aangemeld: "bedrijf heeft zich nog niet aangemeld",
        uren: "nog geen 8 goedgekeurde uren",
      },
    },
    kopControle: "Klopt alles?",
    statusUitgenodigd: "Uitgenodigd",
  },
  en: {
    dateLocale: "en-GB",
    kijk: {
      balkVoorbeeld: "You are viewing this as an administrator. This is an example with made-up data. You cannot change anything here.",
      balkVerkoper: "You are viewing this as an administrator. This is the dashboard of {naam}. You cannot change anything here.",
      terug: "Back to admin",
      kies: "View the dashboard of",
      voorbeeld: "Example",
      toon: "Show",
      registrerenUit: "Registering is off because you are only viewing. The sales partner does this.",
      uitnodigenUit: "Off: you are only viewing.",
      exportUit: "No download for the example: there are no real hours.",
    },
    skipLink: "Skip to main content",
    naarApp: "Open the app",
    uitloggen: "Log out",
    taal: "Language",
    titel: "Partner dashboard",
    geenPartner: "This dashboard is for ZekerFlex sales partners. Did you become a partner and still see this? Email",
    zaken: {
      titel: "Cases of your companies",
      uitleg: "Questions and disputes from the companies you brought in, handled by ZekerFlex customer service. You see the number and the status, not the content. Mention the number when you call or email ZekerFlex about it.",
      leeg: "There are no cases for your companies.",
      nummer: "Case",
      bedrijf: "Company",
      soort: "Type",
      stand: "Status",
      geopend: "Opened",
      bron: { chat: "Chat", geschil: "Dispute about hours", telefoon: "Phone", mail: "Email" },
      status: { open: "Open", geescaleerd: "With ZekerFlex", opgelost: "Solved" },
    },
    intro: "Register the companies you bring to ZekerFlex and see what you earn. All amounts exclude VAT.",
    kpi: {
      bedrijven: "Registered companies",
      actief: "Active clients",
      uren: "Hours worked through your clients",
      commissie: "Commission earned (excl. VAT)",
      commissieSub: "Ready to invoice: {klaar} · waiting for client payment: {wacht}",
    },
    hoeTitel: "How it works",
    hoeStappen: [
      "Register a company below before it signs up on ZekerFlex. Every new registration is a € 30 lead.",
      "Click \"Email invitation\" next to the company. It receives an email with a link that already holds its details. If it signs up through that link, the status automatically becomes Signed up.",
      "The company posts shifts, workers do them and the company approves the hours: the status changes to Active and you see the hours add up.",
      `Once the company has ${MODEL_C.naGewerkteUren} approved hours, the lead is valid and your € 30 is ready to invoice. At the end of the month, download your overview and send your invoice to ` +
        INFO +
        ".",
    ],
    regelsTitel: "The agreement",
    regels: [
      `€ 30.00 per lead, one time: the lead is valid once the company has had ${MODEL_C.naGewerkteUren} approved hours worked. Then you get paid.`,
      "A company that comes in through you does not get a free first month. So do not promise it.",
      "A company that is already on ZekerFlex, or already registered by someone else, does not count. No cure, no pay.",
      `Did you register a company before 12 December 2026 with model A (€ 1.00 per worked hour, ${MODEL_A.maanden} months) or model B (€ 100.00 after ${MODEL_B.naBetaaldeUren} paid hours)? Then that model stays in place for that company.`,
    ],
    formTitel: "Register a new company",
    formUitleg: "You get € 30 per lead once the company has a ZekerFlex account, we link it to your registration, and 8 approved hours have been worked.",
    tabelTitel: "Your companies",
    tabelLeeg: "You have not registered any companies yet.",
    kop: { bedrijf: "Company", status: "Status", model: "Model", uren: "Hours worked", verdiend: "Earned" },
    geregistreerdOp: "registered {datum}",
    tot: "until {datum}",
    betaaldeUrenVan: "{uren} of {n} paid hours",
    gewerkteUrenVan: "{uren} of {n} approved hours",
    leadGeldig: "Lead valid",
    uitbetaalbaar: "ready to invoice {bedrag}",
    gratisUren: "{uren} hours in the free month (not counted)",
    statusLabel: STATUS_LABEL_EN,
    statusUitleg: {
      geregistreerd: "Entered by you. ZekerFlex links it to a company account once the company signs up.",
      aangemeld: "The company has a ZekerFlex account. No hours worked yet.",
      actief: "Hours have been worked at this company.",
      afgewezen: "Not approved by ZekerFlex.",
    },
    modelKort: MODEL_KORT_EN,
    exportTitel: "Monthly overview for your invoice",
    exportUitleg: "Download your hours and commission per month (CSV, opens in Excel). Only invoice the amount that is ready to invoice: € 30 per valid lead.",
    maand: "Month",
    download: "Download",
    formulier: {
      velden: {
        bedrijfsnaam: "Company name",
        kvk: "KvK number (optional)",
        contactnaam: "Contact person",
        email: "Email address",
        telefoon: "Phone number",
      },
      modelLegend: "Your fee for this company",
      modelLabel: {
        A: `Model A: € 1.00 per worked hour (first ${MODEL_A.maanden} months)`,
        B: `Model B: € 100.00 one-time bonus (after ${MODEL_B.naBetaaldeUren} paid hours)`,
        C: `€ 30.00 per lead (after ${MODEL_C.naGewerkteUren} approved hours)`,
      },
      vulNogIn: "Please fill in: {velden}.",
      hetModel: "the fee",
      geregistreerd: "{naam} has been registered.",
      controleer: "Please check: {velden}.",
      dubbel: "This company has already been registered by a sales partner (same KvK number or email address).",
      mislukt: "Saving failed. Please try again.",
      bezig: "Saving…",
      knop: "Register company",
    },
    fout: {
      geenPartner: "The partner dashboard is only for sales partners.",
      kvk: "A KvK number has 8 digits. Leave the field empty if you don't know it.",
      verzoek: "The request did not arrive properly. Refresh the page and try again.",
      maand: "Choose a month.",
    },
    gids: {
      titel: "Sales guide",
      watTitel: "What ZekerFlex is (in three sentences)",
      wat: [
        "ZekerFlex is an app where companies post single shifts and workers (freelancers and agency workers through an agency) respond. The company picks who gets it and approves the hours afterwards.",
        "For the company: no subscription and no fixed costs, only a fixed amount per hour worked. You pay after the work. Do not promise a free first month: a company that comes in through a salesperson does not get one.",
        "There are hundreds of workers in the app, mostly in Amsterdam, Rotterdam, The Hague and Utrecht; some with a checked ID. Never quote a number you cannot show.",
      ],
      pitchTitel: "The pitch (30 seconds)",
      pitchUitleg: "On the phone or at the counter, at a quiet moment (hospitality between 14:00 and 16:30). One question, one offer, one next step.",
      pitch:
        "Good afternoon, {naam} from ZekerFlex. I help businesses in {plaats} that are sometimes short on people. Do you ever have a shift you cannot fill? " +
        "We have an app with workers nearby looking for single shifts. No subscription, no fixed costs, you only pay per hour worked. " +
        "May I email you an invitation? Then you post your first shift in five minutes, and I will call you back to see if it worked.",
      fasesTitel: "The four phases",
      fases: [
        { titel: "1. Find", tekst: "Look for companies that need people now: notes on the door, part-time vacancies, busy seasons. Start in the cities where the workers are. Register the lead here before you make contact." },
        { titel: "2. Conversation", tekst: "Call or walk in and do the pitch. Ask about the concrete shift: which day, how many people, from what time to what time, which hourly wage. Write it down for yourself." },
        { titel: "3. Invite and sign up", tekst: "Email the invitation from this dashboard. Help the company post its first shift, on the phone or on the spot. The status becomes Signed up." },
        { titel: "4. First 8 hours", tekst: "Call after the first shift: did it work, are the hours approved? At 8 approved hours the lead is valid and your € 30 is earned. A happy company posts more: ask if you may mention another business." },
      ],
      magTitel: "What is allowed and what is not",
      mag: [
        "Calling companies and visiting them is fine. Do not call a sole trader listed in the Dutch do-not-call register (Bel-me-niet).",
        "No mass email and no WhatsApp, SMS or LinkedIn messages to people you do not know: in the Netherlands that is prohibited for advertising without consent.",
        "Only promise what is written here: no subscription, pay per hour worked. No free month, no insurance, no guarantee that every shift gets filled.",
        "Never share worker details with a company. The company sees in the app who responds.",
      ],
    },
    uitnodiging: {
      knop: "Email invitation",
      herinnering: "Email reminder",
      bezig: "Sending…",
      gelukt: "Invitation sent to {email}.",
      verstuurdOp: "invited {datum}",
      kloptAlles: "All good",
      punt: {
        contact: "contact name missing",
        telefoon: "phone number looks wrong",
        email: "email address looks wrong",
        kvk: "KvK number missing (useful, not required)",
        uitnodiging: "no invitation emailed yet",
        aangemeld: "company has not signed up yet",
        uren: "fewer than 8 approved hours yet",
      },
    },
    kopControle: "All good?",
    statusUitgenodigd: "Invited",
  },
};
