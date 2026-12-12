import { handtekeningOngeldigTekst } from "@/lib/webhooks/handtekening";
import { env } from "@/lib/env";
import { readForm, signatureValid } from "@/lib/telephony/webhook";
import { xmlMetStem } from "@/lib/telephony/stem";
import { twiml, sayAndGather, hangupAfter, say, redirect } from "@/lib/telephony/twiml";
import { binnenKantoortijd, naarMedewerkerTwiml } from "@/lib/telephony/wachtrij";
import { getCall, addTurn, patchCall } from "@/lib/telephony/store";
import { voiceForLang, recogLang, scriptOrDefault, voicemailMessage, type Lang } from "@/lib/telephony/scripts";
import { isGoodbye, isGreetingOnly, isStopVerzoek, looksLikeVoicemail } from "@/lib/telephony/intents";
import { recordOptOut } from "@/lib/telephony/consent";
import { alertOwner } from "@/lib/ops/alert";
import { logger } from "@/lib/logger";
import { stopOpname } from "@/lib/telephony/twilio";
import { EERSTE_WACHT_MS, EEN_OGENBLIK, ERR_LINE, FALLBACK, binnen, parkeer, spreekAntwoord, vervolgUrl, vraagModel } from "@/lib/telephony/agent-antwoord";
import { webhookTekst, WEBHOOK_MAX } from "@/lib/http/webhook-lezen";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// "Ik wil een mens"-herkenning, NL + EN.
const FORWARD =
  /\b(de baas|\bbaas\b|briando|eigenaar|directeur|met iemand|iemand spreken|een mens|een medewerker|doorverbind|doorschakel|met een persoon|verantwoordelijke|the boss|a human|a person|someone|representative|an agent|manager)\b/i;

// Antwoord op alleen een begroeting. "Hallo?" betekent aan de telefoon meestal
// "is daar iemand?", dus eerst dat, buiten <Gather> zodat nog een "hallo" het niet afkapt.
const HEARD: Record<Lang, string> = {
  nl: "Ja, ik hoor u goed.",
  en: "Yes, I can hear you.",
};
const GREET_QUESTION: Record<Lang, string> = {
  nl: "Waar kan ik u mee helpen — zoekt u personeel, zoekt u zelf werk, of heeft u een andere vraag?",
  en: "How can I help — are you looking for staff, looking for work yourself, or do you have another question?",
};

const BYE_LINE: Record<Lang, string> = {
  nl: "Fijn dat u belde. Een prettige dag nog, en tot ziens.",
  en: "Thanks for calling. Have a great day, and goodbye.",
};

// Het stopverzoek ("bel ons niet meer"). VASTGELEGD zeggen we alleen als het nummer echt op de niet-bellen-lijst staat;
// lukte dat niet, dan beloven we alleen wat ook gebeurt: de melding aan een collega (alertOwner hieronder).
const STOP_VASTGELEGD: Record<Lang, string> = {
  nl: "Dat respecteer ik. Uw nummer staat nu op onze niet-bellen-lijst; wij bellen u niet meer. Bedankt voor uw tijd, en tot ziens.",
  en: "I respect that. Your number is now on our do-not-call list; we will not call you again. Thank you for your time, and goodbye.",
};
const STOP_DOORGEGEVEN: Record<Lang, string> = {
  nl: "Dat respecteer ik. Ik geef uw verzoek door aan een collega, die uw nummer van onze bellijst haalt. Bedankt voor uw tijd, en tot ziens.",
  en: "I respect that. I am passing your request on to a colleague, who will take your number off our call list. Thank you for your time, and goodbye.",
};

// POST /api/telephony/gather — de gesprekslus in de gekozen taal. Twilio stuurt
// wat de beller zei (SpeechResult); de AI antwoordt kort en we luisteren opnieuw.
export async function POST(request: Request): Promise<Response> {
  const lees = await webhookTekst(request, WEBHOOK_MAX.twilio);
  if (!lees.ok) return lees.response;
  const params = readForm(lees.tekst);
  if (!signatureValid(request, params)) return handtekeningOngeldigTekst();

  const callId = new URL(request.url).searchParams.get("callId");
  const rec = callId ? await getCall(callId) : null;
  const lang: Lang = rec?.lang ?? "nl";
  const voice = voiceForLang(lang);
  if (!rec || !callId) {
    return xmlMetStem(twiml(hangupAfter(ERR_LINE[lang], voice)));
  }
  const base = env.APP_BASE_URL.replace(/\/+$/, "");
  const action = `${base}/api/telephony/gather?callId=${callId}`;

  const speech = (params.SpeechResult ?? "").trim();
  const firstReply = !rec.transcript.some((t) => t.who === "beller");
  if (speech) await addTurn(callId, "beller", speech).catch(() => undefined);

  // Voicemail of bandje (alleen als wij belden): één bericht inspreken en ophangen.
  if (speech && rec.direction === "outbound" && looksLikeVoicemail(speech)) {
    const message = voicemailMessage(rec.script);
    await addTurn(callId, "ai", `(voicemail) ${message}`).catch(() => undefined);
    return xmlMetStem(twiml(hangupAfter(message, voice)));
  }

  // Stopverzoek: vóór het afscheid ("nee bedankt, bel me niet meer" is allebei) en zonder taalmodel. De andere partij is
  // bij uitgaand het gebelde nummer, bij inkomend de beller.
  if (speech && isStopVerzoek(speech)) {
    const nummer = rec.direction === "outbound" ? rec.toNumber : rec.fromNumber;
    const vastgelegd = await recordOptOut(nummer, "stopverzoek tijdens een gesprek met de AI-beller").then(
      () => true,
      (err: unknown) => {
        logger.error("stopverzoek niet vastgelegd", { callId, error: (err as Error).message });
        return false;
      },
    );
    if (!vastgelegd) {
      await alertOwner({
        key: `stopverzoek:${callId}`,
        severity: "warning",
        title: "Stopverzoek aan de telefoon niet vastgelegd",
        detail: "Iemand vroeg de AI-beller om niet meer gebeld te worden, maar de niet-bellen-lijst bijwerken mislukte. Zet het nummer van dit gesprek met de hand op de niet-bellen-lijst.",
        url: "/admin/beller",
      }).catch(() => undefined);
    }
    const zin = (vastgelegd ? STOP_VASTGELEGD : STOP_DOORGEGEVEN)[lang];
    await addTurn(callId, "ai", zin).catch(() => undefined);
    await patchCall(callId, { status: "completed" }).catch(() => undefined);
    return xmlMetStem(twiml(hangupAfter(zin, voice)));
  }

  if (speech && isGoodbye(speech, firstReply)) {
    await addTurn(callId, "ai", BYE_LINE[lang]).catch(() => undefined);
    await patchCall(callId, { status: "completed" }).catch(() => undefined);
    // De uitkomst komt via de status-callback, ook als iemand zomaar ophangt.
    return xmlMetStem(twiml(hangupAfter(BYE_LINE[lang], voice)));
  }

  // Alleen een begroeting gaat niet naar het taalmodel: dat spiegelt de begroeting
  // of komt leeg terug. Uitgaand herhalen we waarom we bellen.
  if (speech && isGreetingOnly(speech, firstReply)) {
    const question = rec.direction === "outbound" ? scriptOrDefault(rec.script).question : GREET_QUESTION[lang];
    await addTurn(callId, "ai", `${HEARD[lang]} ${question}`).catch(() => undefined);
    return xmlMetStem(twiml(say(HEARD[lang], voice) + sayAndGather(question, action, { voice, recogLang: recogLang(lang) })));
  }

  // een mens spreken: niet meer meteen doorschakelen, maar de wachtrij (13 nov, eigenaar); buiten kantoortijd of zonder
  // nummer een terugbelverzoek (lib/telephony/wachtrij.ts). Geen taalmodel nodig, dus ook met "alles gratis" meteen.
  if (speech && FORWARD.test(speech)) {
    await addTurn(callId, "ai", "(naar een medewerker, in de wachtrij)").catch(() => undefined);
    const kantoor = binnenKantoortijd(new Date());
    const heeftNummer = Boolean(env.TELEPHONY_FORWARD_NUMBER);
    // Het gesprek met een eigen medewerker nemen we niet op; het terugbelverzoek (buiten kantoortijd) wel.
    if (kantoor && heeftNummer && rec.direction === "inbound" && rec.providerCallId) await stopOpname(rec.providerCallId);
    return xmlMetStem(twiml(naarMedewerkerTwiml({ base, callId, lang, voice, kantoor, heeftNummer })));
  }

  // Het taalmodel. Duurt het langer dan een beller stil wil zijn, dan "een ogenblik", en de vervolgaanvraag haalt het
  // antwoord op (lib/telephony/agent-antwoord.ts).
  const antwoord = vraagModel(callId, rec, lang);
  const snel = await binnen(antwoord, EERSTE_WACHT_MS);
  if (!snel.klaar) {
    parkeer(callId, antwoord);
    return xmlMetStem(twiml(say(EEN_OGENBLIK[lang], voice) + redirect(vervolgUrl(callId))));
  }
  return spreekAntwoord(callId, snel.tekst ?? FALLBACK[lang], lang);
}
