import { metMachineTalen, type Locale } from "@/lib/i18n/config";
import { maakDomein } from "@/lib/i18n/domein";
import { AUTH_LADERS } from "@/lib/i18n/gen/auth-index";
import { SCAN_EXTRA, type ScanExtra } from "@/lib/i18n/scan-extra";
import {
  KVK_ZOEKER_TEKSTEN_EN,
  KVK_ZOEKER_TEKSTEN_NL,
  KVK_ZOEKER_TEKSTEN_PL,
  KVK_ZOEKER_TEKSTEN_RO,
  KVK_ZOEKER_TEKSTEN_UK,
  type KvkZoekerTeksten,
} from "@/lib/kvk/keuze";

// ---------------------------------------------------------------------------
// Sign-up, log-in, e-mail confirmation and the verification form in all five
// freelancer languages — so a Polish, Romanian or Ukrainian worker can get in
// and verified without Dutch. Placeholders: {email}, {list}.
// ---------------------------------------------------------------------------

export interface AuthDict {
  lang: string;
  /** de KVK-zoeker bij het aanmelden van een bedrijf (lib/kvk/keuze.ts) */
  kvk: KvkZoekerTeksten;
  shell: { points: [string, string, string]; tagline: string; or: string };
  login: {
    title: string;
    subtitle: string;
    noAccount: string;
    create: string;
    email: string;
    password: string;
    showPw: string;
    hidePw: string;
    remember: string;
    forgot: string;
    submit: string;
    busy: string;
    google: string;
    apple: string;
    trouble: string;
    contact: string;
    resetDone: string;
    failed: string;
    twoFaTitle: string;
    twoFaBody: string;
    code: string;
    back: string;
    /** "Inloggen met passkey" (lib/auth/passkey): knop, wachten, en een zin per foutcode */
    passkey: {
      button: string;
      busy: string;
      failed: string;
      expired: string;
      unknown: string;
      uv: string;
      down: string;
      tooMany: string;
      locked: string;
    };
  };
  register: {
    title: string;
    subtitle: string;
    haveAccount: string;
    /** a klus drafted on /klus-plaatsen waits in this browser; {klus} = its title */
    savedKlus: string;
    /** a public klus the worker wanted to respond to; {klus} = its title */
    savedReageren: string;
    login: string;
    seekWork: string;
    seekPeople: string;
    google: string;
    apple: string;
    workForm: string;
    kinds: { zzp: [string, string]; flexwerker: [string, string]; uitzendkracht: [string, string] };
    yourName: string;
    fullName: string;
    email: string;
    checking: string;
    emailFree: string;
    emailTaken: string;
    emailInvalid: string;
    emailCheckUnavailable: string;
    phone: string;
    optional: string;
    password: string;
    passwordCheckUnavailable: string;
    generate: string;
    show: string;
    hide: string;
    strength: string;
    breached: string;
    repeat: string;
    match: string;
    noMatch: string;
    submitWorker: string;
    submitCompany: string;
    busy: string;
    agree1: string;
    terms: string;
    and: string;
    privacy: string;
    afterWorker: string;
    /** "Vul nog in: {velden}." — de verzendknop staat aan; dit zegt wat ontbreekt */
    fillIn: string;
    /** het woord tussen de laatste twee velden in die zin ("en") */
    listAnd: string;
    /** de naam van het organisatieveld in die zin */
    companyName: string;
    passwordWeak: string;
  };
  verify: {
    title: string;
    subtitle: string;
    backToLogin: string;
    badLink: string;
    badLinkBody: string;
    codeLabel: string;
    confirm: string;
    confirming: string;
    resend: string;
    busy: string;
    local: string;
    spamHint: string;
    bounced: string;
    wrongEmail: string;
    newEmail: string;
    saveEmail: string;
    emailChanged: string;
    emailChangedWait: string;
    openMail: string;
    resendIn: string;
    autoHint: string;
  };
  page: {
    back: string;
    title: string;
    subWorker: string;
    subUitzend: string;
    doneTitle: string;
    doneSub: string;
    bankTitle: string;
    bankSub: string;
    /** de uitzendovereenkomst in stap 3, en het blok voor later (13 nov 2026) */
    uitzendTitel: string;
    laterTitel: string;
    laterUitleg: string;
    /** het eindscherm (AanmeldingKlaar) en de Stripe-zin bij de laatste poging (13 nov 2026); {reden} = de reden van Stripe */
    documentenTitel: string;
    statusTitel: string;
    geverifieerdKlaar: string;
    uitzendKlaarTitel: string;
    stripeAfgewezen: string;
    /** een medewerker wees de ID-controle handmatig af met een reden (die de werker te zien krijgt); {reden} = die reden */
    medewerkerAfgewezen: string;
    onbekendeReden: string;
    allDone: string;
    needBoth: string;
    needBankHere: string;
    needBank: string;
    idLabel: string;
    idHint: string;
    bankLabel: string;
    bankHint: string;
    approved: string;
    uploaded: string;
    rejectedUpload: string;
    notUploaded: string;
    upload: string;
    uploading: string;
    replace: string;
    uploadFailed: string;
    other: string;
    walletTitle: string;
    walletBody: string;
    walletButton: string;
    bankLoginTitle: string;
    bankLoginHint: string;
    bankLoginButton: string;
    bankLoginBusy: string;
    bankLoginChecking: string;
    bankLoginOk: string;
    bankLoginNoName: string;
    bankLoginNoIban: string;
    bankLoginCancelled: string;
    bankLoginFallback: string;
    ibanLabel: string;
    ibanWhy: string;
    /** zonder bevestigen via de bank (dat staat uit): alleen waarvoor het rekeningnummer is */
    ibanWhyZonderBank: string;
    ibanSave: string;
    ibanSaving: string;
    ibanChange: string;
    ibanCancel: string;
    ibanEndsOn: string;
    ibanInvalid: string;
    ibanFailed: string;
    ibanFirst: string;
    /** Status of the last ID check (Stripe or the built-in one); see lib/kyc/stripe-status.ts */
    attempt: {
      last: string;
      started: string;
      processing: string;
      checking: string;
      requires_input: string;
      canceled: string;
      name_mismatch: string;
      verified: string;
      in_review: string;
      rejected: string;
      expired: string;
      /** de eigen controle wacht op een medewerker: niets opnieuw doen (17 nov 2026) */
      wachtMens: string;
      tochOpnieuw: string;
    };
    /** Recht om te werken per land (lib/werkrecht); {land}, {reden}, {datum} vult de client in */
    werkrecht: {
      title: string;
      intro: string;
      verklaring: string;
      /** de voorwaarden onder het vinkje (17 nov 2026): een kop en de punten; {land} vult de client in */
      voorwaardenKop: string;
      voorwaarden: string[];
      verklaringKnop: string;
      verklaard: string;
      /** een werker die al geverifieerd was vóór 18 nov 2026: niets aan te vinken */
      alGeverifieerd: string;
      bewijsUitleg: string;
      bewijsEu: string;
      geldigTot: string;
      bestand: string;
      upload: string;
      uploading: string;
      vervang: string;
      reden: string;
      documentGeldig: string;
      /** het vinkje waarmee de landkeuze opengaat (17 nov 2026) */
      anderLandVraag: string;
      anderLand: string;
      kiesLand: string;
      toevoegen: string;
      weg: string;
      fout: string;
      nodig: string;
      stand: Record<"verklaring-nodig" | "bewijs-nodig" | "wacht" | "afgewezen" | "verlopen" | "ok", string>;
    };
  };
  onb: {
    business: string;
    regKind: string;
    kvk: [string, string];
    vat: [string, string];
    kvkLabel: string;
    kvkHint: string;
    /** het KVK/btw-veld bij de aanmelding van een werker is optioneel (13 nov) */
    kvkLater: string;
    /** Bij de KVK-vraag (zzp, flexwerker): zonder KVK kies je Uitzendkracht. */
    geenKvk: string;
    geenKvkLink: string;
    /** de automatische KVK-controle lukte niet in stap 3: met de hand laten controleren en verder (3 dec 2026, lib/kvk/verzoek.ts) */
    kvkHand: {
      titel: string;
      /** de kop bij een nummer dat al bij een ander account hoort (4 dec 2026) */
      titelDubbel: string;
      reden: Record<"tegoed" | "storing" | "niet-gevonden" | "dubbel", string>;
      uitleg: string;
      knop: string;
      /** de knop bij "dubbel": contact opnemen (supportchat) */
      contact: string;
      aanpassen: string;
      bezig: string;
      mislukt: string;
    };
    vatLabel: string;
    vatHint: string;
    uitzendNote: string;
    /** zelfde noot als het BSN al bekend is (13 nov) */
    uitzendNoteZonderBsn: string;
    home: string;
    postal: string;
    house: string;
    iban: string;
    identity: string;
    howIdentity: string;
    stripe: [string, string];
    upload: [string, string];
    stripeInfo: string;
    docType: string;
    docs: { PASSPORT: string; ID_CARD: string; DRIVERS_LICENSE: string };
    docNumber: string;
    validUntil: string;
    nameOnDoc: string;
    photosInfo: string;
    /** bij een paspoort: twee foto's, geen achterkant (12 nov 2026) */
    photosInfoPaspoort: string;
    front: [string, string];
    back: [string, string];
    selfie: [string, string];
    /** de selfie met een gedraaid hoofd bij "zelf foto's maken" (12 nov 2026) */
    selfie2: [string, string];
    pick: string;
    replace: string;
    processing: string;
    missing: string;
    missingNames: { documentFront: string; documentBack: string; selfie: string; selfie2: string };
    and: string;
    tooBig: string;
    failed: string;
    offline: string;
    submit: string;
    toStripe: string;
    checkingBusy: string;
    stripeNote: string;
    uploadNote: string;
    /** "bewaar en ga later verder" onderaan het verificatieformulier */
    later: { button: string; busy: string; saved: string; hint: string; failed: string; /** "Opslaan" in stap 2 als de ID al af is */ savedKlaar: string };
    /** foutmelding per veld (lib/onboarding/velden.ts) */
    err: { postal: string; iban: string; kvk: string; vat: string; docNumber: string; expiry: string; name: string; fix: string };
    result: string;
    verified: string;
    rejected: string;
    inReview: string;
    company: string;
    validated: string;
    notValidated: string;
    checks: string;
    retry: string;
    help: string;
    toDashboard: string;
    /** de MRZ vooraf lezen (app/api/onboarding/document-lezen) */
    lezenBezig: string;
    lezenGoed: string;
    lezenNaam: string;
    lezenNummer: string;
    lezenGeldig: string;
    lezenCijfers: string;
    lezenVerlopen: string;
    lezenOnzeker: string;
    /** de ID-scan van ZekerFlex (components/app/IdScan.tsx) */
    scan: {
      optie: [string, string];
      info: string;
      starten: string;
      titel: string;
      punten: [string, string, string];
      privacy: string;
      extra: ScanExtra;
      akkoord: string;
      annuleren: string;
      kiesSoort: string;
      /** bij een rijbewijs: voor betaald werk volgt nog een paspoort, ID-kaart of verblijfsdocument */
      rijbewijsUitleg: string;
      stap: string;
      voor: { PASSPORT: string; ID_CARD: string; DRIVERS_LICENSE: string };
      achter: { PASSPORT: string; ID_CARD: string; DRIVERS_LICENSE: string };
      kader: string;
      selfie: string;
      selfieUitleg: string;
      /** de tweede selfie, met een gedraaid hoofd (bewegingscontrole) */
      beweging: string;
      bewegingUitleg: string;
      /** live aanwijzingen terwijl de camera het gezicht meet (lib/kyc/gezicht/beweging.ts, LIVE) */
      live: {
        geenGezicht: string;
        eenGezicht: string;
        dichterbij: string;
        recht: string;
        goedRecht: string;
        draai: string;
        goedDraai: string;
        teVer: string;
        /** de knopfoto bij de tweede selfie haalde de regels niet; {reden} = de live aanwijzing (te ver, nog draaien) */
        knopOpnieuw: string;
        /** de hoofddraai-meter (components/app/HoofdDraai.tsx): uitleg, de markering en het bericht als de foto vanzelf is gemaakt */
        draaiUitleg: string;
        draaiTotHier: string;
        /** zodra het doel gehaald is: het woord in de badge, de regel op het doel (zo blijven) en voorbij het doel (iets terug) */
        draaiStopWoord: string;
        draaiStop: string;
        draaiTerug: string;
        gelukt: string;
        /** zonder live meten: de foto na een korte aftelling, zodat je niet naar de knop hoeft te kijken */
        aftelKnop: string;
        /** {n} = de seconden die nog over zijn */
        aftellen: string;
        nietRecht: string;
        geenGezichtFoto: string;
      };
      maakFoto: string;
      opnieuw: string;
      gebruik: string;
      volgende: string;
      geenCamera: string;
      toch: string;
      anderDocument: string;
      gegevens: string;
      gegevensUitleg: string;
      afronden: string;
      bezig: string;
      bezigUitleg: string;
      goed: string;
      review: string;
      af: string;
      terug: string;
      /** knop linksboven in de scan: een stap terug, vóór het versturen */
      vorige: string;
      sluiten: string;
      mislukt: string;
      chipTitel: string;
      chipUitleg: string;
      chipStart: string;
      chipWacht: string;
      chipEcht: string;
      chipNietEcht: string;
      chipFout: string;
      chipAppHint: string;
      chipOverslaan: string;
      /** de knop in de controlestap aan het eind van de scan (13 nov 2026) */
      indienen: string;
      /** de chip vooraf noemen (alleen in de app die hem leest) en de uitleg in stappen (13 nov 2026) */
      chipVooraf: string;
      chipStap1: string;
      chipStap2Kaart: string;
      chipStap2Paspoort: string;
      chipStap3: string;
      chipStap4: string;
      chipStap5: string;
      chipDrieKeer: string;
      /** verder op je telefoon (QR, lib/kyc/overdracht.ts) */
      telefoonOptie: string;
      telefoonTitel: string;
      telefoonUitleg: string;
      telefoonWacht: string;
      telefoonVerbonden: string;
      telefoonOntvangen: string;
      telefoonVerlopen: string;
      nieuweCode: string;
      ofHier: string;
      telHallo: string;
      telKlaarTitel: string;
      telKlaarUitleg: string;
      telOngeldig: string;
      telVersturen: string;
      /** review H1/H2: eerst het account op de telefoon, eerst controleren op de laptop */
      telAccountVraag: string;
      telWaarschuwing: string;
      telJaMijn: string;
      telNietMijn: string;
      telGeweigerd: string;
      telAnderToestel: string;
      telefoonControle: string;
      telefoonNaam: string;
      telefoonNummer: string;
      telefoonGeldigTot: string;
      telefoonKlopt: string;
      telefoonKloptNiet: string;
      telefoonAnderToestel: string;
      telefoonVoorbeeldKlein: string;
      telefoonGeweigerd: string;
    };
  };
}

const nl: AuthDict = {
  lang: "Taal",
  kvk: KVK_ZOEKER_TEKSTEN_NL,
  shell: {
    tagline: "Zeker van je werk, zeker van je mensen.",
    or: "of",
    points: ["Zelf kiezen hoe snel je uitbetaald wordt", "Modelovereenkomst en Wet DBA-bewaking inbegrepen", "Transparant over gegevens en dienstverleners"],
  },
  login: {
    title: "Welkom bij ZekerFlex",
    subtitle: "Vul je gegevens in.",
    noAccount: "Nog geen account?",
    create: "Aanmaken",
    email: "E-mailadres",
    password: "Wachtwoord",
    showPw: "Wachtwoord tonen",
    hidePw: "Wachtwoord verbergen",
    remember: "Ingelogd blijven",
    forgot: "Wachtwoord vergeten?",
    submit: "Inloggen",
    busy: "Bezig…",
    google: "Inloggen met Google",
    apple: "Inloggen met Apple",
    trouble: "Problemen met inloggen?",
    contact: "Neem contact op met support",
    resetDone: "Je wachtwoord is aangepast. Log in met je nieuwe wachtwoord.",
    failed: "Inloggen mislukt.",
    twoFaTitle: "Tweestapsverificatie",
    twoFaBody: "Open je authenticator-app en vul de 6-cijferige code in voor {email}. Telefoon kwijt? Gebruik een van je herstelcodes.",
    code: "Code",
    back: "Terug — met een ander account inloggen",
    passkey: {
      button: "Inloggen met passkey",
      busy: "Bevestig op je toestel…",
      failed: "Inloggen met je passkey lukte niet. Probeer het opnieuw of log in met je wachtwoord.",
      expired: "Dat duurde te lang. Probeer het opnieuw.",
      unknown: "Deze passkey kennen we niet (meer). Log in met je wachtwoord en voeg in je account een nieuwe passkey toe.",
      uv: "Je toestel bevestigde niet met je vingerafdruk, gezicht of pincode. Probeer het opnieuw, of log in met je wachtwoord.",
      down: "Inloggen met een passkey lukt nu even niet. Log in met je wachtwoord.",
      tooMany: "Te veel pogingen. Wacht even en probeer het dan opnieuw.",
      locked: "Te veel pogingen — je account is ongeveer 15 minuten geblokkeerd. Wacht even en probeer daarna opnieuw.",
    },
  },
  register: {
    title: "Maak je account aan",
    subtitle: "Vul je gegevens in.",
    haveAccount: "Heb je al een account?",
    savedKlus: 'Je klus "{klus}" is bewaard. Na het aanmelden staat hij voor je klaar.',
    savedReageren: 'We onthouden "{klus}". Na het aanmelden vind je hem terug in je app.',
    login: "Inloggen",
    seekWork: "Ik zoek werk",
    seekPeople: "Ik zoek mensen",
    google: "Maak account met Google",
    apple: "Maak account met Apple",
    workForm: "Je werkvorm",
    kinds: { zzp: ["ZZP'er", "KVK of EU-btw-nummer"], flexwerker: ["Flexwerker", "Btw optioneel / KOR"], uitzendkracht: ["Uitzendkracht", "Geen KVK of btw-nummer nodig"] },
    yourName: "Jouw naam",
    fullName: "Volledige naam",
    email: "E-mailadres",
    checking: "Controleren…",
    emailFree: "✓ Dit e-mailadres is beschikbaar",
    emailTaken: "Er bestaat al een account met dit e-mailadres.",
    emailInvalid: "Vul een geldig e-mailadres in.",
    emailCheckUnavailable: "Beschikbaarheidscontrole lukt niet. Je kunt doorgaan; we controleren dit bij aanmelding.",
    phone: "Telefoon",
    optional: "(optioneel)",
    password: "Wachtwoord",
    passwordCheckUnavailable: "De wachtwoordcontrole is tijdelijk niet beschikbaar. Je wachtwoord wordt bij aanmelding alsnog gecontroleerd.",
    generate: "Genereer sterk wachtwoord",
    show: "Tonen",
    hide: "Verbergen",
    strength: "Sterkte",
    breached: "Dit wachtwoord staat in bekende datalekken — kies een ander.",
    repeat: "Herhaal wachtwoord",
    match: "✓ Wachtwoorden komen overeen",
    noMatch: "De wachtwoorden komen niet overeen.",
    submitWorker: "Account aanmaken",
    submitCompany: "Organisatie aanmelden",
    busy: "Bezig…",
    agree1: "Door een account aan te maken ga je akkoord met de",
    terms: "voorwaarden",
    and: "en de",
    privacy: "privacyverklaring",
    afterWorker: "Daarna doorloop je 5 korte stappen: je richting, branches, postcode, een ID-check en een profielfoto.",
    fillIn: "Vul nog in: {velden}.",
    listAnd: "en",
    companyName: "de naam van je organisatie",
    passwordWeak: "Kies een sterker wachtwoord.",
  },
  verify: {
    title: "Bevestig je e-mailadres",
    subtitle: "We hebben een code en link gestuurd naar {email}. Voer de code in of klik de link om je account te activeren.",
    backToLogin: "Terug naar inloggen",
    badLink: "Link niet geldig",
    badLinkBody: "Log in en vraag een nieuwe verificatielink aan.",
    codeLabel: "Vul de 6-cijferige code uit de e-mail in",
    confirm: "Bevestig mijn account",
    confirming: "Bevestigen…",
    resend: "Stuur de code opnieuw",
    busy: "Bezig…",
    local: "Lokale omgeving: er is nog geen externe e-mailserver ingesteld, dus hier is je verificatie direct.",
    spamHint: "Geen mail gezien? Kijk ook in je map Ongewenst of Spam. Het kan een paar minuten duren.",
    bounced: "Mail naar dit adres kwam terug: het adres bestaat niet (meer). Kijk of je het goed hebt getypt en wijzig het hieronder.",
    wrongEmail: "Verkeerd e-mailadres ingevuld?",
    newEmail: "Juiste e-mailadres",
    saveEmail: "Pas aan en stuur de code",
    emailChanged: "Aangepast. We hebben een nieuwe code gestuurd naar {email}.",
    emailChangedWait: "Aangepast naar {email}. Vraag over een minuut de code opnieuw aan.",
    openMail: "Open {naam}",
    resendIn: "Opnieuw versturen kan over {s} seconden",
    autoHint: "Dit scherm gaat vanzelf verder zodra je e-mailadres is bevestigd, ook als je de link op een ander apparaat opent.",
  },
  page: {
    back: "Instellingen",
    title: "Rond je verificatie af",
    subWorker: "Koppel je KVK of EU-btw-nummer, kies waar je woont en bevestig je identiteit. Je rekeningnummer bevestig je daarna onderaan.",
    subUitzend: "Kies waar je woont en bevestig je identiteit. Je hoeft geen KVK- of btw-nummer te koppelen — je werkt als uitzendkracht. Je rekeningnummer bevestig je daarna onderaan.",
    doneTitle: "Verificatie",
    doneSub: "Je account is volledig geverifieerd.",
    bankTitle: "Bankrekening bevestigen",
    bankSub: "Nodig voordat je uitbetaald kunt worden: vul je rekeningnummer in en bevestig het via je bank, dan weten we zeker dat het van jou is.",
    uitzendTitel: "Je uitzendovereenkomst en loonheffing",
    laterTitel: "Voor je eerste klus",
    laterUitleg: "Dit hoeft niet voor je aanmelding. Je hebt het wel nodig voordat je op een klus kunt reageren.",
    documentenTitel: "Verplichte documenten",
    statusTitel: "Status",
    geverifieerdKlaar: "Geverifieerd — je kunt diensten aannemen",
    uitzendKlaarTitel: "Uitzenden — verloning, StiPP & loonheffing",
    stripeAfgewezen: "Stripe kon je ID niet goedkeuren ({reden}). Probeer het opnieuw met goed licht, of kies de eigen ID-scan hieronder.",
    medewerkerAfgewezen: "Een medewerker heeft je ID-controle afgewezen: {reden}. Doe de controle opnieuw.",
    onbekendeReden: "onbekende reden",
    allDone: "✓ Je verplichte documenten staan klaar. Je IBAN wordt hiermee gecontroleerd.",
    needBoth: "Regel je identiteitsbewijs en bevestig je bankrekening via je bank. Beide zijn verplicht voordat je uitbetaald kunt worden.",
    needBankHere: "Verifieer nog je bankrekening — log in bij je bank, dan controleren we je IBAN direct. Je identiteitsbewijs regel je hierboven.",
    needBank: "Verifieer je bankrekening. Dit is verplicht voordat je uitbetaald kunt worden — je identiteitsbewijs staat al goed via je verificatie.",
    idLabel: "Identiteitsbewijs",
    idHint: "Vul eerst de verificatie hierboven in — die vult dit automatisch. Los uploaden kan ook.",
    bankLabel: "Bankafschrift",
    bankHint: "Recent afschrift of schermafbeelding waarop je naam én IBAN staan. Bedragen mag je wegstrepen.",
    approved: "goedgekeurd ✓",
    uploaded: "geüpload ✓",
    rejectedUpload: "afgewezen — upload opnieuw",
    notUploaded: "nog niet geüpload",
    upload: "Uploaden",
    uploading: "Uploaden…",
    replace: "Vervangen",
    uploadFailed: "Upload mislukt",
    other: "Overig: extra documenten kun je via ZekerFlex Support toevoegen.",
    walletTitle: "Digitale ID-wallet",
    walletBody: "Heb je een ID in een wallet op dit apparaat staan? Dan hoef je geen foto's te maken.",
    walletButton: "Verifieer met wallet",
    bankLoginTitle: "Bankrekening verifiëren",
    bankLoginHint: "Log in bij je eigen bank via iDEAL en bevestig een betaling van € 0,01. Zo laat je bank zien dat de rekening van jou is; we krijgen alleen de naam van de rekeninghouder en de laatste cijfers van je IBAN.",
    bankLoginButton: "Inloggen bij mijn bank",
    bankLoginBusy: "Je bank openen…",
    bankLoginChecking: "We controleren de gegevens van je bank…",
    bankLoginOk: "✓ Geverifieerd via je bank: {name} · rekening eindigend op {last4}",
    bankLoginNoName: "Je bank gaf de naam \"{name}\", die niet overeenkomt met je account. Gebruik een rekening op je eigen naam.",
    bankLoginNoIban: "Je bank gaf een rekening eindigend op {last4}, maar in je profiel staat een ander IBAN. Pas je IBAN aan of log in met de juiste rekening.",
    bankLoginCancelled: "Inloggen bij je bank is afgebroken. Probeer het opnieuw wanneer je wilt.",
    bankLoginFallback: "Geen Nederlandse bank? Upload een bankafschrift",
    ibanLabel: "Je rekeningnummer (IBAN)",
    ibanWhy: "Eerst je rekeningnummer, daarna log je in bij je bank. We vergelijken je bankgegevens met dit rekeningnummer en betalen je hier ook naartoe.",
    ibanWhyZonderBank: "We betalen je verdiensten op dit rekeningnummer uit.",
    ibanSave: "Opslaan",
    ibanSaving: "Opslaan…",
    ibanChange: "Wijzigen",
    ibanCancel: "Annuleren",
    ibanEndsOn: "Je rekeningnummer eindigt op {last4}.",
    ibanInvalid: "Dit IBAN klopt niet. Controleer het rekeningnummer.",
    ibanFailed: "Opslaan is niet gelukt. Probeer het opnieuw.",
    ibanFirst: "Vul eerst je rekeningnummer in. Daarna kun je inloggen bij je bank.",
    attempt: {
      last: "Vorige poging:",
      started: "Bezig bij Stripe — de uitslag komt binnen een paar minuten",
      processing: "Stripe controleert je ID",
      checking: "We kijken vanzelf elke paar seconden of de uitslag er is. Je hoeft niets opnieuw te doen.",
      requires_input: "Niet gelukt bij Stripe",
      canceled: "Afgebroken",
      name_mismatch: "Naam wijkt af — wij controleren het handmatig",
      verified: "Geverifieerd",
      in_review: "In behandeling",
      rejected: "Afgewezen",
      expired: "Verlopen",
      wachtMens: "Een medewerker van ZekerFlex bekijkt je foto's, meestal binnen een werkdag. Je hoeft niets opnieuw te doen; je krijgt bericht.",
      tochOpnieuw: "Toch opnieuw scannen",
    },
    werkrecht: {
      title: "Recht om te werken",
      intro: "Vink aan dat je in Nederland mag werken. Een document uploaden hoeft niet. Dit is verplicht: zonder kun je geen betaalde diensten aannemen. Voor een land buiten de EU vragen we wel een document.",
      verklaring: "Ik verklaar dat ik in {land} mag werken.",
      voorwaardenKop: "Door dit aan te vinken verklaar je dat:",
      voorwaarden: ["je de nationaliteit hebt van een land uit de EU, de EER of Zwitserland, of een geldige verblijfsvergunning waarmee je in {land} mag werken;", "je identiteitsbewijs en je gegevens echt zijn en van jou;", "je het meteen meldt als je recht om te werken verandert of stopt;", "ZekerFlex je om een document mag vragen, en je account mag stoppen als deze verklaring niet klopt."],
      verklaringKnop: "Opslaan",
      verklaard: "Je hebt de verklaring aangevinkt.",

      alGeverifieerd: "Je identiteit is al gecontroleerd. Je hoeft hier niets te doen.",
      bewijsUitleg: "Upload een document waaruit blijkt dat je in {land} mag werken: een paspoort of ID-kaart (geen rijbewijs), een verblijfsdocument of een werkvergunning. Een medewerker kijkt het na.",
      bewijsEu: "Je paspoort of ID-kaart uit de EU, de EER of Zwitserland is je bewijs: daarmee mag je hier vrij werken. Je hoeft niets te uploaden.",
      geldigTot: "Geldig tot",
      bestand: "Document (foto of pdf, max. 12 MB)",
      upload: "Document uploaden",
      uploading: "Bezig met uploaden…",
      vervang: "Ander document uploaden",
      reden: "Reden: {reden}",
      documentGeldig: "Document geldig tot {datum}",
      anderLandVraag: "Ik heb geen Nederlandse nationaliteit, of ik werk ook in een ander land",
      anderLand: "Ook in een ander land werken?",
      kiesLand: "Kies een land",
      toevoegen: "Toevoegen",
      weg: "Weghalen",
      fout: "Dat lukte niet. Probeer het opnieuw.",
      nodig: "Nog nodig voor betaald werk: je recht om te werken in Nederland. Zie hieronder.",
      stand: {
        "verklaring-nodig": "Verklaring nodig",
        "bewijs-nodig": "Document nodig",
        "wacht": "Wordt nagekeken",
        "afgewezen": "Afgewezen",
        "verlopen": "Verlopen",
        "ok": "In orde",
      },
    },
  },
  onb: {
    business: "Onderneming",
    regKind: "Soort registratie",
    kvk: ["KVK-nummer", "Ingeschreven in Nederland"],
    vat: ["Btw-nummer (EU)", "Bijv. uit Polen, Roemenië, België"],
    kvkLabel: "KVK-nummer",
    kvkHint: "We controleren dit live in het Handelsregister.",
    kvkLater: "Nog niet bij de hand? Laat het leeg: je vult het later in, vóór je eerste klus.",
    geenKvk: "Geen KVK- of EU-btw-nummer? Kies dan bij je werkvorm ‘Uitzendkracht’: je reageert dan op uitzendklussen van uitzendbureaus, die je werkgever worden, en hebt geen KVK- of btw-nummer nodig.",
    geenKvkLink: "Werkvorm wijzigen",
    kvkHand: {
      titel: "We konden je KVK-nummer niet automatisch controleren",
      titelDubbel: "Dit KVK-nummer is al geregistreerd bij een ander account",
      reden: {
        tegoed: "De automatische controle bij de KVK is op dit moment niet beschikbaar.",
        storing: "Het KVK-register was even niet bereikbaar.",
        "niet-gevonden": "We vonden dit nummer niet als actieve inschrijving. Kijk of je het goed hebt ingevuld.",
        dubbel: "Ben jij dit waarschijnlijk zelf? Log dan in met dat account. Zo niet, neem dan contact op met ZekerFlex.",
      },
      uitleg: "Geen probleem: een medewerker van ZekerFlex controleert je nummer met de hand, zo snel mogelijk. Je kunt meteen verder met je aanmelding.",
      knop: "Met de hand laten controleren en verder",
      contact: "Neem contact op met ZekerFlex",
      aanpassen: "Nummer aanpassen",
      bezig: "Even geduld…",
      mislukt: "Dat lukte niet. Probeer het nog eens, of stuur ons een bericht in de chat.",
    },
    vatLabel: "Btw-nummer (met landcode)",
    vatHint: "We controleren dit live in de EU-database (VIES). Werk je in Nederland als zzp'er zonder KVK? Dan factureer je met je eigen btw-nummer.",
    uitzendNote: "Je werkt als uitzendkracht via een uitzendbureau — je hoeft geen KVK te koppelen. Vul verderop op deze pagina je thuisbasis en identiteitsbewijs in. Je BSN en loonheffingskorting vraagt het uitzendbureau zelf.",
    uitzendNoteZonderBsn: "Je werkt als uitzendkracht via een uitzendbureau — je hoeft geen KVK te koppelen. Vul verderop op deze pagina je thuisbasis en identiteitsbewijs in. Je loonheffingskorting regel je met het uitzendbureau.",
    home: "Thuisbasis",
    postal: "Postcode",
    house: "Huisnr.",
    iban: "IBAN voor uitbetalingen",
    identity: "Identiteitsbewijs",
    howIdentity: "Hoe wil je je identiteit bevestigen?",
    stripe: ["Snel via Stripe (aanbevolen)", "Ongeveer 2 minuten met je telefooncamera: ID + selfie, meestal direct goedgekeurd."],
    upload: ["Zelf foto's uploaden", "Voorkant, achterkant en een selfie; wij controleren het."],
    stripeInfo: "Na “Verificatie versturen” ga je naar de beveiligde pagina van Stripe. Daar maak je met je camera een foto van je ID-kaart of paspoort en een korte selfie. Daarna kom je automatisch hier terug.",
    docType: "Type document",
    docs: { PASSPORT: "Paspoort", ID_CARD: "Identiteitskaart", DRIVERS_LICENSE: "Rijbewijs" },
    docNumber: "Documentnummer",
    validUntil: "Geldig tot",
    nameOnDoc: "Naam zoals op document",
    photosInfo: "Drie foto's: de voorkant en achterkant van je document en een selfie, zodat we zien dat jij het bent. Een extra selfie met je hoofd een klein stukje opzij helpt de medewerker. Maak ze met je camera of kies ze uit je galerij. Zorg voor goed licht en scherpe tekst.",
    photosInfoPaspoort: "Twee foto's: de pasfotopagina van je paspoort (een paspoort heeft geen achterkant nodig) en een selfie. Een extra selfie met je hoofd een klein stukje opzij helpt de medewerker. Maak ze met je camera of kies ze uit je galerij. Zorg voor goed licht en scherpe tekst.",
    front: ["Voorkant", "Pasfoto-zijde van je document"],
    back: ["Achterkant", "De kant zonder foto"],
    selfie: ["Selfie", "Kijk recht in de camera"],
    selfie2: ["Selfie, hoofd opzij", "Draai je hoofd een klein stukje opzij"],
    pick: "Foto maken of kiezen",
    replace: "Vervangen",
    processing: "Verwerken…",
    missing: "Maak of kies nog een foto van {list}.",
    missingNames: { documentFront: "de voorkant", documentBack: "de achterkant", selfie: "de selfie", selfie2: "de selfie met je hoofd opzij" },
    and: "en",
    tooBig: "De foto's zijn te groot om te versturen. Probeer het opnieuw — of kies kleinere foto's.",
    failed: "Er ging iets mis. Probeer het opnieuw.",
    offline: "Kon de verificatie niet versturen. Controleer je verbinding.",
    submit: "Verificatie versturen",
    toStripe: "Doorsturen naar Stripe…",
    checkingBusy: "Bezig met controleren…",
    stripeNote: "De ID-controle gebeurt door Stripe (onze betaalpartner), die je gegevens beveiligd verwerkt. ZekerFlex krijgt alleen de uitslag en je naam zoals op het document.",
    uploadNote: "Je foto's worden versleuteld bewaard door ZekerFlex en alleen gebruikt voor deze verificatie. Je hoeft je ID nergens anders nog een keer te uploaden.",
    later: { button: "Bewaar en ga later verder", busy: "Bewaren…", saved: "Bewaard. Je kunt later precies hier verder gaan; je identiteit moet nog wel bevestigd worden voordat je op klussen kunt reageren.", hint: "Nog geen ID bij de hand? Bewaar wat je hebt ingevuld en kom later terug.", failed: "Bewaren is niet gelukt. Controleer de velden en probeer het opnieuw.", savedKlaar: "Opgeslagen. Bovenaan deze pagina zie je wat er nog mist." },
    err: {
      postal: "Vul een geldige postcode in, bijvoorbeeld 1012 AB.",
      iban: "Dit IBAN klopt niet. Controleer het rekeningnummer.",
      kvk: "Een KVK-nummer heeft 8 cijfers.",
      vat: "Begin met de landcode, bijvoorbeeld PL1234567890.",
      docNumber: "Vul het documentnummer in (4 tot 20 letters of cijfers).",
      expiry: "Vul een geldige datum in die nog niet voorbij is.",
      name: "Vul de naam in zoals die op je document staat.",
      fix: "Controleer de rood gemarkeerde velden.",
    },
    result: "Resultaat",
    verified: "Geverifieerd",
    rejected: "Afgewezen",
    inReview: "In behandeling",
    company: "Onderneming",
    validated: "gevalideerd",
    notValidated: "niet gevalideerd",
    checks: "Controles",
    retry: "Gegevens aanpassen en opnieuw proberen",
    help: "Hulp nodig? support@zekerflex.com",
    toDashboard: "Naar mijn dashboard",
    lezenBezig: "We lezen de code op je document…",
    lezenGoed: "Gelezen van je document",
    lezenNaam: "Naam",
    lezenNummer: "Documentnummer",
    lezenGeldig: "Geldig tot",
    lezenCijfers: "De controlecijfers kloppen. We hebben het nummer en de datum voor je ingevuld.",
    lezenVerlopen: "Volgens de code op je document is het verlopen op {datum}. Gebruik een geldig paspoort of geldige ID-kaart.",
    lezenOnzeker: "We konden de code onderop je document niet zeker lezen. Maak de foto opnieuw: recht van boven, de hele kaart in beeld, zonder glans. Je kunt ook gewoon versturen: dan kijkt een medewerker mee.",
    scan: {
      optie: [
        "Automatisch via ZekerFlex",
        "Scan je ID en een selfie met je camera. Je ziet meteen wat we lezen.",
      ],
      info: "Na “Verificatie starten” opent de ID-scan van ZekerFlex. Je maakt met je camera een foto van je document en een selfie. Wij lezen je document direct uit en ronden de verificatie af.",
      starten: "Verificatie starten",
      titel: "Je identiteit verifiëren met ZekerFlex",
      punten: [
        "Je maakt een foto van je ID-kaart of paspoort en daarna een selfie, zodat we zien dat jij het bent.",
        "We lezen de code op je document en vergelijken je selfie met je pasfoto. Dat gebeurt op de eigen server van ZekerFlex, niet bij een andere partij. We maken en bewaren geen gezichtsprofiel: van de vergelijking bewaren we alleen de uitkomst, naast de foto's die een medewerker kan bekijken. Is het niet zeker genoeg, dan kijkt een medewerker mee.",
        "Je foto's worden versleuteld bewaard en alleen voor deze verificatie gebruikt. Je BSN slaan we nooit op. Je kunt je gegevens altijd laten verwijderen.",
      ],
      privacy: "Privacybeleid",
      extra: SCAN_EXTRA.nl,
      akkoord: "Akkoord en doorgaan",
      annuleren: "Annuleren",
      kiesSoort: "Welk document gebruik je?",
      rijbewijsUitleg: "Dat kan. Voor betaald werk vragen we daarna nog je paspoort, ID-kaart of verblijfsdocument, dat is verplicht van de Belastingdienst.",
      stap: "Stap {n} van {totaal}",
      voor: { PASSPORT: "Pasfotopagina van je paspoort", ID_CARD: "Voorkant van je ID-kaart", DRIVERS_LICENSE: "Voorkant van je rijbewijs" },
      achter: { PASSPORT: "Achterkant van je paspoort", ID_CARD: "Achterkant van je ID-kaart", DRIVERS_LICENSE: "Achterkant van je rijbewijs" },
      kader: "Houd je document in het kader: recht van boven, scherp en zonder glans.",
      selfie: "Maak een selfie",
      selfieUitleg: "Kijk recht in de camera, met je gezicht in het ovaal. Geen pet of zonnebril.",
      beweging: "Draai je hoofd",
      bewegingUitleg: "Nog één selfie, zodat we zien dat je echt voor de camera zit. Draai je hoofd langzaam een klein stukje opzij, naar links of naar rechts. De camera maakt de foto vanzelf zodra het goed is.",
      live: {
        geenGezicht: "Houd je gezicht in het ovaal",
        eenGezicht: "Zorg dat alleen jij in beeld bent",
        dichterbij: "Kom iets dichterbij",
        recht: "Kijk recht in de camera",
        goedRecht: "Goed zo, maak de foto",
        draai: "Draai je hoofd langzaam een klein stukje opzij",
        goedDraai: "Goed zo, even stilhouden",
        teVer: "Iets minder ver draaien",
        knopOpnieuw: "De foto was nog niet goed ({reden}). Druk nog een keer op de knop en draai tot de markering.",
        draaiUitleg: "Draai je hoofd rustig opzij tot de wijzer de groene streep haalt; de foto gaat dan vanzelf",
        draaiTotHier: "tot hier",
        draaiStopWoord: "STOP",
        draaiStop: "Stop, zo blijven",
        draaiTerug: "Stop, iets terug naar de streep",
        gelukt: "Gelukt",
        aftelKnop: "Start, dan draai ik mijn hoofd",
        aftellen: "Draai je hoofd een klein stukje opzij … {n}",
        nietRecht: "Op deze selfie kijk je niet recht in de camera. Maak hem opnieuw en kijk recht vooruit.",
        geenGezichtFoto: "Op deze selfie is geen gezicht te zien. Maak hem opnieuw, met je gezicht in het ovaal.",
      },
      maakFoto: "Foto maken",
      opnieuw: "Opnieuw",
      gebruik: "Deze gebruiken",
      volgende: "Volgende",
      geenCamera: "We kunnen je camera niet openen. Geef toestemming in je browser en probeer het opnieuw.",
      toch: "Toch doorgaan",
      anderDocument: "Ander document kiezen",
      gegevens: "Controleer je gegevens",
      gegevensUitleg: "We konden niet alles automatisch van je document lezen. Vul het aan zoals het op je document staat.",
      afronden: "Verificatie afronden",
      bezig: "We controleren je gegevens…",
      bezigUitleg: "Dit duurt meestal minder dan een halve minuut. Sluit dit scherm niet.",
      goed: "Je identiteit is bevestigd",
      review: "We bekijken je aanvraag",
      af: "Verificatie niet gelukt",
      terug: "Terug naar ZekerFlex",
      vorige: "Vorige stap",
      sluiten: "Sluiten",
      mislukt: "Versturen is niet gelukt. Controleer je verbinding en probeer het opnieuw.",
      chipTitel: "Lees de chip van je document",
      chipUitleg: "Zo zien we dat je document echt is en door de overheid is ondertekend. Het duurt ongeveer 10 seconden.",
      chipStart: "Chip lezen",
      chipWacht: "De app leest nu je chip. Houd je document tegen je telefoon; daarna kom je vanzelf hier terug.",
      chipEcht: "De gegevens op je chip zijn door de overheid ondertekend en horen bij het document dat je scande.",
      chipNietEcht: "We konden de chip niet volledig als echt bevestigen. Een medewerker kijkt mee; je kunt gewoon verder.",
      chipFout: "Het lezen van de chip lukte niet. Haal het hoesje eraf, schuif langzaam over de achterkant van je telefoon en houd stil zodra hij trilt. Probeer het opnieuw.",
      chipAppHint: "Heeft je ID-kaart of paspoort een chip? Na de foto van de kant met de code lees je de chip met NFC: sneller en veiliger.",
      chipOverslaan: "Zonder chip verder",
      indienen: "Indienen",
      chipVooraf: "We lezen ook de chip van je document: sneller en veiliger. Dat duurt ongeveer 10 seconden.",
      chipStap1: "Haal je telefoon uit het hoesje.",
      chipStap2Kaart: "Leg je ID-kaart plat tegen het midden van de achterkant van je telefoon. Schuif langzaam heen en weer tot je telefoon trilt.",
      chipStap2Paspoort: "Leg je telefoon plat op je paspoort en schuif langzaam over de voor- en achterkant tot je telefoon trilt.",
      chipStap3: "Houd alles stil tot de app zegt dat het klaar is.",
      chipStap4: "Niet op een metalen tafel: houd het document dan in je hand.",
      chipStap5: "Staat NFC uit? Zet het dan aan in de instellingen van je telefoon.",
      chipDrieKeer: "Het lukt nu niet met de chip. Geen probleem: je gaat verder zonder chip, je foto's worden gewoon gecontroleerd.",
      telefoonOptie: "Verder op je telefoon",
      telefoonTitel: "Scan de QR-code met je telefoon",
      telefoonUitleg: "Open de camera van je telefoon en richt hem op de code. Op je telefoon maak je de foto's van je document en een selfie; dit scherm gaat vanzelf verder.",
      telefoonWacht: "Wachten op je telefoon…",
      telefoonVerbonden: "Je telefoon is verbonden. Maak de foto's op je telefoon.",
      telefoonOntvangen: "Ontvangen van je telefoon. We ronden de verificatie af…",
      telefoonVerlopen: "De code is verlopen.",
      nieuweCode: "Nieuwe code",
      ofHier: "Toch hier verder met de webcam",
      telHallo: "Hoi {naam}! Maak hier de foto's voor je verificatie bij ZekerFlex.",
      telKlaarTitel: "Klaar! Ga terug naar je laptop",
      telKlaarUitleg: "Je foto's zijn veilig verstuurd. Op je laptop rondt ZekerFlex de verificatie af. Je kunt dit scherm sluiten.",
      telOngeldig: "Deze link is niet (meer) geldig. Maak op je laptop een nieuwe QR-code.",
      telVersturen: "Versturen naar je laptop",
      telAccountVraag: "Je bevestigt je identiteit voor het ZekerFlex-account van {naam} ({email}). Is dit jouw eigen account?",
      telWaarschuwing: "Heeft iemand anders je deze link gestuurd? Stop dan. Met jouw ID en selfie zou die persoon zich als jou kunnen voordoen.",
      telJaMijn: "Ja, dit is mijn account",
      telNietMijn: "Nee, dit is niet mijn account",
      telGeweigerd: "Dank je. De link werkt niet meer en er is niets verstuurd. Probeert iemand je zo te misleiden? Meld het bij support@zekerflex.com.",
      telAnderToestel: "Deze link is al op een ander toestel geopend. Maak op je laptop een nieuwe QR-code.",
      telefoonControle: "Dit kwam binnen van je telefoon. Klopt het?",
      telefoonNaam: "Naam op het document",
      telefoonNummer: "Documentnummer eindigt op",
      telefoonGeldigTot: "Geldig tot",
      telefoonKlopt: "Klopt, verstuur mijn verificatie",
      telefoonKloptNiet: "Klopt niet, opnieuw",
      telefoonAnderToestel: "Let op: een ander toestel probeerde deze code ook te openen. Herken je de foto's niet, kies dan 'Klopt niet'.",
      telefoonVoorbeeldKlein: "Ter bescherming tonen we je foto's hier klein en wat wazig. Wij krijgen ze scherp binnen.",
      telefoonGeweigerd: "Op de telefoon is gekozen voor 'Dit is niet mijn account'. Er is niets verstuurd.",
    },
  },
};

const en: AuthDict = {
  lang: "Language",
  kvk: KVK_ZOEKER_TEKSTEN_EN,
  shell: {
    tagline: "Sure of your work, sure of your people.",
    or: "or",
    points: ["Choose how fast you get paid", "Agreement and Dutch DBA risk monitoring included", "Clear information about data and service providers"],
  },
  login: {
    title: "Welcome to ZekerFlex",
    subtitle: "Enter your details.",
    noAccount: "No account yet?",
    create: "Create one",
    email: "Email address",
    password: "Password",
    showPw: "Show password",
    hidePw: "Hide password",
    remember: "Stay logged in",
    forgot: "Forgot password?",
    submit: "Log in",
    busy: "Working…",
    google: "Log in with Google",
    apple: "Sign in with Apple",
    trouble: "Trouble logging in?",
    contact: "Contact support",
    resetDone: "Your password has been changed. Log in with your new password.",
    failed: "Login failed.",
    twoFaTitle: "Two-step verification",
    twoFaBody: "Open your authenticator app and enter the 6-digit code for {email}. Lost your phone? Use one of your recovery codes.",
    code: "Code",
    back: "Back — log in with another account",
    passkey: {
      button: "Log in with a passkey",
      busy: "Confirm on your device…",
      failed: "Logging in with your passkey didn't work. Try again or log in with your password.",
      expired: "That took too long. Please try again.",
      unknown: "We don't recognise this passkey (any more). Log in with your password and add a new passkey in your account.",
      uv: "Your device didn't confirm with your fingerprint, face or PIN. Try again, or log in with your password.",
      down: "Logging in with a passkey isn't possible right now. Log in with your password.",
      tooMany: "Too many attempts. Wait a moment and try again.",
      locked: "Too many attempts — your account is locked for about 15 minutes. Please wait and try again.",
    },
  },
  register: {
    title: "Create your account",
    subtitle: "Enter your details.",
    haveAccount: "Already have an account?",
    savedKlus: 'Your job "{klus}" has been saved. It will be waiting for you after you sign up.',
    savedReageren: 'We\'ll remember "{klus}". After signing up you\'ll find it again in your app.',
    login: "Log in",
    seekWork: "I'm looking for work",
    seekPeople: "I'm looking for people",
    google: "Sign up with Google",
    apple: "Sign up with Apple",
    workForm: "How you work",
    kinds: { zzp: ["Self-employed", "Dutch KVK or EU VAT number"], flexwerker: ["Flex worker", "VAT optional"], uitzendkracht: ["Agency worker", "No KVK or EU VAT number needed"] },
    yourName: "Your name",
    fullName: "Full name",
    email: "Email address",
    checking: "Checking…",
    emailFree: "✓ This email address is available",
    emailTaken: "An account with this email address already exists.",
    emailInvalid: "Enter a valid email address.",
    emailCheckUnavailable: "We couldn't check availability. You can continue; we'll check during sign-up.",
    phone: "Phone",
    optional: "(optional)",
    password: "Password",
    passwordCheckUnavailable: "Password checking is temporarily unavailable. Your password will still be checked during sign-up.",
    generate: "Generate a strong password",
    show: "Show",
    hide: "Hide",
    strength: "Strength",
    breached: "This password appears in known data breaches — choose another one.",
    repeat: "Repeat password",
    match: "✓ Passwords match",
    noMatch: "The passwords don't match.",
    submitWorker: "Create account",
    submitCompany: "Register organisation",
    busy: "Working…",
    agree1: "By creating an account you agree to the",
    terms: "terms",
    and: "and the",
    privacy: "privacy statement",
    afterWorker: "Then you go through 5 short steps: your direction, sectors, postcode, an ID check and a profile photo.",
    fillIn: "Please fill in: {velden}.",
    listAnd: "and",
    companyName: "your organisation name",
    passwordWeak: "Choose a stronger password.",
  },
  verify: {
    title: "Confirm your email address",
    subtitle: "We sent a code and a link to {email}. Enter the code or click the link to activate your account.",
    backToLogin: "Back to log in",
    badLink: "Link not valid",
    badLinkBody: "Log in and request a new verification link.",
    codeLabel: "Enter the 6-digit code from the email",
    confirm: "Confirm my account",
    confirming: "Confirming…",
    resend: "Send the code again",
    busy: "Working…",
    local: "Local environment: no external mail server is set up yet, so here is your verification directly.",
    spamHint: "No email? Also check your Junk or Spam folder. It can take a few minutes.",
    bounced: "Mail to this address bounced: the address does not exist (any more). Check the spelling and change it below.",
    wrongEmail: "Entered the wrong email address?",
    newEmail: "Correct email address",
    saveEmail: "Change and send the code",
    emailChanged: "Changed. We sent a new code to {email}.",
    emailChangedWait: "Changed to {email}. Request the code again in a minute.",
    openMail: "Open {naam}",
    resendIn: "You can send it again in {s} seconds",
    autoHint: "This screen continues by itself once your email address is confirmed, even if you open the link on another device.",
  },
  page: {
    back: "Settings",
    title: "Finish your verification",
    subWorker: "Link your KVK or EU VAT number, choose where you live and confirm your identity. You confirm your bank account afterwards, at the bottom.",
    subUitzend: "Choose where you live and confirm your identity. No KVK or EU VAT number needed — you work as an agency worker. You confirm your bank account afterwards, at the bottom.",
    doneTitle: "Verification",
    doneSub: "Your account is fully verified.",
    bankTitle: "Confirm bank account",
    bankSub: "Needed before you can be paid: enter your account number and confirm it via your bank, so we know for sure it is yours.",
    uitzendTitel: "Your agency contract and payroll tax",
    laterTitel: "For your first job",
    laterUitleg: "You don't need this for your sign-up. You do need it before you can apply for a job.",
    documentenTitel: "Required documents",
    statusTitel: "Status",
    geverifieerdKlaar: "Verified — you can take on shifts",
    uitzendKlaarTitel: "Agency work — payroll, StiPP & payroll tax",
    stripeAfgewezen: "Stripe could not approve your ID ({reden}). Try again in good light, or choose our own ID scan below.",
    medewerkerAfgewezen: "A staff member rejected your ID check: {reden}. Please do the check again.",
    onbekendeReden: "unknown reason",
    allDone: "✓ Your required documents are in place. Your IBAN is checked with them.",
    needBoth: "Sort out your ID and confirm your bank account via your bank. Both are required before you can be paid.",
    needBankHere: "Still verify your bank account — log in at your bank and we check your IBAN instantly. Your ID is handled above.",
    needBank: "Verify your bank account. It's required before you can be paid — your ID is already covered by your verification.",
    idLabel: "Proof of identity",
    idHint: "Fill in the verification above first — it fills this in automatically. Uploading separately also works.",
    bankLabel: "Bank statement",
    bankHint: "A recent statement or screenshot showing your name and IBAN. You may black out amounts.",
    approved: "approved ✓",
    uploaded: "uploaded ✓",
    rejectedUpload: "rejected — upload again",
    notUploaded: "not uploaded yet",
    upload: "Upload",
    uploading: "Uploading…",
    replace: "Replace",
    uploadFailed: "Upload failed",
    other: "Other: you can add extra documents via ZekerFlex Support.",
    walletTitle: "Digital ID wallet",
    walletBody: "Have an ID in a wallet on this device? Then you don't need to take photos.",
    walletButton: "Verify with wallet",
    bankLoginTitle: "Verify bank account",
    bankLoginHint: "Log in at your own bank via iDEAL and confirm a € 0.01 payment. That's how your bank shows the account is yours; we only receive the account holder's name and the last digits of your IBAN.",
    bankLoginButton: "Log in at my bank",
    bankLoginBusy: "Opening your bank…",
    bankLoginChecking: "Checking the details from your bank…",
    bankLoginOk: "✓ Verified via your bank: {name} · account ending in {last4}",
    bankLoginNoName: "Your bank returned the name \"{name}\", which doesn't match your account. Use an account in your own name.",
    bankLoginNoIban: "Your bank returned an account ending in {last4}, but your profile has a different IBAN. Update your IBAN or log in with the right account.",
    bankLoginCancelled: "Logging in at your bank was cancelled. Try again whenever you like.",
    bankLoginFallback: "No Dutch bank? Upload a bank statement",
    ibanLabel: "Your account number (IBAN)",
    ibanWhy: "First your account number, then you log in at your bank. We compare your bank details with this account number and pay you into it.",
    ibanWhyZonderBank: "We pay your earnings into this account.",
    ibanSave: "Save",
    ibanSaving: "Saving…",
    ibanChange: "Change",
    ibanCancel: "Cancel",
    ibanEndsOn: "Your account number ends in {last4}.",
    ibanInvalid: "This IBAN is not valid. Check the account number.",
    ibanFailed: "Saving did not work. Try again.",
    ibanFirst: "First enter your account number. Then you can log in at your bank.",
    attempt: {
      last: "Previous attempt:",
      started: "In progress at Stripe — the result follows within a few minutes",
      processing: "Stripe is checking your ID",
      checking: "We check every few seconds whether the result is in. You don't need to do anything again.",
      requires_input: "Not successful at Stripe",
      canceled: "Cancelled",
      name_mismatch: "Name differs — we will check it by hand",
      verified: "Verified",
      in_review: "Under review",
      rejected: "Rejected",
      expired: "Expired",
      wachtMens: "A ZekerFlex employee is reviewing your photos, usually within one working day. You don't need to do anything again; we'll let you know.",
      tochOpnieuw: "Scan again anyway",
    },
    werkrecht: {
      title: "Right to work",
      intro: "Tick that you are allowed to work in the Netherlands. You don't need to upload a document. This is required: without it you can't accept paid shifts. For a country outside the EU we do ask for a document.",
      verklaring: "I declare that I am allowed to work in {land}.",
      voorwaardenKop: "By ticking this you declare that:",
      voorwaarden: ["you have the nationality of a country in the EU, the EEA or Switzerland, or a valid residence permit that allows you to work in {land};", "your identity document and your details are genuine and yours;", "you will report it immediately if your right to work changes or ends;", "ZekerFlex may ask you for a document, and may close your account if this declaration is not true."],
      verklaringKnop: "Save",
      verklaard: "You have ticked the declaration.",

      alGeverifieerd: "Your identity has already been checked. You don't need to do anything here.",
      bewijsUitleg: "Upload a document showing that you may work in {land}: a passport or ID card (not a driving licence), a residence document or a work permit. A staff member will check it.",
      bewijsEu: "Your passport or ID card from the EU, the EEA or Switzerland is your proof: it lets you work here freely. You don't need to upload anything.",
      geldigTot: "Valid until",
      bestand: "Document (photo or pdf, max. 12 MB)",
      upload: "Upload document",
      uploading: "Uploading…",
      vervang: "Upload a different document",
      reden: "Reason: {reden}",
      documentGeldig: "Document valid until {datum}",
      anderLandVraag: "I don't have Dutch nationality, or I also work in another country",
      anderLand: "Also working in another country?",
      kiesLand: "Choose a country",
      toevoegen: "Add",
      weg: "Remove",
      fout: "That didn't work. Please try again.",
      nodig: "Still needed for paid work: your right to work in the Netherlands. See below.",
      stand: {
        "verklaring-nodig": "Declaration needed",
        "bewijs-nodig": "Document needed",
        "wacht": "Being checked",
        "afgewezen": "Rejected",
        "verlopen": "Expired",
        "ok": "In order",
      },
    },
  },
  onb: {
    business: "Business",
    regKind: "Registration type",
    kvk: ["KVK number", "Registered in the Netherlands"],
    vat: ["VAT number (EU)", "E.g. from Poland, Romania, Belgium"],
    kvkLabel: "KVK number",
    kvkHint: "We check this live in the Dutch Chamber of Commerce register.",
    kvkLater: "Don't have it to hand? Leave it empty: you can add it later, before your first job.",
    geenKvk: "No KVK or EU VAT number? Then choose ‘Agency worker’ as your work type: you then apply for agency jobs from staffing agencies, which become your employer, and need no KVK or VAT number.",
    geenKvkLink: "Change work type",
    kvkHand: {
      titel: "We couldn't check your KVK number automatically",
      titelDubbel: "This KVK number is already registered to another account",
      reden: {
        tegoed: "The automatic check with the KVK isn't available right now.",
        storing: "The KVK business register was briefly unavailable.",
        "niet-gevonden": "We couldn't find this number as an active registration. Check that you entered it correctly.",
        dubbel: "Is that probably you? Then log in with that account. If not, please contact ZekerFlex.",
      },
      uitleg: "No problem: a ZekerFlex team member will check your number by hand as soon as possible. You can continue with your sign-up right away.",
      knop: "Have it checked by hand and continue",
      contact: "Contact ZekerFlex",
      aanpassen: "Change number",
      bezig: "One moment…",
      mislukt: "That didn't work. Try again, or send us a message in the chat.",
    },
    vatLabel: "VAT number (with country code)",
    vatHint: "We check this live in the EU database (VIES). Self-employed in the Netherlands without a KVK? Then you invoice with your own VAT number.",
    uitzendNote: "You work as an agency worker through a staffing agency — no KVK needed. Fill in your home base and ID further down this page. The staffing agency asks for your BSN and payroll tax credit itself.",
    uitzendNoteZonderBsn: "You work as an agency worker through a staffing agency — no KVK needed. Fill in your home base and ID further down this page. You arrange your payroll tax credit with the staffing agency.",
    home: "Home base",
    postal: "Postcode",
    house: "House no.",
    iban: "IBAN for payouts",
    identity: "Proof of identity",
    howIdentity: "How do you want to confirm your identity?",
    stripe: ["Quick via Stripe (recommended)", "About 2 minutes with your phone camera: ID + selfie, usually approved right away."],
    upload: ["Upload photos yourself", "Front, back and a selfie; we check it."],
    stripeInfo: "After “Send verification” you go to Stripe's secure page. There you take a photo of your ID card or passport and a short selfie. Then you come back here automatically.",
    docType: "Document type",
    docs: { PASSPORT: "Passport", ID_CARD: "ID card", DRIVERS_LICENSE: "Driving licence" },
    docNumber: "Document number",
    validUntil: "Valid until",
    nameOnDoc: "Name as on document",
    photosInfo: "Three photos: the front and back of your document and a selfie, so we can see it's you. An extra selfie with your head turned slightly to the side helps the staff member. Take them with your camera or choose them from your gallery. Make sure there's good light and sharp text.",
    photosInfoPaspoort: "Two photos: the photo page of your passport (a passport needs no back) and a selfie. An extra selfie with your head turned slightly to the side helps the staff member. Take them with your camera or choose them from your gallery. Make sure there's good light and sharp text.",
    front: ["Front", "Photo side of your document"],
    back: ["Back", "The side without a photo"],
    selfie: ["Selfie", "Look straight into the camera"],
    selfie2: ["Selfie, head turned", "Turn your head slightly to the side"],
    pick: "Take or choose a photo",
    replace: "Replace",
    processing: "Processing…",
    missing: "Still take or choose a photo of {list}.",
    missingNames: { documentFront: "the front", documentBack: "the back", selfie: "the selfie", selfie2: "the selfie with your head turned" },
    and: "and",
    tooBig: "The photos are too large to send. Try again — or choose smaller photos.",
    failed: "Something went wrong. Please try again.",
    offline: "Couldn't send the verification. Check your connection.",
    submit: "Send verification",
    toStripe: "Taking you to Stripe…",
    checkingBusy: "Checking…",
    stripeNote: "The ID check is done by Stripe (our payment partner), which processes your data securely. ZekerFlex only receives the result and your name as on the document.",
    uploadNote: "Your photos are stored encrypted by ZekerFlex and used only for this verification. You don't need to upload your ID anywhere else.",
    later: { button: "Save and continue later", busy: "Saving…", saved: "Saved. You can pick up exactly here later; your identity still has to be confirmed before you can apply for jobs.", hint: "No ID at hand? Save what you filled in and come back later.", failed: "Saving failed. Check the fields and try again.", savedKlaar: "Saved. At the top of this page you can see what is still missing." },
    err: {
      postal: "Enter a valid postcode, for example 1012 AB.",
      iban: "This IBAN is not valid. Check the account number.",
      kvk: "A KVK number has 8 digits.",
      vat: "Start with the country code, for example PL1234567890.",
      docNumber: "Enter the document number (4 to 20 letters or digits).",
      expiry: "Enter a valid date that has not passed yet.",
      name: "Enter the name as it appears on your document.",
      fix: "Check the fields marked in red.",
    },
    result: "Result",
    verified: "Verified",
    rejected: "Rejected",
    inReview: "In review",
    company: "Business",
    validated: "validated",
    notValidated: "not validated",
    checks: "Checks",
    retry: "Edit details and try again",
    help: "Need help? support@zekerflex.com",
    toDashboard: "Go to my dashboard",
    lezenBezig: "Reading the code on your document…",
    lezenGoed: "Read from your document",
    lezenNaam: "Name",
    lezenNummer: "Document number",
    lezenGeldig: "Valid until",
    lezenCijfers: "The check digits match. We filled in the number and date for you.",
    lezenVerlopen: "According to the code on your document, it expired on {datum}. Please use a valid passport or ID card.",
    lezenOnzeker: "We couldn't reliably read the code at the bottom of your document. Take the photo again: straight from above, the whole card in view, no glare. You can also just submit: then a staff member will check it.",
    scan: {
      optie: [
        "Automatically via ZekerFlex",
        "Scan your ID and a selfie with your camera. You see right away what we read.",
      ],
      info: "After “Start verification”, the ZekerFlex ID scan opens. You take a photo of your document and a selfie with your camera. We read your document straight away and complete the verification.",
      starten: "Start verification",
      titel: "Verify your identity with ZekerFlex",
      punten: [
        "You take a photo of your ID card or passport and then a selfie, so we can see it's you.",
        "We read the code on your document and compare your selfie with your photo. This happens on ZekerFlex's own server, not at another company. We do not create or keep a face profile: of the comparison we only keep the result, next to the photos a staff member can view. If it is not certain enough, a staff member takes a look.",
        "Your photos are stored encrypted and only used for this verification. We never store your BSN. You can always have your data deleted.",
      ],
      privacy: "Privacy policy",
      extra: SCAN_EXTRA.en,
      akkoord: "Agree and continue",
      annuleren: "Cancel",
      kiesSoort: "Which document are you using?",
      rijbewijsUitleg: "That's fine. For paid work we will then also ask for your passport, ID card or residence document; the Dutch Tax Administration (Belastingdienst) requires this.",
      stap: "Step {n} of {totaal}",
      voor: { PASSPORT: "Photo page of your passport", ID_CARD: "Front of your ID card", DRIVERS_LICENSE: "Front of your driving licence" },
      achter: { PASSPORT: "Back of your passport", ID_CARD: "Back of your ID card", DRIVERS_LICENSE: "Back of your driving licence" },
      kader: "Keep your document inside the frame: straight from above, sharp and without glare.",
      selfie: "Take a selfie",
      selfieUitleg: "Look straight into the camera with your face in the oval. No cap or sunglasses.",
      beweging: "Turn your head",
      bewegingUitleg: "One more selfie, so we can see you are really in front of the camera. Slowly turn your head a little to the side, to the left or to the right. The camera takes the photo by itself as soon as it is right.",
      live: {
        geenGezicht: "Keep your face in the oval",
        eenGezicht: "Make sure only you are in the picture",
        dichterbij: "Come a little closer",
        recht: "Look straight into the camera",
        goedRecht: "Good, take the photo",
        draai: "Slowly turn your head a little to the side",
        goedDraai: "Good, hold still",
        teVer: "Turn a little less far",
        knopOpnieuw: "The photo was not right yet ({reden}). Press the button again and turn until the mark.",
        draaiUitleg: "Turn your head slowly to the side until the needle reaches the green mark; the photo is taken automatically",
        draaiTotHier: "to here",
        draaiStopWoord: "STOP",
        draaiStop: "Stop, hold it there",
        draaiTerug: "Stop, come back a little to the mark",
        gelukt: "Done",
        aftelKnop: "Start, then I turn my head",
        aftellen: "Turn your head a little to the side … {n}",
        nietRecht: "On this selfie you are not looking straight into the camera. Take it again and look straight ahead.",
        geenGezichtFoto: "No face can be seen on this selfie. Take it again, with your face in the oval.",
      },
      maakFoto: "Take photo",
      opnieuw: "Retake",
      gebruik: "Use this one",
      volgende: "Next",
      geenCamera: "We can't open your camera. Allow access in your browser and try again.",
      toch: "Continue anyway",
      anderDocument: "Choose another document",
      gegevens: "Check your details",
      gegevensUitleg: "We couldn't read everything from your document automatically. Fill it in as it appears on your document.",
      afronden: "Complete verification",
      bezig: "Checking your details…",
      bezigUitleg: "This usually takes less than half a minute. Don't close this screen.",
      goed: "Your identity is confirmed",
      review: "We're reviewing your application",
      af: "Verification failed",
      terug: "Back to ZekerFlex",
      vorige: "Previous step",
      sluiten: "Close",
      mislukt: "Sending failed. Check your connection and try again.",
      chipTitel: "Read the chip in your document",
      chipUitleg: "This shows us that your document is genuine and signed by the government. It takes about 10 seconds.",
      chipStart: "Read chip",
      chipWacht: "The app is reading your chip. Hold your document against your phone; afterwards you come back here automatically.",
      chipEcht: "The data on your chip is signed by the government and belongs to the document you scanned.",
      chipNietEcht: "We couldn't fully confirm the chip as genuine. A staff member will check; you can just continue.",
      chipFout: "Reading the chip didn't work. Take off the case, slide slowly over the back of your phone and hold still as soon as it vibrates. Try again.",
      chipAppHint: "Does your ID card or passport have a chip? After the photo of the side with the code, you read the chip with NFC: faster and safer.",
      chipOverslaan: "Continue without chip",
      indienen: "Submit",
      chipVooraf: "We also read the chip in your document: faster and safer. It takes about 10 seconds.",
      chipStap1: "Take your phone out of its case.",
      chipStap2Kaart: "Lay your ID card flat against the middle of the back of your phone. Slide it slowly back and forth until your phone vibrates.",
      chipStap2Paspoort: "Lay your phone flat on your passport and slide it slowly over the front and back until your phone vibrates.",
      chipStap3: "Keep everything still until the app says it's done.",
      chipStap4: "Not on a metal table: hold the document in your hand instead.",
      chipStap5: "Is NFC off? Then turn it on in your phone's settings.",
      chipDrieKeer: "The chip isn't working right now. No problem: you continue without the chip, and your photos are checked as usual.",
      telefoonOptie: "Continue on your phone",
      telefoonTitel: "Scan the QR code with your phone",
      telefoonUitleg: "Open your phone's camera and point it at the code. On your phone you take the photos of your document and a selfie; this screen continues by itself.",
      telefoonWacht: "Waiting for your phone…",
      telefoonVerbonden: "Your phone is connected. Take the photos on your phone.",
      telefoonOntvangen: "Received from your phone. Completing the verification…",
      telefoonVerlopen: "The code has expired.",
      nieuweCode: "New code",
      ofHier: "Continue here with the webcam instead",
      telHallo: "Hi {naam}! Take the photos for your ZekerFlex verification here.",
      telKlaarTitel: "Done! Go back to your laptop",
      telKlaarUitleg: "Your photos were sent securely. ZekerFlex completes the verification on your laptop. You can close this screen.",
      telOngeldig: "This link is no longer valid. Create a new QR code on your laptop.",
      telVersturen: "Send to your laptop",
      telAccountVraag: "You are confirming your identity for the ZekerFlex account of {naam} ({email}). Is this your own account?",
      telWaarschuwing: "Did someone else send you this link? Then stop. With your ID and selfie that person could pretend to be you.",
      telJaMijn: "Yes, this is my account",
      telNietMijn: "No, this is not my account",
      telGeweigerd: "Thank you. The link no longer works and nothing was sent. Is someone trying to trick you this way? Report it to support@zekerflex.com.",
      telAnderToestel: "This link has already been opened on another device. Create a new QR code on your laptop.",
      telefoonControle: "This arrived from your phone. Is it correct?",
      telefoonNaam: "Name on the document",
      telefoonNummer: "Document number ends in",
      telefoonGeldigTot: "Valid until",
      telefoonKlopt: "Correct, send my verification",
      telefoonKloptNiet: "Not correct, start again",
      telefoonAnderToestel: "Note: another device also tried to open this code. If you don't recognise the photos, choose 'Not correct'.",
      telefoonVoorbeeldKlein: "For your protection we show your photos small and slightly blurred here. We receive them sharp.",
      telefoonGeweigerd: "On the phone, 'This is not my account' was chosen. Nothing was sent.",
    },
  },
};

const pl: AuthDict = {
  lang: "Język",
  kvk: KVK_ZOEKER_TEKSTEN_PL,
  shell: {
    tagline: "Pewna praca, pewni ludzie.",
    or: "lub",
    points: ["Sam wybierasz, jak szybko dostajesz wypłatę", "Umowa i sygnały ryzyka Wet DBA w cenie", "Przejrzyste informacje o danych i usługodawcach"],
  },
  login: {
    title: "Witaj w ZekerFlex",
    subtitle: "Wpisz swoje dane.",
    noAccount: "Nie masz jeszcze konta?",
    create: "Załóż konto",
    email: "Adres e-mail",
    password: "Hasło",
    showPw: "Pokaż hasło",
    hidePw: "Ukryj hasło",
    remember: "Nie wylogowuj mnie",
    forgot: "Nie pamiętasz hasła?",
    submit: "Zaloguj się",
    busy: "Chwileczkę…",
    google: "Zaloguj się przez Google",
    apple: "Zaloguj się przez Apple",
    trouble: "Problem z logowaniem?",
    contact: "Skontaktuj się z pomocą",
    resetDone: "Hasło zostało zmienione. Zaloguj się nowym hasłem.",
    failed: "Logowanie nie powiodło się.",
    twoFaTitle: "Weryfikacja dwuetapowa",
    twoFaBody: "Otwórz aplikację uwierzytelniającą i wpisz 6-cyfrowy kod dla {email}. Zgubiłeś telefon? Użyj jednego z kodów odzyskiwania.",
    code: "Kod",
    back: "Wróć — zaloguj się na inne konto",
    passkey: {
      button: "Zaloguj się kluczem dostępu",
      busy: "Potwierdź na swoim urządzeniu…",
      failed: "Logowanie kluczem dostępu nie powiodło się. Spróbuj ponownie lub zaloguj się hasłem.",
      expired: "To trwało zbyt długo. Spróbuj ponownie.",
      unknown: "Nie rozpoznajemy (już) tego klucza dostępu. Zaloguj się hasłem i dodaj nowy klucz na swoim koncie.",
      uv: "Twoje urządzenie nie potwierdziło odciskiem palca, twarzą ani kodem PIN. Spróbuj ponownie lub zaloguj się hasłem.",
      down: "Logowanie kluczem dostępu jest teraz niemożliwe. Zaloguj się hasłem.",
      tooMany: "Zbyt wiele prób. Poczekaj chwilę i spróbuj ponownie.",
      locked: "Zbyt wiele prób — konto jest zablokowane na około 15 minut. Poczekaj i spróbuj ponownie.",
    },
  },
  register: {
    title: "Załóż konto",
    subtitle: "Wpisz swoje dane.",
    haveAccount: "Masz już konto?",
    savedKlus: "Twoje zlecenie „{klus}” zostało zapisane. Po rejestracji będzie na Ciebie czekać.",
    savedReageren: "Zapamiętamy zlecenie „{klus}”. Po rejestracji znajdziesz je w aplikacji.",
    login: "Zaloguj się",
    seekWork: "Szukam pracy",
    seekPeople: "Szukam ludzi",
    google: "Załóż konto przez Google",
    apple: "Załóż konto przez Apple",
    workForm: "Forma pracy",
    kinds: { zzp: ["Samozatrudniony", "KVK lub unijny NIP (VAT)"], flexwerker: ["Pracownik elastyczny", "VAT opcjonalnie"], uitzendkracht: ["Pracownik agencyjny", "Bez KVK i bez VAT UE"] },
    yourName: "Twoje imię i nazwisko",
    fullName: "Imię i nazwisko",
    email: "Adres e-mail",
    checking: "Sprawdzanie…",
    emailFree: "✓ Ten adres e-mail jest dostępny",
    emailTaken: "Konto z tym adresem e-mail już istnieje.",
    emailInvalid: "Podaj prawidłowy adres e-mail.",
    emailCheckUnavailable: "Nie udało się sprawdzić dostępności. Możesz kontynuować; sprawdzimy to przy rejestracji.",
    phone: "Telefon",
    optional: "(opcjonalnie)",
    password: "Hasło",
    passwordCheckUnavailable: "Sprawdzenie hasła jest chwilowo niedostępne. Hasło zostanie sprawdzone podczas rejestracji.",
    generate: "Wygeneruj silne hasło",
    show: "Pokaż",
    hide: "Ukryj",
    strength: "Siła",
    breached: "To hasło występuje w znanych wyciekach danych — wybierz inne.",
    repeat: "Powtórz hasło",
    match: "✓ Hasła są zgodne",
    noMatch: "Hasła nie są zgodne.",
    submitWorker: "Załóż konto",
    submitCompany: "Zarejestruj firmę",
    busy: "Chwileczkę…",
    agree1: "Zakładając konto, akceptujesz",
    terms: "regulamin",
    and: "oraz",
    privacy: "politykę prywatności",
    afterWorker: "Potem przejdziesz 5 krótkich kroków: kierunek, branże, kod pocztowy, weryfikację dokumentu i zdjęcie profilowe.",
    fillIn: "Uzupełnij: {velden}.",
    listAnd: "i",
    companyName: "nazwę organizacji",
    passwordWeak: "Wybierz silniejsze hasło.",
  },
  verify: {
    title: "Potwierdź adres e-mail",
    subtitle: "Wysłaliśmy kod i link na {email}. Wpisz kod lub kliknij link, aby aktywować konto.",
    backToLogin: "Wróć do logowania",
    badLink: "Link jest nieważny",
    badLinkBody: "Zaloguj się i poproś o nowy link weryfikacyjny.",
    codeLabel: "Wpisz 6-cyfrowy kod z e-maila",
    confirm: "Potwierdź moje konto",
    confirming: "Potwierdzanie…",
    resend: "Wyślij kod ponownie",
    busy: "Chwileczkę…",
    local: "Środowisko lokalne: serwer poczty nie jest jeszcze skonfigurowany, więc weryfikacja jest tutaj.",
    spamHint: "Nie widzisz wiadomości? Sprawdź też folder Spam lub Wiadomości-śmieci. Może to potrwać kilka minut.",
    bounced: "Wiadomość na ten adres wróciła: taki adres nie istnieje. Sprawdź, czy jest poprawnie wpisany, i zmień go poniżej.",
    wrongEmail: "Podano zły adres e-mail?",
    newEmail: "Prawidłowy adres e-mail",
    saveEmail: "Zmień i wyślij kod",
    emailChanged: "Zmieniono. Wysłaliśmy nowy kod na {email}.",
    emailChangedWait: "Zmieniono na {email}. Poproś o kod ponownie za minutę.",
    openMail: "Otwórz {naam}",
    resendIn: "Ponowne wysłanie będzie możliwe za {s} s",
    autoHint: "Ten ekran przejdzie dalej sam, gdy adres e-mail zostanie potwierdzony, także gdy otworzysz link na innym urządzeniu.",
  },
  page: {
    back: "Ustawienia",
    title: "Dokończ weryfikację",
    subWorker: "Podaj numer KVK lub unijny numer VAT, wybierz, gdzie mieszkasz, i potwierdź tożsamość. Konto bankowe potwierdzasz potem na dole.",
    subUitzend: "Wybierz, gdzie mieszkasz, i potwierdź tożsamość. Nie potrzebujesz numeru KVK ani numeru VAT UE — pracujesz jako pracownik agencyjny. Konto bankowe potwierdzasz potem na dole.",
    doneTitle: "Weryfikacja",
    doneSub: "Twoje konto jest w pełni zweryfikowane.",
    bankTitle: "Potwierdź konto bankowe",
    bankSub: "Potrzebne przed pierwszą wypłatą: podaj numer konta i potwierdź go przez bank, dzięki temu wiemy, że należy do Ciebie.",
    uitzendTitel: "Twoja umowa agencyjna i podatek od wynagrodzenia",
    laterTitel: "Do pierwszego zlecenia",
    laterUitleg: "Nie jest to potrzebne do rejestracji. Będzie potrzebne, zanim zgłosisz się do zlecenia.",
    documentenTitel: "Wymagane dokumenty",
    statusTitel: "Status",
    geverifieerdKlaar: "Zweryfikowano — możesz przyjmować zlecenia",
    uitzendKlaarTitel: "Praca tymczasowa — wynagrodzenie, StiPP i podatek od wynagrodzenia",
    stripeAfgewezen: "Stripe nie mógł zatwierdzić twojego dokumentu tożsamości ({reden}). Spróbuj ponownie przy dobrym świetle albo wybierz poniżej nasz własny skan dokumentu.",
    medewerkerAfgewezen: "Pracownik odrzucił Twoją weryfikację tożsamości: {reden}. Wykonaj kontrolę ponownie.",
    onbekendeReden: "nieznany powód",
    allDone: "✓ Wymagane dokumenty są gotowe. Na ich podstawie sprawdzamy Twój IBAN.",
    needBoth: "Załatw dokument tożsamości i potwierdź konto bankowe przez swój bank. Oba są wymagane przed wypłatą.",
    needBankHere: "Zweryfikuj jeszcze konto bankowe — zaloguj się w banku, a od razu sprawdzimy Twój IBAN. Dokument tożsamości załatwiasz powyżej.",
    needBank: "Zweryfikuj konto bankowe. Jest to wymagane przed wypłatą — dokument tożsamości masz już potwierdzony w weryfikacji.",
    idLabel: "Dokument tożsamości",
    idHint: "Najpierw wypełnij weryfikację powyżej — uzupełni to automatycznie. Możesz też przesłać osobno.",
    bankLabel: "Wyciąg bankowy",
    bankHint: "Aktualny wyciąg lub zrzut ekranu z Twoim imieniem i nazwiskiem oraz IBAN. Kwoty możesz zamazać.",
    approved: "zatwierdzono ✓",
    uploaded: "przesłano ✓",
    rejectedUpload: "odrzucono — prześlij ponownie",
    notUploaded: "jeszcze nie przesłano",
    upload: "Prześlij",
    uploading: "Przesyłanie…",
    replace: "Zmień",
    uploadFailed: "Przesyłanie nie powiodło się",
    other: "Inne: dodatkowe dokumenty możesz dodać przez pomoc ZekerFlex.",
    walletTitle: "Cyfrowy portfel ID",
    walletBody: "Masz dokument w portfelu cyfrowym na tym urządzeniu? Wtedy nie musisz robić zdjęć.",
    walletButton: "Zweryfikuj portfelem",
    bankLoginTitle: "Weryfikacja konta bankowego",
    bankLoginHint: "Zaloguj się w swoim banku przez iDEAL i potwierdź płatność 0,01 €. W ten sposób bank pokazuje, że konto jest Twoje; otrzymujemy tylko imię i nazwisko posiadacza i ostatnie cyfry IBAN.",
    bankLoginButton: "Zaloguj się w moim banku",
    bankLoginBusy: "Otwieranie banku…",
    bankLoginChecking: "Sprawdzamy dane z Twojego banku…",
    bankLoginOk: "✓ Zweryfikowano przez bank: {name} · konto kończące się na {last4}",
    bankLoginNoName: "Bank podał nazwisko \"{name}\", które nie pasuje do Twojego konta. Użyj rachunku na swoje nazwisko.",
    bankLoginNoIban: "Bank podał konto kończące się na {last4}, ale w profilu masz inny IBAN. Zmień IBAN albo zaloguj się na właściwe konto.",
    bankLoginCancelled: "Logowanie w banku zostało przerwane. Spróbuj ponownie, kiedy chcesz.",
    bankLoginFallback: "Nie masz holenderskiego banku? Prześlij wyciąg bankowy",
    ibanLabel: "Twój numer konta (IBAN)",
    ibanWhy: "Najpierw numer konta, potem logujesz się w banku. Porównujemy dane z banku z tym numerem konta i na niego wypłacamy Ci pieniądze.",
    ibanWhyZonderBank: "Na ten numer konta wypłacamy Twoje zarobki.",
    ibanSave: "Zapisz",
    ibanSaving: "Zapisywanie…",
    ibanChange: "Zmień",
    ibanCancel: "Anuluj",
    ibanEndsOn: "Twój numer konta kończy się na {last4}.",
    ibanInvalid: "Ten IBAN jest nieprawidłowy. Sprawdź numer konta.",
    ibanFailed: "Nie udało się zapisać. Spróbuj ponownie.",
    ibanFirst: "Najpierw podaj numer konta. Potem możesz zalogować się w banku.",
    attempt: {
      last: "Poprzednia próba:",
      started: "W toku w Stripe — wynik pojawi się w ciągu kilku minut",
      processing: "Stripe sprawdza twój dokument",
      checking: "Co kilka sekund sprawdzamy, czy wynik już jest. Nie musisz niczego powtarzać.",
      requires_input: "Nie udało się w Stripe",
      canceled: "Przerwano",
      name_mismatch: "Imię i nazwisko się różnią — sprawdzimy to ręcznie",
      verified: "Zweryfikowano",
      in_review: "W trakcie sprawdzania",
      rejected: "Odrzucono",
      expired: "Wygasło",
      wachtMens: "Pracownik ZekerFlex sprawdza Twoje zdjęcia, zwykle w ciągu jednego dnia roboczego. Nie musisz nic robić ponownie; dostaniesz wiadomość.",
      tochOpnieuw: "Mimo to zeskanuj ponownie",
    },
    werkrecht: {
      title: "Prawo do pracy",
      intro: "Zaznacz, że możesz pracować w Holandii. Nie musisz przesyłać dokumentu. To obowiązkowe: bez tego nie możesz przyjmować płatnych zleceń. W przypadku kraju spoza UE prosimy o dokument.",
      verklaring: "Oświadczam, że mogę pracować w kraju: {land}.",
      voorwaardenKop: "Zaznaczając to pole, oświadczasz, że:",
      voorwaarden: ["masz obywatelstwo kraju UE, EOG lub Szwajcarii albo ważne zezwolenie na pobyt, które pozwala Ci pracować w kraju: {land};", "Twój dokument tożsamości i Twoje dane są prawdziwe i należą do Ciebie;", "natychmiast zgłosisz, jeśli Twoje prawo do pracy się zmieni lub wygaśnie;", "ZekerFlex może poprosić Cię o dokument i może zamknąć Twoje konto, jeśli to oświadczenie jest nieprawdziwe."],
      verklaringKnop: "Zapisz",
      verklaard: "Oświadczenie zostało zaznaczone.",

      alGeverifieerd: "Twoja tożsamość została już sprawdzona. Nie musisz tu nic robić.",
      bewijsUitleg: "Prześlij dokument potwierdzający, że możesz pracować w kraju: {land}: paszport lub dowód osobisty (nie prawo jazdy), dokument pobytowy lub zezwolenie na pracę. Pracownik go sprawdzi.",
      bewijsEu: "Twój paszport lub dowód osobisty z UE, EOG lub Szwajcarii jest dowodem: dzięki niemu możesz tu swobodnie pracować. Nie musisz niczego przesyłać.",
      geldigTot: "Ważny do",
      bestand: "Dokument (zdjęcie lub pdf, maks. 12 MB)",
      upload: "Prześlij dokument",
      uploading: "Przesyłanie…",
      vervang: "Prześlij inny dokument",
      reden: "Powód: {reden}",
      documentGeldig: "Dokument ważny do {datum}",
      anderLandVraag: "Nie mam obywatelstwa holenderskiego albo pracuję też w innym kraju",
      anderLand: "Pracujesz też w innym kraju?",
      kiesLand: "Wybierz kraj",
      toevoegen: "Dodaj",
      weg: "Usuń",
      fout: "Nie udało się. Spróbuj ponownie.",
      nodig: "Do płatnej pracy potrzebne jest jeszcze: prawo do pracy w Holandii. Zobacz poniżej.",
      stand: {
        "verklaring-nodig": "Potrzebne oświadczenie",
        "bewijs-nodig": "Potrzebny dokument",
        "wacht": "W trakcie sprawdzania",
        "afgewezen": "Odrzucony",
        "verlopen": "Wygasł",
        "ok": "W porządku",
      },
    },
  },
  onb: {
    business: "Działalność",
    regKind: "Rodzaj rejestracji",
    kvk: ["Numer KVK", "Zarejestrowany w Holandii"],
    vat: ["Numer VAT (UE)", "Np. z Polski, Rumunii, Belgii"],
    kvkLabel: "Numer KVK",
    kvkHint: "Sprawdzamy go na żywo w holenderskim rejestrze handlowym.",
    kvkLater: "Nie masz go pod ręką? Zostaw puste: uzupełnisz je później, przed pierwszym zleceniem.",
    geenKvk: "Nie masz numeru KVK ani unijnego numeru VAT? Wybierz wtedy formę pracy ‘Pracownik tymczasowy’: zgłaszasz się wtedy do ofert pracy tymczasowej od agencji pracy, które zostają twoim pracodawcą, i nie potrzebujesz numeru KVK ani VAT.",
    geenKvkLink: "Zmień formę pracy",
    kvkHand: {
      titel: "Nie mogliśmy automatycznie sprawdzić Twojego numeru KVK",
      titelDubbel: "Ten numer KVK jest już zarejestrowany na innym koncie",
      reden: {
        tegoed: "Automatyczna weryfikacja w KVK jest w tej chwili niedostępna.",
        storing: "Rejestr KVK był chwilowo niedostępny.",
        "niet-gevonden": "Nie znaleźliśmy tego numeru jako aktywnego wpisu. Sprawdź, czy wpisałeś go poprawnie.",
        dubbel: "Czy to prawdopodobnie Ty? Zaloguj się wtedy na to konto. Jeśli nie, skontaktuj się z ZekerFlex.",
      },
      uitleg: "Nie ma problemu: pracownik ZekerFlex sprawdzi Twój numer ręcznie, najszybciej jak to możliwe. Możesz od razu kontynuować rejestrację.",
      knop: "Zleć ręczną weryfikację i kontynuuj",
      contact: "Skontaktuj się z ZekerFlex",
      aanpassen: "Zmień numer",
      bezig: "Chwileczkę…",
      mislukt: "Nie udało się. Spróbuj ponownie lub napisz do nas na czacie.",
    },
    vatLabel: "Numer VAT (z kodem kraju)",
    vatHint: "Sprawdzamy go na żywo w unijnej bazie VIES. Pracujesz w Holandii jako samozatrudniony bez KVK? Wtedy wystawiasz faktury na swój własny numer VAT, np. PL1234567890.",
    uitzendNote: "Pracujesz jako pracownik tymczasowy przez agencję pracy — nie potrzebujesz KVK. Niżej na tej stronie podaj adres i dokument tożsamości. O BSN i ulgę podatkową agencja pracy zapyta Cię sama.",
    uitzendNoteZonderBsn: "Pracujesz jako pracownik tymczasowy przez agencję pracy — nie potrzebujesz KVK. Niżej na tej stronie podaj adres i dokument tożsamości. Ulgę podatkową ustalasz z agencją pracy.",
    home: "Adres zamieszkania",
    postal: "Kod pocztowy",
    house: "Nr domu",
    iban: "IBAN do wypłat",
    identity: "Dokument tożsamości",
    howIdentity: "Jak chcesz potwierdzić tożsamość?",
    stripe: ["Szybko przez Stripe (polecane)", "Ok. 2 minuty z aparatem telefonu: dokument + selfie, zwykle od razu zatwierdzone."],
    upload: ["Prześlij zdjęcia samodzielnie", "Przód, tył i selfie; my to sprawdzimy."],
    stripeInfo: "Po kliknięciu “Wyślij weryfikację” przejdziesz na bezpieczną stronę Stripe. Tam zrobisz zdjęcie dowodu osobistego lub paszportu oraz krótkie selfie. Potem automatycznie wrócisz tutaj.",
    docType: "Rodzaj dokumentu",
    docs: { PASSPORT: "Paszport", ID_CARD: "Dowód osobisty", DRIVERS_LICENSE: "Prawo jazdy" },
    docNumber: "Numer dokumentu",
    validUntil: "Ważny do",
    nameOnDoc: "Imię i nazwisko jak w dokumencie",
    photosInfo: "Trzy zdjęcia: przód i tył dokumentu oraz selfie, abyśmy widzieli, że to ty. Dodatkowe selfie z głową lekko obróconą w bok pomaga pracownikowi. Zrób je aparatem lub wybierz z galerii. Zadbaj o dobre światło i ostry tekst.",
    photosInfoPaspoort: "Dwa zdjęcia: strona paszportu ze zdjęciem (paszport nie wymaga tyłu) i selfie. Dodatkowe selfie z głową lekko obróconą w bok pomaga pracownikowi. Zrób je aparatem lub wybierz z galerii. Zadbaj o dobre światło i ostry tekst.",
    front: ["Przód", "Strona dokumentu ze zdjęciem"],
    back: ["Tył", "Strona bez zdjęcia"],
    selfie: ["Selfie", "Patrz prosto w aparat"],
    selfie2: ["Selfie, głowa w bok", "Obróć głowę lekko w bok"],
    pick: "Zrób lub wybierz zdjęcie",
    replace: "Zmień",
    processing: "Przetwarzanie…",
    missing: "Zrób lub wybierz jeszcze zdjęcie: {list}.",
    missingNames: { documentFront: "przód", documentBack: "tył", selfie: "selfie", selfie2: "selfie z głową w bok" },
    and: "i",
    tooBig: "Zdjęcia są za duże, aby je wysłać. Spróbuj ponownie — albo wybierz mniejsze zdjęcia.",
    failed: "Coś poszło nie tak. Spróbuj ponownie.",
    offline: "Nie udało się wysłać weryfikacji. Sprawdź połączenie.",
    submit: "Wyślij weryfikację",
    toStripe: "Przekierowanie do Stripe…",
    checkingBusy: "Sprawdzanie…",
    stripeNote: "Weryfikację dokumentu przeprowadza Stripe (nasz partner płatniczy), który bezpiecznie przetwarza Twoje dane. ZekerFlex otrzymuje tylko wynik i imię oraz nazwisko z dokumentu.",
    uploadNote: "Twoje zdjęcia są przechowywane przez ZekerFlex w formie zaszyfrowanej i używane tylko do tej weryfikacji. Nie musisz nigdzie indziej ponownie przesyłać dokumentu.",
    later: { button: "Zapisz i dokończ później", busy: "Zapisywanie…", saved: "Zapisano. Możesz wrócić dokładnie tutaj później; tożsamość nadal musi zostać potwierdzona, zanim będziesz mógł reagować na zlecenia.", hint: "Nie masz dokumentu pod ręką? Zapisz, co wpisano, i wróć później.", failed: "Zapisanie się nie udało. Sprawdź pola i spróbuj ponownie.", savedKlaar: "Zapisano. Na górze tej strony widzisz, czego jeszcze brakuje." },
    err: {
      postal: "Podaj prawidłowy kod pocztowy, na przykład 1012 AB.",
      iban: "Ten IBAN jest nieprawidłowy. Sprawdź numer konta.",
      kvk: "Numer KVK ma 8 cyfr.",
      vat: "Zacznij od kodu kraju, na przykład PL1234567890.",
      docNumber: "Podaj numer dokumentu (4 do 20 liter lub cyfr).",
      expiry: "Podaj prawidłową datę, która jeszcze nie minęła.",
      name: "Wpisz imię i nazwisko tak, jak w dokumencie.",
      fix: "Sprawdź pola zaznaczone na czerwono.",
    },
    result: "Wynik",
    verified: "Zweryfikowano",
    rejected: "Odrzucono",
    inReview: "W trakcie sprawdzania",
    company: "Działalność",
    validated: "zweryfikowana",
    notValidated: "niezweryfikowana",
    checks: "Kontrole",
    retry: "Popraw dane i spróbuj ponownie",
    help: "Potrzebujesz pomocy? support@zekerflex.com",
    toDashboard: "Przejdź do panelu",
    lezenBezig: "Odczytujemy kod z Twojego dokumentu…",
    lezenGoed: "Odczytano z Twojego dokumentu",
    lezenNaam: "Imię i nazwisko",
    lezenNummer: "Numer dokumentu",
    lezenGeldig: "Ważny do",
    lezenCijfers: "Cyfry kontrolne się zgadzają. Uzupełniliśmy za Ciebie numer i datę.",
    lezenVerlopen: "Według kodu na Twoim dokumencie jego ważność wygasła {datum}. Użyj ważnego paszportu lub dowodu osobistego.",
    lezenOnzeker: "Nie udało się pewnie odczytać kodu na dole dokumentu. Zrób zdjęcie ponownie: prosto z góry, cała karta w kadrze, bez odblasków. Możesz też po prostu wysłać: wtedy sprawdzi to pracownik.",
    scan: {
      optie: [
        "Automatycznie przez ZekerFlex",
        "Zeskanuj dokument i zrób selfie aparatem. Od razu zobaczysz, co odczytaliśmy.",
      ],
      info: "Po kliknięciu „Rozpocznij weryfikację” otworzy się skan dokumentu ZekerFlex. Robisz aparatem zdjęcie dokumentu i selfie. Od razu odczytujemy dokument i kończymy weryfikację.",
      starten: "Rozpocznij weryfikację",
      titel: "Potwierdź swoją tożsamość w ZekerFlex",
      punten: [
        "Robisz zdjęcie dowodu osobistego, paszportu lub prawa jazdy, a potem selfie, żebyśmy widzieli, że to Ty.",
        "Odczytujemy kod z dokumentu i porównujemy selfie ze zdjęciem w dokumencie. Dzieje się to na własnym serwerze ZekerFlex, a nie w innej firmie. Nie tworzymy ani nie przechowujemy profilu twarzy: z porównania zachowujemy tylko wynik, obok zdjęć, które może obejrzeć pracownik. Jeśli wynik nie jest dość pewny, sprawdzi to pracownik.",
        "Twoje zdjęcia są przechowywane w formie zaszyfrowanej i używane tylko do tej weryfikacji. Nigdy nie zapisujemy Twojego numeru BSN. Zawsze możesz poprosić o usunięcie danych.",
      ],
      privacy: "Polityka prywatności",
      extra: SCAN_EXTRA.pl,
      akkoord: "Zgadzam się i dalej",
      annuleren: "Anuluj",
      kiesSoort: "Jakiego dokumentu używasz?",
      rijbewijsUitleg: "To w porządku. Do płatnej pracy poprosimy potem jeszcze o paszport, dowód osobisty lub dokument pobytowy – wymaga tego holenderski urząd skarbowy (Belastingdienst).",
      stap: "Krok {n} z {totaal}",
      voor: { PASSPORT: "Strona paszportu ze zdjęciem", ID_CARD: "Przód dowodu osobistego", DRIVERS_LICENSE: "Przód prawa jazdy" },
      achter: { PASSPORT: "Tył paszportu", ID_CARD: "Tył dowodu osobistego", DRIVERS_LICENSE: "Tył prawa jazdy" },
      kader: "Trzymaj dokument w ramce: prosto z góry, ostro i bez odblasków.",
      selfie: "Zrób selfie",
      selfieUitleg: "Patrz prosto w aparat, z twarzą w owalu. Bez czapki i okularów przeciwsłonecznych.",
      beweging: "Obróć głowę",
      bewegingUitleg: "Jeszcze jedno selfie, abyśmy widzieli, że naprawdę jesteś przed aparatem. Powoli obróć głowę trochę w bok, w lewo lub w prawo. Aparat sam zrobi zdjęcie, gdy będzie dobrze.",
      live: {
        geenGezicht: "Trzymaj twarz w owalu",
        eenGezicht: "Upewnij się, że w kadrze jesteś tylko ty",
        dichterbij: "Podejdź trochę bliżej",
        recht: "Patrz prosto w aparat",
        goedRecht: "Dobrze, zrób zdjęcie",
        draai: "Powoli obróć głowę trochę w bok",
        goedDraai: "Dobrze, nie ruszaj się",
        teVer: "Obróć głowę trochę mniej",
        knopOpnieuw: "Zdjęcie nie było jeszcze dobre ({reden}). Naciśnij przycisk ponownie i obróć głowę do znacznika.",
        draaiUitleg: "Powoli obróć głowę w bok, aż wskazówka dojdzie do zielonej kreski; zdjęcie zrobi się samo",
        draaiTotHier: "dotąd",
        draaiStopWoord: "STOP",
        draaiStop: "Stop, tak zostań",
        draaiTerug: "Stop, wróć trochę do kreski",
        gelukt: "Udało się",
        aftelKnop: "Start, potem obracam głowę",
        aftellen: "Obróć głowę trochę w bok … {n}",
        nietRecht: "Na tym selfie nie patrzysz prosto w aparat. Zrób je ponownie i patrz prosto przed siebie.",
        geenGezichtFoto: "Na tym selfie nie widać twarzy. Zrób je ponownie, z twarzą w owalu.",
      },
      maakFoto: "Zrób zdjęcie",
      opnieuw: "Ponownie",
      gebruik: "Użyj tego",
      volgende: "Dalej",
      geenCamera: "Nie możemy otworzyć aparatu. Zezwól na dostęp w przeglądarce i spróbuj ponownie.",
      toch: "Kontynuuj mimo to",
      anderDocument: "Wybierz inny dokument",
      gegevens: "Sprawdź swoje dane",
      gegevensUitleg: "Nie udało się automatycznie odczytać wszystkiego z dokumentu. Uzupełnij dane tak, jak są w dokumencie.",
      afronden: "Zakończ weryfikację",
      bezig: "Sprawdzamy Twoje dane…",
      bezigUitleg: "Zwykle trwa to krócej niż pół minuty. Nie zamykaj tego ekranu.",
      goed: "Twoja tożsamość została potwierdzona",
      review: "Sprawdzamy Twój wniosek",
      af: "Weryfikacja nie powiodła się",
      terug: "Wróć do ZekerFlex",
      vorige: "Poprzedni krok",
      sluiten: "Zamknij",
      mislukt: "Nie udało się wysłać. Sprawdź połączenie i spróbuj ponownie.",
      chipTitel: "Odczytaj chip w dokumencie",
      chipUitleg: "Dzięki temu widzimy, że Twój dokument jest prawdziwy i podpisany przez państwo. To trwa około 10 sekund.",
      chipStart: "Odczytaj chip",
      chipWacht: "Aplikacja odczytuje teraz chip. Trzymaj dokument przy telefonie; potem wrócisz tu automatycznie.",
      chipEcht: "Dane w chipie są podpisane przez państwo i należą do zeskanowanego dokumentu.",
      chipNietEcht: "Nie udało się w pełni potwierdzić autentyczności chipu. Sprawdzi to pracownik; możesz kontynuować.",
      chipFout: "Nie udało się odczytać chipu. Zdejmij etui, przesuwaj powoli po tylnej części telefonu i zatrzymaj się, gdy zawibruje. Spróbuj ponownie.",
      chipAppHint: "Czy Twój dowód osobisty lub paszport ma chip? Po zdjęciu strony z kodem odczytasz chip przez NFC: szybciej i bezpieczniej.",
      chipOverslaan: "Dalej bez chipu",
      indienen: "Wyślij",
      chipVooraf: "Odczytamy też chip Twojego dokumentu: szybciej i bezpieczniej. To trwa około 10 sekund.",
      chipStap1: "Wyjmij telefon z etui.",
      chipStap2Kaart: "Przyłóż dowód osobisty płasko do środka tylnej części telefonu. Przesuwaj go powoli tam i z powrotem, aż telefon zawibruje.",
      chipStap2Paspoort: "Połóż telefon płasko na paszporcie i przesuwaj go powoli po przedniej i tylnej okładce, aż telefon zawibruje.",
      chipStap3: "Nie ruszaj niczym, dopóki aplikacja nie powie, że gotowe.",
      chipStap4: "Nie na metalowym stole: wtedy trzymaj dokument w ręce.",
      chipStap5: "NFC jest wyłączone? Włącz je w ustawieniach telefonu.",
      chipDrieKeer: "Chip teraz nie działa. Nic nie szkodzi: kontynuujesz bez chipu, a Twoje zdjęcia zostaną sprawdzone jak zwykle.",
      telefoonOptie: "Kontynuuj na telefonie",
      telefoonTitel: "Zeskanuj kod QR telefonem",
      telefoonUitleg: "Otwórz aparat w telefonie i skieruj go na kod. Na telefonie zrobisz zdjęcia dokumentu i selfie; ten ekran przejdzie dalej sam.",
      telefoonWacht: "Czekamy na telefon…",
      telefoonVerbonden: "Telefon połączony. Zrób zdjęcia na telefonie.",
      telefoonOntvangen: "Odebrano z telefonu. Kończymy weryfikację…",
      telefoonVerlopen: "Kod wygasł.",
      nieuweCode: "Nowy kod",
      ofHier: "Jednak tutaj, kamerą internetową",
      telHallo: "Cześć {naam}! Zrób tutaj zdjęcia do weryfikacji w ZekerFlex.",
      telKlaarTitel: "Gotowe! Wróć do laptopa",
      telKlaarUitleg: "Zdjęcia zostały bezpiecznie wysłane. ZekerFlex dokończy weryfikację na laptopie. Możesz zamknąć ten ekran.",
      telOngeldig: "Ten link jest nieważny. Utwórz nowy kod QR na laptopie.",
      telVersturen: "Wyślij do laptopa",
      telAccountVraag: "Potwierdzasz swoją tożsamość dla konta ZekerFlex użytkownika {naam} ({email}). Czy to Twoje własne konto?",
      telWaarschuwing: "Czy ktoś inny wysłał Ci ten link? W takim razie przerwij. Z Twoim dokumentem i selfie ta osoba mogłaby podszyć się pod Ciebie.",
      telJaMijn: "Tak, to moje konto",
      telNietMijn: "Nie, to nie jest moje konto",
      telGeweigerd: "Dziękujemy. Link już nie działa i nic nie zostało wysłane. Czy ktoś próbuje Cię w ten sposób oszukać? Zgłoś to na support@zekerflex.com.",
      telAnderToestel: "Ten link został już otwarty na innym urządzeniu. Utwórz nowy kod QR na laptopie.",
      telefoonControle: "To przyszło z Twojego telefonu. Czy wszystko się zgadza?",
      telefoonNaam: "Imię i nazwisko w dokumencie",
      telefoonNummer: "Numer dokumentu kończy się na",
      telefoonGeldigTot: "Ważny do",
      telefoonKlopt: "Zgadza się, wyślij moją weryfikację",
      telefoonKloptNiet: "Nie zgadza się, zacznij od nowa",
      telefoonAnderToestel: "Uwaga: inne urządzenie też próbowało otworzyć ten kod. Jeśli nie rozpoznajesz zdjęć, wybierz 'Nie zgadza się'.",
      telefoonVoorbeeldKlein: "Dla Twojego bezpieczeństwa pokazujemy tu zdjęcia małe i lekko rozmyte. My otrzymujemy je ostre.",
      telefoonGeweigerd: "Na telefonie wybrano 'To nie jest moje konto'. Nic nie zostało wysłane.",
    },
  },
};

const ro: AuthDict = {
  lang: "Limbă",
  kvk: KVK_ZOEKER_TEKSTEN_RO,
  shell: {
    tagline: "Sigur pe munca ta, sigur pe oamenii tăi.",
    or: "sau",
    points: ["Alegi singur cât de repede ești plătit", "Contract-model și monitorizare legea DBA incluse", "Găzduit complet local — datele tale rămân ale tale"],
  },
  login: {
    title: "Bine ai venit la ZekerFlex",
    subtitle: "Introdu datele tale.",
    noAccount: "Nu ai încă un cont?",
    create: "Creează cont",
    email: "Adresă de e-mail",
    password: "Parolă",
    showPw: "Arată parola",
    hidePw: "Ascunde parola",
    remember: "Rămâi conectat",
    forgot: "Ai uitat parola?",
    submit: "Conectare",
    busy: "Se procesează…",
    google: "Conectare cu Google",
    apple: "Conectare cu Apple",
    trouble: "Probleme la conectare?",
    contact: "Contactează asistența",
    resetDone: "Parola a fost schimbată. Conectează-te cu parola nouă.",
    failed: "Conectarea a eșuat.",
    twoFaTitle: "Verificare în doi pași",
    twoFaBody: "Deschide aplicația de autentificare și introdu codul de 6 cifre pentru {email}. Ai pierdut telefonul? Folosește unul dintre codurile de recuperare.",
    code: "Cod",
    back: "Înapoi — conectare cu alt cont",
    passkey: {
      button: "Conectare cu cheie de acces",
      busy: "Confirmă pe dispozitivul tău…",
      failed: "Conectarea cu cheia de acces nu a reușit. Încearcă din nou sau conectează-te cu parola.",
      expired: "A durat prea mult. Încearcă din nou.",
      unknown: "Nu (mai) recunoaștem această cheie de acces. Conectează-te cu parola și adaugă o cheie nouă în contul tău.",
      uv: "Dispozitivul tău nu a confirmat cu amprenta, fața sau codul PIN. Încearcă din nou sau conectează-te cu parola.",
      down: "Conectarea cu cheie de acces nu este posibilă acum. Conectează-te cu parola.",
      tooMany: "Prea multe încercări. Așteaptă puțin și încearcă din nou.",
      locked: "Prea multe încercări — contul tău este blocat pentru aproximativ 15 minute. Așteaptă și încearcă din nou.",
    },
  },
  register: {
    title: "Creează-ți contul",
    subtitle: "Introdu datele tale.",
    haveAccount: "Ai deja un cont?",
    savedKlus: "Jobul tău „{klus}” a fost salvat. Te așteaptă după ce îți faci contul.",
    savedReageren: "Reținem jobul „{klus}”. După înregistrare îl găsești în aplicație.",
    login: "Conectare",
    seekWork: "Caut de lucru",
    seekPeople: "Caut oameni",
    google: "Creează cont cu Google",
    apple: "Creează cont cu Apple",
    workForm: "Forma de muncă",
    kinds: { zzp: ["PFA / independent", "KVK sau cod TVA UE"], flexwerker: ["Lucrător flexibil", "TVA opțional"], uitzendkracht: ["Lucrător prin agenție", "Fără KVK și fără TVA UE"] },
    yourName: "Numele tău",
    fullName: "Nume complet",
    email: "Adresă de e-mail",
    checking: "Se verifică…",
    emailFree: "✓ Această adresă de e-mail este disponibilă",
    emailTaken: "Există deja un cont cu această adresă de e-mail.",
    emailInvalid: "Introdu o adresă de e-mail validă.",
    emailCheckUnavailable: "Nu am putut verifica disponibilitatea. Poți continua; vom verifica la înregistrare.",
    phone: "Telefon",
    optional: "(opțional)",
    password: "Parolă",
    passwordCheckUnavailable: "Verificarea parolei nu este disponibilă momentan. Parola va fi verificată la înregistrare.",
    generate: "Generează o parolă puternică",
    show: "Arată",
    hide: "Ascunde",
    strength: "Putere",
    breached: "Această parolă apare în scurgeri de date cunoscute — alege alta.",
    repeat: "Repetă parola",
    match: "✓ Parolele coincid",
    noMatch: "Parolele nu coincid.",
    submitWorker: "Creează cont",
    submitCompany: "Înregistrează organizația",
    busy: "Se procesează…",
    agree1: "Prin crearea unui cont accepți",
    terms: "termenii",
    and: "și",
    privacy: "declarația de confidențialitate",
    afterWorker: "Apoi parcurgi 5 pași scurți: direcția, domeniile, codul poștal, verificarea actului și o fotografie de profil.",
    fillIn: "Completează: {velden}.",
    listAnd: "și",
    companyName: "numele organizației",
    passwordWeak: "Alege o parolă mai puternică.",
  },
  verify: {
    title: "Confirmă adresa de e-mail",
    subtitle: "Am trimis un cod și un link la {email}. Introdu codul sau apasă pe link pentru a-ți activa contul.",
    backToLogin: "Înapoi la conectare",
    badLink: "Link invalid",
    badLinkBody: "Conectează-te și cere un nou link de verificare.",
    codeLabel: "Introdu codul de 6 cifre din e-mail",
    confirm: "Confirmă contul meu",
    confirming: "Se confirmă…",
    resend: "Trimite din nou codul",
    busy: "Se procesează…",
    local: "Mediu local: încă nu este configurat un server de e-mail, așa că verificarea este aici.",
    spamHint: "Nu ai primit e-mailul? Verifică și dosarul Spam sau Nesolicitate. Poate dura câteva minute.",
    bounced: "E-mailul către această adresă a fost returnat: adresa nu există. Verifică dacă este scrisă corect și schimb-o mai jos.",
    wrongEmail: "Ai introdus o adresă de e-mail greșită?",
    newEmail: "Adresa de e-mail corectă",
    saveEmail: "Modifică și trimite codul",
    emailChanged: "Modificat. Am trimis un cod nou la {email}.",
    emailChangedWait: "Modificat la {email}. Cere din nou codul peste un minut.",
    openMail: "Deschide {naam}",
    resendIn: "Poți retrimite peste {s} secunde",
    autoHint: "Ecranul continuă singur imediat ce adresa de e-mail este confirmată, chiar dacă deschizi linkul pe alt dispozitiv.",
  },
  page: {
    back: "Setări",
    title: "Finalizează verificarea",
    subWorker: "Adaugă numărul KVK sau codul TVA UE, alege unde locuiești și confirmă-ți identitatea. Contul bancar îl confirmi apoi, mai jos.",
    subUitzend: "Alege unde locuiești și confirmă-ți identitatea. Nu ai nevoie de număr KVK sau cod de TVA din UE — lucrezi prin agenție. Contul bancar îl confirmi apoi, mai jos.",
    doneTitle: "Verificare",
    doneSub: "Contul tău este complet verificat.",
    bankTitle: "Confirmă contul bancar",
    bankSub: "Necesar înainte de a fi plătit: completează numărul contului și confirmă-l prin banca ta, așa știm sigur că este al tău.",
    uitzendTitel: "Contractul tău de agenție și impozitul pe salariu",
    laterTitel: "Pentru prima ta lucrare",
    laterUitleg: "Nu este necesar pentru înscriere. Ai nevoie de el înainte să poți aplica la o lucrare.",
    documentenTitel: "Documente obligatorii",
    statusTitel: "Stare",
    geverifieerdKlaar: "Verificat — poți accepta ture",
    uitzendKlaarTitel: "Muncă prin agenție — salarizare, StiPP și impozit pe salariu",
    stripeAfgewezen: "Stripe nu ți-a putut aproba actul de identitate ({reden}). Încearcă din nou la o lumină bună sau alege mai jos scanarea noastră proprie a actului.",
    medewerkerAfgewezen: "Un membru al echipei ți-a respins verificarea identității: {reden}. Reia verificarea.",
    onbekendeReden: "motiv necunoscut",
    allDone: "✓ Documentele obligatorii sunt în regulă. Cu ele verificăm IBAN-ul tău.",
    needBoth: "Rezolvă actul de identitate și confirmă contul bancar prin banca ta. Ambele sunt obligatorii înainte de plată.",
    needBankHere: "Mai verifică-ți contul bancar — autentifică-te la bancă și îți verificăm IBAN-ul imediat. Actul de identitate îl rezolvi mai sus.",
    needBank: "Verifică-ți contul bancar. Este obligatoriu înainte de plată — actul de identitate e deja acoperit de verificare.",
    idLabel: "Act de identitate",
    idHint: "Completează mai întâi verificarea de mai sus — o completează automat. Poți încărca și separat.",
    bankLabel: "Extras de cont",
    bankHint: "Un extras recent sau o captură de ecran cu numele și IBAN-ul tău. Poți acoperi sumele.",
    approved: "aprobat ✓",
    uploaded: "încărcat ✓",
    rejectedUpload: "respins — încarcă din nou",
    notUploaded: "încă neîncărcat",
    upload: "Încarcă",
    uploading: "Se încarcă…",
    replace: "Înlocuiește",
    uploadFailed: "Încărcarea a eșuat",
    other: "Altele: documente suplimentare poți adăuga prin asistența ZekerFlex.",
    walletTitle: "Portofel digital ID",
    walletBody: "Ai un act într-un portofel digital pe acest dispozitiv? Atunci nu trebuie să faci fotografii.",
    walletButton: "Verifică prin portofel",
    bankLoginTitle: "Verifică contul bancar",
    bankLoginHint: "Autentifică-te la banca ta prin iDEAL și confirmă o plată de 0,01 €. Așa arată banca că acel cont e al tău; primim doar numele titularului și ultimele cifre ale IBAN-ului.",
    bankLoginButton: "Autentificare la banca mea",
    bankLoginBusy: "Se deschide banca…",
    bankLoginChecking: "Verificăm datele de la banca ta…",
    bankLoginOk: "✓ Verificat prin bancă: {name} · cont care se termină în {last4}",
    bankLoginNoName: "Banca a transmis numele \"{name}\", care nu corespunde contului tău. Folosește un cont pe numele tău.",
    bankLoginNoIban: "Banca a transmis un cont care se termină în {last4}, dar în profil ai alt IBAN. Actualizează IBAN-ul sau autentifică-te cu contul corect.",
    bankLoginCancelled: "Autentificarea la bancă a fost anulată. Încearcă din nou oricând.",
    bankLoginFallback: "Nu ai bancă olandeză? Încarcă un extras de cont",
    ibanLabel: "Numărul tău de cont (IBAN)",
    ibanWhy: "Mai întâi numărul contului, apoi te autentifici la banca ta. Comparăm datele băncii cu acest număr de cont și te plătim în el.",
    ibanWhyZonderBank: "Îți plătim câștigurile în acest cont.",
    ibanSave: "Salvează",
    ibanSaving: "Se salvează…",
    ibanChange: "Modifică",
    ibanCancel: "Anulează",
    ibanEndsOn: "Numărul tău de cont se termină cu {last4}.",
    ibanInvalid: "Acest IBAN nu este valid. Verifică numărul contului.",
    ibanFailed: "Salvarea nu a reușit. Încearcă din nou.",
    ibanFirst: "Completează mai întâi numărul contului. Apoi te poți autentifica la banca ta.",
    attempt: {
      last: "Încercarea anterioară:",
      started: "În curs la Stripe — rezultatul vine în câteva minute",
      processing: "Stripe îți verifică actul de identitate",
      checking: "Verificăm la câteva secunde dacă a venit rezultatul. Nu trebuie să refaci nimic.",
      requires_input: "Nu a reușit la Stripe",
      canceled: "Întrerupt",
      name_mismatch: "Numele diferă — îl verificăm manual",
      verified: "Verificat",
      in_review: "În analiză",
      rejected: "Respins",
      expired: "Expirat",
      wachtMens: "Un angajat ZekerFlex îți verifică fotografiile, de obicei într-o zi lucrătoare. Nu trebuie să refaci nimic; vei primi un mesaj.",
      tochOpnieuw: "Scanează totuși din nou",
    },
    werkrecht: {
      title: "Dreptul de a munci",
      intro: "Bifează că ai voie să lucrezi în Țările de Jos. Nu trebuie să încarci un document. Este obligatoriu: fără aceasta nu poți accepta ture plătite. Pentru o țară din afara UE cerem un document.",
      verklaring: "Declar că am dreptul să lucrez în {land}.",
      voorwaardenKop: "Bifând această căsuță declari că:",
      voorwaarden: ["ai cetățenia unei țări din UE, SEE sau a Elveției, ori un permis de ședere valabil care îți permite să lucrezi în {land};", "actul tău de identitate și datele tale sunt reale și îți aparțin;", "vei anunța imediat dacă dreptul tău de a lucra se schimbă sau încetează;", "ZekerFlex îți poate cere un document și îți poate închide contul dacă această declarație nu este adevărată."],
      verklaringKnop: "Salvează",
      verklaard: "Ai bifat declarația.",

      alGeverifieerd: "Identitatea ta a fost deja verificată. Nu trebuie să faci nimic aici.",
      bewijsUitleg: "Încarcă un document care arată că ai voie să lucrezi în {land}: un pașaport sau o carte de identitate (nu permis de conducere), un document de ședere sau un permis de muncă. Un angajat îl va verifica.",
      bewijsEu: "Pașaportul sau cartea ta de identitate din UE, SEE sau Elveția este dovada: cu el poți lucra liber aici. Nu trebuie să încarci nimic.",
      geldigTot: "Valabil până la",
      bestand: "Document (fotografie sau pdf, max. 12 MB)",
      upload: "Încarcă documentul",
      uploading: "Se încarcă…",
      vervang: "Încarcă alt document",
      reden: "Motiv: {reden}",
      documentGeldig: "Document valabil până la {datum}",
      anderLandVraag: "Nu am cetățenie olandeză sau lucrez și în altă țară",
      anderLand: "Lucrezi și în altă țară?",
      kiesLand: "Alege o țară",
      toevoegen: "Adaugă",
      weg: "Elimină",
      fout: "Nu a mers. Încearcă din nou.",
      nodig: "Mai este necesar pentru munca plătită: dreptul tău de a lucra în Țările de Jos. Vezi mai jos.",
      stand: {
        "verklaring-nodig": "Este necesară declarația",
        "bewijs-nodig": "Este necesar un document",
        "wacht": "Se verifică",
        "afgewezen": "Respins",
        "verlopen": "Expirat",
        "ok": "În regulă",
      },
    },
  },
  onb: {
    business: "Firmă",
    regKind: "Tip de înregistrare",
    kvk: ["Număr KVK", "Înregistrat în Olanda"],
    vat: ["Cod TVA (UE)", "De ex. din Polonia, România, Belgia"],
    kvkLabel: "Număr KVK",
    kvkHint: "Îl verificăm în timp real în registrul comerțului din Olanda.",
    kvkLater: "Nu îl ai la îndemână? Lasă câmpul gol: îl completezi mai târziu, înainte de prima lucrare.",
    geenKvk: "Nu ai număr KVK sau cod de TVA din UE? Alege atunci forma de lucru ‘Lucrător temporar’: aplici atunci la joburi de la agenții de muncă temporară, care devin angajatorul tău, și nu ai nevoie de număr KVK sau de cod de TVA.",
    geenKvkLink: "Schimbă forma de lucru",
    kvkHand: {
      titel: "Nu am putut verifica automat numărul tău KVK",
      titelDubbel: "Acest număr KVK este deja înregistrat la alt cont",
      reden: {
        tegoed: "Verificarea automată la KVK nu este disponibilă momentan.",
        storing: "Registrul KVK a fost temporar indisponibil.",
        "niet-gevonden": "Nu am găsit acest număr ca înregistrare activă. Verifică dacă l-ai introdus corect.",
        dubbel: "Probabil ești chiar tu? Atunci conectează-te cu acel cont. Dacă nu, contactează ZekerFlex.",
      },
      uitleg: "Nicio problemă: un coleg ZekerFlex îți verifică numărul manual, cât mai repede posibil. Poți continua imediat înregistrarea.",
      knop: "Cere verificare manuală și continuă",
      contact: "Contactează ZekerFlex",
      aanpassen: "Schimbă numărul",
      bezig: "O clipă…",
      mislukt: "Nu a funcționat. Încearcă din nou sau scrie-ne în chat.",
    },
    vatLabel: "Cod TVA (cu codul țării)",
    vatHint: "Îl verificăm în timp real în baza de date UE (VIES). Lucrezi în Olanda ca independent fără KVK? Atunci facturezi cu propriul cod TVA, de ex. RO12345678.",
    uitzendNote: "Lucrezi ca lucrător temporar printr-o agenție de muncă — nu ai nevoie de KVK. Completează mai jos pe această pagină adresa și actul de identitate. BSN-ul și deducerea fiscală ți le cere agenția de muncă.",
    uitzendNoteZonderBsn: "Lucrezi ca lucrător temporar printr-o agenție de muncă — nu ai nevoie de KVK. Completează mai jos pe această pagină adresa și actul de identitate. Deducerea fiscală o stabilești cu agenția de muncă.",
    home: "Adresa de domiciliu",
    postal: "Cod poștal",
    house: "Nr.",
    iban: "IBAN pentru plăți",
    identity: "Act de identitate",
    howIdentity: "Cum vrei să îți confirmi identitatea?",
    stripe: ["Rapid prin Stripe (recomandat)", "Cam 2 minute cu camera telefonului: act + selfie, de obicei aprobat imediat."],
    upload: ["Încarcă singur fotografiile", "Față, verso și un selfie; noi le verificăm."],
    stripeInfo: "După “Trimite verificarea” ajungi pe pagina securizată Stripe. Acolo faci o fotografie a cărții de identitate sau a pașaportului și un scurt selfie. Apoi revii automat aici.",
    docType: "Tip document",
    docs: { PASSPORT: "Pașaport", ID_CARD: "Carte de identitate", DRIVERS_LICENSE: "Permis de conducere" },
    docNumber: "Număr document",
    validUntil: "Valabil până la",
    nameOnDoc: "Numele ca pe document",
    photosInfo: "Trei fotografii: fața și versoul documentului și un selfie, ca să vedem că ești tu. Un selfie în plus cu capul întors puțin într-o parte îl ajută pe angajat. Fă-le cu camera sau alege-le din galerie. Asigură-te că e lumină bună și textul e clar.",
    photosInfoPaspoort: "Două fotografii: pagina cu fotografia din pașaport (la pașaport nu e nevoie de verso) și un selfie. Un selfie în plus cu capul întors puțin într-o parte îl ajută pe angajat. Fă-le cu camera sau alege-le din galerie. Asigură-te că e lumină bună și textul e clar.",
    front: ["Față", "Partea cu fotografia"],
    back: ["Verso", "Partea fără fotografie"],
    selfie: ["Selfie", "Privește drept în cameră"],
    selfie2: ["Selfie, capul întors", "Întoarce capul puțin într-o parte"],
    pick: "Fă sau alege o fotografie",
    replace: "Înlocuiește",
    processing: "Se procesează…",
    missing: "Mai fă sau alege o fotografie cu {list}.",
    missingNames: { documentFront: "fața", documentBack: "versoul", selfie: "selfie-ul", selfie2: "selfie-ul cu capul întors" },
    and: "și",
    tooBig: "Fotografiile sunt prea mari pentru a fi trimise. Încearcă din nou — sau alege fotografii mai mici.",
    failed: "Ceva n-a mers. Încearcă din nou.",
    offline: "Verificarea nu a putut fi trimisă. Verifică conexiunea.",
    submit: "Trimite verificarea",
    toStripe: "Te trimitem la Stripe…",
    checkingBusy: "Se verifică…",
    stripeNote: "Verificarea actului este făcută de Stripe (partenerul nostru de plăți), care îți prelucrează datele în siguranță. ZekerFlex primește doar rezultatul și numele de pe document.",
    uploadNote: "Fotografiile tale sunt păstrate criptat de ZekerFlex și folosite doar pentru această verificare. Nu trebuie să încarci actul nicăieri altundeva.",
    later: { button: "Salvează și continuă mai târziu", busy: "Se salvează…", saved: "Salvat. Poți continua exact de aici mai târziu; identitatea trebuie totuși confirmată înainte să poți aplica la lucrări.", hint: "Nu ai actul la îndemână? Salvează ce ai completat și revino mai târziu.", failed: "Salvarea nu a reușit. Verifică câmpurile și încearcă din nou.", savedKlaar: "Salvat. În partea de sus a acestei pagini vezi ce mai lipsește." },
    err: {
      postal: "Introdu un cod poștal valid, de exemplu 1012 AB.",
      iban: "Acest IBAN nu este valid. Verifică numărul contului.",
      kvk: "Un număr KVK are 8 cifre.",
      vat: "Începe cu codul țării, de exemplu PL1234567890.",
      docNumber: "Introdu numărul actului (4 până la 20 de litere sau cifre).",
      expiry: "Introdu o dată validă care nu a trecut încă.",
      name: "Introdu numele așa cum apare pe act.",
      fix: "Verifică câmpurile marcate cu roșu.",
    },
    result: "Rezultat",
    verified: "Verificat",
    rejected: "Respins",
    inReview: "În verificare",
    company: "Firmă",
    validated: "validată",
    notValidated: "nevalidată",
    checks: "Verificări",
    retry: "Modifică datele și încearcă din nou",
    help: "Ai nevoie de ajutor? support@zekerflex.com",
    toDashboard: "Mergi la panoul meu",
    lezenBezig: "Citim codul de pe documentul tău…",
    lezenGoed: "Citit de pe documentul tău",
    lezenNaam: "Nume",
    lezenNummer: "Numărul documentului",
    lezenGeldig: "Valabil până la",
    lezenCijfers: "Cifrele de control se potrivesc. Am completat numărul și data pentru tine.",
    lezenVerlopen: "Conform codului de pe document, acesta a expirat pe {datum}. Folosește un pașaport sau o carte de identitate valabilă.",
    lezenOnzeker: "Nu am putut citi sigur codul din partea de jos a documentului. Fă din nou fotografia: drept de sus, cu tot cardul în cadru, fără reflexii. Poți și să trimiți direct: atunci verifică un angajat.",
    scan: {
      optie: [
        "Automat prin ZekerFlex",
        "Scanează actul și fă un selfie cu camera. Vezi imediat ce am citit.",
      ],
      info: "După „Începe verificarea” se deschide scanarea actului ZekerFlex. Faci cu camera o fotografie a documentului și un selfie. Citim documentul imediat și finalizăm verificarea.",
      starten: "Începe verificarea",
      titel: "Verifică-ți identitatea cu ZekerFlex",
      punten: [
        "Faci o fotografie a cărții de identitate sau a pașaportului și apoi un selfie, ca să vedem că ești tu.",
        "Citim codul de pe document și comparăm selfie-ul cu fotografia din act. Asta se întâmplă pe serverul propriu ZekerFlex, nu la altă firmă. Nu creăm și nu păstrăm un profil al feței: din comparație păstrăm doar rezultatul, alături de fotografiile pe care le poate vedea un coleg. Dacă nu este destul de sigur, se uită un coleg.",
        "Fotografiile tale sunt păstrate criptat și folosite doar pentru această verificare. Nu salvăm niciodată BSN-ul tău. Poți oricând cere ștergerea datelor.",
      ],
      privacy: "Politica de confidențialitate",
      extra: SCAN_EXTRA.ro,
      akkoord: "Sunt de acord și continui",
      annuleren: "Anulează",
      kiesSoort: "Ce document folosești?",
      rijbewijsUitleg: "Se poate. Pentru munca plătită îți vom cere apoi și pașaportul, cartea de identitate sau documentul de ședere; acest lucru este obligatoriu conform Belastingdienst (administrația fiscală olandeză).",
      stap: "Pasul {n} din {totaal}",
      voor: { PASSPORT: "Pagina cu fotografie a pașaportului", ID_CARD: "Fața cărții de identitate", DRIVERS_LICENSE: "Fața permisului de conducere" },
      achter: { PASSPORT: "Spatele pașaportului", ID_CARD: "Spatele cărții de identitate", DRIVERS_LICENSE: "Spatele permisului de conducere" },
      kader: "Ține documentul în cadru: drept de sus, clar și fără reflexii.",
      selfie: "Fă un selfie",
      selfieUitleg: "Privește drept în cameră, cu fața în oval. Fără șapcă sau ochelari de soare.",
      beweging: "Întoarce capul",
      bewegingUitleg: "Încă un selfie, ca să vedem că ești cu adevărat în fața camerei. Întoarce încet capul puțin într-o parte, spre stânga sau spre dreapta. Camera face singură poza imediat ce este bine.",
      live: {
        geenGezicht: "Ține fața în oval",
        eenGezicht: "Asigură-te că doar tu ești în imagine",
        dichterbij: "Vino puțin mai aproape",
        recht: "Privește drept în cameră",
        goedRecht: "Bine, fă poza",
        draai: "Întoarce încet capul puțin într-o parte",
        goedDraai: "Bine, stai nemișcat",
        teVer: "Întoarce capul ceva mai puțin",
        knopOpnieuw: "Fotografia nu a fost încă bună ({reden}). Apasă din nou butonul și întoarce capul până la marcaj.",
        draaiUitleg: "Întoarce încet capul într-o parte până când acul ajunge la linia verde; fotografia se face automat",
        draaiTotHier: "până aici",
        draaiStopWoord: "STOP",
        draaiStop: "Stop, rămâi așa",
        draaiTerug: "Stop, revino puțin spre linie",
        gelukt: "Reușit",
        aftelKnop: "Start, apoi întorc capul",
        aftellen: "Întoarce capul puțin într-o parte … {n}",
        nietRecht: "Pe acest selfie nu privești drept în cameră. Fă-l din nou și privește drept înainte.",
        geenGezichtFoto: "Pe acest selfie nu se vede nicio față. Fă-l din nou, cu fața în oval.",
      },
      maakFoto: "Fă fotografia",
      opnieuw: "Din nou",
      gebruik: "Folosește-o",
      volgende: "Mai departe",
      geenCamera: "Nu putem deschide camera. Permite accesul în browser și încearcă din nou.",
      toch: "Continuă oricum",
      anderDocument: "Alege alt document",
      gegevens: "Verifică datele",
      gegevensUitleg: "Nu am putut citi automat tot de pe document. Completează așa cum apare pe document.",
      afronden: "Finalizează verificarea",
      bezig: "Verificăm datele tale…",
      bezigUitleg: "De obicei durează mai puțin de jumătate de minut. Nu închide acest ecran.",
      goed: "Identitatea ta este confirmată",
      review: "Analizăm cererea ta",
      af: "Verificarea nu a reușit",
      terug: "Înapoi la ZekerFlex",
      vorige: "Pasul anterior",
      sluiten: "Închide",
      mislukt: "Trimiterea nu a reușit. Verifică conexiunea și încearcă din nou.",
      chipTitel: "Citește cipul documentului",
      chipUitleg: "Așa vedem că documentul tău este autentic și semnat de stat. Durează aproximativ 10 secunde.",
      chipStart: "Citește cipul",
      chipWacht: "Aplicația citește acum cipul. Ține documentul lipit de telefon; apoi revii aici automat.",
      chipEcht: "Datele de pe cip sunt semnate de stat și aparțin documentului scanat.",
      chipNietEcht: "Nu am putut confirma complet autenticitatea cipului. Verifică un angajat; poți continua.",
      chipFout: "Citirea cipului nu a reușit. Scoate husa, glisează încet pe spatele telefonului și ține nemișcat imediat ce vibrează. Încearcă din nou.",
      chipAppHint: "Are cartea ta de identitate sau pașaportul un cip? După poza părții cu codul, citești cipul prin NFC: mai rapid și mai sigur.",
      chipOverslaan: "Continuă fără cip",
      indienen: "Trimite",
      chipVooraf: "Citim și cipul documentului tău: mai rapid și mai sigur. Durează aproximativ 10 secunde.",
      chipStap1: "Scoate telefonul din husă.",
      chipStap2Kaart: "Așază cartea de identitate plat pe mijlocul spatelui telefonului. Glisează încet înainte și înapoi până când telefonul vibrează.",
      chipStap2Paspoort: "Așază telefonul plat pe pașaport și glisează încet peste coperta din față și din spate până când telefonul vibrează.",
      chipStap3: "Ține totul nemișcat până când aplicația spune că a terminat.",
      chipStap4: "Nu pe o masă de metal: ține atunci documentul în mână.",
      chipStap5: "NFC este oprit? Pornește-l din setările telefonului.",
      chipDrieKeer: "Cipul nu merge acum. Nicio problemă: continui fără cip, iar pozele tale sunt verificate ca de obicei.",
      telefoonOptie: "Continuă pe telefon",
      telefoonTitel: "Scanează codul QR cu telefonul",
      telefoonUitleg: "Deschide camera telefonului și îndreapt-o spre cod. Pe telefon faci fotografiile documentului și un selfie; acest ecran continuă singur.",
      telefoonWacht: "Așteptăm telefonul…",
      telefoonVerbonden: "Telefonul este conectat. Fă fotografiile pe telefon.",
      telefoonOntvangen: "Primit de la telefon. Finalizăm verificarea…",
      telefoonVerlopen: "Codul a expirat.",
      nieuweCode: "Cod nou",
      ofHier: "Totuși aici, cu camera web",
      telHallo: "Salut {naam}! Fă aici fotografiile pentru verificarea ZekerFlex.",
      telKlaarTitel: "Gata! Întoarce-te la laptop",
      telKlaarUitleg: "Fotografiile au fost trimise în siguranță. ZekerFlex finalizează verificarea pe laptop. Poți închide acest ecran.",
      telOngeldig: "Acest link nu mai este valabil. Creează un cod QR nou pe laptop.",
      telVersturen: "Trimite la laptop",
      telAccountVraag: "Îți confirmi identitatea pentru contul ZekerFlex al lui {naam} ({email}). Este acesta contul tău?",
      telWaarschuwing: "Ți-a trimis altcineva acest link? Atunci oprește-te. Cu actul tău și selfie-ul tău, acea persoană s-ar putea da drept tine.",
      telJaMijn: "Da, este contul meu",
      telNietMijn: "Nu, nu este contul meu",
      telGeweigerd: "Mulțumim. Linkul nu mai funcționează și nu s-a trimis nimic. Încearcă cineva să te păcălească așa? Raportează la support@zekerflex.com.",
      telAnderToestel: "Acest link a fost deja deschis pe alt dispozitiv. Creează un cod QR nou pe laptop.",
      telefoonControle: "Acestea au venit de pe telefonul tău. Este corect?",
      telefoonNaam: "Numele de pe document",
      telefoonNummer: "Numărul documentului se termină cu",
      telefoonGeldigTot: "Valabil până la",
      telefoonKlopt: "Corect, trimite verificarea mea",
      telefoonKloptNiet: "Nu este corect, de la capăt",
      telefoonAnderToestel: "Atenție: un alt dispozitiv a încercat și el să deschidă acest cod. Dacă nu recunoști fotografiile, alege 'Nu este corect'.",
      telefoonVoorbeeldKlein: "Pentru protecția ta, aici îți arătăm fotografiile mici și ușor neclare. Noi le primim clare.",
      telefoonGeweigerd: "Pe telefon s-a ales 'Nu este contul meu'. Nu s-a trimis nimic.",
    },
  },
};

const uk: AuthDict = {
  lang: "Мова",
  kvk: KVK_ZOEKER_TEKSTEN_UK,
  shell: {
    tagline: "Впевненість у роботі, впевненість у людях.",
    or: "або",
    points: ["Ти сам обираєш, як швидко отримати виплату", "Типовий договір і контроль за законом DBA включено", "Власні сервери — твої дані належать тобі"],
  },
  login: {
    title: "Ласкаво просимо до ZekerFlex",
    subtitle: "Введи свої дані.",
    noAccount: "Ще немає акаунта?",
    create: "Створити",
    email: "Електронна пошта",
    password: "Пароль",
    showPw: "Показати пароль",
    hidePw: "Сховати пароль",
    remember: "Залишатися в системі",
    forgot: "Забув пароль?",
    submit: "Увійти",
    busy: "Зачекай…",
    google: "Увійти через Google",
    apple: "Увійти через Apple",
    trouble: "Проблеми зі входом?",
    contact: "Зв'яжися з підтримкою",
    resetDone: "Пароль змінено. Увійди з новим паролем.",
    failed: "Не вдалося увійти.",
    twoFaTitle: "Двоетапна перевірка",
    twoFaBody: "Відкрий застосунок-автентифікатор і введи 6-значний код для {email}. Загубив телефон? Використай один із кодів відновлення.",
    code: "Код",
    back: "Назад — увійти з іншим акаунтом",
    passkey: {
      button: "Увійти за допомогою ключа доступу",
      busy: "Підтверди на своєму пристрої…",
      failed: "Не вдалося увійти за допомогою ключа доступу. Спробуй ще раз або увійди з паролем.",
      expired: "Це тривало надто довго. Спробуй ще раз.",
      unknown: "Ми не розпізнаємо (більше) цей ключ доступу. Увійди з паролем і додай новий ключ у своєму акаунті.",
      uv: "Твій пристрій не підтвердив відбитком пальця, обличчям або PIN-кодом. Спробуй ще раз або увійди з паролем.",
      down: "Зараз неможливо увійти за допомогою ключа доступу. Увійди з паролем.",
      tooMany: "Забагато спроб. Зачекай трохи й спробуй ще раз.",
      locked: "Забагато спроб — акаунт заблоковано приблизно на 15 хвилин. Зачекай і спробуй знову.",
    },
  },
  register: {
    title: "Створи акаунт",
    subtitle: "Введи свої дані.",
    haveAccount: "Вже маєш акаунт?",
    savedKlus: "Твою роботу «{klus}» збережено. Вона чекатиме на тебе після реєстрації.",
    savedReageren: "Ми запам'ятаємо роботу «{klus}». Після реєстрації ти знайдеш її в застосунку.",
    login: "Увійти",
    seekWork: "Шукаю роботу",
    seekPeople: "Шукаю людей",
    google: "Створити акаунт через Google",
    apple: "Створити акаунт через Apple",
    workForm: "Форма роботи",
    kinds: { zzp: ["ФОП / самозайнятий", "KVK або номер ПДВ ЄС"], flexwerker: ["Гнучкий працівник", "ПДВ необов'язково"], uitzendkracht: ["Через агенцію", "KVK і ПДВ ЄС не потрібні"] },
    yourName: "Твоє ім'я",
    fullName: "Повне ім'я",
    email: "Електронна пошта",
    checking: "Перевіряємо…",
    emailFree: "✓ Ця адреса доступна",
    emailTaken: "Акаунт з цією адресою вже існує.",
    emailInvalid: "Введи правильну адресу електронної пошти.",
    emailCheckUnavailable: "Не вдалося перевірити доступність. Можна продовжити; перевіримо під час реєстрації.",
    phone: "Телефон",
    optional: "(необов'язково)",
    password: "Пароль",
    passwordCheckUnavailable: "Перевірка пароля тимчасово недоступна. Пароль усе одно буде перевірено під час реєстрації.",
    generate: "Згенерувати надійний пароль",
    show: "Показати",
    hide: "Сховати",
    strength: "Надійність",
    breached: "Цей пароль є у відомих витоках даних — обери інший.",
    repeat: "Повтори пароль",
    match: "✓ Паролі збігаються",
    noMatch: "Паролі не збігаються.",
    submitWorker: "Створити акаунт",
    submitCompany: "Зареєструвати організацію",
    busy: "Зачекай…",
    agree1: "Створюючи акаунт, ти погоджуєшся з",
    terms: "умовами",
    and: "та",
    privacy: "політикою конфіденційності",
    afterWorker: "Потім ти пройдеш 5 коротких кроків: напрям, галузі, поштовий індекс, перевірку документа та фото профілю.",
    fillIn: "Заповніть: {velden}.",
    listAnd: "та",
    companyName: "назву організації",
    passwordWeak: "Оберіть надійніший пароль.",
  },
  verify: {
    title: "Підтверди електронну пошту",
    subtitle: "Ми надіслали код і посилання на {email}. Введи код або натисни посилання, щоб активувати акаунт.",
    backToLogin: "Назад до входу",
    badLink: "Посилання недійсне",
    badLinkBody: "Увійди та попроси нове посилання для підтвердження.",
    codeLabel: "Введи 6-значний код з листа",
    confirm: "Підтвердити акаунт",
    confirming: "Підтверджуємо…",
    resend: "Надіслати код ще раз",
    busy: "Зачекай…",
    local: "Локальне середовище: поштовий сервер ще не налаштовано, тому підтвердження тут.",
    spamHint: "Не бачите листа? Перевірте також папку «Спам». Це може тривати кілька хвилин.",
    bounced: "Лист на цю адресу повернувся: такої адреси не існує. Перевірте, чи правильно її введено, і змініть її нижче.",
    wrongEmail: "Вказали неправильну адресу e-mail?",
    newEmail: "Правильна адреса e-mail",
    saveEmail: "Змінити й надіслати код",
    emailChanged: "Змінено. Ми надіслали новий код на {email}.",
    emailChangedWait: "Змінено на {email}. Запросіть код ще раз за хвилину.",
    openMail: "Відкрити {naam}",
    resendIn: "Надіслати ще раз можна через {s} с",
    autoHint: "Цей екран продовжить сам, щойно адресу e-mail буде підтверджено, навіть якщо ви відкриєте посилання на іншому пристрої.",
  },
  page: {
    back: "Налаштування",
    title: "Заверши перевірку",
    subWorker: "Вкажи номер KVK або номер ПДВ ЄС, обери, де живеш, і підтверди особу. Банківський рахунок підтвердиш потім унизу.",
    subUitzend: "Обери, де живеш, і підтверди особу. Номер KVK чи ПДВ ЄС не потрібен — ти працюєш через агенцію. Банківський рахунок підтвердиш потім унизу.",
    doneTitle: "Перевірка",
    doneSub: "Твій акаунт повністю перевірено.",
    bankTitle: "Підтвердь банківський рахунок",
    bankSub: "Потрібно перед першою виплатою: вкажи номер рахунку й підтверди його через банк, так ми точно знаємо, що він твій.",
    uitzendTitel: "Твій договір з агенцією й податок із зарплати",
    laterTitel: "Для першої роботи",
    laterUitleg: "Це не потрібно для реєстрації. Але знадобиться, перш ніж ти зможеш відгукнутися на роботу.",
    documentenTitel: "Обов’язкові документи",
    statusTitel: "Статус",
    geverifieerdKlaar: "Перевірено — ти можеш брати зміни",
    uitzendKlaarTitel: "Робота через агенцію — нарахування зарплати, StiPP і податок із зарплати",
    stripeAfgewezen: "Stripe не зміг підтвердити твій документ ({reden}). Спробуй ще раз при доброму світлі або обери нижче наше власне сканування документа.",
    medewerkerAfgewezen: "Працівник відхилив твою перевірку документа: {reden}. Будь ласка, пройди перевірку ще раз.",
    onbekendeReden: "невідома причина",
    allDone: "✓ Обов'язкові документи готові. За ними ми перевіряємо твій IBAN.",
    needBoth: "Оформи документ і підтвердь банківський рахунок через свій банк. Обидва потрібні перед виплатою.",
    needBankHere: "Ще підтвердь банківський рахунок — увійди у свій банк, і ми одразу перевіримо IBAN. Документ ти вже оформлюєш вище.",
    needBank: "Підтвердь банківський рахунок. Це потрібно перед виплатою — документ уже підтверджено перевіркою.",
    idLabel: "Документ, що посвідчує особу",
    idHint: "Спершу заповни перевірку вище — це заповниться автоматично. Можна також завантажити окремо.",
    bankLabel: "Банківська виписка",
    bankHint: "Свіжа виписка або знімок екрана з твоїм ім'ям та IBAN. Суми можна зафарбувати.",
    approved: "схвалено ✓",
    uploaded: "завантажено ✓",
    rejectedUpload: "відхилено — завантаж ще раз",
    notUploaded: "ще не завантажено",
    upload: "Завантажити",
    uploading: "Завантаження…",
    replace: "Замінити",
    uploadFailed: "Не вдалося завантажити",
    other: "Інше: додаткові документи можна додати через підтримку ZekerFlex.",
    walletTitle: "Цифровий гаманець ID",
    walletBody: "Маєш документ у цифровому гаманці на цьому пристрої? Тоді фото не потрібні.",
    walletButton: "Підтвердити гаманцем",
    bankLoginTitle: "Підтвердження рахунку",
    bankLoginHint: "Увійди у свій банк через iDEAL і підтвердь платіж 0,01 €. Так банк показує, що рахунок твій; ми отримуємо лише ім'я власника та останні цифри IBAN.",
    bankLoginButton: "Увійти в мій банк",
    bankLoginBusy: "Відкриваємо банк…",
    bankLoginChecking: "Перевіряємо дані від твого банку…",
    bankLoginOk: "✓ Підтверджено через банк: {name} · рахунок, що закінчується на {last4}",
    bankLoginNoName: "Банк передав ім'я \"{name}\", яке не збігається з твоїм акаунтом. Використай рахунок на своє ім'я.",
    bankLoginNoIban: "Банк передав рахунок, що закінчується на {last4}, але в профілі інший IBAN. Зміни IBAN або увійди з правильним рахунком.",
    bankLoginCancelled: "Вхід у банк скасовано. Спробуй ще раз, коли захочеш.",
    bankLoginFallback: "Немає нідерландського банку? Завантаж виписку",
    ibanLabel: "Твій номер рахунку (IBAN)",
    ibanWhy: "Спочатку номер рахунку, потім входиш у свій банк. Ми порівнюємо дані банку з цим номером рахунку і на нього виплачуємо тобі гроші.",
    ibanWhyZonderBank: "На цей рахунок ми виплачуємо тобі заробіток.",
    ibanSave: "Зберегти",
    ibanSaving: "Зберігаємо…",
    ibanChange: "Змінити",
    ibanCancel: "Скасувати",
    ibanEndsOn: "Твій номер рахунку закінчується на {last4}.",
    ibanInvalid: "Цей IBAN недійсний. Перевір номер рахунку.",
    ibanFailed: "Не вдалося зберегти. Спробуй ще раз.",
    ibanFirst: "Спочатку вкажи номер рахунку. Потім можна входити у свій банк.",
    attempt: {
      last: "Попередня спроба:",
      started: "Триває в Stripe — результат буде за кілька хвилин",
      processing: "Stripe перевіряє твій документ",
      checking: "Ми кожні кілька секунд перевіряємо, чи є результат. Нічого повторювати не потрібно.",
      requires_input: "Не вдалося в Stripe",
      canceled: "Перервано",
      name_mismatch: "Ім'я відрізняється — перевіримо вручну",
      verified: "Підтверджено",
      in_review: "На перевірці",
      rejected: "Відхилено",
      expired: "Термін минув",
      wachtMens: "Співробітник ZekerFlex перевіряє ваші фото, зазвичай протягом одного робочого дня. Нічого не потрібно робити повторно; ми вам повідомимо.",
      tochOpnieuw: "Усе ж сканувати ще раз",
    },
    werkrecht: {
      title: "Право на роботу",
      intro: "Позначте, що ви маєте право працювати в Нідерландах. Завантажувати документ не потрібно. Це обов’язково: без цього ви не можете приймати оплачувані зміни. Для країни поза ЄС ми просимо документ.",
      verklaring: "Я заявляю, що маю право працювати в країні: {land}.",
      voorwaardenKop: "Позначаючи це, ви заявляєте, що:",
      voorwaarden: ["ви маєте громадянство країни ЄС, ЄЕЗ або Швейцарії чи дійсний дозвіл на проживання, який дозволяє вам працювати в країні: {land};", "ваш документ, що посвідчує особу, і ваші дані справжні та належать вам;", "ви негайно повідомите, якщо ваше право працювати зміниться або припиниться;", "ZekerFlex може попросити у вас документ і може закрити ваш обліковий запис, якщо ця заява неправдива."],
      verklaringKnop: "Зберегти",
      verklaard: "Ви позначили декларацію.",

      alGeverifieerd: "Вашу особу вже перевірено. Тут нічого робити не потрібно.",
      bewijsUitleg: "Завантажте документ, який підтверджує, що ви маєте право працювати в країні: {land}: паспорт або ID-картку (не водійське посвідчення), документ про проживання або дозвіл на роботу. Співробітник його перевірить.",
      bewijsEu: "Ваш паспорт або ID-картка з ЄС, ЄЕЗ або Швейцарії — це ваш доказ: з ним ви можете вільно тут працювати. Нічого завантажувати не потрібно.",
      geldigTot: "Дійсний до",
      bestand: "Документ (фото або pdf, макс. 12 МБ)",
      upload: "Завантажити документ",
      uploading: "Завантаження…",
      vervang: "Завантажити інший документ",
      reden: "Причина: {reden}",
      documentGeldig: "Документ дійсний до {datum}",
      anderLandVraag: "Я не маю громадянства Нідерландів або працюю також в іншій країні",
      anderLand: "Працюєте також в іншій країні?",
      kiesLand: "Виберіть країну",
      toevoegen: "Додати",
      weg: "Видалити",
      fout: "Не вдалося. Спробуйте ще раз.",
      nodig: "Для оплачуваної роботи ще потрібно: ваше право працювати в Нідерландах. Див. нижче.",
      stand: {
        "verklaring-nodig": "Потрібна декларація",
        "bewijs-nodig": "Потрібен документ",
        "wacht": "Перевіряється",
        "afgewezen": "Відхилено",
        "verlopen": "Термін дії минув",
        "ok": "Усе гаразд",
      },
    },
  },
  onb: {
    business: "Підприємство",
    regKind: "Тип реєстрації",
    kvk: ["Номер KVK", "Зареєстровано в Нідерландах"],
    vat: ["Номер ПДВ (ЄС)", "Напр. з Польщі, Румунії, Бельгії"],
    kvkLabel: "Номер KVK",
    kvkHint: "Ми перевіряємо його в реальному часі в торговому реєстрі Нідерландів.",
    kvkLater: "Немає під рукою? Залиш порожнім: заповниш пізніше, до першої роботи.",
    geenKvk: "Немає номера KVK або номера ПДВ ЄС? Тоді обери форму роботи ‘Тимчасовий працівник’: тоді ти відгукуєшся на роботу від кадрових агенцій, які стають твоїм роботодавцем, і номер KVK чи ПДВ не потрібен.",
    geenKvkLink: "Змінити форму роботи",
    kvkHand: {
      titel: "Ми не змогли автоматично перевірити твій номер KVK",
      titelDubbel: "Цей номер KVK уже зареєстровано в іншому акаунті",
      reden: {
        tegoed: "Автоматична перевірка в KVK зараз недоступна.",
        storing: "Реєстр KVK був тимчасово недоступний.",
        "niet-gevonden": "Ми не знайшли цей номер як активний запис. Перевір, чи правильно ти його ввів.",
        dubbel: "Мабуть, це ти? Тоді увійди в той акаунт. Якщо ні, зв'яжися з ZekerFlex.",
      },
      uitleg: "Нічого страшного: співробітник ZekerFlex перевірить твій номер вручну якомога швидше. Ти можеш одразу продовжити реєстрацію.",
      knop: "Перевірити вручну й продовжити",
      contact: "Зв'язатися з ZekerFlex",
      aanpassen: "Змінити номер",
      bezig: "Хвилинку…",
      mislukt: "Не вдалося. Спробуй ще раз або напиши нам у чаті.",
    },
    vatLabel: "Номер ПДВ (з кодом країни)",
    vatHint: "Ми перевіряємо його в реальному часі в базі ЄС (VIES). Працюєш у Нідерландах як самозайнятий без KVK? Тоді виставляєш рахунки зі своїм номером ПДВ.",
    uitzendNote: "Ти працюєш як тимчасовий працівник через кадрову агенцію — KVK не потрібен. Нижче на цій сторінці вкажи адресу і документ. BSN і податкову пільгу агенція запитає в тебе сама.",
    uitzendNoteZonderBsn: "Ти працюєш як тимчасовий працівник через кадрову агенцію — KVK не потрібен. Нижче на цій сторінці вкажи адресу і документ. Податкову пільгу ти узгоджуєш з агенцією.",
    home: "Домашня адреса",
    postal: "Поштовий індекс",
    house: "№ будинку",
    iban: "IBAN для виплат",
    identity: "Документ, що посвідчує особу",
    howIdentity: "Як ти хочеш підтвердити особу?",
    stripe: ["Швидко через Stripe (рекомендовано)", "Близько 2 хвилин з камерою телефона: документ + селфі, зазвичай схвалюється одразу."],
    upload: ["Завантажити фото самостійно", "Лицьовий бік, зворот і селфі; ми перевіримо."],
    stripeInfo: "Після “Надіслати перевірку” ти перейдеш на захищену сторінку Stripe. Там сфотографуєш ID-картку або паспорт та зробиш коротке селфі. Потім автоматично повернешся сюди.",
    docType: "Тип документа",
    docs: { PASSPORT: "Паспорт", ID_CARD: "ID-картка", DRIVERS_LICENSE: "Посвідчення водія" },
    docNumber: "Номер документа",
    validUntil: "Дійсний до",
    nameOnDoc: "Ім'я як у документі",
    photosInfo: "Три фото: лицьовий бік і зворот документа та селфі, щоб ми бачили, що це ви. Додаткове селфі з головою, трохи поверненою вбік, допомагає працівнику. Зробіть їх камерою або виберіть із галереї. Подбайте про гарне освітлення й чіткий текст.",
    photosInfoPaspoort: "Два фото: сторінка паспорта з фото (зворот паспорта не потрібен) і селфі. Додаткове селфі з головою, трохи поверненою вбік, допомагає працівнику. Зробіть їх камерою або виберіть із галереї. Подбайте про гарне освітлення й чіткий текст.",
    front: ["Лицьовий бік", "Бік документа з фото"],
    back: ["Зворот", "Бік без фото"],
    selfie: ["Селфі", "Дивись прямо в камеру"],
    selfie2: ["Селфі, голова вбік", "Поверніть голову трохи вбік"],
    pick: "Зробити або обрати фото",
    replace: "Замінити",
    processing: "Обробка…",
    missing: "Ще зроби або обери фото: {list}.",
    missingNames: { documentFront: "лицьовий бік", documentBack: "зворот", selfie: "селфі", selfie2: "селфі з головою вбік" },
    and: "і",
    tooBig: "Фото завеликі для надсилання. Спробуй ще раз — або обери менші фото.",
    failed: "Щось пішло не так. Спробуй ще раз.",
    offline: "Не вдалося надіслати перевірку. Перевір з'єднання.",
    submit: "Надіслати перевірку",
    toStripe: "Переходимо до Stripe…",
    checkingBusy: "Перевіряємо…",
    stripeNote: "Перевірку документа виконує Stripe (наш платіжний партнер), який безпечно обробляє твої дані. ZekerFlex отримує лише результат і ім'я з документа.",
    uploadNote: "Твої фото зберігаються ZekerFlex у зашифрованому вигляді й використовуються лише для цієї перевірки. Більше ніде не потрібно завантажувати документ.",
    later: { button: "Зберегти й продовжити пізніше", busy: "Збереження…", saved: "Збережено. Ви зможете продовжити саме звідси пізніше; особу все одно потрібно підтвердити, перш ніж відгукуватися на роботи.", hint: "Немає документа під рукою? Збережіть уже введене й поверніться пізніше.", failed: "Не вдалося зберегти. Перевірте поля й спробуйте ще раз.", savedKlaar: "Збережено. Угорі цієї сторінки видно, чого ще бракує." },
    err: {
      postal: "Введіть дійсний поштовий індекс, наприклад 1012 AB.",
      iban: "Цей IBAN недійсний. Перевірте номер рахунку.",
      kvk: "Номер KVK має 8 цифр.",
      vat: "Почніть із коду країни, наприклад PL1234567890.",
      docNumber: "Введіть номер документа (від 4 до 20 літер або цифр).",
      expiry: "Введіть дійсну дату, яка ще не минула.",
      name: "Введіть ім’я так, як у документі.",
      fix: "Перевірте поля, позначені червоним.",
    },
    result: "Результат",
    verified: "Підтверджено",
    rejected: "Відхилено",
    inReview: "На розгляді",
    company: "Підприємство",
    validated: "перевірено",
    notValidated: "не перевірено",
    checks: "Перевірки",
    retry: "Змінити дані та спробувати ще раз",
    help: "Потрібна допомога? support@zekerflex.com",
    toDashboard: "До мого кабінету",
    lezenBezig: "Зчитуємо код з вашого документа…",
    lezenGoed: "Зчитано з вашого документа",
    lezenNaam: "Ім'я",
    lezenNummer: "Номер документа",
    lezenGeldig: "Дійсний до",
    lezenCijfers: "Контрольні цифри збігаються. Ми заповнили номер і дату за вас.",
    lezenVerlopen: "За кодом на вашому документі термін його дії закінчився {datum}. Використайте дійсний паспорт або ID-картку.",
    lezenOnzeker: "Не вдалося надійно зчитати код унизу документа. Сфотографуйте ще раз: рівно згори, уся картка в кадрі, без відблисків. Можна також просто надіслати: тоді перевірить працівник.",
    scan: {
      optie: [
        "Автоматично через ZekerFlex",
        "Скануйте документ і зробіть селфі камерою. Ви одразу побачите, що ми зчитали.",
      ],
      info: "Після «Почати перевірку» відкриється сканування документа ZekerFlex. Ви фотографуєте документ і робите селфі камерою. Ми одразу зчитуємо документ і завершуємо перевірку.",
      starten: "Почати перевірку",
      titel: "Підтвердьте свою особу в ZekerFlex",
      punten: [
        "Ви фотографуєте ID-картку або паспорт, а потім робите селфі, щоб ми бачили, що це ви.",
        "Ми зчитуємо код на документі й порівнюємо селфі з фото в документі. Це відбувається на власному сервері ZekerFlex, а не в іншій компанії. Ми не створюємо й не зберігаємо профіль обличчя: з порівняння зберігаємо лише результат, поряд із фото, які може переглянути співробітник. Якщо результат недостатньо певний, перевірить співробітник.",
        "Ваші фото зберігаються в зашифрованому вигляді й використовуються лише для цієї перевірки. Ми ніколи не зберігаємо ваш BSN. Ви завжди можете попросити видалити ваші дані.",
      ],
      privacy: "Політика конфіденційності",
      extra: SCAN_EXTRA.uk,
      akkoord: "Погоджуюся й продовжую",
      annuleren: "Скасувати",
      kiesSoort: "Який документ ви використовуєте?",
      rijbewijsUitleg: "Так можна. Для оплачуваної роботи ми згодом попросимо ще ваш паспорт, ID-картку або документ про проживання — цього вимагає податкова служба Нідерландів (Belastingdienst).",
      stap: "Крок {n} з {totaal}",
      voor: { PASSPORT: "Сторінка паспорта з фото", ID_CARD: "Лицьовий бік ID-картки", DRIVERS_LICENSE: "Лицьовий бік посвідчення водія" },
      achter: { PASSPORT: "Зворотний бік паспорта", ID_CARD: "Зворотний бік ID-картки", DRIVERS_LICENSE: "Зворотний бік посвідчення водія" },
      kader: "Тримайте документ у рамці: рівно згори, чітко й без відблисків.",
      selfie: "Зробіть селфі",
      selfieUitleg: "Дивіться прямо в камеру, обличчя в овалі. Без кепки й сонцезахисних окулярів.",
      beweging: "Поверніть голову",
      bewegingUitleg: "Ще одне селфі, щоб ми бачили, що ви справді перед камерою. Повільно поверніть голову трохи вбік, ліворуч або праворуч. Камера сама зробить фото, щойно все буде добре.",
      live: {
        geenGezicht: "Тримайте обличчя в овалі",
        eenGezicht: "Переконайтеся, що в кадрі тільки ви",
        dichterbij: "Підійдіть трохи ближче",
        recht: "Дивіться прямо в камеру",
        goedRecht: "Добре, зробіть фото",
        draai: "Повільно поверніть голову трохи вбік",
        goedDraai: "Добре, не рухайтеся",
        teVer: "Поверніть голову трохи менше",
        knopOpnieuw: "Фото ще не вдалося ({reden}). Натисніть кнопку ще раз і повертайте голову до позначки.",
        draaiUitleg: "Повільно поверніть голову вбік, поки стрілка не дійде до зеленої позначки; фото зробиться автоматично",
        draaiTotHier: "до сюди",
        draaiStopWoord: "СТОП",
        draaiStop: "Стоп, залишайтеся так",
        draaiTerug: "Стоп, трохи назад до позначки",
        gelukt: "Готово",
        aftelKnop: "Старт, потім я поверну голову",
        aftellen: "Поверніть голову трохи вбік … {n}",
        nietRecht: "На цьому селфі ви не дивитеся прямо в камеру. Зробіть його ще раз і дивіться прямо.",
        geenGezichtFoto: "На цьому селфі не видно обличчя. Зробіть його ще раз, з обличчям в овалі.",
      },
      maakFoto: "Зробити фото",
      opnieuw: "Ще раз",
      gebruik: "Використати це",
      volgende: "Далі",
      geenCamera: "Не вдається відкрити камеру. Дозвольте доступ у браузері й спробуйте ще раз.",
      toch: "Все одно продовжити",
      anderDocument: "Вибрати інший документ",
      gegevens: "Перевірте свої дані",
      gegevensUitleg: "Не вдалося автоматично зчитати все з документа. Доповніть дані так, як вони вказані в документі.",
      afronden: "Завершити перевірку",
      bezig: "Перевіряємо ваші дані…",
      bezigUitleg: "Зазвичай це триває менше пів хвилини. Не закривайте цей екран.",
      goed: "Вашу особу підтверджено",
      review: "Ми розглядаємо вашу заявку",
      af: "Перевірка не вдалася",
      terug: "Назад до ZekerFlex",
      vorige: "Попередній крок",
      sluiten: "Закрити",
      mislukt: "Не вдалося надіслати. Перевірте з'єднання й спробуйте ще раз.",
      chipTitel: "Зчитайте чип документа",
      chipUitleg: "Це показує нам, що ваш документ справжній і підписаний державою. Це триває близько 10 секунд.",
      chipStart: "Зчитати чип",
      chipWacht: "Застосунок зчитує чип. Тримайте документ біля телефона; потім ви автоматично повернетеся сюди.",
      chipEcht: "Дані на чипі підписані державою й належать до документа, який ви відсканували.",
      chipNietEcht: "Не вдалося повністю підтвердити справжність чипа. Перевірить працівник; можна продовжувати.",
      chipFout: "Не вдалося зчитати чип. Зніміть чохол, повільно проведіть по задній панелі телефона й тримайте нерухомо, щойно він завібрує. Спробуйте ще раз.",
      chipAppHint: "Чи є в твоєму ID чи паспорті чип? Після фото сторони з кодом ти зчитуєш чип через NFC: швидше й безпечніше.",
      chipOverslaan: "Далі без чипа",
      indienen: "Надіслати",
      chipVooraf: "Ми також зчитаємо чип вашого документа: швидше й безпечніше. Це триває близько 10 секунд.",
      chipStap1: "Вийміть телефон із чохла.",
      chipStap2Kaart: "Прикладіть ID-картку рівно до середини задньої панелі телефона. Повільно посувайте її туди й назад, доки телефон не завібрує.",
      chipStap2Paspoort: "Покладіть телефон рівно на паспорт і повільно ведіть ним по передній і задній обкладинці, доки телефон не завібрує.",
      chipStap3: "Тримайте все нерухомо, доки застосунок не скаже, що готово.",
      chipStap4: "Не на металевому столі: тоді тримайте документ у руці.",
      chipStap5: "NFC вимкнено? Увімкніть його в налаштуваннях телефона.",
      chipDrieKeer: "Чип зараз не зчитується. Нічого страшного: ви продовжуєте без чипа, а ваші фото перевірять як звичайно.",
      telefoonOptie: "Продовжити на телефоні",
      telefoonTitel: "Відскануйте QR-код телефоном",
      telefoonUitleg: "Відкрийте камеру телефона й наведіть її на код. На телефоні ви сфотографуєте документ і зробите селфі; цей екран продовжить сам.",
      telefoonWacht: "Чекаємо на телефон…",
      telefoonVerbonden: "Телефон підключено. Зробіть фото на телефоні.",
      telefoonOntvangen: "Отримано з телефона. Завершуємо перевірку…",
      telefoonVerlopen: "Код застарів.",
      nieuweCode: "Новий код",
      ofHier: "Все ж тут, з вебкамерою",
      telHallo: "Привіт, {naam}! Зробіть тут фото для перевірки в ZekerFlex.",
      telKlaarTitel: "Готово! Поверніться до ноутбука",
      telKlaarUitleg: "Ваші фото надіслано безпечно. ZekerFlex завершить перевірку на ноутбуці. Можна закрити цей екран.",
      telOngeldig: "Це посилання недійсне. Створіть новий QR-код на ноутбуці.",
      telVersturen: "Надіслати на ноутбук",
      telAccountVraag: "Ви підтверджуєте свою особу для облікового запису ZekerFlex користувача {naam} ({email}). Це ваш власний обліковий запис?",
      telWaarschuwing: "Хтось інший надіслав вам це посилання? Тоді зупиніться. З вашим документом і селфі ця людина могла б видати себе за вас.",
      telJaMijn: "Так, це мій обліковий запис",
      telNietMijn: "Ні, це не мій обліковий запис",
      telGeweigerd: "Дякуємо. Посилання більше не працює, нічого не надіслано. Хтось намагається вас так обманути? Повідомте на support@zekerflex.com.",
      telAnderToestel: "Це посилання вже відкрито на іншому пристрої. Створіть новий QR-код на ноутбуці.",
      telefoonControle: "Це надійшло з вашого телефона. Усе правильно?",
      telefoonNaam: "Ім'я в документі",
      telefoonNummer: "Номер документа закінчується на",
      telefoonGeldigTot: "Дійсний до",
      telefoonKlopt: "Правильно, надіслати мою перевірку",
      telefoonKloptNiet: "Неправильно, почати знову",
      telefoonAnderToestel: "Увага: інший пристрій теж намагався відкрити цей код. Якщо ви не впізнаєте фото, виберіть 'Неправильно'.",
      telefoonVoorbeeldKlein: "Для вашого захисту ми показуємо фото тут маленькими й трохи розмитими. Ми отримуємо їх чіткими.",
      telefoonGeweigerd: "На телефоні вибрано 'Це не мій обліковий запис'. Нічого не надіслано.",
    },
  },
};

export const AUTH_DICTS: Record<Locale, AuthDict> = metMachineTalen({ nl, en, pl, ro, uk });

/**
 * Inloggen en aanmelden in elke taal (28 nov 2026, lib/i18n/domein.ts): de vijf handgemaakte talen direct, een machinetaal uit
 * zijn eigen bestand (lib/i18n/gen/auth.<taal>.ts) zodra iemand hem kiest. Server: `await AUTH.laad(locale)`; client:
 * `useDomein(AUTH, locale)`. AUTH_DICTS[locale] blijft werken, maar geeft een machinetaal het Engels.
 */
export const AUTH = maakDomein(AUTH_DICTS, AUTH_LADERS);

export function fill(s: string, vars: Record<string, string>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);
}
