// ---------------------------------------------------------------------------
// The public chat assistant's own brain: small talk and the common questions,
// answered instantly and correctly without a language model. When the model
// is connected it handles the open questions; these stay the fast path.
// Each answer can carry follow-up suggestions, sent to the widget as a final
// line "[[vraag 1|vraag 2|…]]" which it renders as tap-able chips.
// ---------------------------------------------------------------------------

import { JONGEREN_ANTWOORD, JONGEREN_VRAAG } from "@/lib/marketing/jongeren";

export interface IntentReply {
  reply: string;
  suggestions: string[];
}

// ZekerFlex Bank, het voorschot voor zzp'ers en de doorverwijsbonus staan uit (lib/app-mode.ts, BANK_AAN): niet beloven.
const START = ["Hoe snel word ik uitbetaald?", "Wat kost ZekerFlex voor bedrijven?", "Hoe meld ik me aan?", "Kan ik zonder KVK werken?"];

function hourGreeting(now = new Date()): string {
  const h = Number(new Intl.DateTimeFormat("nl-NL", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Amsterdam" }).format(now));
  return h < 6 ? "Goedenacht" : h < 12 ? "Goedemorgen" : h < 18 ? "Goedemiddag" : "Goedenavond";
}

const SMALL_TALK: { re: RegExp; answer: () => IntentReply }[] = [
  {
    re: /^(hoi+|hoii*|hallo+|hey+|hee+|hi+|hello|yo|hai|dag|goede(morgen|middag|avond|nacht)|morgen|moi|heuj|hallo daar|salut)[\s!.,?]*$/i,
    answer: () => ({
      reply: `${hourGreeting()}! 👋 Leuk dat je er bent. Ik ben de ZekerFlex-assistent en help je met alles over werken via ZekerFlex, personeel inhuren en uitbetalen. Waar kan ik je mee helpen?`,
      suggestions: START,
    }),
  },
  {
    re: /^(bedankt|dank ?je( wel)?|dank u( wel)?|thanks|thx|top|super|perfect|fijn|helder|duidelijk|ok(é|e|ay)?|oké|prima|mooi)[\s!.,]*$/i,
    answer: () => ({ reply: "Graag gedaan! 😊 Kan ik je nog ergens anders mee helpen?", suggestions: ["Hoe meld ik me aan?", "Contact met een mens", "Hoe snel word ik uitbetaald?"] }),
  },
  {
    re: /^(doei|dag dag|tot ziens|later|bye|tot later|fijne dag)[\s!.,]*$/i,
    answer: () => ({ reply: "Tot ziens en een fijne dag! Je kunt me altijd weer openen via de knop rechtsonder. 👋", suggestions: [] }),
  },
  {
    re: /hoe gaat( het)?( met je)?|alles goed|how are you/i,
    answer: () => ({ reply: "Met mij gaat het prima, dank je! Ik sta 24/7 klaar. En met jou? Waar kan ik je mee helpen?", suggestions: START }),
  },
  {
    re: /wie ben (jij|je)|wat ben (jij|je)|ben je (een )?(robot|bot|mens|ai)|met wie (praat|spreek) ik/i,
    answer: () => ({
      reply: "Ik ben de digitale assistent van ZekerFlex. Ik beantwoord vragen direct, dag en nacht. Wil je liever een mens spreken? Mail support@zekerflex.com, dan reageren we zo snel mogelijk.",
      suggestions: ["Contact met een mens", "Wat doet ZekerFlex?"],
    }),
  },
  {
    re: /^(wat (doet|is) zekerflex|wat doen jullie|vertel (eens )?(over|meer)|uitleg)[\s?!.]*$/i,
    answer: () => ({
      reply: "ZekerFlex verbindt bedrijven met gecontroleerde zzp'ers en uitzendkrachten voor losse diensten. Bedrijven plaatsen een klus en betalen alleen per gewerkt uur; werkenden kiezen zelf hun klussen en kiezen zelf hoe snel ze worden uitbetaald, op hun eigen bankrekening.",
      suggestions: ["Ik zoek werk", "Ik zoek personeel", "Wat kost ZekerFlex voor bedrijven?"],
    }),
  },
];

const TOPICS: { re: RegExp; answer: IntentReply }[] = [
  {
    // 27 dec 2026: werken kan vanaf 13 jaar (vlag jongeren-werk, lib/marketing/jongeren.ts); de assistent legt het uit en verwijst
    // naar /nog-geen-18. Vóór "ik zoek werk": "ik ben 16 en zoek werk" hoort hier.
    re: JONGEREN_VRAAG,
    answer: { reply: JONGEREN_ANTWOORD, suggestions: ["Kan ik als uitzendkracht werken?", "Contact met een mens"] },
  },
  {
    re: /ik zoek (werk|een baan|klussen)|werk zoeken|bijverdienen|geld verdienen|bijbaan/i,
    answer: { reply: "Top! Maak gratis een account via 'Aan de slag', vul je vak, beschikbaarheid en woonplaats in en doorloop een korte identiteitscheck. Daarna zie je klussen bij jou in de buurt en reageer je met één tik.", suggestions: ["Hoe snel word ik uitbetaald?", "Heb ik een KVK nodig?", "Kan ik als uitzendkracht werken?"] },
  },
  {
    re: /ik zoek (personeel|mensen|krachten|medewerkers)|personeel (nodig|inhuren)|mensen inhuren|tekort aan personeel/i,
    answer: { reply: "Daar helpen we je graag mee. Registreer je bedrijf en plaats een dienst; passende krachten uit de buurt kunnen reageren als ze beschikbaar zijn. Je betaalt € 3,50 platformkosten per gewerkt uur — geen abonnement of opstartkosten.", suggestions: ["Plan een demo", "Hoe werkt matching?", "Wat kost ZekerFlex voor bedrijven?"] },
  },
  {
    re: /uitbetaal|betaald|payout|wanneer.*(betaal|geld)|hoe snel.*geld/i,
    answer: { reply: "Na goedkeuring van je uren kies je per klus: betaalopdracht direct indienen (4% van de factuur), binnen 3 werkdagen indienen (2%) of gratis wachten tot de opdrachtgever betaalt. Het geld gaat naar je eigen bankrekening; je bank kan er daarna nog even over doen.", suggestions: ["Hoe vul ik mijn uren in?", "Kan ik zonder KVK werken?"] },
  },
  {
    re: /voorschot/i,
    answer: { reply: "Een voorschot voor zzp'ers is er op dit moment niet. Wil je eerder je geld, kies dan na goedkeuring van je uren 'direct indienen' (4%) of 'binnen 3 werkdagen' (2%). Werk je als uitzendkracht, dan betaalt je uitzendbureau je loon op vaste momenten.", suggestions: ["Hoe snel word ik uitbetaald?", "Kan ik zonder KVK werken?"] },
  },
  {
    // vóór de prijs-regel: "reiskosten" bevat "kost"
    re: /kilometer|reiskost|rittenadministratie|ritten ?registratie|km-?vergoeding/i,
    answer: { reply: "Elke dienst waarvoor je uren indient, zet ZekerFlex als rit in je kilometer-administratie: van huis naar de opdrachtgever en terug, met een afstand die je zelf kunt aanpassen. Ritten buiten ZekerFlex voeg je toe. Als zzp'er mag je met je eigen auto € 0,23 per zakelijke km aftrekken; de lijst download je voor je boekhouder.", suggestions: ["Hoe zit het met btw en belasting?", "Hoe meld ik me aan?"] },
  },
  {
    re: /prijs|prijzen|kost|tarief|fee|commissie|abonnement|wat betaal/i,
    answer: { reply: "Bedrijven betalen € 3,50 platformkosten per gewerkt uur, alleen als er echt iemand werkt — geen abonnement of opstartkosten. Voor werkenden is ZekerFlex gratis.", suggestions: ["Plan een demo", "Hoe snel word ik uitbetaald?"] },
  },
  {
    re: /zekerflex bank|bankrekening|rekening openen|\bbank\b/i,
    answer: { reply: "ZekerFlex Bank is gestopt. Je verdiensten gaan altijd naar je eigen bankrekening (IBAN); die vul je in bij Account.", suggestions: ["Hoe snel word ik uitbetaald?", "Hoe meld ik me aan?"] },
  },
  {
    // vóór de betaalpas-regel: Apple Pay en Google Pay zijn er wél, als betaalwijze
    re: /apple pay|google pay/i,
    answer: { reply: "Een eigen ZekerFlex-pas in je Wallet is er niet. Je verdiensten gaan altijd naar je eigen bankrekening (IBAN), en die gebruik je gewoon met Apple Pay of Google Pay.", suggestions: ["Hoe snel word ik uitbetaald?", "Ik zoek werk"] },
  },
  {
    re: /betaalpas|pinpas|debitcard|kaart aanvragen/i,
    // betaalpassen kunnen niet: Stripe weigerde de kaartuitgifte op 30 oktober 2026; geen belofte doen
    answer: { reply: "Een ZekerFlex-betaalpas is er niet. Je verdiensten ontvang je op je eigen bankrekening, en daar betaal je met je eigen pas.", suggestions: ["Hoe snel word ik uitbetaald?", "Hoe meld ik me aan?"] },
  },
  {
    re: /sparen|spaarrente|rente|potje|vastzetten|deposito/i,
    answer: { reply: "Sparen, potjes en rente heeft ZekerFlex niet. Je verdiensten gaan naar je eigen bankrekening; sparen doe je bij je eigen bank.", suggestions: ["Hoe snel word ik uitbetaald?", "Hoe zit het met btw en belasting?"] },
  },
  {
    re: /uitzend|zonder kvk|geen kvk|loonstrook|payroll/i,
    // 21 nov 2026: ZekerFlex is zelf geen uitzendbureau meer; het aangesloten uitzendbureau is de werkgever en verloont
    answer: { reply: "Geen KVK-nummer of EU-btw-nummer? Dan werk je als uitzendkracht via een aangesloten uitzendbureau. Dat bureau is je werkgever: het regelt je contract, loonheffing, vakantiegeld en pensioen volgens zijn cao, en je loonstrook krijg je van het bureau. In de app zet je bij het filter Type klus de Uitzendklussen aan en meld je je aan; het bureau neemt dan contact met je op.", suggestions: ["Hoe meld ik me aan?", "Hoe snel word ik uitbetaald?"] },
  },
  {
    re: /belasting|btw|inkomstenbelasting|aangifte|kvk|kleineondernemers|\bkor\b/i,
    answer: { reply: "Als zzp'er heb je een KVK-inschrijving of een geldig EU-btw-nummer nodig. ZekerFlex maakt je facturen automatisch. Onder Je administratie zie je je urencriterium, btw en de KOR, en download je een jaaroverzicht met omzet, btw, uren en kilometers voor je aangifte.", suggestions: ["Kan ik als uitzendkracht werken?", "Hoe snel word ik uitbetaald?"] },
  },
  {
    // 26 dec 2026: eerder naar huis gestuurd = de geplande uren (lib/timesheets/naar-huis.ts); vóór "uren invullen", want die vraag komt vaak samen
    re: /naar huis (gestuurd|sturen|moest)|eerder (naar huis|weg|stoppen)|geen werk meer|sent home/i,
    answer: { reply: "Stuurt het bedrijf je eerder naar huis omdat het rustig is of er geen werk meer is? Dan krijg je de geplande uren betaald (100%, min de geplande pauze). Vul na afloop je uren in en kies 'Het bedrijf stuurde me eerder naar huis'. Ga je zelf eerder weg, dan krijg je je gewerkte uren. Kon je je niet legitimeren of miste je een vereiste van de klus, dan betaalt het bedrijf alleen de gewerkte uren.", suggestions: ["Hoe vul ik mijn uren in?", "Contact met een mens"] },
  },
  {
    re: /uren (invullen|indienen|schrijven)|inchecken|uitchecken|urenbrief|timesheet/i,
    answer: { reply: "Hangt het bedrijf een QR-code op, dan check je in door die met je telefoon te scannen. Na je klus vul je je uren in stappen in: gewerkt? → kloppen de uren? → eventuele extra kosten → beoordeling → hoe snel je betaald wilt worden → indienen.", suggestions: ["Hoe snel word ik uitbetaald?", "Wat als ik niet kon werken?"] },
  },
  {
    re: /annuleer|annuleren|afzeggen|niet (kan|kon) (werken|komen)|ziek/i,
    answer: { reply: "Kun je niet? Zeg zo vroeg mogelijk af via Mijn klussen of vraag een vervanger aan. Heeft de opdrachtgever afgezegd of was er geen werk, geef dat dan door bij 'Uren invullen' → 'Nee, niet gewerkt' — ZekerFlex handelt het af, inclusief een eventuele annuleringsvergoeding.", suggestions: ["Hoe vul ik mijn uren in?", "Contact met een mens"] },
  },
  {
    re: /verzeker|aov|aansprakelijk|ongevallen|rechtsbijstand/i,
    answer: { reply: "Verzekeringen sluit ZekerFlex niet af. Als zzp'er regel je je aansprakelijkheids- en arbeidsongeschiktheidsverzekering zelf, bij een verzekeraar of bijvoorbeeld een broodfonds.", suggestions: ["Hoe zit het met btw en belasting?", "Contact met een mens"] },
  },
  {
    re: /verwijs|uitnodig|vriend|bonus|referral/i,
    answer: { reply: "Voor het doorverwijzen van een vriend is er geen bonus. Breng je als werker een nieuw bedrijf aan dat daarna 8 uur afneemt, dan krijg je €30. Je persoonlijke link staat op de website in je account, onder Aanbrengbonus.", suggestions: ["Ik zoek werk", "Ik zoek personeel"] },
  },
  {
    re: /level|badge|xp|beloning/i,
    answer: { reply: "Met elke afgeronde klus en goede review verdien je XP en stijg je van Starter tot Diamant. Je level staat als badge op je profiel, zodat opdrachtgevers zien hoeveel ervaring je hebt.", suggestions: ["Ik zoek werk", "Hoe meld ik me aan?"] },
  },
  {
    re: /\bdba\b|schijnzelfstand|modelovereenkomst|wet dba/i,
    answer: { reply: "ZekerFlex legt afspraken vast en signaleert onder meer urenconcentratie, opeenvolgende weken en omzetafhankelijkheid. Dat geeft geen garantie over de arbeidsrelatie: de feitelijke werkwijze blijft bepalend.", suggestions: ["Kan ik als uitzendkracht werken?", "Wat kost ZekerFlex voor bedrijven?"] },
  },
  {
    re: /aanmeld|registr|account|beginnen|starten|inschrijv|hoe meld/i,
    answer: { reply: "Aanmelden kan gratis via 'Aan de slag'. Als zzp'er heb je een KVK-inschrijving of een geldig EU-btw-nummer nodig; zonder die twee werk je als uitzendkracht. Je doorloopt een korte identiteitscheck (foto van je ID en een selfie). Bedrijven registreren hun organisatie en plaatsen direct diensten.", suggestions: ["Kan ik als uitzendkracht werken?", "Waarom een identiteitscheck?"] },
  },
  {
    re: /identiteit|\bkyc\b|selfie|paspoort|\bid\b|verificatie/i,
    answer: { reply: "De identiteitscheck (foto van de voor- en achterkant van je ID plus een selfie) zorgt dat iedereen op ZekerFlex is wie hij zegt te zijn — veilig voor werkenden én bedrijven, en verplicht voor uitbetalen. Je gegevens worden versleuteld bewaard.", suggestions: ["Is mijn data veilig?", "Hoe meld ik me aan?"] },
  },
  {
    re: /match|hoe werkt|vind.*klus|shift|klus(sen)?/i,
    answer: { reply: "Je geeft je vak, beschikbaarheid en woonplaats op. Bij een nieuwe dienst rangschikt ZekerFlex kandidaten op reistijd, betrouwbaarheid en vakmatch, en filter je zelf op branche, dag, tijd, tarief en afstand.", suggestions: ["Ik zoek werk", "Hoe snel word ik uitbetaald?"] },
  },
  {
    re: /demo|afspraak|bellen|kennismak|presentatie/i,
    answer: { reply: "Een demo plan je via de pagina 'Demo' — kies een moment dat jou uitkomt en we laten in 20 minuten zien hoe je personeel plaatst, uren goedkeurt en betaalt.", suggestions: ["Wat kost ZekerFlex voor bedrijven?", "Ik zoek personeel"] },
  },
  {
    re: /vacature|werken bij|solliciteer|baan bij zekerflex/i,
    answer: { reply: "Wil je bij ZekerFlex zelf komen werken? Kijk op de pagina 'Werken bij' en stuur een open sollicitatie — we lezen alles.", suggestions: ["Contact met een mens"] },
  },
  {
    re: /webshop|winkel|kleding|veiligheidsschoen|pbm|werkkleding/i,
    // 21 nov 2026: de webshop staat uit (lib/shop/aan.ts)
    answer: { reply: "ZekerFlex heeft geen webshop meer. Bij elke klus zie je wel welke spullen je nodig hebt, zoals werkkleding of veiligheidsschoenen.", suggestions: ["Ik zoek werk"] },
  },
  {
    re: /veilig|privacy|data|gegevens|avg|gdpr/i,
    answer: { reply: "Het platform draait in Nederland, gevoelige gegevens worden versleuteld opgeslagen, analytics werkt zonder cookies en elke handeling wordt vastgelegd in een auditspoor.", suggestions: ["Waarom een identiteitscheck?"] },
  },
  {
    re: /contact|mens spreken|medewerker spreken|bereik|mail|telefoon|hulp nodig|klacht/i,
    answer: { reply: "Je bereikt ons via support@zekerflex.com (algemeen: info@zekerflex.com). Ben je ingelogd? Dan kun je ook in de app chatten met ZekerFlex Support.", suggestions: ["Hoe meld ik me aan?"] },
  },
];

const norm = (s: string) => s.trim().replace(/\s+/g, " ");

/** Small talk — always answered here, also mid-conversation. */
export function smallTalk(text: string): IntentReply | null {
  const t = norm(text);
  if (t.length > 60) return null;
  return SMALL_TALK.find((x) => x.re.test(t))?.answer() ?? null;
}

/** A known topic. */
/**
 * Een vast antwoord past bij een korte vraag ("wat kost het?"). Een lange, eigen
 * vraag ("mijn kok is ziek, kan ik vanavond nog iemand krijgen?") raakt vaak één
 * los woord van een onderwerp; die gaat naar het taalmodel, met het vaste
 * antwoord als hint.
 */
export const VAST_ANTWOORD_MAX_WOORDEN = 12;
export const kortGenoegVoorVastAntwoord = (text: string) => text.trim().split(/\s+/).filter(Boolean).length <= VAST_ANTWOORD_MAX_WOORDEN;

export function topicAnswer(text: string): IntentReply | null {
  return TOPICS.find((x) => x.re.test(norm(text)))?.answer ?? null;
}

export function fallbackAnswer(): IntentReply {
  return {
    reply: "Goede vraag — die kan ik nog niet zeker beantwoorden. Mail support@zekerflex.com, dan helpt een collega je persoonlijk. Of kies hieronder een onderwerp:",
    suggestions: START,
  };
}

/** The widget's wire format: answer text plus a final suggestions line. */
export function withSuggestions(r: IntentReply): string {
  return r.suggestions.length ? `${r.reply}\n[[${r.suggestions.join("|")}]]` : r.reply;
}
