import { createHash } from "node:crypto";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { logger } from "@/lib/logger";
import { ALLEEN_APP_VLAG } from "@/lib/app-vereist";
import { WERK_IN_BELGIE_VLAG, WERK_IN_BUITENLAND_VLAG } from "@/lib/geo/vestiging-land";
import { JONGEREN_VLAG } from "@/lib/jongeren/vlag";
import { AANBRENGBONUS_VLAG } from "@/lib/rewards/aanbrengbonus";
import { VACATURES_VLAG } from "@/lib/vacatures/regels";

// ---------------------------------------------------------------------------
// Feature flags / remote config.
//
// Flip features on or off, or roll them out to a percentage of users, WITHOUT a
// redeploy — stored in the KeyValueStore, read with a short in-memory cache.
// Evaluation per user is deterministic (a user stays in or out of a rollout),
// supports an allowlist (userIds/roles) for early access, and falls back to a
// code-defined default so a flag that was never configured still behaves.
// ---------------------------------------------------------------------------

export interface FlagDef {
  key: string;
  label: string;
  description: string;
  /** behaviour when nothing is configured in the store */
  default: boolean;
}

// Known flags (for the admin UI + safe defaults). Evaluation also works for any
// ad-hoc key, but listing it here documents it and gives it a default.
export const FLAG_REGISTRY: FlagDef[] = [
  { key: "brein-assistent", label: "ZekerFlex-assistent (brein)", description: "De AI-assistent in de chat en op /dashboard|/werkgever/assistent.", default: true },
  { key: "autopilot", label: "Autopilot", description: "Laat de autopilot-acties draaien (naast de eigen aan/uit in Admin → Autopilot).", default: true },
    { key: "auto-uitrol", label: "Auto-uitrol: main vanzelf controleren en live zetten", description: "Hoofdschakelaar van de Auto-uitrol. Kies uit, kijken of aan in Beheer, Live zetten (daar wordt ook de modus gezet): kijken = een droge ronde die alleen laat zien wat hij zou doen, aan = rolt echt uit na 3 minuten rust en een schone controle, nooit bij een database-wijziging. Zet je de vlag alleen hier aan, zonder modus, dan doet de lus niets.", default: false },
  { key: "uren-auto-goedkeuren", label: "Uren automatisch goedkeuren aanbieden", description: "Toon opdrachtgevers de optie om uren automatisch te laten goedkeuren.", default: true },
  { key: "qr-betalen", label: "QR-betalen", description: "QR-betaallink op facturen.", default: true },
  { key: "zzp-tariefgrens", label: "Zzp-klussen alleen vanaf de tariefgrens", description: "Aan (standaard) = een gewoon bedrijf in Nederland plaatst een zzp-klus alleen vanaf de tariefgrens van het rechtsvermoeden (38 euro per uur in 2026, 39 euro vanaf 2027; een tarief op de grens telt als eronder; lib/zzp/tariefgrens.ts); ook bewerken en een tegenbod accepteren onder die grens kan niet. Klussen van een uitzendpartner en klussen in België vallen erbuiten. Uit = alleen het gewone minimumtarief, zoals voor 8 december 2026. Besluit eigenaar 8 dec 2026, na het Temper-arrest.", default: true },
  { key: "zzp-sectorminimum", label: "Zzp-klussen: minimum uurtarief per sector", description: "Aan (standaard) = staat de tariefgrens (39 euro vanaf 2027) uit, dan geldt per sector een minimum uurtarief dat uitkomt op wat een werknemer in die sector de werkgever kost (cao-loon plus vakantiegeld, vakantiedagen, premies en pensioen; lib/zzp/tariefgrens.ts). De sector volgt uit de titel van de klus. Klussen van een uitzendpartner en klussen in België vallen erbuiten. Uit = alleen het gewone minimumtarief. Besluit eigenaar 10 dec 2026.", default: true },
  { key: "winkel-ai-autopubliceren", label: "Winkel-AI zet producten zelf aan", description: "De winkel-agent zet een door hem gemaakt product zelf aan, maar alleen met echte voorraad én een echte foto. Uit = jij zet ze aan.", default: false },
  { key: "shop", label: "Webshop", description: "De klus-gear webshop.", default: true },
  { key: "agent-winkel", label: "Webshop via AI-assistenten", description: "De productlijst gaat elk kwartier naar Stripe, die hem deelt met AI-assistenten (ChatGPT, Copilot, …); een bestelling daar wordt een gewone webshopbestelling. Uit = er gaat niets meer naar Stripe; wat er al staat, blijft daar tot je het in Stripe uitzet.", default: true },
  { key: "agent-horeca", label: "Reserveren via AI-assistenten", description: "AI-assistenten kunnen bij horecazaken met online reserveren de vrije tijden zien en een tafel boeken (/api/agent/horeca), met dezelfde regels en mails als de eigen site. Uit = de API antwoordt dat hij dicht is.", default: true },
  { key: "ai-vertalen", label: "AI-vertalen in chat", description: "Herschrijven/vertalen-knop in de chat.", default: true },
  { key: "netwerk-pakketten", label: "Verbinding: wifi, VPN en 5G", description: "De netwerkpakketten in het werkgever-menu (Wifi en VPN) en hun API. Uit = het onderdeel is weg; bestaande instellingen blijven bewaard.", default: true },
  { key: "locatie-modules", label: "Op locatie: portofoon, toegang, kluis, printen", description: "De vier Op locatie-modules in het werkgever-menu, de werker-app en hun API (lib/locatie). Uit = het onderdeel is weg; instellingen, kentekens en de kluis blijven bewaard.", default: true },
  { key: "opbouwfase-melding", label: "Melding 'nog in de opbouwfase'", description: "Balk bovenaan het startscherm van /werkgever: nog niet officieel live, gegevens veilig, ideeën welkom. Zet uit bij de officiële start.", default: true },
  { key: "onboarding-onderhoud", label: "Melding 'we verbeteren de aanmelding'", description: "Melding in de start van werkgevers (bij werkers weg sinds 10 nov, eigenaar): we verbeteren de onboarding, dingen kunnen haperen en je krijgt bericht zodra het klaar is. Zet uit zodra de onboarding weer soepel werkt. Staat sinds 23 nov 2026 uit, omdat ZekerFlex live is.", default: true },
  { key: "welkom-ontwikkelingsnotitie", label: "Welkomstmail: nog in ontwikkeling", description: "Aan = elke nieuwe gebruiker leest in de welkomstmail (vijf talen) dat ZekerFlex nog in ontwikkeling is en dat we begin volgend jaar online gaan. Zet uit bij de officiële start.", default: true },
  { key: "werkrecht-eis", label: "Recht om te werken vragen vóór een klus", description: "Werkt sinds 21 nov niet meer: het recht om te werken staat uit in de code (WERKRECHT_AAN in lib/werkrecht/aan.ts, eigenaar: \"volledig verdwijnen\"); pas als dat weer true is, telt deze vlag. Aan = een werker moet vóór het reageren op of aannemen van een klus eerst aanvinken dat hij in Nederland mag werken (Verificatie); sinds 17 nov is dat vinkje genoeg, zonder document. Uit (standaard sinds 10 nov, eigenaar) = er wordt niets gevraagd en niets geblokkeerd; de melding en het paneel zijn dan weg. Zet je dit weer aan, dan geldt de verklaring opnieuw.", default: false },
  { key: "id-gezicht-automatisch", label: "ID-controle: automatisch goedkeuren op het gezicht", description: "Aan = als de pasfoto op het document en de selfie sterk overeenkomen (gelijkenis vanaf 42%, eigen gezichtsmodel op de server, gemeten op echte controles) en alle andere controles kloppen (code op het document, naam, geldigheid, werkrecht, leeftijd), keurt ZekerFlex de identiteit zelf goed. Uit = de gezichtsscore wordt nog wel bewaard en getoond, maar een medewerker beslist altijd. Een rijbewijs gaat altijd naar een medewerker. Standaard uit: zet dit pas aan na een meting op echte gevallen (de gezichtsscore staat bij elke beoordeling), want de selfie wordt nog niet op echtheid gecontroleerd.", default: false },
  { key: "eerste-maand-gratis", label: "Eerste maand gratis voor elk bedrijf (automatisch)", description: "Uit (standaard sinds 30 dec 2026, eigenaar: vervangen door 'eerste klus gratis'). Aan = bij de eerste goedgekeurde dienst van een bedrijf zonder gratis maand begint vanzelf een maand (30 dagen vanaf die dienst) zonder platformkosten; dezelfde gratis maand als de Partnerdeal in Beheer → Sales, één keer per bedrijf. Uit = geen automatische maand meer; de Partnerdeal in Beheer → Sales blijft met de hand mogelijk, en al gegeven maanden lopen gewoon af.", default: false },
  { key: "eerste-klus-gratis", label: "Eerste klus gratis voor elk bedrijf (automatisch)", description: "Aan (standaard sinds 30 dec 2026, eigenaar) = de allereerste klus van een bedrijf is zonder platformkosten (alle uren van alle werkers op die ene klus); vanaf de tweede klus gelden de gewone € 3,50 per gewerkt uur. Een lead-bedrijf van een verkoper krijgt deze korting niet. Uit = elk bedrijf betaalt vanaf de eerste klus platformkosten.", default: true },
  { key: "iphone-appstore", label: "iPhone-app in de App Store op de appspagina", description: "Aan = op /app en de homepage staat de echte App Store-knop voor de iPhone-app (Apple keurde versie 1.0 goed op 10 nov). De app staat in de App Store, maar nog niet in de EU (Apple wacht op de handelaarsstatus): zet dit pas aan als https://apps.apple.com/nl/app/zekerflex/id6832775836 op een iPhone in Nederland opent. Uit (standaard) = de knop \"TestFlight\" met uitleg, waarmee een iPhone de app nu installeert.", default: false },
  { key: "google-verificatiemail", label: "Verificatiemail ook bij aanmelden met Google of Apple", description: "Aan = een nieuw account dat via Google of Apple wordt gemaakt krijgt dezelfde bevestigingsmail (link + code) als een gewone aanmelding en moet het adres eerst bevestigen. Uit = zo’n account geldt meteen als bevestigd en krijgt een welkomstmail. Een verborgen adres van Apple (@privaterelay.appleid.com) geldt altijd meteen als bevestigd. Bestaande accounts veranderen niet.", default: true },
];

// Publiek = alleen flexwerk (lib/marketing/flexwerk-only.ts): verbergt de niet-flexwerk-onderdelen (het aanbod van de pijlers
// online en branche, /aanbod, de klussenkaart, de partnerpagina's en /developers) uit menu, voorpagina, voettekst, sitemap en
// Google. Die pagina's blijven bestaan en zijn via een directe link bereikbaar. De webshop, de apps-pagina's en de online-tools
// zijn sinds 22 nov 2026 helemaal uit de code (next.config.mjs stuurt hun oude adressen door).
FLAG_REGISTRY.push({
  key: "publiek-alleen-flexwerk",
  label: "Publiek: alleen flexwerk tonen",
  description:
    "Aan = de openbare site toont alleen flexwerk/uitzend/zzp/freelance: het aanbod voor online en branche-software (horeca, rijschool), het overzicht /aanbod, de klussenkaart, de partnerpagina's en het ontwikkelaarsportaal (/developers) verdwijnen uit het menu, de voorpagina, de voettekst, de sitemap en Google (noindex). Die pagina's blijven bestaan en zijn via een directe link bereikbaar. De webshop, apps & spelletjes, website maken, logo, advertentie op maat, starters, domeinnamen, de gratis checks en /online zijn sinds 22 nov 2026 helemaal weg; hun oude adressen sturen door. Uit (standaard) = de rest blijft zichtbaar zoals nu.",
  default: false,
});

FLAG_REGISTRY.push({
  key: "apple-kaart",
  label: "Apple-kaart op de kluskaartjes",
  description:
    "Aan = de kleine kaarten (kluspagina en inchecken van de werker, en het venster Actieve regio's bij de werkgever) komen van Apple (MapKit JS), met onze eigen kaart als vangnet als Apple niet laadt. Werkt alleen als de sleutel op de server staat (APPLE_MAPS_KEY_ID, APPLE_MAPS_KEY_P8, APPLE_TEAM_ID). Het IP-adres en het bekeken gebied van de bezoeker gaan dan naar Apple. Uit (standaard) = alles blijft op onze eigen kaart.",
  default: false,
});

FLAG_REGISTRY.push({
  key: "apple-wallet",
  label: "Werkpaspoort in Apple Wallet",
  description:
    "Aan = werkers zien bij hun Werkpaspoort in Safari (iPhone, iPad, Mac) de knop Zet in Apple Wallet. Werkt alleen als het pascertificaat op de server staat (APPLE_PASS_TYPE_ID, APPLE_PASS_CERT_PEM, APPLE_PASS_KEY_PEM, APPLE_WWDR_PEM, APPLE_TEAM_ID). Op de pas staan alleen de naam, de referentie en, als de werker delen aan heeft, een QR-code. Uit (standaard) = geen knop.",
  default: false,
});

// Boekhouding: bonnetjes per mail (lib/boekhouding/bonnen/mail-taak.ts); staat bewust apart omdat hij pas aan mag na een echte testmail.
FLAG_REGISTRY.push({
  key: "boekhouding-bonnen-mail",
  label: "Boekhouding: bonnetjes per mail verwerken",
  description:
    "Aan = elke 10 minuten wordt de Postvak (bonnetjes@zekerflex.com, een alias van info@) gelezen en worden bijlagen als bon in de echte administratie gezet; wat niet zeker klopt komt bij Beheer, Boekhouding, even kijken. Zet dit pas aan na een echte testmail: controleer de lijst eigen afzenders (de TransIP-servers scott201 en scott202 worden al vertrouwd; BONNEN_AUTHSERV_ID voegt er eventueel een toe). Uit (standaard) = er wordt geen mail gelezen.",
  default: false,
});

// ID-controle met een digitale ID-wallet (lib/kyc/wallet.ts, components/app/WalletVerifyButton.tsx): nieuwe Chrome op Android
// kent de Digital Credentials API, dus de kaart stond daar bij iedereen, terwijl vrijwel niemand in Nederland al een ID in een
// wallet heeft. Gemeten 12 nov: niemand gebruikte hem; de eigenaar vond hem verwarrend.
FLAG_REGISTRY.push({
  key: "kyc-wallet",
  label: "ID-controle: knop Digitale ID-wallet tonen",
  description:
    "Aan = op Verificatie staat (alleen in een browser die het kan, zoals nieuwe Chrome op Android) een kaart \"Digitale ID-wallet\" om een digitale ID uit de telefoon te delen in plaats van foto's te maken. Zet dit pas aan als Nederlanders echt een ID in hun wallet hebben (NL-wallet). Uit (standaard) = de kaart is weg; de ID-scan met de camera blijft gewoon.",
  default: false,
});

// ID-controle: een gezicht in de twijfelband (36,3% tot 42%) zelf goedkeuren als al het andere klopt (lib/onboarding/auto-redenen.ts).
// Gemeten 16 dec 2026 op de echte controles van 21 dagen: 15 van de 15 gevallen in deze band keurde de beheerder goed (geen enkele
// afgewezen), en 7 van de 7 waar verder niets mis was. De band onder 36,3% blijft altijd een mens (4 gevallen, 1 afgewezen).
FLAG_REGISTRY.push({
  key: "id-gezicht-twijfelband",
  label: "ID-controle: ook goedkeuren bij een gezicht tussen 36,3% en 42%",
  description:
    "Aan (standaard) = ligt de gelijkenis van de pasfoto en de selfie tussen 36,3% (aannemelijk) en 42% (zeker), dan keurt ZekerFlex de identiteit toch zelf goed, maar alleen als al het andere klopt: live camera, hoofd echt gedraaid, document geldig, code onderop het document (controlecijfers, documentnummer, geboortedatum, naam), leeftijd, niet bij een ander account gebruikt, en de beeldcontrole (als die aan staat) zonder bevindingen. Onder 36,3% kijkt altijd een medewerker. Uit = alleen vanaf 42% gaat het vanzelf. Werkt alleen als ook id-gezicht-automatisch aan staat. Gemeten 16 dec 2026: 15 van de 15 zulke gevallen keurde de beheerder goed.",
  default: true,
});

// De gezichtsvergelijking zelf beter (17 dec 2026, eigenaar: "maak de gezichtsvergelijking zelf beter, niet alleen de drempels").
// Aan: lib/kyc/gezicht/controle.ts vergelijkt het gemiddelde van vier bewerkingen van elk gezicht. Gemeten op de server (110 controles,
// 11.978 vreemde paren): 94 van 110 echte paren boven 42% (was 89) en 105 boven 36,3% (was 104), bij dezelfde kans op een vreemd gezicht.
FLAG_REGISTRY.push({
  key: "id-gezicht-verbeterd",
  label: "ID-controle: verbeterde gezichtsvergelijking",
  description:
    "Aan (standaard) = de pasfoto op het document en de selfie worden vergeleken na een ruimere uitsnede, met gelijkgetrokken belichting en contrast, als gemiddelde over vier bewerkingen van hetzelfde gezicht. Gemeten op 17 dec 2026 (110 echte controles, 11.978 paren met een vreemd gezicht): 94 van 110 boven 42% in plaats van 89, bij dezelfde kans op een vreemd gezicht. De drempels (42% en 36,3%) zijn niet veranderd. Uit = precies de manier van vóór 17 dec (één uitlijning). De score van de oude manier staat in elk geval bij de controle (scoreBasis).",
  default: true,
});

// Zelf opnieuw een selfie maken voordat een mens kijkt (lib/kyc/gezicht/herkansing.ts, 17 dec 2026).
FLAG_REGISTRY.push({
  key: "id-selfie-opnieuw",
  label: "ID-controle: werker maakt zelf nog een selfie voordat een medewerker kijkt",
  description:
    "Aan (standaard) = klopt bij de ID-controle alles behalve het gezicht (de gelijkenis onder 36,3%, geen bruikbaar gezicht op de selfie, of een hoofddraai die niet goed te zien was), dan vraagt de app de werker zelf een nieuwe selfie te maken, met tips (goed licht, recht in de camera, geen bril of pet). Hooguit twee keer; daarna beslist een medewerker, zoals altijd. Onder 36,3% keurt ZekerFlex nooit zelf goed, ook niet na een nieuwe selfie. Er wordt bij zo'n nieuwe poging niets bewaard en niemand gemeld. Uit = meteen naar een medewerker.",
  default: true,
});

// Zakelijke e-mail op het eigen domein van een klant (lib/mail/zf-accounts.ts, 16 nov): uit = elke aanvraag wacht op een klik in
// Admin → ZekerFlex Mail; aan = de mailbox wordt meteen gemaakt (met de mailregels op het domein). Eerst de kosten bij TransIP nakijken.
FLAG_REGISTRY.push({
  key: "zakelijke-mail-auto",
  label: "Zakelijke e-mail: mailbox op een klantdomein meteen maken",
  description:
    "Aan = vraagt een bedrijf een mailadres op zijn eigen domein aan (info@hunzaak.nl, alleen op een domein dat via ZekerFlex is gekocht of verhuisd), dan zet ZekerFlex meteen de mailregels op het domein en maakt het de mailbox bij TransIP. Uit (standaard) = de aanvraag wacht op jouw klik in Admin → ZekerFlex Mail. Kijk eerst wat een mailbox op een extra domein bij TransIP kost.",
  default: false,
});

// Boekhouding: de nachtelijke ronde (lib/boekhouding/nachtronde.ts); staat bewust uit tot het boeken en koppelen is gecontroleerd.
FLAG_REGISTRY.push({
  key: "boekhouding-nachtronde",
  label: "Boekhouding: nachtelijke ronde",
  description:
    "Aan = elke nacht boekt ZekerFlex per echte administratie de nieuwe facturen, koppelt banktransacties die zeker kloppen (twijfel blijft bij even kijken) en rekent het btw-concept opnieuw uit als er boekingen bij kwamen; en de eigenaar krijgt een melding 14, 7 en 2 dagen vóór een deadline en als er langer dan drie dagen werk bij even kijken ligt. Het systeem dient nooit zelf btw in. Zet dit pas aan na een controle van het boeken en koppelen bij Beheer, Boekhouding. Uit (standaard) = er gebeurt niets.",
  default: false,
});

// De echte paskamer (lib/shop/pasdienst.ts, 13 nov, eigenaar: "ja ja" op een betaalde pasdienst): kost ons per beeld.
FLAG_REGISTRY.push({
  key: "paskamer-echt-passen",
  label: "Paskamer: echt passen op de eigen foto (FASHN, betaald)",
  description:
    "Aan = in de paskamer kan een bezoeker na uitdrukkelijke toestemming een kledingstuk echt op zijn eigen foto laten zetten door de pasdienst FASHN (± 8 cent per beeld). De foto gaat alleen voor dat ene beeld naar FASHN, wordt daar na het beeld gewist en niet gebruikt om te trainen; ZekerFlex bewaart niets. Werkt pas met een sleutel en binnen het dagplafond (Beheer → Webshop → Kortingen & voorraad). Uit (standaard) = alleen de gratis paspop.",
  default: false,
});

// Spoedtoeslag op de spoedoproep (lib/spoed/regels.ts, 21 dec 2026).
FLAG_REGISTRY.push({
  key: "spoed-toeslag",
  label: "Spoedoproep: toeslag van € 15 per ingeplande werker",
  description:
    "Aan = een bedrijf dat een spoedoproep verstuurt, ziet de toeslag (€ 15 per werker die door de oproep wordt ingepland, exclusief btw) en moet er eerst mee akkoord gaan. De toeslag komt als eigen regel op de factuur voor platformkosten bij het goedkeuren van de uren; komt er niemand, dan kost het niets. In een gratis maand wordt ook de toeslag niet gerekend. Een klus met zo'n open oproep staat bovenaan bij werkers, met het label Spoed. Uit (standaard) = de spoedoproep is gratis en verandert niets aan de volgorde, zoals nu.",
  default: false,
});

// Klus in de buurt per mail (lib/notifications/klus-in-de-buurt.ts, 22 dec 2026).
FLAG_REGISTRY.push({
  key: "klus-in-de-buurt-mail",
  label: "Nieuwe klus: mail aan werkers in de buurt die zelf mogen reageren",
  description:
    "Aan (standaard) = plaatst een bedrijf een openbare klus, dan krijgen werkers binnen 25 km met een goedgekeurd ID die zelf mogen reageren maar geen automatisch voorstel krijgen (zzp'ers en flexwerkers met proefklussen over) één mail met de klus. Hoogstens 40 werkers per klus, hoogstens één mail per werker per zes uur, nooit bij een testklus; een werker kan zich afmelden via Nieuwe klussen die bij je passen. Er wordt niemand ingepland: de werker reageert zelf. Uit = alleen werkers met een gecontroleerd KVK- én btw-nummer horen van een nieuwe klus, zoals voorheen.",
  default: true,
});

// Geen werker gevonden bij de eerste klus: tegoed voor het bedrijf (lib/garantie/geen-werker.ts, 21 dec 2026).
FLAG_REGISTRY.push({
  key: "geen-werker-tegoed",
  label: "Geen werker gevonden: € 50 tegoed bij de eerste klus",
  description:
    "Aan = vinden we voor de allereerste klus van een gecontroleerd bedrijf niemand, dan krijgt dat bedrijf € 50 tegoed. Het tegoed gaat vanzelf van de eerstvolgende factuur voor platformkosten af; er wordt geen geld overgemaakt. Alleen als de klus openbaar stond, minstens 24 uur van tevoren is geplaatst en geen enkele werker ja zei. Eén keer per bedrijf; jij krijgt een melding om te bellen. Uit (standaard) = de nachtelijke taak telt alleen hoeveel bedrijven het zouden zijn. Zet dit pas aan als je de belofte ook op de site wilt doen.",
  default: false,
});

// Klussen na afloop afronden (lib/shifts/verlopen.ts, 14 nov): eerst een paar nachten droog tellen (KV meting:klussen-verlopen).
FLAG_REGISTRY.push({
  key: "klussen-verlopen-sluiten",
  label: "Klussen na afloop vanzelf afronden",
  description:
    "Aan = elke nacht (03:20 UTC) gaat een klus waarvan de eindtijd meer dan twee uur voorbij is en waar nog iemand op staat naar Afgerond. Een klus zonder inschrijving blijft open (die telt als onvervulde vraag). Er gaat geen mail of push uit; uren, facturen en reviews lopen gewoon door. Uit (standaard) = hij telt alleen hoeveel klussen het zouden zijn en bewaart dat.",
  default: false,
});

// Terugkaatsers verwerken (lib/mail/bounce-ronde.ts, 14 nov): eerst droog lezen en tellen (KV meting:mail-bounces).
FLAG_REGISTRY.push({
  key: "mail-bounce-verwerken",
  label: "Terugkaatsers (bounces) verwerken",
  description:
    "Aan = elk uur leest ZekerFlex de terugkaatsers in de postbus. Een adres dat niet bestaat krijgt geen outreach, nieuwsbrief of herinnering meer (verificatie, wachtwoord en beveiliging gaan altijd door); is het van een lead, dan komt het ook op de onderdrukkingslijst en gaat de lead op teruggekaatst. Weigert een provider onze mail (SPF, DKIM, DMARC, spam), dan krijg je een melding. In Beheer, Mail staat bij de mail dat hij terugkwam. Uit (standaard) = hij leest en telt alleen, en verandert niets.",
  default: false,
});

// De nieuwsroom (lib/nieuws/ronde.ts, 18 nov): berichten wachten standaard als concept op een mens.
FLAG_REGISTRY.push({
  key: "nieuws-vanzelf-plaatsen",
  label: "Nieuwsroom: berichten vanzelf plaatsen",
  description:
    "Aan = een nieuwsbericht dat de site zelf schreef en dat door de controle kwam (elk getal staat in de bron) gaat meteen op /nieuws. Uit (standaard) = het bericht wacht als concept in Beheer, Nieuwsroom tot je op Plaatsen drukt. Een afgekeurd bericht wordt nooit geplaatst. Wisselen kan ook in Beheer, Nieuwsroom.",
  default: false,
});

// De postbus info@ naloopt en indeelt (lib/mail/info-ronde.ts, 18 nov): eerst een proefstand die alleen opschrijft wat hij zou doen.
FLAG_REGISTRY.push({
  key: "info-mail-afhandelen",
  label: "Postbus info@ automatisch afhandelen",
  description:
    "Aan (echt) = elke 5 minuten: automatische mails gaan naar de map Automatisch, terugkaatsers naar de map Terugkaatsers, iemand die werk zoekt krijgt één eerste antwoord met de aanmeldlink (hooguit één per adres per 30 dagen, hooguit 20 per uur) en bij een mail van een bedrijf krijg je een melding. Er wordt nooit iets verwijderd en mails ouder dan 3 dagen blijven met rust. Uit (standaard, proef) = hij deelt alleen in en schrijft op wat hij zou doen; er wordt niets verplaatst en niets verstuurd. Kijk in Beheer, Mail.",
  default: false,
});

// De werker-omgeving alleen in de app (lib/app-vereist.ts). 21 nov 2026 aan in de code; 22 nov 2026 (eigenaar: "eerst browser, dan
// app") achter deze vlag, standaard uit: de app staat nog alleen in een testprogramma en bijna iedereen haakte af.
FLAG_REGISTRY.push({
  key: ALLEEN_APP_VLAG,
  label: "Werkers: de werker-omgeving alleen in de app",
  description:
    "Aan = een werker die /dashboard in een gewone browser opent, ziet alleen het scherm \"Installeer de ZekerFlex-app\" (de Android-app, de iPhone-app en een geïnstalleerde web-app komen er wel in; beheerders mogen altijd kijken). Zet dit pas aan als de app gewoon in de Play Store en de App Store staat, zonder testgroep of TestFlight. Uit (standaard) = eerst de browser: de werker doet zijn startstappen en bekijkt de klussen gewoon op de website, en krijgt na de ID-check een kaart die de app voorstelt (wegklikbaar).",
  default: false,
});

// Boekhouding: de bank automatisch ophalen (lib/boekhouding/bank/koppeling); aan pas na de eenmalige toestemming bij de bank.
FLAG_REGISTRY.push({
  key: "boekhouding-bankkoppeling",
  label: "Boekhouding: bank automatisch ophalen",
  description:
    "Aan = de transacties van gekoppelde bankrekeningen worden automatisch opgehaald (zonder een bestand te uploaden) en gekoppeld aan facturen en bonnen. Zet dit pas aan als de sleutels van de koppeling in .env.production staan en de eigenaar bij de bank toestemming heeft gegeven (Admin, Te doen). Uit (standaard) = er wordt niets opgehaald; uploaden van een afschrift blijft werken.",
  default: false,
});

// Werken in België (28 nov 2026, eigenaar wil naar België): een werklocatie met een Belgisch adres, opgezocht bij OpenStreetMap
// (lib/geo/vestiging-buitenland.ts). Standaard uit: geld, contracten en de Wet DBA-teksten zijn nog op Nederland gebouwd.
FLAG_REGISTRY.push({
  key: WERK_IN_BELGIE_VLAG,
  label: "Werklocaties in België",
  description:
    "Aan = een bedrijf kan bij Locaties, Jouw start, Klus uitzetten en een eenmalige locatie bij een klus het land kiezen (Nederland of België). Voor België vult het straat en huisnummer, de postcode (vier cijfers) en de plaats in, en ZekerFlex zoekt het adres op bij OpenStreetMap; vindt die niets, dan krijgt het bedrijf een eerlijke melding. Matching op afstand, inchecken binnen het gebied en de kaart werken dan met die plek, en bij het adres staat België. Uit (standaard) = alleen Nederlandse adressen, zoals altijd. Zet dit pas aan als de fee, de facturen, de overeenkomsten en de Wet DBA-teksten voor België zijn uitgezocht: die zijn nog op Nederland gebouwd. Staat Werklocaties in alle landen aan, dan telt die (België hoort daar ook bij).",
  default: false,
});

// Werk door jongeren van 13 tot en met 17 jaar (7 dec 2026, eigenaar). Standaard uit: de regels (lib/jongeren/regels.ts) zijn
// nog niet door een jurist nagekeken. Uit = iedereen onder de 18 wordt geweigerd, zoals altijd.
FLAG_REGISTRY.push({
  key: JONGEREN_VLAG,
  label: "Werk door jongeren (13 tot en met 17 jaar)",
  description:
    "Aan = jongeren vanaf 13 jaar kunnen zich aanmelden en werken, alleen in loondienst via een uitzendbureau en alleen op een dienst die het bedrijf geschikt heeft verklaard voor hun leeftijd. De app bewaakt zelf de wettelijke grenzen: uren per dag en per week, begin- en eindtijden, rust, pauze, geen zondag onder de 16, het aantal vakantieweken en geen nachtwerk. Onder de 16 moet een ouder of voogd eerst toestemming geven. Een medewerker beoordeelt de ID-controle van elke jongere. Uit (standaard) = werken kan vanaf 18 jaar, zoals altijd. Zet dit pas aan als een arbeidsjurist de regels heeft nagekeken en het uitzendbureau jongeren in dienst wil nemen.",
  default: false,
});

// Werklocaties in elk land (28 nov 2026, eigenaar): hetzelfde als `werk-in-belgie`, maar met elk land (ISO 3166). Standaard uit.
FLAG_REGISTRY.push({
  key: WERK_IN_BUITENLAND_VLAG,
  label: "Werklocaties in alle landen",
  description:
    "Aan = een bedrijf kan bij elke werklocatie (Locaties, Jouw start, Klus uitzetten en een eenmalige locatie bij een klus) een land kiezen: Nederland bovenaan, daarna België, Duitsland, Luxemburg, Frankrijk, de rest van de EU en de EER, en daarna alle andere landen, met de namen in de taal van de gebruiker. Buiten Nederland vult het straat en huisnummer, de postcode (in een land zonder postcodes mag die leeg) en de plaats in, en ZekerFlex zoekt het adres op bij OpenStreetMap; vindt die niets, dan krijgt het bedrijf een eerlijke melding. De postcode wordt bewaard met de landcode ervoor (DE-10115), zoals de thuisbasis van een werker. Uit (standaard) = alleen Nederland, of Nederland en België als Werklocaties in België aan staat. Zet dit pas aan als geld, facturen, overeenkomsten, uitzendregels en de kaart per land zijn uitgezocht: die zijn nog op Nederland gebouwd.",
  default: false,
});

FLAG_REGISTRY.push({
  key: "rooster-koppeling",
  label: "Koppeling met roostersoftware (Shiftbase)",
  description:
    "Aan = een bedrijf ziet bij Koppelingen & API de roosterkoppeling: Shiftbase koppelen met een API-sleutel, de vestigingen en functies koppelen aan die van ZekerFlex (met een uurtarief), en daarna komen de open diensten van de komende 14 dagen uit het rooster in ZekerFlex (elke 5 minuten). Met één klik (of vanzelf, in de automatische modus) wordt een open dienst een complete klus; de aangenomen werker gaat terug het rooster in en na goedkeuring ook de uren. Uit (standaard) = de koppeling is onzichtbaar en de ronde van elke 5 minuten doet niets. Zet dit pas aan als de koppeling met een echt Shiftbase-account is getest (Beheer → Te doen).",
  default: false,
});

// Aanbrengbonus (10 dec 2026, besluit eigenaar): € 30 voor een werker die een nieuw bedrijf aanbrengt, na 8 goedgekeurde uren.
FLAG_REGISTRY.push({
  key: AANBRENGBONUS_VLAG,
  label: "Aanbrengbonus voor werkers",
  description:
    "Aan (standaard) = een werker ziet op de website bij Account → Aanbrengbonus zijn persoonlijke link (/tip/<code>), een bedrijf dat zich via die link aanmeldt wordt aan de eerste werker gekoppeld, en zodra dat bedrijf 8 goedgekeurde uren heeft is de bonus van € 30 verdiend (push en bel aan de werker, taak in Beheer → Te doen). ZekerFlex maakt het bedrag met de hand over: Beheer → Aanbrengbonus, markeer als uitbetaald. In de apps uit de winkels staat het scherm niet. Uit = geen link, geen koppeling bij aanmelden en geen nieuwe bonussen; al verdiende bonussen blijven staan.",
  default: true,
});

// Vacatures per sollicitant (lib/vacatures/regels.ts, 21 dec 2026): een bedrijf dat een vaste of parttime kracht zoekt, betaalt per reactie.
FLAG_REGISTRY.push({
  key: VACATURES_VLAG,
  label: "Vacatures: € 20 per reactie van een werker",
  description:
    "Aan = een bedrijf (beheerder, na de controle van het bedrijf) kan onder Vacatures een vacature voor een vaste of parttime kracht plaatsen: titel, soort, plaats, uren, loon als vrije tekst, omschrijving en een maximum aantal reacties (standaard 10, van 1 tot 50). Het bedrijf moet eerst aanvinken dat het akkoord gaat met € 20 per reactie, exclusief btw; de prijs en het maximum worden op de vacature vastgelegd. Werkers met een compleet profiel en een goedgekeurd ID zien de vacatures (Account → Vacatures) en reageren met een korte motivatie; het bedrijf ziet naam (voornaam en eerste letter van de achternaam), plaats en motivatie en krijgt een melding. Bij het maximum sluit de vacature vanzelf. FACTUREN GAAN NOG MET DE HAND: de app legt alleen vast wat er te factureren is (aantal reacties × € 20, te zien bij het bedrijf onder Vacatures); er wordt nog geen factuur gemaakt. Uit (standaard) = geen pagina's, geen menu-ingang en de API antwoordt 404; bestaande vacatures en reacties blijven bewaard.",
  default: false,
});

export interface FlagOverride {
  /** master switch; undefined = use the registry default */
  enabled?: boolean | undefined;
  /** 0–100: deterministic percentage rollout (needs a userId) */
  rolloutPct?: number | undefined;
  /** always-on for these roles (early access, even while enabled=false) */
  roles?: string[] | undefined;
  /** always-on for these user ids */
  userIds?: string[] | undefined;
  note?: string | undefined;
  updatedAt: string;
  updatedBy: string;
}

export type FlagStore = Record<string, FlagOverride>;

export interface FlagContext {
  userId?: string | null;
  roles?: string[];
}

const KEY = "feature-flags";
const CACHE_MS = 30_000;
let cache: { store: FlagStore; at: number } = { store: {}, at: 0 };

async function loadStore(force = false): Promise<FlagStore> {
  if (!force && Date.now() - cache.at < CACHE_MS) return cache.store;
  try {
    const store = (await kvGet<FlagStore>(KEY)) ?? {};
    cache = { store, at: Date.now() };
  } catch (err) {
    logger.warn("feature flags load failed — using defaults", { error: (err as Error).message });
  }
  return cache.store;
}

function defaultFor(key: string): boolean {
  return FLAG_REGISTRY.find((f) => f.key === key)?.default ?? false;
}

/** 0–99 bucket, stable per (flag, user). */
function bucket(key: string, userId: string): number {
  const h = createHash("sha256").update(`${key}:${userId}`).digest();
  return h.readUInt32BE(0) % 100;
}

export function evaluate(key: string, override: FlagOverride | undefined, ctx: FlagContext): boolean {
  if (!override) return defaultFor(key);
  if (ctx.userId && override.userIds?.includes(ctx.userId)) return true;
  if (ctx.roles && override.roles?.some((r) => ctx.roles!.includes(r))) return true;
  if (override.enabled === false) return false;
  if (typeof override.rolloutPct === "number") {
    if (!ctx.userId) return override.rolloutPct >= 100 || override.enabled === true;
    return bucket(key, ctx.userId) < override.rolloutPct;
  }
  if (override.enabled === true) return true;
  return defaultFor(key);
}

/** Is a feature on for this caller? Never throws — on any error it uses the default. */
export async function featureEnabled(key: string, ctx: FlagContext = {}): Promise<boolean> {
  try {
    const store = await loadStore();
    return evaluate(key, store[key], ctx);
  } catch {
    return defaultFor(key);
  }
}

/** Every known (and configured) flag resolved for this caller — for /api/me/flags. */
export async function flagsFor(ctx: FlagContext): Promise<Record<string, boolean>> {
  const store = await loadStore();
  const keys = new Set([...FLAG_REGISTRY.map((f) => f.key), ...Object.keys(store)]);
  const out: Record<string, boolean> = {};
  for (const key of keys) out[key] = evaluate(key, store[key], ctx);
  return out;
}

export interface FlagAdminRow extends FlagDef {
  override: FlagOverride | null;
  effectiveDefault: boolean;
}

/** For the admin UI: registry + stored overrides + any ad-hoc stored keys. */
export async function adminFlags(): Promise<FlagAdminRow[]> {
  const store = await loadStore(true);
  const rows: FlagAdminRow[] = FLAG_REGISTRY.map((f) => ({ ...f, override: store[f.key] ?? null, effectiveDefault: f.default }));
  for (const [key, override] of Object.entries(store)) {
    if (!FLAG_REGISTRY.some((f) => f.key === key)) {
      rows.push({ key, label: key, description: "Ad-hoc flag (niet in de registry).", default: false, override, effectiveDefault: false });
    }
  }
  return rows;
}

export async function setFlag(key: string, patch: Omit<FlagOverride, "updatedAt" | "updatedBy">, by: string): Promise<void> {
  const store = await loadStore(true);
  store[key] = { ...patch, updatedAt: new Date().toISOString(), updatedBy: by };
  await kvSet(KEY, store);
  cache = { store, at: Date.now() };
}

export async function deleteFlag(key: string): Promise<void> {
  const store = await loadStore(true);
  delete store[key];
  await kvSet(KEY, store);
  cache = { store, at: Date.now() };
}

export function _resetFlagCacheForTest(): void {
  cache = { store: {}, at: 0 };
}
