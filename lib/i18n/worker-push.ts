import type { BasisLocale, Locale } from "@/lib/i18n/config";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";
import { isBasisLocale, serverVertaling } from "@/lib/i18n/serverteksten-lader";
import { voegSamen } from "@/lib/i18n/samenvoegen";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";
import { vulIn } from "@/lib/i18n/vul-in";
import { amsterdamClock, amsterdamParts } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Push texts to workers, in their own app language (lib/i18n/worker-locale.ts).
// Server-only (it reads FREELANCER_DICTS); never import into a client file.
// Amounts stay in Dutch euro notation ("€ 135,00"), the same as on the payslip.
// Machine-assisted translations: native-speaker review recommended.
// ---------------------------------------------------------------------------

export interface WorkerPushTexts {
  hours: string;
  approvedTitle: string;
  approvedPaid: (amount: string) => string;
  approvedSpeed: string;
  approvedPayroll: (week: string) => string;
  approvedAdvance: (amount: string, week: string) => string;
  /** klus van een uitzendpartner (lib/uitzend/partners-kern.ts): het bureau betaalt het loon */
  approvedPartner: string;
  /** klus in België (lib/belgie/klus-kern.ts): het bedrijf is de werkgever en betaalt het loon */
  approvedWerkgever: string;
  timeChangedTitle: (title: string) => string;
  timeChangedBody: (when: string) => string;
  cancelledTitle: (title: string) => string;
  cancelledBody: (when: string) => string;
  cancelledVoorafBody: (when: string) => string;
  tegenbodBedrijfBody: (bedrag: string) => string;
  tegenbodIngetrokkenBody: () => string;
  perHour: string;
  standbyTitle: (title: string) => string;
  standbyBody: (details: string) => string;
  replacementTitle: (title: string) => string;
  replacementBody: (name: string, when: string, branch: string) => string;
  claimApprovedTitle: string;
  claimApprovedBody: (title: string, amount: string) => string;
  claimRejectedTitle: string;
  employerClaimTitle: string;
  employerClaimBody: (title: string, amount: string) => string;
  employerWaivedTitle: string;
  employerWaivedBody: (title: string) => string;
  correctionTitle: string;
  correctionBody: (title: string, from: string, to: string) => string;
  noShowTitle: (title: string) => string;
  noShowBody: (title: string, branch: string) => string;
  selectedTitle: string;
  selectedBody: (title: string, branch: string, when: string) => string;
  dayTitle: string;
  dayBody: (title: string, branch: string, time: string) => string;
  soonTitle: string;
  soonBody: (title: string, branch: string, time: string) => string;
  startTitle: string;
  startBody: (title: string, branch: string) => string;
  /** de dienst is afgelopen: dien je uren in (lib/notifications/worker-push.ts, soort "end") */
  endTitle: string;
  endBody: (title: string, branch: string) => string;
  /** afhandeling van uren, geld, opkomst, beoordeling en documenten (lib/notifications/afhandel-push.ts, 9 dec 2026) */
  controleTitle: string;
  controleBody: (title: string) => string;
  uitspraakTitle: string;
  uitspraakBody: (title: string, hours: string) => string;
  betaaldTitle: string;
  betaaldBody: (amount: string) => string;
  betaalFoutTitle: string;
  betaalFoutBody: string;
  laatTitle: (title: string) => string;
  laatBody: (branch: string) => string;
  reviewTitle: string;
  reviewBody: (company: string, stars: string) => string;
  idAfTitle: string;
  idAfBody: string;
  docVerlooptTitle: string;
  werkrechtVerlooptBody: (land: string, datum: string) => string;
  certVerlooptBody: (naam: string, datum: string) => string;
  profileTitle: string;
  profileBody: string;
  declinedTitle: string;
  declinedBody: (title: string) => string;
  /** reactie vervallen: de klus begon zonder dat de opdrachtgever koos (lib/offers/expire.ts) */
  notChosenTitle: string;
  notChosenBody: (title: string) => string;
  /** reactie vervallen op het moment dat de werker zelf koos (lib/shifts/auto-intrekken.ts) */
  autoIngetrokkenTitle: string;
  autoIngetrokkenBody: (title: string) => string;
  /** nog ±6 uur kosteloos afzeggen (lib/shifts/afzeg-seintje.ts): titel met de klus, tekst met de grens (dag + tijd) */
  afzegBijnaTitle: (title: string) => string;
  afzegBijnaBody: (when: string) => string;
  /** reservebank: een aangenomen kracht zegde af, de plek is vrij (lib/reservebank/store.ts) */
  reserveVrijTitle: string;
  reserveVrijBody: (title: string) => string;
  /** een aangenomen kracht zoekt een vervanger: de reserves horen het als eersten (lib/reservebank) */
  reserveVervangTitle: string;
  reserveVervangBody: (title: string) => string;
  followTitle: (company: string) => string;
  followMore: (extraDays: number) => string;
  geoTitle: (hours: number) => string;
  geoBody: (title: string, city: string, km: string, time: string, amount: string) => string;
  /** spoedoproep (lib/spoed): push, sms/WhatsApp en de antwoorden op "1"/"2"/STOP */
  spoedTitle: (title: string) => string;
  spoedBody: (company: string, city: string, when: string, rate: string) => string;
  spoedSms: (title: string, company: string, city: string, when: string, rate: string, link: string) => string;
  spoedAccepted: (title: string, when: string, link: string) => string;
  spoedPending: (title: string) => string;
  spoedDeclined: string;
  spoedUnknown: string;
  spoedNone: string;
  spoedStopped: string;
  spoedFailed: (reason: string) => string;
  /** recht om te werken (lib/werkrecht): het document is nagekeken */
  werkrechtOkTitle: string;
  werkrechtOkBody: (land: string) => string;
  werkrechtAfTitle: string;
  werkrechtAfBody: (land: string, reden: string) => string;
  /** ID geverifieerd (lib/onboarding/id-geverifieerd.ts): alleen wat voor het ID geldt */
  idOkTitle: string;
  idOkBody: string;
  /** wat er na het ID nog moet: de eerste open stap (lib/onboarding/id-melding-volgende.ts); open is hooguit 4, dus in het Pools en Oekraïens de vorm voor 2–4 */
  idOkVolgende: (stap: string, open: number) => string;
  /** de KVK-controle van een werker is met de hand goedgekeurd (lib/kvk/goedgekeurd-melding.ts) */
  kvkOkTitle: string;
  kvkOkBody: string;
  /** een klusvoorstel van de matching (lib/notifications/dispatcher.ts): titel, en plek · stad · tarief · reistijd */
  offerTitle: (title: string) => string;
  offerBody: (plek: string, stad: string, tarief: string, minuten: number) => string;
  /** administratie-mijlpalen (lib/worker/milestone-push.ts); bij btw en KOR volgt de mijlpaaltekst in dezelfde taal */
  msBtwTitle: string;
  msUrenTitle: string;
  msUrenBody: string;
  msSpreidingTitle: string;
  msSpreidingBody: (headline: string) => string;
  msKorTitle: string;
  /** badge omhoog (lib/worker/stats-sync.ts) */
  badge: Record<"SILVER" | "GOLD" | "PLATINUM", { title: string; body: string }>;
  /** bedrijf geverifieerd: bevestig je klus (lib/company/verified.ts) */
  verifiedTitle: string;
  verifiedBody: (company: string, title: string) => string;
  /** uren invullen (lib/autopilot/actions.ts) */
  hoursReminderTitle: string;
  hoursReminderBody: (title: string, branch: string, time: string) => string;
  /** uitbetaling geblokkeerd door een onvolledig profiel (lib/timesheets/approve.ts) */
  payoutIncompleteTitle: string;
  payoutIncompleteBody: (reason: "iban" | "dest" | "pending") => string;
  /** uren staan klaar maar er is geen geldig KVK- of btw-nummer en geen KOR: de poort bij goedkeuren houdt ze tegen (lib/timesheets/approve.ts) */
  payoutBedrijfTitle: string;
  payoutBedrijfBody: string;
  /** kentekenherkenning bij de slagboom (lib/locatie/toegang.ts) */
  welcomeTitle: (venue: string) => string;
  welcomeBody: (plate: string) => string;
  /** testmelding (app/api/me/push/test) */
  testTitle: string;
  testBody: string;
  /** chat en bellen (lib/messaging/notify.ts) */
  callTitle: (name: string, video: boolean) => string;
  callBody: string;
  missedTitle: (name: string) => string;
  missedVideoBody: string;
  missedBody: string;
  newMessage: string;
  /** de knoppen onder een chatmelding (public/sw.js, 29 dec 2026): beantwoorden en als gelezen markeren */
  actieBeantwoorden: string;
  actieGelezen: string;
  /** "Herinner me hieraan" op een chatbericht (lib/messaging/herinnering.ts, 29 dec 2026) */
  herinneringTitel: string;
  herinneringVan: (naam: string) => string;
  herinneringBody: string;
  groepBelTitel: (naam: string, groep: string) => string;
  /** een afgezegde afspraak in de chat (lib/messaging/notify.ts) */
  afspraakAfgezegdTitle: (title: string) => string;
  afspraakAfgezegdBody: (name: string, when: string) => string;
  /** een bericht op je eigen werknummer (lib/telephony/lijn-server.ts): soort = terugbelverzoek | voicemail | sms */
  lijnTitle: (soort: "terugbelverzoek" | "voicemail" | "sms", van: string) => string;
  lijnBody: string;
  /** een bedrijf heeft je als favoriet gemarkeerd */
  favorietTitle: (company: string) => string;
  favorietBody: string;
  /** je staat op de reservebank van een klus */
  reserveTitle: (title: string) => string;
  reserveBody: (company: string, when: string) => string;
  /** annulering met reden (lib/shifts/cancel.ts) */
  cancelledReasonBody: (when: string, reden: string) => string;
  /** uitgekozen: je bent ingepland op een klus (lib/employer/candidate-card.ts) */
  uitgekozenTitle: (title: string) => string;
  uitgekozenBody: (company: string, when: string) => string;
  /** een bedrijf nodigt je persoonlijk uit voor een klus (lib/uitnodigingen/bedrijf.ts): titel met het bedrijf, tekst met klus en tijd */
  uitnodigingTitle: (company: string) => string;
  uitnodigingBody: (title: string, when: string) => string;
  /** aanbrengbonus verdiend: een bedrijf dat jij aanbracht heeft 8 goedgekeurde uren (lib/rewards/aanbrengbonus-server.ts) */
  aanbrengVerdiendTitle: (amount: string) => string;
  aanbrengVerdiendBody: (company: string, days: string) => string;
  /** "Eerder naar huis sturen" door het bedrijf (lib/timesheets/naar-huis.ts) */
  naarHuisTitle: (title: string) => string;
  naarHuisBody: (hours: string) => string;
  naarHuisUitzonderingBody: string;
  /** Het bedrijf zegt te laat af nadat je was uitgekozen: je krijgt een vergoeding (lib/claims/bedrijf-afzeggen.ts) */
  cancelledVergoedingBody: (when: string, amount: string) => string;
}

export const WORKER_PUSH: Record<BasisLocale, WorkerPushTexts> = {
  nl: {
    hours: "uur",
    approvedTitle: "✅ Je uren zijn goedgekeurd",
    approvedPaid: (a) => `${a} is onderweg naar je rekening.`,
    approvedSpeed: "Je uitbetaling volgt volgens de snelheid die je koos.",
    approvedPayroll: (w) => `Je loon volgt met de verloning van ${w}.`,
    approvedAdvance: (a, w) => `Je voorschot van ${a} is onderweg; de rest volgt met de verloning van ${w}.`,
    approvedPartner: "Je loon krijg je van het uitzendbureau waarvoor je werkte.",
    approvedWerkgever: "Je loon krijg je van het bedrijf waarvoor je werkte: dat is je werkgever.",
    timeChangedTitle: (t) => `Nieuwe tijd: ${t}`,
    timeChangedBody: (w) => `De opdrachtgever heeft je dienst verzet naar ${w}.`,
    cancelledTitle: (t) => `Geannuleerd: ${t}`,
    cancelledBody: (w) => `De opdrachtgever heeft je dienst van ${w} geannuleerd. Bekijk de klus voor de vergoeding.`,
    cancelledVoorafBody: (w) => `Deze klus van ${w} vervalt. Je hoeft er niet meer op te reageren.`,
    tegenbodBedrijfBody: (b) => `De opdrachtgever heeft je tegenbod aangepast naar ${b} per uur.`,
    tegenbodIngetrokkenBody: () => `De opdrachtgever heeft je tegenbod ingetrokken.`,
    perHour: "/u",
    standbyTitle: (t) => `⚡ Spoeddienst: ${t}`,
    standbyBody: (d) => `${d}. Je bent oproepbaar: wie het eerst aanneemt, heeft hem.`,
    replacementTitle: (t) => `Jij neemt de klus over: ${t}`,
    replacementBody: (n, w, b) => `${n} heeft jou gekozen als vervanger: ${w} bij ${b}. Bevestig je komst in de app.`,
    claimApprovedTitle: "Je annuleringsclaim is goedgekeurd",
    claimApprovedBody: (t, a) => `${t}: je ontvangt ${a} bij je eerstvolgende uitbetaling.`,
    claimRejectedTitle: "Je annuleringsclaim is afgewezen",
    employerClaimTitle: "De opdrachtgever claimt een vergoeding",
    employerClaimBody: (t, a) => `${t}: ${a} wegens te laat afzeggen of niet opdagen. Je krijgt hierover een factuur per mail.`,
    employerWaivedTitle: "Geen vergoeding geclaimd",
    employerWaivedBody: (t) => `De opdrachtgever ziet af van een vergoeding voor ${t}.`,
    correctionTitle: "Correctie op je uren voorgesteld",
    correctionBody: (t, f, to) => `${t}: ${f} → ${to} uur. Bekijk het en reageer in de app.`,
    noShowTitle: (t) => `Niet ingecheckt: ${t}`,
    noShowBody: (t, b) => `Je staat als niet opgekomen voor ${t} bij ${b}. Was je er wel? Stuur de opdrachtgever direct een bericht in de app.`,
    selectedTitle: "🎉 Je bent uitgekozen!",
    selectedBody: (t, b, w) => `${t} bij ${b}, ${w}. Bekijk de klus in de app.`,
    dayTitle: "📅 Morgen werken",
    dayBody: (t, b, tm) => `${t} bij ${b} begint morgen om ${tm}. Bereid je goed voor: check de route en je werkkleding.`,
    soonTitle: "⏰ Over 2 uur begint je klus",
    soonBody: (t, b, tm) => `${t} bij ${b} om ${tm}. Vertrek op tijd!`,
    startTitle: "▶️ Je klus begint nu",
    startBody: (t, b) => `${t} bij ${b}. Vergeet niet in te checken in de app.`,
    endTitle: "🏁 Je dienst zit erop",
    endBody: (t, b) => `${t} bij ${b}. Dien nu je uren in: hoe sneller jij ze indient, hoe sneller de opdrachtgever ze kan goedkeuren.`,
    controleTitle: "Je uren worden gecontroleerd",
    controleBody: (t) => `${t}: de opdrachtgever heeft ZekerFlex gevraagd om mee te kijken. Je hoeft niets te doen; je hoort de uitslag.`,
    uitspraakTitle: "Uitslag over je uren",
    uitspraakBody: (t, u) => `${t}: vastgesteld op ${u} uur. De opdrachtgever kan ze nu goedkeuren.`,
    betaaldTitle: "💶 Je geld is overgemaakt",
    betaaldBody: (a) => `${a} is onderweg naar je rekening.`,
    betaalFoutTitle: "Je uitbetaling is vertraagd",
    betaalFoutBody: "Het overmaken lukte niet meteen. Wij zijn ermee bezig; controleer intussen het rekeningnummer in je profiel.",
    laatTitle: (t) => `Nog niet ingecheckt: ${t}`,
    laatBody: (b) => `Je klus bij ${b} is begonnen. Check nu in de app in, of stuur de opdrachtgever een bericht als er iets is.`,
    reviewTitle: "⭐ Nieuwe beoordeling",
    reviewBody: (c, s) => `${c} gaf je ${s} van de 5 sterren.`,
    idAfTitle: "Je ID is niet goedgekeurd",
    idAfBody: "Je identiteitsbewijs kon niet worden goedgekeurd. Open de app en doe de controle opnieuw.",
    docVerlooptTitle: "Je document verloopt bijna",
    werkrechtVerlooptBody: (l, d) => `Je document om te mogen werken in ${l} is geldig tot ${d}. Upload op tijd een nieuw document, dan kun je blijven werken.`,
    certVerlooptBody: (n, d) => `${n} is geldig tot ${d}. Upload op tijd een nieuw document.`,
    profileTitle: "Je bent er bijna 👋",
    profileBody: "Vul je gegevens in om te beginnen — daarna kun je direct op klussen reageren.",
    declinedTitle: "Reactie niet gekozen",
    declinedBody: (t) => `Voor "${t}" is iemand anders gekozen. Er staan nog genoeg andere klussen voor je klaar.`,
    notChosenTitle: "Helaas niet uitgekozen",
    notChosenBody: (t) => `Voor "${t}" ben je deze keer niet gekozen. Zoek een andere klus: er staan er genoeg voor je klaar.`,
    autoIngetrokkenTitle: "Reactie automatisch ingetrokken",
    autoIngetrokkenBody: (t) => `Je reactie op "${t}" is automatisch ingetrokken, zoals je had ingesteld.`,
    afzegBijnaTitle: (t) => `⏳ Kosteloos afzeggen kan bijna niet meer: ${t}`,
    afzegBijnaBody: (w) => `Kun je toch niet? Zeg dan af vóór ${w}: tot dat moment kost het je niets. Kun je wel, dan hoef je niets te doen.`,
    reserveVrijTitle: "Je staat op de reservebank",
    reserveVrijBody: (t) => `Er is plek vrijgekomen bij "${t}"; het bedrijf kan je nu inplannen.`,
    reserveVervangTitle: "Vervanger gezocht, jij staat als reserve",
    reserveVervangBody: (t) => `Iemand zoekt een vervanger voor "${t}". Jij staat op de reservebank: open de klus om hem over te nemen.`,
    followTitle: (c) => `❤️ Nieuwe dienst bij ${c}`,
    followMore: (n) => ` (+${n} ${n === 1 ? "dag" : "dagen"})`,
    geoTitle: (h) => `📍 Klus dichtbij — begint over ${h} uur`,
    geoBody: (t, c, km, tm, a) => `${t} in ${c} (±${km} km), start ${tm} · €${a}/uur. Reageer snel in de app.`,
    spoedTitle: (t) => `⚡ Spoedoproep: ${t}`,
    spoedBody: (c, s, w, r) => `${c} in ${s} zoekt je nú: ${w} · ${r}. Open de app en neem aan.`,
    spoedSms: (t, c, s, w, r, l) => `SPOED ZekerFlex: ${c} zoekt ${t} in ${s}, ${w}, ${r}. Antwoord 1 = ik neem aan, 2 = nee. Info: ${l} (STOP = geen berichten meer)`,
    spoedAccepted: (t, w, l) => `Top, je staat ingepland: ${t}, ${w}. Details: ${l}`,
    spoedPending: (t) => `Je reactie op ${t} staat klaar; het bedrijf ziet hem en bevestigt.`,
    spoedDeclined: "Bedankt voor je antwoord, we zoeken verder. Tot de volgende keer!",
    spoedUnknown: "Antwoord 1 om de spoedklus aan te nemen of 2 om af te slaan.",
    spoedNone: "Er staat geen spoedklus meer voor je open. Kijk in de app voor klussen.",
    spoedStopped: "Oké, je krijgt geen sms of WhatsApp meer voor spoedklussen. Aanzetten kan in de app bij Account.",
    spoedFailed: (r) => `Dat lukte niet: ${r}`,
    werkrechtOkTitle: "Je document is goedgekeurd",
    werkrechtOkBody: (l) => `Je mag via ZekerFlex werken in ${l}. Je kunt diensten aannemen.`,
    werkrechtAfTitle: "Je document is afgewezen",
    werkrechtAfBody: (l, r) => `Werken in ${l}: ${r} Upload een nieuw document bij Verificatie.`,
    idOkTitle: "Je ID is geverifieerd",
    idOkBody: "Je kunt op klussen reageren zodra de rest van je aanmelding klopt. Een duidelijke foto en je werkervaring helpen opdrachtgevers je te kiezen.",
    idOkVolgende: (s, n) => (n <= 1 ? `Nog 1 stap: ${s}.` : `Nog ${n} stappen, eerst: ${s}.`),
    kvkOkTitle: "Je KVK-nummer is goedgekeurd",
    kvkOkBody: "We hebben je KVK-nummer gecontroleerd. Je kunt nu klussen aannemen.",
    offerTitle: (t) => `Nieuwe klus: ${t}`,
    offerBody: (p, c, r, m) => `${p}, ${c} · ${r} · ±${m} min reizen`,
    msBtwTitle: "🧾 Btw-aangifte bijna",
    msUrenTitle: "⏱️ 1.225 uur gehaald!",
    msUrenBody: "Je hebt het urencriterium gehaald — je komt in aanmerking voor de zelfstandigenaftrek. Bekijk wat dat voor je betekent.",
    msSpreidingTitle: "⚖️ Let op je spreiding over opdrachtgevers",
    msSpreidingBody: (h) => `Je omzet: ${h}. Werk ook voor andere opdrachtgevers, zodat je in lijn blijft met de Wet DBA.`,
    msKorTitle: "📊 Let op je KOR-grens",
    badge: {
      SILVER: { title: "🥈 Je bent nu Zilver", body: "Opdrachtgevers zien je zilveren badge en je krijgt een klein voordeel in de matching." },
      GOLD: { title: "🥇 Je bent nu Goud", body: "Voorrang in de matching: je komt eerder in beeld bij nieuwe diensten." },
      PLATINUM: { title: "💎 Je bent nu Platina", body: "De hoogste badge, met de meeste voorrang in de matching. Knap werk!" },
    },
    verifiedTitle: "Bedrijf gecontroleerd — je reactie kan bevestigd worden",
    verifiedBody: (c, t) => `${c} is gecontroleerd. Je reactie op "${t}" staat klaar: het bedrijf kan je nu inplannen.`,
    hoursReminderTitle: "🕒 Vul je uren in",
    hoursReminderBody: (t, b, tm) => `${t} bij ${b} (${tm}) — dien je uren in, dan kan de uitbetaling starten.`,
    payoutIncompleteTitle: "Vul je gegevens aan om uitbetaald te worden",
    payoutIncompleteBody: (r) =>
      `Je uren kunnen nog niet goedgekeurd en uitbetaald worden: ${r === "iban" ? "er staat nog geen geldig rekeningnummer (IBAN) op je profiel." : r === "dest" ? "er is nog geen uitbetaalbestemming op je profiel ingesteld." : "je rekeningnummer is recent gewijzigd en nog niet geverifieerd."} Vul je profiel 100% in (o.a. je bankrekening/IBAN).`,
    payoutBedrijfTitle: "Vul je bedrijfsgegevens in",
    payoutBedrijfBody: "Je uren staan klaar. Vul je KVK- of btw-nummer in (of de KOR), dan kan je opdrachtgever ze goedkeuren en krijg je je geld.",
    welcomeTitle: (v) => `👋 Welkom bij ${v}`,
    welcomeBody: (p) => `Je kenteken ${p} is herkend, de slagboom gaat open. Vergeet niet in te checken in de app.`,
    testTitle: "🔔 Testmelding van ZekerFlex",
    testBody: "Top — je meldingen werken. Zo krijg je straks een seintje bij een dienst die begint.",
    callTitle: (n, v) => (v ? `📹 ${n} belt je (video)` : `📞 ${n} belt je`),
    callBody: "Tik om op te nemen in ZekerFlex.",
    missedTitle: (n) => `Gemiste oproep van ${n}`,
    missedVideoBody: "📹 Videogesprek — tik om terug te bellen.",
    missedBody: "📞 Tik om terug te bellen.",
    newMessage: "Nieuw bericht",
    actieBeantwoorden: "Beantwoorden",
    actieGelezen: "Gelezen",
    herinneringTitel: "⏰ Herinnering",
    herinneringVan: (n) => `⏰ Herinnering: bericht van ${n}`,
    herinneringBody: "Tik om het bericht te bekijken.",
    groepBelTitel: (n, g) => `👥 ${n} belt in ${g}`,
    afspraakAfgezegdTitle: (t) => `📅 Afgezegd: ${t}`,
    afspraakAfgezegdBody: (n, w) => `${n} heeft de afspraak van ${w} afgezegd.`,
    lijnTitle: (s, v) => (s === "voicemail" ? `Voicemail van ${v}` : s === "sms" ? `Sms van ${v}` : `Terugbelverzoek van ${v}`),
    lijnBody: "Bekijk het bij je werknummer.",
    favorietTitle: (c) => `⭐ ${c} heeft je als favoriet`,
    favorietBody: "Je staat in hun lijst van vaste krachten.",
    reserveTitle: (t) => `📋 Je staat op de reservebank: ${t}`,
    reserveBody: (c, w) => `${c}, ${w}. Zegt iemand af, dan krijg jij als eerste een berichtje.`,
    cancelledReasonBody: (w, r) => `De opdrachtgever heeft je dienst van ${w} geannuleerd. Reden: ${r}`,
    uitgekozenTitle: (t) => `✅ Je bent uitgekozen: ${t}`,
    uitgekozenBody: (c, w) => `${c} heeft je ingepland voor ${w}. Zet hem in je agenda!`,
    uitnodigingTitle: (c) => `✉️ ${c} nodigt je persoonlijk uit`,
    uitnodigingBody: (t, w) => `${t}, ${w}. Bekijk de klus en laat weten of je kunt.`,
    aanbrengVerdiendTitle: (a) => `🎉 Je hebt ${a} aanbrengbonus verdiend`,
    aanbrengVerdiendBody: (c, d) => `${c} heeft 8 goedgekeurde uren. ZekerFlex maakt de bonus binnen ${d} dagen over naar je eigen rekening.`,
    naarHuisTitle: (t) => `🏠 Eerder naar huis: ${t}`,
    naarHuisBody: (h) => `Het bedrijf heeft je eerder naar huis gestuurd. Je krijgt de geplande ${h} uur betaald. Dien je uren in de app in.`,
    naarHuisUitzonderingBody: "Het bedrijf heeft je dienst beëindigd omdat je je niet kon legitimeren of een vereiste miste. Alleen je gewerkte uren worden betaald. Klopt dat niet? Zet het in je toelichting bij je uren.",
    cancelledVergoedingBody: (w, b) => `Het bedrijf heeft je dienst van ${w} te laat geannuleerd. Je krijgt ${b} vergoeding: het bedrijf krijgt een factuur en ZekerFlex maakt het bedrag over zodra het betaald is.`,
  },
  en: {
    hours: "hours",
    approvedTitle: "✅ Your hours have been approved",
    approvedPaid: (a) => `${a} is on its way to your account.`,
    approvedSpeed: "Your payout follows the speed you chose.",
    approvedPayroll: (w) => `Your wage follows with the payroll of ${w}.`,
    approvedAdvance: (a, w) => `Your advance of ${a} is on its way; the rest follows with the payroll of ${w}.`,
    approvedPartner: "Your wage is paid by the employment agency you worked for.",
    approvedWerkgever: "Your wage is paid by the company you worked for: it is your employer.",
    timeChangedTitle: (t) => `New time: ${t}`,
    timeChangedBody: (w) => `The client moved your shift to ${w}.`,
    cancelledTitle: (t) => `Cancelled: ${t}`,
    cancelledBody: (w) => `The client cancelled your shift on ${w}. Open the job to see your compensation.`,
    cancelledVoorafBody: (w) => `This shift on ${w} has been cancelled. You don't need to respond anymore.`,
    tegenbodBedrijfBody: (b) => `The client changed your counter-offer to ${b} per hour.`,
    tegenbodIngetrokkenBody: () => `The client withdrew your counter-offer.`,
    perHour: "/h",
    standbyTitle: (t) => `⚡ Urgent shift: ${t}`,
    standbyBody: (d) => `${d}. You're on standby: first to accept gets it.`,
    replacementTitle: (t) => `You're taking over: ${t}`,
    replacementBody: (n, w, b) => `${n} picked you as replacement: ${w} at ${b}. Confirm you're coming in the app.`,
    claimApprovedTitle: "Your cancellation claim was approved",
    claimApprovedBody: (t, a) => `${t}: you'll receive ${a} with your next payout.`,
    claimRejectedTitle: "Your cancellation claim was rejected",
    employerClaimTitle: "The client is claiming compensation",
    employerClaimBody: (t, a) => `${t}: ${a} for cancelling late or not showing up. You'll get an invoice by email.`,
    employerWaivedTitle: "No compensation claimed",
    employerWaivedBody: (t) => `The client waives compensation for ${t}.`,
    correctionTitle: "Correction to your hours proposed",
    correctionBody: (t, f, to) => `${t}: ${f} → ${to} hours. Review it and respond in the app.`,
    noShowTitle: (t) => `Not checked in: ${t}`,
    noShowBody: (t, b) => `You're marked as a no-show for ${t} at ${b}. Were you there? Message the client right away in the app.`,
    selectedTitle: "🎉 You've been selected!",
    selectedBody: (t, b, w) => `${t} at ${b}, ${w}. Open the job in the app.`,
    dayTitle: "📅 Working tomorrow",
    dayBody: (t, b, tm) => `${t} at ${b} starts tomorrow at ${tm}. Get ready: check your route and work clothes.`,
    soonTitle: "⏰ Your job starts in 2 hours",
    soonBody: (t, b, tm) => `${t} at ${b} at ${tm}. Leave on time!`,
    startTitle: "▶️ Your job starts now",
    startBody: (t, b) => `${t} at ${b}. Don't forget to check in in the app.`,
    endTitle: "🏁 Your shift is done",
    endBody: (t, b) => `${t} at ${b}. Submit your hours now: the sooner you do, the sooner the client can approve them.`,
    controleTitle: "Your hours are being reviewed",
    controleBody: (t) => `${t}: the client asked ZekerFlex to take a look. You don't need to do anything; we'll let you know the outcome.`,
    uitspraakTitle: "Decision on your hours",
    uitspraakBody: (t, u) => `${t}: set at ${u} hours. The client can now approve them.`,
    betaaldTitle: "💶 Your money has been sent",
    betaaldBody: (a) => `${a} is on its way to your account.`,
    betaalFoutTitle: "Your payout is delayed",
    betaalFoutBody: "The transfer didn't go through right away. We're on it; meanwhile, check the bank account number in your profile.",
    laatTitle: (t) => `Not checked in yet: ${t}`,
    laatBody: (b) => `Your job at ${b} has started. Check in in the app now, or message the client if something is wrong.`,
    reviewTitle: "⭐ New review",
    reviewBody: (c, s) => `${c} gave you ${s} out of 5 stars.`,
    idAfTitle: "Your ID was not approved",
    idAfBody: "Your identity document could not be approved. Open the app and do the check again.",
    docVerlooptTitle: "Your document expires soon",
    werkrechtVerlooptBody: (l, d) => `Your document for working in ${l} is valid until ${d}. Upload a new one in time so you can keep working.`,
    certVerlooptBody: (n, d) => `${n} is valid until ${d}. Upload a new one in time.`,
    profileTitle: "Almost there 👋",
    profileBody: "Fill in your details to get started — then you can respond to jobs right away.",
    declinedTitle: "Response not chosen",
    declinedBody: (t) => `Someone else was chosen for "${t}". There are plenty of other jobs waiting for you.`,
    notChosenTitle: "Not selected this time",
    notChosenBody: (t) => `You were not chosen for "${t}" this time. Find another job: there are plenty waiting for you.`,
    autoIngetrokkenTitle: "Response withdrawn automatically",
    autoIngetrokkenBody: (t) => `Your response to "${t}" was withdrawn automatically, as you had set it to.`,
    afzegBijnaTitle: (t) => `⏳ Free cancellation ends soon: ${t}`,
    afzegBijnaBody: (w) => `Can't make it after all? Cancel before ${w}: until then it costs you nothing. If you can make it, you don't need to do anything.`,
    reserveVrijTitle: "You are on the reserve list",
    reserveVrijBody: (t) => `A spot has opened up at "${t}"; the company can schedule you now.`,
    reserveVervangTitle: "Replacement wanted, you are on the reserve list",
    reserveVervangBody: (t) => `Someone is looking for a replacement for "${t}". You are on the reserve list: open the job to take it over.`,
    followTitle: (c) => `❤️ New shift at ${c}`,
    followMore: (n) => ` (+${n} ${n === 1 ? "day" : "days"})`,
    geoTitle: (h) => `📍 Job nearby — starts in ${h} ${h === 1 ? "hour" : "hours"}`,
    geoBody: (t, c, km, tm, a) => `${t} in ${c} (±${km} km), starts ${tm} · €${a}/hour. Respond quickly in the app.`,
    spoedTitle: (t) => `⚡ Urgent call: ${t}`,
    spoedBody: (c, s, w, r) => `${c} in ${s} needs you now: ${w} · ${r}. Open the app and accept.`,
    spoedSms: (t, c, s, w, r, l) => `URGENT ZekerFlex: ${c} needs ${t} in ${s}, ${w}, ${r}. Reply 1 = I'll take it, 2 = no. Info: ${l} (STOP = no more messages)`,
    spoedAccepted: (t, w, l) => `Great, you're scheduled: ${t}, ${w}. Details: ${l}`,
    spoedPending: (t) => `Your response to ${t} is ready; the company sees it and confirms.`,
    spoedDeclined: "Thanks for replying, we'll keep looking. See you next time!",
    spoedUnknown: "Reply 1 to take the urgent job or 2 to decline.",
    spoedNone: "There is no open urgent job for you right now. Check the app for jobs.",
    spoedStopped: "OK, you will no longer get SMS or WhatsApp for urgent jobs. You can turn it back on in the app under Account.",
    spoedFailed: (r) => `That didn't work: ${r}`,
    werkrechtOkTitle: "Your document has been approved",
    werkrechtOkBody: (l) => `You may work in ${l} through ZekerFlex. You can now accept shifts.`,
    werkrechtAfTitle: "Your document was rejected",
    werkrechtAfBody: (l, r) => `Working in ${l}: ${r} Upload a new document under Verification.`,
    idOkTitle: "Your ID has been verified",
    idOkBody: "You can respond to jobs as soon as the rest of your sign-up is in order. A clear photo and your work experience help clients choose you.",
    idOkVolgende: (s, n) => (n <= 1 ? `1 step to go: ${s}.` : `${n} steps to go, first: ${s}.`),
    kvkOkTitle: "Your KVK number has been approved",
    kvkOkBody: "We have checked your KVK number. You can now take on jobs.",
    offerTitle: (t) => `New job: ${t}`,
    offerBody: (p, c, r, m) => `${p}, ${c} · ${r} · ~${m} min travel`,
    msBtwTitle: "🧾 VAT return due soon",
    msUrenTitle: "⏱️ 1,225 hours reached!",
    msUrenBody: "You've reached the hours criterion — you qualify for the self-employed deduction. See what that means for you.",
    msSpreidingTitle: "⚖️ Mind your spread across clients",
    msSpreidingBody: (h) => `Your revenue: ${h}. Work for other clients too, so you stay in line with the Wet DBA.`,
    msKorTitle: "📊 Mind your KOR limit",
    badge: {
      SILVER: { title: "🥈 You're now Silver", body: "Clients see your silver badge and you get a small advantage in matching." },
      GOLD: { title: "🥇 You're now Gold", body: "Priority in matching: you show up sooner for new shifts." },
      PLATINUM: { title: "💎 You're now Platinum", body: "The highest badge, with the most priority in matching. Great work!" },
    },
    verifiedTitle: "Company checked — your response can be confirmed",
    verifiedBody: (c, t) => `${c} has been checked. Your response to "${t}" is ready: the company can now schedule you.`,
    hoursReminderTitle: "🕒 Fill in your hours",
    hoursReminderBody: (t, b, tm) => `${t} at ${b} (${tm}) — submit your hours so the payout can start.`,
    payoutIncompleteTitle: "Complete your details to get paid",
    payoutIncompleteBody: (r) =>
      `Your hours can't be approved and paid yet: ${r === "iban" ? "there is no valid bank account (IBAN) on your profile yet." : r === "dest" ? "no payout destination is set on your profile yet." : "your bank account was changed recently and isn't verified yet."} Complete your profile 100% (including your bank account/IBAN).`,
    payoutBedrijfTitle: "Enter your business details",
    payoutBedrijfBody: "Your hours are ready. Enter your KVK or VAT number (or the KOR), then your client can approve them and you get your money.",
    welcomeTitle: (v) => `👋 Welcome to ${v}`,
    welcomeBody: (p) => `Your licence plate ${p} was recognised, the barrier is opening. Don't forget to check in in the app.`,
    testTitle: "🔔 Test notification from ZekerFlex",
    testBody: "Great — your notifications work. This is how you'll be alerted when a shift is about to start.",
    callTitle: (n, v) => (v ? `📹 ${n} is calling you (video)` : `📞 ${n} is calling you`),
    callBody: "Tap to answer in ZekerFlex.",
    missedTitle: (n) => `Missed call from ${n}`,
    missedVideoBody: "📹 Video call — tap to call back.",
    missedBody: "📞 Tap to call back.",
    newMessage: "New message",
    actieBeantwoorden: "Reply",
    actieGelezen: "Mark as read",
    herinneringTitel: "⏰ Reminder",
    herinneringVan: (n) => `⏰ Reminder: message from ${n}`,
    herinneringBody: "Tap to view the message.",
    groepBelTitel: (n, g) => `👥 ${n} is calling in ${g}`,
    afspraakAfgezegdTitle: (t) => `📅 Cancelled: ${t}`,
    afspraakAfgezegdBody: (n, w) => `${n} cancelled the event on ${w}.`,
    lijnTitle: (s, v) => (s === "voicemail" ? `Voicemail from ${v}` : s === "sms" ? `Text from ${v}` : `Call-back request from ${v}`),
    lijnBody: "See it at your work number.",
    favorietTitle: (c) => `⭐ ${c} added you as a favourite`,
    favorietBody: "You're on their list of regular workers.",
    reserveTitle: (t) => `📋 You're on the reserve bench: ${t}`,
    reserveBody: (c, w) => `${c}, ${w}. If someone cancels, you'll be the first to hear.`,
    cancelledReasonBody: (w, r) => `The client cancelled your shift on ${w}. Reason: ${r}`,
    uitgekozenTitle: (t) => `✅ You've been selected: ${t}`,
    uitgekozenBody: (c, w) => `${c} scheduled you for ${w}. Add it to your calendar!`,
    uitnodigingTitle: (c) => `✉️ ${c} personally invited you`,
    uitnodigingBody: (t, w) => `${t}, ${w}. View the job and let them know if you can make it.`,
    aanbrengVerdiendTitle: (a) => `🎉 You earned a ${a} referral bonus`,
    aanbrengVerdiendBody: (c, d) => `${c} has 8 approved hours. ZekerFlex will transfer the bonus to your own account within ${d} days.`,
    naarHuisTitle: (t) => `🏠 Sent home early: ${t}`,
    naarHuisBody: (h) => `The client sent you home early. You will be paid the planned ${h} hours. Submit your hours in the app.`,
    naarHuisUitzonderingBody: "The client ended your shift because you could not show ID or lacked a requirement. Only the hours you worked are paid. Not right? Say so in the note with your hours.",
    cancelledVergoedingBody: (w, b) => `The client cancelled your shift on ${w} too late. You get ${b} in compensation: the client receives an invoice and ZekerFlex transfers the amount once it has been paid.`,
  },
  pl: {
    hours: "godz.",
    approvedTitle: "✅ Twoje godziny zostały zatwierdzone",
    approvedPaid: (a) => `${a} jest w drodze na Twoje konto.`,
    approvedSpeed: "Wypłata nastąpi zgodnie z wybraną przez Ciebie szybkością.",
    approvedPayroll: (w) => `Wynagrodzenie otrzymasz z listą płac za ${w}.`,
    approvedAdvance: (a, w) => `Twoja zaliczka ${a} jest w drodze; reszta przyjdzie z listą płac za ${w}.`,
    approvedPartner: "Wynagrodzenie wypłaci agencja pracy, dla której pracowałeś.",
    approvedWerkgever: "Wynagrodzenie wypłaci firma, dla której pracowałeś: to ona jest Twoim pracodawcą.",
    timeChangedTitle: (t) => `Nowa godzina: ${t}`,
    timeChangedBody: (w) => `Zleceniodawca przesunął Twoją zmianę na ${w}.`,
    cancelledTitle: (t) => `Odwołano: ${t}`,
    cancelledBody: (w) => `Zleceniodawca odwołał Twoją zmianę ${w}. Otwórz zlecenie, aby zobaczyć rekompensatę.`,
    cancelledVoorafBody: (w) => `Ta zmiana ${w} została odwołana. Nie musisz już odpowiadać.`,
    tegenbodBedrijfBody: (b) => `Zleceniodawca zmienił Twoją propozycję na ${b} za godzinę.`,
    tegenbodIngetrokkenBody: () => `Zleceniodawca wycofał Twoją propozycję.`,
    perHour: "/godz.",
    standbyTitle: (t) => `⚡ Pilna zmiana: ${t}`,
    standbyBody: (d) => `${d}. Jesteś w trybie gotowości: kto pierwszy przyjmie, ten dostaje.`,
    replacementTitle: (t) => `Przejmujesz zlecenie: ${t}`,
    replacementBody: (n, w, b) => `${n} wybrał(a) Cię na zastępstwo: ${w} w ${b}. Potwierdź przyjście w aplikacji.`,
    claimApprovedTitle: "Twoje roszczenie za odwołanie zostało zatwierdzone",
    claimApprovedBody: (t, a) => `${t}: otrzymasz ${a} przy najbliższej wypłacie.`,
    claimRejectedTitle: "Twoje roszczenie za odwołanie zostało odrzucone",
    employerClaimTitle: "Zleceniodawca żąda rekompensaty",
    employerClaimBody: (t, a) => `${t}: ${a} za zbyt późne odwołanie lub nieobecność. Fakturę otrzymasz e-mailem.`,
    employerWaivedTitle: "Bez żądania rekompensaty",
    employerWaivedBody: (t) => `Zleceniodawca rezygnuje z rekompensaty za ${t}.`,
    correctionTitle: "Zaproponowano korektę Twoich godzin",
    correctionBody: (t, f, to) => `${t}: ${f} → ${to} godz. Sprawdź i odpowiedz w aplikacji.`,
    noShowTitle: (t) => `Brak zameldowania: ${t}`,
    noShowBody: (t, b) => `Masz status nieobecności na ${t} w ${b}. Byłeś(-aś) na miejscu? Napisz od razu do zleceniodawcy w aplikacji.`,
    selectedTitle: "🎉 Zostałeś(-aś) wybrany(-a)!",
    selectedBody: (t, b, w) => `${t} w ${b}, ${w}. Zobacz zlecenie w aplikacji.`,
    dayTitle: "📅 Jutro pracujesz",
    dayBody: (t, b, tm) => `${t} w ${b} zaczyna się jutro o ${tm}. Przygotuj się: sprawdź trasę i strój roboczy.`,
    soonTitle: "⏰ Twoje zlecenie zaczyna się za 2 godziny",
    soonBody: (t, b, tm) => `${t} w ${b} o ${tm}. Wyjdź na czas!`,
    startTitle: "▶️ Twoje zlecenie zaczyna się teraz",
    startBody: (t, b) => `${t} w ${b}. Nie zapomnij zameldować się w aplikacji.`,
    endTitle: "🏁 Zmiana zakończona",
    endBody: (t, b) => `${t} w ${b}. Wyślij teraz swoje godziny: im szybciej to zrobisz, tym szybciej zleceniodawca je zatwierdzi.`,
    controleTitle: "Twoje godziny są sprawdzane",
    controleBody: (t) => `${t}: zleceniodawca poprosił ZekerFlex o sprawdzenie. Nie musisz nic robić; damy Ci znać o wyniku.`,
    uitspraakTitle: "Decyzja w sprawie Twoich godzin",
    uitspraakBody: (t, u) => `${t}: ustalono ${u} godz. Zleceniodawca może je teraz zatwierdzić.`,
    betaaldTitle: "💶 Twoje pieniądze zostały wysłane",
    betaaldBody: (a) => `${a} jest w drodze na Twoje konto.`,
    betaalFoutTitle: "Twoja wypłata jest opóźniona",
    betaalFoutBody: "Przelew nie powiódł się od razu. Zajmujemy się tym; w międzyczasie sprawdź numer konta w swoim profilu.",
    laatTitle: (t) => `Jeszcze nie zameldowano: ${t}`,
    laatBody: (b) => `Twoje zlecenie w ${b} już się zaczęło. Zamelduj się teraz w aplikacji albo napisz do zleceniodawcy, jeśli coś się stało.`,
    reviewTitle: "⭐ Nowa opinia",
    reviewBody: (c, s) => `${c} dał(a) Ci ${s} na 5 gwiazdek.`,
    idAfTitle: "Twój dokument tożsamości nie został zatwierdzony",
    idAfBody: "Nie udało się zatwierdzić Twojego dokumentu tożsamości. Otwórz aplikację i przejdź weryfikację ponownie.",
    docVerlooptTitle: "Twój dokument wkrótce wygasa",
    werkrechtVerlooptBody: (l, d) => `Twój dokument uprawniający do pracy (${l}) jest ważny do ${d}. Prześlij nowy na czas, aby móc dalej pracować.`,
    certVerlooptBody: (n, d) => `${n}: ważne do ${d}. Prześlij nowy dokument na czas.`,
    profileTitle: "Już prawie 👋",
    profileBody: "Uzupełnij swoje dane, aby zacząć — potem od razu możesz reagować na zlecenia.",
    declinedTitle: "Twoja odpowiedź nie została wybrana",
    declinedBody: (t) => `Do „${t}” wybrano kogoś innego. Czeka na Ciebie wiele innych zleceń.`,
    notChosenTitle: "Tym razem nie wybrano",
    notChosenBody: (t) => `Tym razem nie wybrano Cię do „${t}”. Znajdź inne zlecenie: czeka na Ciebie wiele innych.`,
    autoIngetrokkenTitle: "Odpowiedź wycofana automatycznie",
    autoIngetrokkenBody: (t) => `Twoja odpowiedź na „${t}” została automatycznie wycofana, tak jak ustawiłeś(-aś).`,
    afzegBijnaTitle: (t) => `⏳ Bezpłatne odwołanie wkrótce się kończy: ${t}`,
    afzegBijnaBody: (w) => `Jednak nie możesz? Odwołaj przed ${w}: do tego czasu nic Cię to nie kosztuje. Jeśli możesz, nie musisz nic robić.`,
    reserveVrijTitle: "Jesteś na liście rezerwowej",
    reserveVrijBody: (t) => `Zwolniło się miejsce przy „${t}”; firma może Cię teraz zaplanować.`,
    reserveVervangTitle: "Szukają zastępstwa, jesteś na liście rezerwowej",
    reserveVervangBody: (t) => `Ktoś szuka zastępstwa do „${t}”. Jesteś na liście rezerwowej: otwórz zlecenie, aby je przejąć.`,
    followTitle: (c) => `❤️ Nowa zmiana w ${c}`,
    followMore: (n) => ` (+${n} ${n === 1 ? "dzień" : "dni"})`,
    geoTitle: (h) => `📍 Zlecenie w pobliżu — zaczyna się za ${h} godz.`,
    geoBody: (t, c, km, tm, a) => `${t} w ${c} (±${km} km), start ${tm} · €${a}/godz. Odpowiedz szybko w aplikacji.`,
    spoedTitle: (t) => `⚡ Pilne wezwanie: ${t}`,
    spoedBody: (c, s, w, r) => `${c} w ${s} potrzebuje Cię teraz: ${w} · ${r}. Otwórz aplikację i przyjmij.`,
    spoedSms: (t, c, s, w, r, l) => `PILNE ZekerFlex: ${c} szuka ${t} w ${s}, ${w}, ${r}. Odpowiedz 1 = biorę, 2 = nie. Info: ${l} (STOP = koniec wiadomości)`,
    spoedAccepted: (t, w, l) => `Super, jesteś zaplanowany: ${t}, ${w}. Szczegóły: ${l}`,
    spoedPending: (t) => `Twoja odpowiedź na ${t} czeka; firma ją zobaczy i potwierdzi.`,
    spoedDeclined: "Dziękujemy za odpowiedź, szukamy dalej. Do następnego razu!",
    spoedUnknown: "Odpowiedz 1, aby przyjąć pilne zlecenie, lub 2, aby odmówić.",
    spoedNone: "Nie ma teraz otwartego pilnego zlecenia dla Ciebie. Sprawdź zlecenia w aplikacji.",
    spoedStopped: "OK, nie będziesz już dostawać SMS-ów ani WhatsAppa o pilnych zleceniach. Włączysz to ponownie w aplikacji w Koncie.",
    spoedFailed: (r) => `Nie udało się: ${r}`,
    werkrechtOkTitle: "Twój dokument został zatwierdzony",
    werkrechtOkBody: (l) => `Możesz pracować przez ZekerFlex w kraju: ${l}. Możesz już przyjmować zlecenia.`,
    werkrechtAfTitle: "Twój dokument został odrzucony",
    werkrechtAfBody: (l, r) => `Praca w kraju ${l}: ${r} Prześlij nowy dokument w sekcji Weryfikacja.`,
    idOkTitle: "Twój dokument został zweryfikowany",
    idOkBody: "Możesz odpowiadać na zlecenia, gdy reszta Twojej rejestracji będzie w porządku. Wyraźne zdjęcie i doświadczenie zawodowe pomagają zleceniodawcom Cię wybrać.",
    idOkVolgende: (s, n) => (n <= 1 ? `Został 1 krok: ${s}.` : `Zostały ${n} kroki, najpierw: ${s}.`),
    kvkOkTitle: "Twój numer KVK został zatwierdzony",
    kvkOkBody: "Sprawdziliśmy Twój numer KVK. Teraz możesz przyjmować zlecenia.",
    offerTitle: (t) => `Nowe zlecenie: ${t}`,
    offerBody: (p, c, r, m) => `${p}, ${c} · ${r} · ok. ${m} min dojazdu`,
    msBtwTitle: "🧾 Zbliża się deklaracja VAT",
    msUrenTitle: "⏱️ Osiągnięto 1225 godzin!",
    msUrenBody: "Kryterium godzin zostało spełnione — kwalifikujesz się do ulgi dla samozatrudnionych. Zobacz, co to dla Ciebie oznacza.",
    msSpreidingTitle: "⚖️ Uwaga na rozłożenie zleceniodawców",
    msSpreidingBody: (h) => `Twój obrót: ${h}. Pracuj też dla innych zleceniodawców, aby zachować zgodność z Wet DBA.`,
    msKorTitle: "📊 Uwaga na limit KOR",
    badge: {
      SILVER: { title: "🥈 Masz teraz Srebro", body: "Zleceniodawcy widzą Twoją srebrną odznakę, a Ty zyskujesz małą przewagę w dopasowaniu." },
      GOLD: { title: "🥇 Masz teraz Złoto", body: "Pierwszeństwo w dopasowaniu: szybciej pojawiasz się przy nowych zleceniach." },
      PLATINUM: { title: "💎 Masz teraz Platynę", body: "Najwyższa odznaka z największym pierwszeństwem w dopasowaniu. Świetna robota!" },
    },
    verifiedTitle: "Firma sprawdzona — Twoją odpowiedź można potwierdzić",
    verifiedBody: (c, t) => `${c} została sprawdzona. Twoja odpowiedź na „${t}” czeka: firma może Cię teraz wpisać do grafiku.`,
    hoursReminderTitle: "🕒 Uzupełnij godziny",
    hoursReminderBody: (t, b, tm) => `${t} w ${b} (${tm}) — wyślij godziny, aby wypłata mogła ruszyć.`,
    payoutIncompleteTitle: "Uzupełnij dane, aby dostać wypłatę",
    payoutIncompleteBody: (r) =>
      `Twoje godziny nie mogą jeszcze zostać zatwierdzone i wypłacone: ${r === "iban" ? "w Twoim profilu nie ma jeszcze prawidłowego numeru konta (IBAN)." : r === "dest" ? "w Twoim profilu nie ustawiono jeszcze miejsca wypłaty." : "Twój numer konta został niedawno zmieniony i nie jest jeszcze zweryfikowany."} Uzupełnij profil w 100% (m.in. konto bankowe/IBAN).`,
    payoutBedrijfTitle: "Wpisz dane swojej firmy",
    payoutBedrijfBody: "Twoje godziny czekają. Wpisz numer KVK lub numer VAT (albo KOR), wtedy zleceniodawca może je zatwierdzić i dostaniesz pieniądze.",
    welcomeTitle: (v) => `👋 Witamy w ${v}`,
    welcomeBody: (p) => `Twoja tablica ${p} została rozpoznana, szlaban się otwiera. Pamiętaj, aby zameldować się w aplikacji.`,
    testTitle: "🔔 Powiadomienie testowe od ZekerFlex",
    testBody: "Świetnie — powiadomienia działają. Tak dostaniesz sygnał, gdy zlecenie się zaczyna.",
    callTitle: (n, v) => (v ? `📹 ${n} dzwoni do Ciebie (wideo)` : `📞 ${n} dzwoni do Ciebie`),
    callBody: "Stuknij, aby odebrać w ZekerFlex.",
    missedTitle: (n) => `Nieodebrane połączenie od ${n}`,
    missedVideoBody: "📹 Rozmowa wideo — stuknij, aby oddzwonić.",
    missedBody: "📞 Stuknij, aby oddzwonić.",
    newMessage: "Nowa wiadomość",
    actieBeantwoorden: "Odpowiedz",
    actieGelezen: "Oznacz jako przeczytane",
    herinneringTitel: "⏰ Przypomnienie",
    herinneringVan: (n) => `⏰ Przypomnienie: wiadomość od ${n}`,
    herinneringBody: "Dotknij, aby zobaczyć wiadomość.",
    groepBelTitel: (n, g) => `👥 ${n} dzwoni w grupie ${g}`,
    afspraakAfgezegdTitle: (t) => `📅 Odwołane: ${t}`,
    afspraakAfgezegdBody: (n, w) => `Wydarzenie (${w}) odwołane przez: ${n}.`,
    lijnTitle: (s, v) => (s === "voicemail" ? `Poczta głosowa od ${v}` : s === "sms" ? `SMS od ${v}` : `Prośba o oddzwonienie od ${v}`),
    lijnBody: "Zobacz przy swoim numerze służbowym.",
    favorietTitle: (c) => `⭐ ${c} dodał(a) Cię do ulubionych`,
    favorietBody: "Jesteś na ich liście stałych pracowników.",
    reserveTitle: (t) => `📋 Jesteś na liście rezerwowej: ${t}`,
    reserveBody: (c, w) => `${c}, ${w}. Jeśli ktoś zrezygnuje, jako pierwszy(a) dostaniesz wiadomość.`,
    cancelledReasonBody: (w, r) => `Zleceniodawca anulował Twoją zmianę z dnia ${w}. Powód: ${r}`,
    uitgekozenTitle: (t) => `✅ Zostałeś(aś) wybrany(a): ${t}`,
    uitgekozenBody: (c, w) => `${c} wpisał(a) Cię na ${w}. Dodaj do kalendarza!`,
    uitnodigingTitle: (c) => `✉️ ${c} zaprasza Cię osobiście`,
    uitnodigingBody: (t, w) => `${t}, ${w}. Zobacz zlecenie i daj znać, czy możesz.`,
    aanbrengVerdiendTitle: (a) => `🎉 Zarobiłeś ${a} premii za polecenie`,
    aanbrengVerdiendBody: (c, d) => `${c} ma 8 zatwierdzonych godzin. ZekerFlex przeleje premię na Twoje konto w ciągu ${d} dni.`,
    naarHuisTitle: (t) => `🏠 Wcześniej do domu: ${t}`,
    naarHuisBody: (h) => `Firma wysłała Cię wcześniej do domu. Otrzymasz zapłatę za zaplanowane ${h} godz. Zgłoś swoje godziny w aplikacji.`,
    naarHuisUitzonderingBody: "Firma zakończyła Twoją zmianę, ponieważ nie mogłeś(-aś) się wylegitymować lub nie spełniałeś(-aś) wymagania. Płacone są tylko przepracowane godziny. Nie zgadza się? Napisz to w uwadze do godzin.",
    cancelledVergoedingBody: (w, b) => `Zleceniodawca za późno odwołał Twoją zmianę z dnia ${w}. Otrzymasz ${b} rekompensaty: firma dostaje fakturę, a ZekerFlex przeleje kwotę, gdy tylko zostanie opłacona.`,
  },
  ro: {
    hours: "ore",
    approvedTitle: "✅ Orele tale au fost aprobate",
    approvedPaid: (a) => `${a} este pe drum spre contul tău.`,
    approvedSpeed: "Plata urmează viteza pe care ai ales-o.",
    approvedPayroll: (w) => `Salariul vine cu statul de plată din ${w}.`,
    approvedAdvance: (a, w) => `Avansul tău de ${a} este pe drum; restul vine cu statul de plată din ${w}.`,
    approvedPartner: "Salariul îl primești de la agenția de muncă pentru care ai lucrat.",
    approvedWerkgever: "Salariul îl primești de la firma pentru care ai lucrat: ea este angajatorul tău.",
    timeChangedTitle: (t) => `Oră nouă: ${t}`,
    timeChangedBody: (w) => `Clientul ți-a mutat tura la ${w}.`,
    cancelledTitle: (t) => `Anulat: ${t}`,
    cancelledBody: (w) => `Clientul ți-a anulat tura din ${w}. Deschide jobul pentru compensație.`,
    cancelledVoorafBody: (w) => `Tura din ${w} a fost anulată. Nu mai trebuie să răspunzi.`,
    tegenbodBedrijfBody: (b) => `Clientul ți-a schimbat contraoferta la ${b} pe oră.`,
    tegenbodIngetrokkenBody: () => `Clientul ți-a retras contraoferta.`,
    perHour: "/oră",
    standbyTitle: (t) => `⚡ Tură urgentă: ${t}`,
    standbyBody: (d) => `${d}. Ești în standby: primul care acceptă o primește.`,
    replacementTitle: (t) => `Preiei jobul: ${t}`,
    replacementBody: (n, w, b) => `${n} te-a ales ca înlocuitor: ${w} la ${b}. Confirmă prezența în aplicație.`,
    claimApprovedTitle: "Cererea ta de compensație a fost aprobată",
    claimApprovedBody: (t, a) => `${t}: primești ${a} la următoarea plată.`,
    claimRejectedTitle: "Cererea ta de compensație a fost respinsă",
    employerClaimTitle: "Clientul cere o compensație",
    employerClaimBody: (t, a) => `${t}: ${a} pentru anulare târzie sau neprezentare. Vei primi o factură pe e-mail.`,
    employerWaivedTitle: "Nicio compensație cerută",
    employerWaivedBody: (t) => `Clientul renunță la compensație pentru ${t}.`,
    correctionTitle: "Corectură propusă pentru orele tale",
    correctionBody: (t, f, to) => `${t}: ${f} → ${to} ore. Verifică și răspunde în aplicație.`,
    noShowTitle: (t) => `Fără check-in: ${t}`,
    noShowBody: (t, b) => `Ești marcat ca absent la ${t} la ${b}. Ai fost acolo? Scrie-i imediat clientului în aplicație.`,
    selectedTitle: "🎉 Ai fost ales!",
    selectedBody: (t, b, w) => `${t} la ${b}, ${w}. Vezi jobul în aplicație.`,
    dayTitle: "📅 Lucrezi mâine",
    dayBody: (t, b, tm) => `${t} la ${b} începe mâine la ${tm}. Pregătește-te: verifică traseul și hainele de lucru.`,
    soonTitle: "⏰ Jobul tău începe în 2 ore",
    soonBody: (t, b, tm) => `${t} la ${b} la ${tm}. Pleacă la timp!`,
    startTitle: "▶️ Jobul tău începe acum",
    startBody: (t, b) => `${t} la ${b}. Nu uita să faci check-in în aplicație.`,
    endTitle: "🏁 Tura ta s-a încheiat",
    endBody: (t, b) => `${t} la ${b}. Trimite-ți orele acum: cu cât le trimiți mai repede, cu atât mai repede le poate aproba clientul.`,
    controleTitle: "Orele tale sunt verificate",
    controleBody: (t) => `${t}: clientul a cerut ZekerFlex să verifice. Nu trebuie să faci nimic; te anunțăm rezultatul.`,
    uitspraakTitle: "Decizie privind orele tale",
    uitspraakBody: (t, u) => `${t}: stabilit la ${u} ore. Clientul le poate aproba acum.`,
    betaaldTitle: "💶 Banii tăi au fost trimiși",
    betaaldBody: (a) => `${a} este în drum spre contul tău.`,
    betaalFoutTitle: "Plata ta întârzie",
    betaalFoutBody: "Transferul nu a reușit imediat. Ne ocupăm de asta; între timp, verifică IBAN-ul din profilul tău.",
    laatTitle: (t) => `Încă fără check-in: ${t}`,
    laatBody: (b) => `Jobul tău la ${b} a început. Fă check-in acum în aplicație sau scrie-i clientului dacă a apărut ceva.`,
    reviewTitle: "⭐ Recenzie nouă",
    reviewBody: (c, s) => `${c} ți-a dat ${s} din 5 stele.`,
    idAfTitle: "Actul tău de identitate nu a fost aprobat",
    idAfBody: "Actul tău de identitate nu a putut fi aprobat. Deschide aplicația și refă verificarea.",
    docVerlooptTitle: "Documentul tău expiră în curând",
    werkrechtVerlooptBody: (l, d) => `Documentul tău de muncă pentru ${l} este valabil până la ${d}. Încarcă unul nou la timp ca să poți lucra în continuare.`,
    certVerlooptBody: (n, d) => `${n} este valabil până la ${d}. Încarcă unul nou la timp.`,
    profileTitle: "Aproape gata 👋",
    profileBody: "Completează-ți datele ca să începi — apoi poți răspunde imediat la joburi.",
    declinedTitle: "Răspunsul tău nu a fost ales",
    declinedBody: (t) => `Pentru „${t}” a fost ales altcineva. Te așteaptă multe alte joburi.`,
    notChosenTitle: "Nu ai fost ales(ă) de data aceasta",
    notChosenBody: (t) => `De data aceasta nu ai fost ales(ă) pentru „${t}”. Caută alt job: te așteaptă multe altele.`,
    autoIngetrokkenTitle: "Răspuns retras automat",
    autoIngetrokkenBody: (t) => `Răspunsul tău la „${t}” a fost retras automat, așa cum ai setat.`,
    afzegBijnaTitle: (t) => `⏳ Anularea gratuită se încheie curând: ${t}`,
    afzegBijnaBody: (w) => `Totuși nu poți? Anulează înainte de ${w}: până atunci nu te costă nimic. Dacă poți veni, nu trebuie să faci nimic.`,
    reserveVrijTitle: "Ești pe lista de rezervă",
    reserveVrijBody: (t) => `S-a eliberat un loc la „${t}”; firma te poate programa acum.`,
    reserveVervangTitle: "Se caută înlocuitor, ești pe lista de rezervă",
    reserveVervangBody: (t) => `Cineva caută un înlocuitor pentru „${t}”. Ești pe lista de rezervă: deschide jobul ca să îl preiei.`,
    followTitle: (c) => `❤️ Tură nouă la ${c}`,
    followMore: (n) => ` (+${n} ${n === 1 ? "zi" : "zile"})`,
    geoTitle: (h) => `📍 Job în apropiere — începe în ${h} ${h === 1 ? "oră" : "ore"}`,
    geoBody: (t, c, km, tm, a) => `${t} în ${c} (±${km} km), start ${tm} · €${a}/oră. Răspunde rapid în aplicație.`,
    spoedTitle: (t) => `⚡ Apel urgent: ${t}`,
    spoedBody: (c, s, w, r) => `${c} din ${s} are nevoie de tine acum: ${w} · ${r}. Deschide aplicația și acceptă.`,
    spoedSms: (t, c, s, w, r, l) => `URGENT ZekerFlex: ${c} caută ${t} în ${s}, ${w}, ${r}. Răspunde 1 = accept, 2 = nu. Info: ${l} (STOP = fără mesaje)`,
    spoedAccepted: (t, w, l) => `Super, ești programat: ${t}, ${w}. Detalii: ${l}`,
    spoedPending: (t) => `Răspunsul tău la ${t} este pregătit; firma îl vede și confirmă.`,
    spoedDeclined: "Mulțumim pentru răspuns, căutăm mai departe. Pe data viitoare!",
    spoedUnknown: "Răspunde 1 pentru a accepta jobul urgent sau 2 pentru a refuza.",
    spoedNone: "Nu există acum niciun job urgent deschis pentru tine. Vezi joburile în aplicație.",
    spoedStopped: "OK, nu vei mai primi SMS sau WhatsApp pentru joburi urgente. Poți reactiva în aplicație, la Cont.",
    spoedFailed: (r) => `Nu a mers: ${r}`,
    werkrechtOkTitle: "Documentul tău a fost aprobat",
    werkrechtOkBody: (l) => `Poți lucra prin ZekerFlex în ${l}. Acum poți accepta ture.`,
    werkrechtAfTitle: "Documentul tău a fost respins",
    werkrechtAfBody: (l, r) => `Munca în ${l}: ${r} Încarcă un document nou la Verificare.`,
    idOkTitle: "Actul tău de identitate a fost verificat",
    idOkBody: "Poți răspunde la joburi imediat ce restul înregistrării tale este în regulă. O fotografie clară și experiența ta de muncă îi ajută pe clienți să te aleagă.",
    idOkVolgende: (s, n) => (n <= 1 ? `Mai ai 1 pas: ${s}.` : `Mai ai ${n} pași, mai întâi: ${s}.`),
    kvkOkTitle: "Numărul tău KVK a fost aprobat",
    kvkOkBody: "Ți-am verificat numărul KVK. Acum poți accepta joburi.",
    offerTitle: (t) => `Job nou: ${t}`,
    offerBody: (p, c, r, m) => `${p}, ${c} · ${r} · ~${m} min de drum`,
    msBtwTitle: "🧾 Declarația de TVA se apropie",
    msUrenTitle: "⏱️ Ai atins 1.225 de ore!",
    msUrenBody: "Ai atins criteriul orelor — te califici pentru deducerea pentru persoane independente. Vezi ce înseamnă asta pentru tine.",
    msSpreidingTitle: "⚖️ Atenție la distribuția între clienți",
    msSpreidingBody: (h) => `Veniturile tale: ${h}. Lucrează și pentru alți clienți, ca să rămâi în linie cu Wet DBA.`,
    msKorTitle: "📊 Atenție la limita KOR",
    badge: {
      SILVER: { title: "🥈 Acum ești Argint", body: "Clienții îți văd insigna de argint și primești un mic avantaj în potrivire." },
      GOLD: { title: "🥇 Acum ești Aur", body: "Prioritate în potrivire: apari mai devreme la turele noi." },
      PLATINUM: { title: "💎 Acum ești Platină", body: "Cea mai înaltă insignă, cu cea mai mare prioritate în potrivire. Muncă excelentă!" },
    },
    verifiedTitle: "Companie verificată — răspunsul tău poate fi confirmat",
    verifiedBody: (c, t) => `${c} a fost verificată. Răspunsul tău la „${t}” este pregătit: firma te poate programa acum.`,
    hoursReminderTitle: "🕒 Completează-ți orele",
    hoursReminderBody: (t, b, tm) => `${t} la ${b} (${tm}) — trimite-ți orele ca plata să poată începe.`,
    payoutIncompleteTitle: "Completează-ți datele ca să fii plătit",
    payoutIncompleteBody: (r) =>
      `Orele tale nu pot fi încă aprobate și plătite: ${r === "iban" ? "nu există încă un cont bancar (IBAN) valid în profilul tău." : r === "dest" ? "nu este setată încă o destinație de plată în profilul tău." : "contul tău bancar a fost modificat recent și nu este încă verificat."} Completează-ți profilul 100% (inclusiv contul bancar/IBAN).`,
    payoutBedrijfTitle: "Completează datele firmei tale",
    payoutBedrijfBody: "Orele tale sunt pregătite. Introdu numărul KVK sau codul de TVA (ori KOR), apoi clientul le poate aproba și îți primești banii.",
    welcomeTitle: (v) => `👋 Bun venit la ${v}`,
    welcomeBody: (p) => `Numărul tău de înmatriculare ${p} a fost recunoscut, bariera se deschide. Nu uita să faci check-in în aplicație.`,
    testTitle: "🔔 Notificare de test de la ZekerFlex",
    testBody: "Super — notificările tale funcționează. Așa vei fi anunțat când începe o tură.",
    callTitle: (n, v) => (v ? `📹 ${n} te sună (video)` : `📞 ${n} te sună`),
    callBody: "Atinge pentru a răspunde în ZekerFlex.",
    missedTitle: (n) => `Apel pierdut de la ${n}`,
    missedVideoBody: "📹 Apel video — atinge pentru a suna înapoi.",
    missedBody: "📞 Atinge pentru a suna înapoi.",
    newMessage: "Mesaj nou",
    actieBeantwoorden: "Răspunde",
    actieGelezen: "Marchează ca citit",
    herinneringTitel: "⏰ Memento",
    herinneringVan: (n) => `⏰ Memento: mesaj de la ${n}`,
    herinneringBody: "Atinge pentru a vedea mesajul.",
    groepBelTitel: (n, g) => `👥 ${n} sună în ${g}`,
    afspraakAfgezegdTitle: (t) => `📅 Anulat: ${t}`,
    afspraakAfgezegdBody: (n, w) => `${n} a anulat evenimentul din ${w}.`,
    lijnTitle: (s, v) => (s === "voicemail" ? `Mesaj vocal de la ${v}` : s === "sms" ? `SMS de la ${v}` : `Cerere de apel înapoi de la ${v}`),
    lijnBody: "Vezi-l la numărul tău de serviciu.",
    favorietTitle: (c) => `⭐ ${c} te-a adăugat ca favorit`,
    favorietBody: "Ești pe lista lor de lucrători permanenți.",
    reserveTitle: (t) => `📋 Ești pe lista de rezervă: ${t}`,
    reserveBody: (c, w) => `${c}, ${w}. Dacă cineva anulează, tu vei fi primul(a) anunțat(ă).`,
    cancelledReasonBody: (w, r) => `Clientul a anulat tura ta din ${w}. Motiv: ${r}`,
    uitgekozenTitle: (t) => `✅ Ai fost ales(ă): ${t}`,
    uitgekozenBody: (c, w) => `${c} te-a programat pentru ${w}. Adaugă-l în calendar!`,
    uitnodigingTitle: (c) => `✉️ ${c} te invită personal`,
    uitnodigingBody: (t, w) => `${t}, ${w}. Vezi jobul și spune-le dacă poți.`,
    aanbrengVerdiendTitle: (a) => `🎉 Ai câștigat un bonus de recomandare de ${a}`,
    aanbrengVerdiendBody: (c, d) => `${c} are 8 ore aprobate. ZekerFlex îți transferă bonusul în contul tău în cel mult ${d} zile.`,
    naarHuisTitle: (t) => `🏠 Trimis acasă mai devreme: ${t}`,
    naarHuisBody: (h) => `Firma te-a trimis acasă mai devreme. Primești plata pentru cele ${h} ore planificate. Trimite-ți orele în aplicație.`,
    naarHuisUitzonderingBody: "Firma ți-a încheiat tura pentru că nu te-ai putut legitima sau nu îndeplineai o cerință. Se plătesc doar orele lucrate. Nu e corect? Scrie asta în nota de la ore.",
    cancelledVergoedingBody: (w, b) => `Clientul a anulat prea târziu tura ta din ${w}. Primești ${b} compensație: firma primește o factură, iar ZekerFlex îți transferă suma imediat ce este plătită.`,
  },
  uk: {
    hours: "год",
    approvedTitle: "✅ Ваші години затверджено",
    approvedPaid: (a) => `${a} вже йде на ваш рахунок.`,
    approvedSpeed: "Виплата надійде з обраною вами швидкістю.",
    approvedPayroll: (w) => `Зарплата надійде з розрахунком за ${w}.`,
    approvedAdvance: (a, w) => `Ваш аванс ${a} вже в дорозі; решта надійде з розрахунком за ${w}.`,
    approvedPartner: "Зарплату вам виплатить кадрова агенція, на яку ви працювали.",
    approvedWerkgever: "Зарплату вам виплатить компанія, на яку ви працювали: вона ваш роботодавець.",
    timeChangedTitle: (t) => `Новий час: ${t}`,
    timeChangedBody: (w) => `Замовник переніс вашу зміну на ${w}.`,
    cancelledTitle: (t) => `Скасовано: ${t}`,
    cancelledBody: (w) => `Замовник скасував вашу зміну ${w}. Відкрийте роботу, щоб побачити компенсацію.`,
    cancelledVoorafBody: (w) => `Ця зміна ${w} скасована. Відповідати більше не потрібно.`,
    tegenbodBedrijfBody: (b) => `Замовник змінив вашу пропозицію на ${b} за годину.`,
    tegenbodIngetrokkenBody: () => `Замовник відхилив вашу пропозицію.`,
    perHour: "/год",
    standbyTitle: (t) => `⚡ Термінова зміна: ${t}`,
    standbyBody: (d) => `${d}. Ви в режимі очікування: хто перший прийме, той отримає.`,
    replacementTitle: (t) => `Ви берете роботу: ${t}`,
    replacementBody: (n, w, b) => `${n} обрав(ла) вас на заміну: ${w} у ${b}. Підтвердьте прихід у застосунку.`,
    claimApprovedTitle: "Вашу вимогу за скасування затверджено",
    claimApprovedBody: (t, a) => `${t}: ви отримаєте ${a} з наступною виплатою.`,
    claimRejectedTitle: "Вашу вимогу за скасування відхилено",
    employerClaimTitle: "Замовник вимагає компенсацію",
    employerClaimBody: (t, a) => `${t}: ${a} за пізнє скасування або неявку. Рахунок надійде електронною поштою.`,
    employerWaivedTitle: "Компенсацію не вимагають",
    employerWaivedBody: (t) => `Замовник відмовляється від компенсації за ${t}.`,
    correctionTitle: "Запропоновано виправлення ваших годин",
    correctionBody: (t, f, to) => `${t}: ${f} → ${to} год. Перегляньте та дайте відповідь у застосунку.`,
    noShowTitle: (t) => `Без відмітки: ${t}`,
    noShowBody: (t, b) => `Вас позначено як відсутнього на ${t} у ${b}. Ви були там? Одразу напишіть замовнику в застосунку.`,
    selectedTitle: "🎉 Вас обрано!",
    selectedBody: (t, b, w) => `${t} у ${b}, ${w}. Перегляньте роботу в застосунку.`,
    dayTitle: "📅 Завтра на роботу",
    dayBody: (t, b, tm) => `${t} у ${b} починається завтра о ${tm}. Підготуйтеся: перевірте маршрут і робочий одяг.`,
    soonTitle: "⏰ Ваша робота починається через 2 години",
    soonBody: (t, b, tm) => `${t} у ${b} о ${tm}. Вирушайте вчасно!`,
    startTitle: "▶️ Ваша робота починається зараз",
    startBody: (t, b) => `${t} у ${b}. Не забудьте відмітитися в застосунку.`,
    endTitle: "🏁 Зміну завершено",
    endBody: (t, b) => `${t} у ${b}. Подай години зараз: що швидше подаси, то швидше замовник їх затвердить.`,
    controleTitle: "Твої години перевіряють",
    controleBody: (t) => `${t}: замовник попросив ZekerFlex перевірити. Тобі нічого не треба робити; ми повідомимо результат.`,
    uitspraakTitle: "Рішення щодо твоїх годин",
    uitspraakBody: (t, u) => `${t}: встановлено ${u} год. Замовник тепер може їх затвердити.`,
    betaaldTitle: "💶 Твої гроші надіслано",
    betaaldBody: (a) => `${a} вже в дорозі на твій рахунок.`,
    betaalFoutTitle: "Твоя виплата затримується",
    betaalFoutBody: "Переказ не вдався одразу. Ми цим займаємося; тим часом перевір номер рахунку у своєму профілі.",
    laatTitle: (t) => `Ще не відмічено: ${t}`,
    laatBody: (b) => `Твоя робота в ${b} вже почалася. Відміться в застосунку зараз або напиши замовнику, якщо щось сталося.`,
    reviewTitle: "⭐ Новий відгук",
    reviewBody: (c, s) => `${c} оцінив(ла) тебе на ${s} із 5 зірок.`,
    idAfTitle: "Твій документ не схвалено",
    idAfBody: "Твій документ, що посвідчує особу, не вдалося схвалити. Відкрий застосунок і пройди перевірку ще раз.",
    docVerlooptTitle: "Термін дії документа спливає",
    werkrechtVerlooptBody: (l, d) => `Твій документ на право працювати (${l}) дійсний до ${d}. Завантаж новий вчасно, щоб і далі працювати.`,
    certVerlooptBody: (n, d) => `${n}: дійсний до ${d}. Завантаж новий вчасно.`,
    profileTitle: "Майже готово 👋",
    profileBody: "Заповніть свої дані, щоб почати — потім одразу зможете відгукуватися на роботи.",
    declinedTitle: "Вашу відповідь не обрано",
    declinedBody: (t) => `На «${t}» обрали іншу людину. На вас чекає багато інших робіт.`,
    notChosenTitle: "Цього разу вас не обрано",
    notChosenBody: (t) => `Цього разу вас не обрали на «${t}». Знайдіть іншу роботу: на вас чекає багато інших.`,
    autoIngetrokkenTitle: "Відповідь відкликано автоматично",
    autoIngetrokkenBody: (t) => `Вашу відповідь на «${t}» автоматично відкликано, як ви й налаштували.`,
    afzegBijnaTitle: (t) => `⏳ Безкоштовне скасування скоро закінчиться: ${t}`,
    afzegBijnaBody: (w) => `Все ж не зможете? Скасуйте до ${w}: до цього моменту це нічого не коштує. Якщо зможете, нічого робити не треба.`,
    reserveVrijTitle: "Ви в резервному списку",
    reserveVrijBody: (t) => `Звільнилося місце на «${t}»; компанія може вас зараз запланувати.`,
    reserveVervangTitle: "Шукають заміну, ви в резервному списку",
    reserveVervangBody: (t) => `Хтось шукає заміну на «${t}». Ви в резервному списку: відкрийте роботу, щоб узяти її.`,
    followTitle: (c) => `❤️ Нова зміна в ${c}`,
    followMore: (n) => ` (+${n} дн.)`,
    geoTitle: (h) => `📍 Робота поруч — починається через ${h} год`,
    geoBody: (t, c, km, tm, a) => `${t} у ${c} (±${km} км), початок ${tm} · €${a}/год. Відповідайте швидко в застосунку.`,
    spoedTitle: (t) => `⚡ Терміновий виклик: ${t}`,
    spoedBody: (c, s, w, r) => `${c} у ${s} потребує вас зараз: ${w} · ${r}. Відкрийте застосунок і прийміть.`,
    spoedSms: (t, c, s, w, r, l) => `ТЕРМІНОВО ZekerFlex: ${c} шукає ${t} у ${s}, ${w}, ${r}. Відповідь 1 = беру, 2 = ні. Інфо: ${l} (STOP = більше без повідомлень)`,
    spoedAccepted: (t, w, l) => `Чудово, вас заплановано: ${t}, ${w}. Деталі: ${l}`,
    spoedPending: (t) => `Вашу відповідь на ${t} збережено; компанія її побачить і підтвердить.`,
    spoedDeclined: "Дякуємо за відповідь, шукаємо далі. До наступного разу!",
    spoedUnknown: "Відповідьте 1, щоб узяти термінову роботу, або 2, щоб відмовитися.",
    spoedNone: "Зараз для вас немає відкритої термінової роботи. Перегляньте роботи в застосунку.",
    spoedStopped: "Гаразд, ви більше не отримуватимете SMS чи WhatsApp про термінові роботи. Увімкнути знову можна в застосунку в Обліковому записі.",
    spoedFailed: (r) => `Не вдалося: ${r}`,
    werkrechtOkTitle: "Ваш документ схвалено",
    werkrechtOkBody: (l) => `Ви можете працювати через ZekerFlex у країні: ${l}. Тепер ви можете приймати зміни.`,
    werkrechtAfTitle: "Ваш документ відхилено",
    werkrechtAfBody: (l, r) => `Робота в країні ${l}: ${r} Завантажте новий документ у розділі «Перевірка».`,
    idOkTitle: "Ваш документ перевірено",
    idOkBody: "Ви зможете відгукуватися на роботу, щойно решта вашої реєстрації буде в порядку. Чітке фото та досвід роботи допомагають замовникам вибрати вас.",
    idOkVolgende: (s, n) => (n <= 1 ? `Залишився 1 крок: ${s}.` : `Залишилося ${n} кроки, спершу: ${s}.`),
    kvkOkTitle: "Ваш номер KVK схвалено",
    kvkOkBody: "Ми перевірили ваш номер KVK. Тепер ви можете брати роботу.",
    offerTitle: (t) => `Нова робота: ${t}`,
    offerBody: (p, c, r, m) => `${p}, ${c} · ${r} · ~${m} хв у дорозі`,
    msBtwTitle: "🧾 Скоро декларація з ПДВ",
    msUrenTitle: "⏱️ Досягнуто 1225 годин!",
    msUrenBody: "Критерій годин виконано — ти маєш право на відрахування для самозайнятих. Подивись, що це означає для тебе.",
    msSpreidingTitle: "⚖️ Зверни увагу на розподіл між замовниками",
    msSpreidingBody: (h) => `Твоя виручка: ${h}. Працюй і на інших замовників, щоб залишатися в межах Wet DBA.`,
    msKorTitle: "📊 Зверни увагу на межу KOR",
    badge: {
      SILVER: { title: "🥈 Тепер у тебе Срібло", body: "Замовники бачать твій срібний бейдж, а ти отримуєш невелику перевагу в підборі." },
      GOLD: { title: "🥇 Тепер у тебе Золото", body: "Пріоритет у підборі: ти раніше з’являєшся біля нових змін." },
      PLATINUM: { title: "💎 Тепер у тебе Платина", body: "Найвищий бейдж з найбільшим пріоритетом у підборі. Чудова робота!" },
    },
    verifiedTitle: "Компанію перевірено — твій відгук можна підтвердити",
    verifiedBody: (c, t) => `${c} перевірено. Твій відгук на «${t}» збережено: компанія тепер може внести тебе в графік.`,
    hoursReminderTitle: "🕒 Заповни свої години",
    hoursReminderBody: (t, b, tm) => `${t} у ${b} (${tm}) — подай години, щоб виплата могла стартувати.`,
    payoutIncompleteTitle: "Доповни дані, щоб отримати виплату",
    payoutIncompleteBody: (r) =>
      `Твої години ще не можна схвалити й виплатити: ${r === "iban" ? "у твоєму профілі ще немає чинного номера рахунку (IBAN)." : r === "dest" ? "у твоєму профілі ще не вказано місце виплати." : "номер твого рахунку нещодавно змінено й ще не верифіковано."} Заповни профіль на 100% (зокрема банківський рахунок/IBAN).`,
    payoutBedrijfTitle: "Введи дані свого бізнесу",
    payoutBedrijfBody: "Твої години готові. Введи номер KVK або номер ПДВ (чи KOR), тоді замовник зможе їх схвалити й ти отримаєш гроші.",
    welcomeTitle: (v) => `👋 Ласкаво просимо до ${v}`,
    welcomeBody: (p) => `Твій номерний знак ${p} розпізнано, шлагбаум відкривається. Не забудь зареєструвати прихід у застосунку.`,
    testTitle: "🔔 Тестове сповіщення від ZekerFlex",
    testBody: "Чудово — твої сповіщення працюють. Так ти отримаєш сигнал, коли зміна починається.",
    callTitle: (n, v) => (v ? `📹 ${n} телефонує тобі (відео)` : `📞 ${n} телефонує тобі`),
    callBody: "Натисни, щоб відповісти в ZekerFlex.",
    missedTitle: (n) => `Пропущений дзвінок від ${n}`,
    missedVideoBody: "📹 Відеодзвінок — натисни, щоб передзвонити.",
    missedBody: "📞 Натисни, щоб передзвонити.",
    newMessage: "Нове повідомлення",
    actieBeantwoorden: "Відповісти",
    actieGelezen: "Позначити як прочитане",
    herinneringTitel: "⏰ Нагадування",
    herinneringVan: (n) => `⏰ Нагадування: повідомлення від ${n}`,
    herinneringBody: "Торкніться, щоб переглянути повідомлення.",
    groepBelTitel: (n, g) => `👥 ${n} дзвонить у групі ${g}`,
    afspraakAfgezegdTitle: (t) => `📅 Скасовано: ${t}`,
    afspraakAfgezegdBody: (n, w) => `${n} скасував(ла) подію ${w}.`,
    lijnTitle: (s, v) => (s === "voicemail" ? `Голосове повідомлення від ${v}` : s === "sms" ? `SMS від ${v}` : `Запит на зворотний дзвінок від ${v}`),
    lijnBody: "Переглянь біля свого робочого номера.",
    favorietTitle: (c) => `⭐ ${c} додав(ла) тебе до улюблених`,
    favorietBody: "Ти в їхньому списку постійних працівників.",
    reserveTitle: (t) => `📋 Ти в резервному списку: ${t}`,
    reserveBody: (c, w) => `${c}, ${w}. Якщо хтось відмовиться, ти дізнаєшся першим(ою).`,
    cancelledReasonBody: (w, r) => `Замовник скасував твою зміну ${w}. Причина: ${r}`,
    uitgekozenTitle: (t) => `✅ Тебе вибрано: ${t}`,
    uitgekozenBody: (c, w) => `${c} поставив(ла) тебе в графік на ${w}. Додай до календаря!`,
    uitnodigingTitle: (c) => `✉️ ${c} особисто запрошує тебе`,
    uitnodigingBody: (t, w) => `${t}, ${w}. Переглянь роботу й дай знати, чи зможеш.`,
    aanbrengVerdiendTitle: (a) => `🎉 Ти заробив бонус ${a} за рекомендацію`,
    aanbrengVerdiendBody: (c, d) => `${c} має 8 затверджених годин. ZekerFlex перекаже бонус на твій рахунок протягом ${d} днів.`,
    naarHuisTitle: (t) => `🏠 Раніше додому: ${t}`,
    naarHuisBody: (h) => `Компанія відправила тебе додому раніше. Тобі оплатять заплановані ${h} год. Подай свої години в застосунку.`,
    naarHuisUitzonderingBody: "Компанія завершила твою зміну, бо ти не зміг(ла) підтвердити особу або не відповідав(ла) вимозі. Оплачуються лише відпрацьовані години. Не згоден(на)? Напиши це в примітці до годин.",
    cancelledVergoedingBody: (w, b) => `Замовник надто пізно скасував твою зміну ${w}. Ти отримаєш ${b} компенсації: компанія отримує рахунок, а ZekerFlex переказує суму, щойно її оплатять.`,
  },
};

// --- de machinetalen (29 nov 2026) -------------------------------------------------------------------------------------
// De teksten hierboven zijn functies; de talen-motor vertaalt alleen tekst. Daarom staat het Nederlands hieronder nog eens als
// sjabloon met plaatshouders ({titel}, {bedrag}, …), dat vertaald wordt (lib/i18n/serverteksten.ts). machinePush maakt er weer
// dezelfde functies van; een tekst met een keuze (enkel-/meervoud, video of niet, soort bericht) is opgesplitst in losse zinnen.
// tests/worker-push-sjabloon.test.ts bewaakt dat het sjabloon precies de Nederlandse functies hierboven geeft.

type FunctieSleutel = { [K in keyof WorkerPushTexts]: WorkerPushTexts[K] extends (...a: never[]) => string ? K : never }[keyof WorkerPushTexts];
/** functies met een keuze erin: elk een eigen sjabloonvorm */
type Gesplitst = "followMore" | "idOkVolgende" | "callTitle" | "lijnTitle" | "payoutIncompleteBody";

export type PushSjabloon = {
  [K in Exclude<keyof WorkerPushTexts, Gesplitst>]: WorkerPushTexts[K] extends (...a: never[]) => string ? string : WorkerPushTexts[K];
} & {
  followMoreEen: string;
  followMoreMeer: string;
  idOkVolgendeEen: string;
  idOkVolgendeMeer: string;
  callTitleVideo: string;
  callTitleSpraak: string;
  lijnTitle: Record<"terugbelverzoek" | "voicemail" | "sms", string>;
  payoutIncomplete: Record<"iban" | "dest" | "pending", string>;
  /** dagen (zondag eerst) en maanden, kort, voor "do 5 nov 09:00" */
  datum: { wd: string[]; mon: string[] };
};

/** De namen van de plaatshouders per functie, in de volgorde van de argumenten. */
const PARAMS = {
  approvedPaid: ["bedrag"],
  approvedPayroll: ["week"],
  approvedAdvance: ["bedrag", "week"],
  timeChangedTitle: ["titel"],
  timeChangedBody: ["wanneer"],
  cancelledTitle: ["titel"],
  cancelledBody: ["wanneer"],
  cancelledVoorafBody: ["wanneer"],
  tegenbodBedrijfBody: ["bedrag"],
  tegenbodIngetrokkenBody: [],
  standbyTitle: ["titel"],
  standbyBody: ["details"],
  replacementTitle: ["titel"],
  replacementBody: ["naam", "wanneer", "vestiging"],
  claimApprovedBody: ["titel", "bedrag"],
  employerClaimBody: ["titel", "bedrag"],
  employerWaivedBody: ["titel"],
  correctionBody: ["titel", "van", "naar"],
  noShowTitle: ["titel"],
  noShowBody: ["titel", "vestiging"],
  selectedBody: ["titel", "vestiging", "wanneer"],
  dayBody: ["titel", "vestiging", "tijd"],
  soonBody: ["titel", "vestiging", "tijd"],
  startBody: ["titel", "vestiging"],
  endBody: ["titel", "vestiging"],
  controleBody: ["titel"],
  uitspraakBody: ["titel", "uren"],
  betaaldBody: ["bedrag"],
  laatTitle: ["titel"],
  laatBody: ["vestiging"],
  reviewBody: ["bedrijf", "sterren"],
  werkrechtVerlooptBody: ["land", "datum"],
  certVerlooptBody: ["naam", "datum"],
  declinedBody: ["titel"],
  notChosenBody: ["titel"],
  autoIngetrokkenBody: ["titel"],
  afzegBijnaTitle: ["titel"],
  afzegBijnaBody: ["wanneer"],
  reserveVrijBody: ["titel"],
  reserveVervangBody: ["titel"],
  followTitle: ["bedrijf"],
  geoTitle: ["uren"],
  geoBody: ["titel", "stad", "km", "tijd", "bedrag"],
  spoedTitle: ["titel"],
  spoedBody: ["bedrijf", "stad", "wanneer", "tarief"],
  spoedSms: ["titel", "bedrijf", "stad", "wanneer", "tarief", "link"],
  spoedAccepted: ["titel", "wanneer", "link"],
  spoedPending: ["titel"],
  spoedFailed: ["reden"],
  werkrechtOkBody: ["land"],
  werkrechtAfBody: ["land", "reden"],
  offerTitle: ["titel"],
  offerBody: ["plek", "stad", "tarief", "minuten"],
  msSpreidingBody: ["kop"],
  verifiedBody: ["bedrijf", "titel"],
  hoursReminderBody: ["titel", "vestiging", "tijd"],
  welcomeTitle: ["locatie"],
  welcomeBody: ["kenteken"],
  missedTitle: ["naam"],
  herinneringVan: ["naam"],
  groepBelTitel: ["naam", "groep"],
  afspraakAfgezegdTitle: ["titel"],
  afspraakAfgezegdBody: ["naam", "wanneer"],
  favorietTitle: ["bedrijf"],
  reserveTitle: ["titel"],
  reserveBody: ["bedrijf", "wanneer"],
  cancelledReasonBody: ["wanneer", "reden"],
  uitgekozenTitle: ["titel"],
  uitgekozenBody: ["bedrijf", "wanneer"],
  uitnodigingTitle: ["bedrijf"],
  uitnodigingBody: ["titel", "wanneer"],
  aanbrengVerdiendTitle: ["bedrag"],
  aanbrengVerdiendBody: ["bedrijf", "dagen"],
  naarHuisTitle: ["titel"],
  naarHuisBody: ["uren"],
  cancelledVergoedingBody: ["wanneer", "bedrag"],
} as const satisfies Record<Exclude<FunctieSleutel, Gesplitst>, readonly string[]>;

/** Het Nederlands van WORKER_PUSH.nl als sjabloon: de bron voor de vertaling. */
export const PUSH_SJABLOON_NL: PushSjabloon = {
  hours: "uur",
  approvedTitle: "✅ Je uren zijn goedgekeurd",
  approvedPaid: "{bedrag} is onderweg naar je rekening.",
  approvedSpeed: "Je uitbetaling volgt volgens de snelheid die je koos.",
  approvedPayroll: "Je loon volgt met de verloning van {week}.",
  approvedAdvance: "Je voorschot van {bedrag} is onderweg; de rest volgt met de verloning van {week}.",
  approvedPartner: "Je loon krijg je van het uitzendbureau waarvoor je werkte.",
  approvedWerkgever: "Je loon krijg je van het bedrijf waarvoor je werkte: dat is je werkgever.",
  timeChangedTitle: "Nieuwe tijd: {titel}",
  timeChangedBody: "De opdrachtgever heeft je dienst verzet naar {wanneer}.",
  cancelledTitle: "Geannuleerd: {titel}",
  cancelledBody: "De opdrachtgever heeft je dienst van {wanneer} geannuleerd. Bekijk de klus voor de vergoeding.",
  cancelledVoorafBody: "Deze klus van {wanneer} vervalt. Je hoeft er niet meer op te reageren.",
  tegenbodBedrijfBody: "De opdrachtgever heeft je tegenbod aangepast naar {bedrag} per uur.",
  tegenbodIngetrokkenBody: "De opdrachtgever heeft je tegenbod ingetrokken.",
  perHour: "/u",
  standbyTitle: "⚡ Spoeddienst: {titel}",
  standbyBody: "{details}. Je bent oproepbaar: wie het eerst aanneemt, heeft hem.",
  replacementTitle: "Jij neemt de klus over: {titel}",
  replacementBody: "{naam} heeft jou gekozen als vervanger: {wanneer} bij {vestiging}. Bevestig je komst in de app.",
  claimApprovedTitle: "Je annuleringsclaim is goedgekeurd",
  claimApprovedBody: "{titel}: je ontvangt {bedrag} bij je eerstvolgende uitbetaling.",
  claimRejectedTitle: "Je annuleringsclaim is afgewezen",
  employerClaimTitle: "De opdrachtgever claimt een vergoeding",
  employerClaimBody: "{titel}: {bedrag} wegens te laat afzeggen of niet opdagen. Je krijgt hierover een factuur per mail.",
  employerWaivedTitle: "Geen vergoeding geclaimd",
  employerWaivedBody: "De opdrachtgever ziet af van een vergoeding voor {titel}.",
  correctionTitle: "Correctie op je uren voorgesteld",
  correctionBody: "{titel}: {van} → {naar} uur. Bekijk het en reageer in de app.",
  noShowTitle: "Niet ingecheckt: {titel}",
  noShowBody: "Je staat als niet opgekomen voor {titel} bij {vestiging}. Was je er wel? Stuur de opdrachtgever direct een bericht in de app.",
  selectedTitle: "🎉 Je bent uitgekozen!",
  selectedBody: "{titel} bij {vestiging}, {wanneer}. Bekijk de klus in de app.",
  dayTitle: "📅 Morgen werken",
  dayBody: "{titel} bij {vestiging} begint morgen om {tijd}. Bereid je goed voor: check de route en je werkkleding.",
  soonTitle: "⏰ Over 2 uur begint je klus",
  soonBody: "{titel} bij {vestiging} om {tijd}. Vertrek op tijd!",
  startTitle: "▶️ Je klus begint nu",
  startBody: "{titel} bij {vestiging}. Vergeet niet in te checken in de app.",
  endTitle: "🏁 Je dienst zit erop",
  endBody: "{titel} bij {vestiging}. Dien nu je uren in: hoe sneller jij ze indient, hoe sneller de opdrachtgever ze kan goedkeuren.",
  controleTitle: "Je uren worden gecontroleerd",
  controleBody: "{titel}: de opdrachtgever heeft ZekerFlex gevraagd om mee te kijken. Je hoeft niets te doen; je hoort de uitslag.",
  uitspraakTitle: "Uitslag over je uren",
  uitspraakBody: "{titel}: vastgesteld op {uren} uur. De opdrachtgever kan ze nu goedkeuren.",
  betaaldTitle: "💶 Je geld is overgemaakt",
  betaaldBody: "{bedrag} is onderweg naar je rekening.",
  betaalFoutTitle: "Je uitbetaling is vertraagd",
  betaalFoutBody: "Het overmaken lukte niet meteen. Wij zijn ermee bezig; controleer intussen het rekeningnummer in je profiel.",
  laatTitle: "Nog niet ingecheckt: {titel}",
  laatBody: "Je klus bij {vestiging} is begonnen. Check nu in de app in, of stuur de opdrachtgever een bericht als er iets is.",
  reviewTitle: "⭐ Nieuwe beoordeling",
  reviewBody: "{bedrijf} gaf je {sterren} van de 5 sterren.",
  idAfTitle: "Je ID is niet goedgekeurd",
  idAfBody: "Je identiteitsbewijs kon niet worden goedgekeurd. Open de app en doe de controle opnieuw.",
  docVerlooptTitle: "Je document verloopt bijna",
  werkrechtVerlooptBody: "Je document om te mogen werken in {land} is geldig tot {datum}. Upload op tijd een nieuw document, dan kun je blijven werken.",
  certVerlooptBody: "{naam} is geldig tot {datum}. Upload op tijd een nieuw document.",
  profileTitle: "Je bent er bijna 👋",
  profileBody: "Vul je gegevens in om te beginnen — daarna kun je direct op klussen reageren.",
  declinedTitle: "Reactie niet gekozen",
  declinedBody: 'Voor "{titel}" is iemand anders gekozen. Er staan nog genoeg andere klussen voor je klaar.',
  notChosenTitle: "Helaas niet uitgekozen",
  notChosenBody: 'Voor "{titel}" ben je deze keer niet gekozen. Zoek een andere klus: er staan er genoeg voor je klaar.',
  autoIngetrokkenTitle: "Reactie automatisch ingetrokken",
  autoIngetrokkenBody: 'Je reactie op "{titel}" is automatisch ingetrokken, zoals je had ingesteld.',
  afzegBijnaTitle: "⏳ Kosteloos afzeggen kan bijna niet meer: {titel}",
  afzegBijnaBody: "Kun je toch niet? Zeg dan af vóór {wanneer}: tot dat moment kost het je niets. Kun je wel, dan hoef je niets te doen.",
  reserveVrijTitle: "Je staat op de reservebank",
  reserveVrijBody: 'Er is plek vrijgekomen bij "{titel}"; het bedrijf kan je nu inplannen.',
  reserveVervangTitle: "Vervanger gezocht, jij staat als reserve",
  reserveVervangBody: 'Iemand zoekt een vervanger voor "{titel}". Jij staat op de reservebank: open de klus om hem over te nemen.',
  followTitle: "❤️ Nieuwe dienst bij {bedrijf}",
  followMoreEen: "(+{n} dag)",
  followMoreMeer: "(+{n} dagen)",
  geoTitle: "📍 Klus dichtbij — begint over {uren} uur",
  geoBody: "{titel} in {stad} (±{km} km), start {tijd} · €{bedrag}/uur. Reageer snel in de app.",
  spoedTitle: "⚡ Spoedoproep: {titel}",
  spoedBody: "{bedrijf} in {stad} zoekt je nú: {wanneer} · {tarief}. Open de app en neem aan.",
  spoedSms: "SPOED ZekerFlex: {bedrijf} zoekt {titel} in {stad}, {wanneer}, {tarief}. Antwoord 1 = ik neem aan, 2 = nee. Info: {link} (STOP = geen berichten meer)",
  spoedAccepted: "Top, je staat ingepland: {titel}, {wanneer}. Details: {link}",
  spoedPending: "Je reactie op {titel} staat klaar; het bedrijf ziet hem en bevestigt.",
  spoedDeclined: "Bedankt voor je antwoord, we zoeken verder. Tot de volgende keer!",
  spoedUnknown: "Antwoord 1 om de spoedklus aan te nemen of 2 om af te slaan.",
  spoedNone: "Er staat geen spoedklus meer voor je open. Kijk in de app voor klussen.",
  spoedStopped: "Oké, je krijgt geen sms of WhatsApp meer voor spoedklussen. Aanzetten kan in de app bij Account.",
  spoedFailed: "Dat lukte niet: {reden}",
  werkrechtOkTitle: "Je document is goedgekeurd",
  werkrechtOkBody: "Je mag via ZekerFlex werken in {land}. Je kunt diensten aannemen.",
  werkrechtAfTitle: "Je document is afgewezen",
  werkrechtAfBody: "Werken in {land}: {reden} Upload een nieuw document bij Verificatie.",
  idOkTitle: "Je ID is geverifieerd",
  idOkBody: "Je kunt op klussen reageren zodra de rest van je aanmelding klopt. Een duidelijke foto en je werkervaring helpen opdrachtgevers je te kiezen.",
  idOkVolgendeEen: "Nog 1 stap: {stap}.",
  idOkVolgendeMeer: "Nog {n} stappen, eerst: {stap}.",
  kvkOkTitle: "Je KVK-nummer is goedgekeurd",
  kvkOkBody: "We hebben je KVK-nummer gecontroleerd. Je kunt nu klussen aannemen.",
  offerTitle: "Nieuwe klus: {titel}",
  offerBody: "{plek}, {stad} · {tarief} · ±{minuten} min reizen",
  msBtwTitle: "🧾 Btw-aangifte bijna",
  msUrenTitle: "⏱️ 1.225 uur gehaald!",
  msUrenBody: "Je hebt het urencriterium gehaald — je komt in aanmerking voor de zelfstandigenaftrek. Bekijk wat dat voor je betekent.",
  msSpreidingTitle: "⚖️ Let op je spreiding over opdrachtgevers",
  msSpreidingBody: "Je omzet: {kop}. Werk ook voor andere opdrachtgevers, zodat je in lijn blijft met de Wet DBA.",
  msKorTitle: "📊 Let op je KOR-grens",
  badge: {
    SILVER: { title: "🥈 Je bent nu Zilver", body: "Opdrachtgevers zien je zilveren badge en je krijgt een klein voordeel in de matching." },
    GOLD: { title: "🥇 Je bent nu Goud", body: "Voorrang in de matching: je komt eerder in beeld bij nieuwe diensten." },
    PLATINUM: { title: "💎 Je bent nu Platina", body: "De hoogste badge, met de meeste voorrang in de matching. Knap werk!" },
  },
  verifiedTitle: "Bedrijf gecontroleerd — je reactie kan bevestigd worden",
  verifiedBody: '{bedrijf} is gecontroleerd. Je reactie op "{titel}" staat klaar: het bedrijf kan je nu inplannen.',
  hoursReminderTitle: "🕒 Vul je uren in",
  hoursReminderBody: "{titel} bij {vestiging} ({tijd}) — dien je uren in, dan kan de uitbetaling starten.",
  payoutIncompleteTitle: "Vul je gegevens aan om uitbetaald te worden",
  payoutIncomplete: {
    iban: "Je uren kunnen nog niet goedgekeurd en uitbetaald worden: er staat nog geen geldig rekeningnummer (IBAN) op je profiel. Vul je profiel 100% in (o.a. je bankrekening/IBAN).",
    dest: "Je uren kunnen nog niet goedgekeurd en uitbetaald worden: er is nog geen uitbetaalbestemming op je profiel ingesteld. Vul je profiel 100% in (o.a. je bankrekening/IBAN).",
    pending: "Je uren kunnen nog niet goedgekeurd en uitbetaald worden: je rekeningnummer is recent gewijzigd en nog niet geverifieerd. Vul je profiel 100% in (o.a. je bankrekening/IBAN).",
  },
  payoutBedrijfTitle: "Vul je bedrijfsgegevens in",
  payoutBedrijfBody: "Je uren staan klaar. Vul je KVK- of btw-nummer in (of de KOR), dan kan je opdrachtgever ze goedkeuren en krijg je je geld.",
  welcomeTitle: "👋 Welkom bij {locatie}",
  welcomeBody: "Je kenteken {kenteken} is herkend, de slagboom gaat open. Vergeet niet in te checken in de app.",
  testTitle: "🔔 Testmelding van ZekerFlex",
  testBody: "Top — je meldingen werken. Zo krijg je straks een seintje bij een dienst die begint.",
  callTitleVideo: "📹 {naam} belt je (video)",
  callTitleSpraak: "📞 {naam} belt je",
  callBody: "Tik om op te nemen in ZekerFlex.",
  missedTitle: "Gemiste oproep van {naam}",
  missedVideoBody: "📹 Videogesprek — tik om terug te bellen.",
  missedBody: "📞 Tik om terug te bellen.",
  newMessage: "Nieuw bericht",
  actieBeantwoorden: "Beantwoorden",
  actieGelezen: "Gelezen",
  herinneringTitel: "⏰ Herinnering",
  herinneringVan: "⏰ Herinnering: bericht van {naam}",
  herinneringBody: "Tik om het bericht te bekijken.",
  groepBelTitel: "👥 {naam} belt in {groep}",
  afspraakAfgezegdTitle: "📅 Afgezegd: {titel}",
  afspraakAfgezegdBody: "{naam} heeft de afspraak van {wanneer} afgezegd.",
  lijnTitle: { voicemail: "Voicemail van {van}", sms: "Sms van {van}", terugbelverzoek: "Terugbelverzoek van {van}" },
  lijnBody: "Bekijk het bij je werknummer.",
  favorietTitle: "⭐ {bedrijf} heeft je als favoriet",
  favorietBody: "Je staat in hun lijst van vaste krachten.",
  reserveTitle: "📋 Je staat op de reservebank: {titel}",
  reserveBody: "{bedrijf}, {wanneer}. Zegt iemand af, dan krijg jij als eerste een berichtje.",
  cancelledReasonBody: "De opdrachtgever heeft je dienst van {wanneer} geannuleerd. Reden: {reden}",
  uitgekozenTitle: "✅ Je bent uitgekozen: {titel}",
  uitgekozenBody: "{bedrijf} heeft je ingepland voor {wanneer}. Zet hem in je agenda!",
  uitnodigingTitle: "✉️ {bedrijf} nodigt je persoonlijk uit",
  uitnodigingBody: "{titel}, {wanneer}. Bekijk de klus en laat weten of je kunt.",
  aanbrengVerdiendTitle: "🎉 Je hebt {bedrag} aanbrengbonus verdiend",
  aanbrengVerdiendBody: "{bedrijf} heeft 8 goedgekeurde uren. ZekerFlex maakt de bonus binnen {dagen} dagen over naar je eigen rekening.",
  naarHuisTitle: "🏠 Eerder naar huis: {titel}",
  naarHuisBody: "Het bedrijf heeft je eerder naar huis gestuurd. Je krijgt de geplande {uren} uur betaald. Dien je uren in de app in.",
  naarHuisUitzonderingBody: "Het bedrijf heeft je dienst beëindigd omdat je je niet kon legitimeren of een vereiste miste. Alleen je gewerkte uren worden betaald. Klopt dat niet? Zet het in je toelichting bij je uren.",
  cancelledVergoedingBody: "Het bedrijf heeft je dienst van {wanneer} te laat geannuleerd. Je krijgt {bedrag} vergoeding: het bedrijf krijgt een factuur en ZekerFlex maakt het bedrag over zodra het betaald is.",
  datum: { wd: [...FREELANCER_DICTS.nl.date.wd], mon: [...FREELANCER_DICTS.nl.date.mon] },
};

/**
 * De pushteksten van een machinetaal: elk vertaald sjabloon wordt weer de functie die WORKER_PUSH heeft, met zijn plaatshouders
 * ingevuld; wat ontbreekt (of maar half vertaald is, zoals één van enkel-/meervoud) blijft de Engelse functie.
 */
export function machinePush(s: DiepDeelsLijst<PushSjabloon> | undefined, en: WorkerPushTexts): WorkerPushTexts {
  if (!s) return en;
  const uit: Record<string, unknown> = { ...en };
  const engels = en as unknown as Record<string, unknown>;
  for (const [k, v] of Object.entries(s)) {
    if (typeof v !== "string" || !Object.hasOwn(engels, k)) continue;
    const e = engels[k];
    if (typeof e === "string") uit[k] = v;
    else if (typeof e === "function" && Object.hasOwn(PARAMS, k)) {
      const namen: readonly string[] = PARAMS[k as keyof typeof PARAMS];
      uit[k] = (...a: unknown[]) => vulIn(v, Object.fromEntries(namen.map((n, i) => [n, String(a[i] ?? "")])));
    }
  }
  if (s.badge) uit.badge = voegSamen(en.badge, s.badge);
  const { followMoreEen, followMoreMeer, idOkVolgendeEen, idOkVolgendeMeer, callTitleVideo, callTitleSpraak, lijnTitle, payoutIncomplete } = s;
  if (followMoreEen && followMoreMeer) uit.followMore = (n: number) => ` ${vulIn(n === 1 ? followMoreEen : followMoreMeer, { n })}`;
  if (idOkVolgendeEen && idOkVolgendeMeer) uit.idOkVolgende = (stap: string, n: number) => (n <= 1 ? vulIn(idOkVolgendeEen, { stap }) : vulIn(idOkVolgendeMeer, { stap, n }));
  if (callTitleVideo && callTitleSpraak) uit.callTitle = (naam: string, video: boolean) => vulIn(video ? callTitleVideo : callTitleSpraak, { naam });
  const lt = lijnTitle;
  if (lt?.voicemail && lt.sms && lt.terugbelverzoek) {
    const vast = { voicemail: lt.voicemail, sms: lt.sms, terugbelverzoek: lt.terugbelverzoek };
    uit.lijnTitle = (soort: keyof typeof vast, van: string) => vulIn(vast[soort], { van });
  }
  const pi = payoutIncomplete;
  if (pi?.iban && pi.dest && pi.pending) {
    const vast = { iban: pi.iban, dest: pi.dest, pending: pi.pending };
    uit.payoutIncompleteBody = (r: keyof typeof vast) => vast[r];
  }
  return uit as unknown as WorkerPushTexts;
}

const MACHINE_PUSH = new Map<string, WorkerPushTexts>();

/** De pushteksten in de app-taal van de werker: een handgemaakte taal uit WORKER_PUSH, een machinetaal uit zijn vertaling. */
export function pushTeksten(locale: Locale): WorkerPushTexts {
  if (isBasisLocale(locale)) return WORKER_PUSH[locale];
  const klaar = MACHINE_PUSH.get(locale);
  if (klaar) return klaar;
  const t = machinePush(serverVertaling(locale)?.push, WORKER_PUSH.en);
  MACHINE_PUSH.set(locale, t);
  return t;
}

/** Korte dag- en maandnamen in de taal van de werker; een machinetaal zonder vertaling krijgt het Engels. */
function datum(locale: Locale): { wd: readonly string[]; mon: readonly string[] } {
  if (isBasisLocale(locale)) return FREELANCER_DICTS[locale].date;
  const d = serverVertaling(locale)?.push?.datum;
  const en = FREELANCER_DICTS.en.date;
  return { wd: d?.wd?.length === 7 ? d.wd : en.wd, mon: d?.mon?.length === 12 ? d.mon : en.mon };
}

/** "do 5/11 19:00" in the worker's language, Dutch time (short, for offers). */
export function pushDay(locale: Locale, d: Date): string {
  const p = amsterdamParts(d);
  return `${datum(locale).wd[p.weekday] ?? ""} ${p.day}/${p.month} ${amsterdamClock(d)}`;
}

/** "5 nov 09:00" in the worker's language, Dutch time. */
export function pushDayMonth(locale: Locale, d: Date): string {
  const p = amsterdamParts(d);
  return `${p.day} ${datum(locale).mon[p.month - 1] ?? ""} ${amsterdamClock(d)}`;
}

/** "€ 19,00/u" with the worker's own per-hour unit. */
export function pushRate(t: WorkerPushTexts, cents: number): string {
  return `€ ${(cents / 100).toFixed(2).replace(".", ",")}${t.perHour}`;
}

/** "do 5 nov 09:00–17:00" in the worker's language, Dutch time. */
export function pushWhen(locale: Locale, w: { startsAt: Date; endsAt: Date }): string {
  const d = datum(locale);
  const p = amsterdamParts(w.startsAt);
  return `${d.wd[p.weekday] ?? ""} ${p.day} ${d.mon[p.month - 1] ?? ""} ${amsterdamClock(w.startsAt)}–${amsterdamClock(w.endsAt)}`;
}
