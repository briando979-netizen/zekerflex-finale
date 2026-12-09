import type { DiepDeels } from "@/lib/i18n/talen-motor";
import { PUSH_SJABLOON_NL, type PushSjabloon } from "@/lib/i18n/worker-push";
import { FOUTEN } from "@/lib/i18n/fouten";
import { ID_LABELS, ID_REDENEN } from "@/lib/i18n/id-redenen";
import { PROFIELFOTO_TEKSTEN, type ProfielFotoTeksten } from "@/lib/i18n/profielfoto";
import { UITNODIGING_TEKSTEN, type UitnodigingTeksten } from "@/lib/i18n/uitnodigingen";
import { RONDE2_TEKSTEN, type Ronde2Teksten } from "@/lib/i18n/ronde2";
import { RONDE3_TEKSTEN, type Ronde3Teksten } from "@/lib/i18n/ronde3";
import { RONDE4_TEKSTEN, type Ronde4Teksten } from "@/lib/i18n/ronde4";
import { RONDE5_TEKSTEN, type Ronde5Teksten } from "@/lib/i18n/ronde5";
import { AGENDA_SJABLOON_NL, type AgendaSjabloon } from "@/lib/worker/agenda-teksten";
import { MAIL_VOET } from "@/lib/mail/vorm";
import { AANMELDING_COMPLEET_MAIL } from "@/lib/mail/werker/aanmelding-compleet";
import { ABU_FASE_MAIL } from "@/lib/mail/werker/abu-fase";
import { ACCOUNT_WISSEN_MAIL } from "@/lib/mail/werker/account-wissen";
import { GESCHIL_MAIL } from "@/lib/mail/werker/geschil";
import { IBAN_CODE_MAIL } from "@/lib/mail/werker/iban-code";
import { ID_GEVERIFIEERD_MAIL } from "@/lib/mail/werker/id-geverifieerd";
import { KLUSVOORSTEL_MAIL } from "@/lib/mail/werker/klusvoorstel";
import { PASSKEY_CODE_MAIL, PASSKEY_MAANDEN, PASSKEY_MELDING_MAIL, PASSKEY_TIJDSTIP } from "@/lib/mail/werker/passkey";
import { UITGEKOZEN_MAIL } from "@/lib/mail/werker/uitgekozen";
import { UITZEND_BIJGEWERKT_MAIL } from "@/lib/mail/werker/uitzend-bijgewerkt";
import { UREN_BEDRIJF_MIST_MAIL } from "@/lib/mail/werker/uren-bedrijf-mist";
import { VERIFICATIE_MAIL } from "@/lib/mail/werker/verificatie";
import { WACHTWOORD_MAIL } from "@/lib/mail/werker/wachtwoord";
import { WELKOM_MAIL } from "@/lib/mail/werker/welkom";
import { BRANCHES_MELDING, type BranchesMeldingTekst } from "@/lib/onboarding/branches-melding-teksten";
import { HERINNERING_TEKSTEN, type HerinneringTeksten } from "@/lib/onboarding/herinnering-teksten";
import { UITZEND_NIEUW, type UitzendNieuwTeksten } from "@/lib/agreements/uitzend-nieuw-teksten";
import { HULP_TEKSTEN } from "@/lib/hulp/teksten";
import type { HulpTeksten } from "@/lib/hulp/hulpjes";
import { CHAT_TEKSTEN } from "@/lib/chat/teksten-talen";
import type { ChatTeksten } from "@/lib/chat/teksten";
import { LOCATIE_TEKSTEN, type LocatieTeksten } from "@/lib/locatie/teksten";
import { TELEFONIE_TEKSTEN, type TelefonieTeksten } from "@/lib/telephony/teksten";
import { LIJN_TEKSTEN, type LijnTeksten } from "@/lib/telephony/lijn-teksten";

// ---------------------------------------------------------------------------
// De bron voor de machinetalen van wat de server aan een werker laat zien of stuurt (29 nov 2026, eigenaar: "vertaal alles"):
// pushes, mails, de agenda-feed, herinneringen, en de werkerschermen waarvan de server de tekst meegeeft (hulpcentrum, chat,
// Op locatie, telefonie, profielfoto, foutmeldingen, ID-redenen; de ID-scan zelf zit in het domein auth). Eén tabel met het Nederlands (en het Engels als hulp
// bij de betekenis) voor scripts/talen-motor.mjs --domein serverteksten; elke tabel hieronder blijft zelf de bron van zijn
// vijf handgemaakte talen. Alleen het script, de tests en de types gebruiken dit bestand; de app leest de vertalingen via
// lib/i18n/serverteksten-lader.ts. Pushes en de agenda zijn functies: daarvoor staat hier hun Nederlandse sjabloon.
// ---------------------------------------------------------------------------

export interface ServerTeksten {
  push: PushSjabloon;
  agenda: AgendaSjabloon;
  mailVoet: string;
  mail: {
    aanmeldingCompleet: (typeof AANMELDING_COMPLEET_MAIL)["nl"];
    abuFase: (typeof ABU_FASE_MAIL)["nl"];
    accountWissen: (typeof ACCOUNT_WISSEN_MAIL)["nl"];
    geschil: (typeof GESCHIL_MAIL)["nl"];
    ibanCode: (typeof IBAN_CODE_MAIL)["nl"];
    idGeverifieerd: (typeof ID_GEVERIFIEERD_MAIL)["nl"];
    klusvoorstel: (typeof KLUSVOORSTEL_MAIL)["nl"];
    passkeyMaanden: (typeof PASSKEY_MAANDEN)["nl"];
    passkeyTijdstip: (typeof PASSKEY_TIJDSTIP)["nl"];
    passkeyCode: (typeof PASSKEY_CODE_MAIL)["nl"];
    passkeyMelding: (typeof PASSKEY_MELDING_MAIL)["nl"];
    uitgekozen: (typeof UITGEKOZEN_MAIL)["nl"];
    uitzendBijgewerkt: (typeof UITZEND_BIJGEWERKT_MAIL)["nl"];
    urenBedrijfMist: (typeof UREN_BEDRIJF_MIST_MAIL)["nl"];
    verificatie: (typeof VERIFICATIE_MAIL)["nl"];
    wachtwoord: (typeof WACHTWOORD_MAIL)["nl"];
    welkom: (typeof WELKOM_MAIL)["nl"];
  };
  branchesMelding: BranchesMeldingTekst;
  herinnering: HerinneringTeksten;
  uitzendNieuw: UitzendNieuwTeksten;
  hulp: HulpTeksten;
  chat: ChatTeksten;
  locatie: LocatieTeksten;
  telefonie: TelefonieTeksten;
  lijn: LijnTeksten;
  profielfoto: ProfielFotoTeksten;
  uitnodigingen: UitnodigingTeksten;
  /** reactie automatisch intrekken, vinkjes, pushsoorten, niet uitgekozen, archief, Ontdekken (lib/i18n/ronde2.ts, 9 dec 2026) */
  ronde2: Ronde2Teksten;
  /** kalender en tariefschuif op Ontdekken, weergave automatisch, routeknoppen (lib/i18n/ronde3.ts, 9 dec 2026) */
  ronde3: Ronde3Teksten;
  /** hoge kans, ook op deze dagen, vaardigheden, tariefuitleg freelance, zoeken, favoriet in het menu (lib/i18n/ronde4.ts) */
  ronde4: Ronde4Teksten;
  /** andere werktijden voorstellen bij een reactie (lib/i18n/ronde5.ts) */
  ronde5: Ronde5Teksten;
  /** sleutel → tekst (lib/i18n/fouten.ts) */
  fouten: Record<string, string>;
  /** sleutel → tekst (lib/i18n/id-redenen.ts: ID_REDENEN en ID_LABELS) */
  idRedenen: Record<string, string>;
}

type Taal = "nl" | "en";
const perSleutel = (tabel: Readonly<Record<string, Readonly<Record<Taal, string>>>>, taal: Taal): Record<string, string> =>
  Object.fromEntries(Object.entries(tabel).map(([k, t]) => [k, t[taal]]));

function deTaal(taal: Taal): ServerTeksten {
  return {
    push: PUSH_SJABLOON_NL,
    agenda: AGENDA_SJABLOON_NL,
    mailVoet: MAIL_VOET[taal],
    mail: {
      aanmeldingCompleet: AANMELDING_COMPLEET_MAIL[taal],
      abuFase: ABU_FASE_MAIL[taal],
      accountWissen: ACCOUNT_WISSEN_MAIL[taal],
      geschil: GESCHIL_MAIL[taal],
      ibanCode: IBAN_CODE_MAIL[taal],
      idGeverifieerd: ID_GEVERIFIEERD_MAIL[taal],
      klusvoorstel: KLUSVOORSTEL_MAIL[taal],
      passkeyMaanden: PASSKEY_MAANDEN[taal],
      passkeyTijdstip: PASSKEY_TIJDSTIP[taal],
      passkeyCode: PASSKEY_CODE_MAIL[taal],
      passkeyMelding: PASSKEY_MELDING_MAIL[taal],
      uitgekozen: UITGEKOZEN_MAIL[taal],
      uitzendBijgewerkt: UITZEND_BIJGEWERKT_MAIL[taal],
      urenBedrijfMist: UREN_BEDRIJF_MIST_MAIL[taal],
      verificatie: VERIFICATIE_MAIL[taal],
      wachtwoord: WACHTWOORD_MAIL[taal],
      welkom: WELKOM_MAIL[taal],
    },
    branchesMelding: BRANCHES_MELDING[taal],
    herinnering: HERINNERING_TEKSTEN[taal],
    uitzendNieuw: UITZEND_NIEUW[taal],
    hulp: HULP_TEKSTEN[taal],
    chat: CHAT_TEKSTEN[taal],
    locatie: LOCATIE_TEKSTEN[taal],
    telefonie: TELEFONIE_TEKSTEN[taal],
    lijn: LIJN_TEKSTEN[taal],
    profielfoto: PROFIELFOTO_TEKSTEN[taal],
    uitnodigingen: UITNODIGING_TEKSTEN[taal],
    ronde2: RONDE2_TEKSTEN[taal],
    ronde3: RONDE3_TEKSTEN[taal],
    ronde4: RONDE4_TEKSTEN[taal],
    ronde5: RONDE5_TEKSTEN[taal],
    fouten: perSleutel(FOUTEN, taal),
    idRedenen: perSleutel({ ...ID_REDENEN, ...ID_LABELS }, taal),
  };
}

/** Het Nederlands (de bron) en het Engels (hulp bij de betekenis; push en agenda hebben alleen een Nederlands sjabloon). */
export const SERVERTEKSTEN_DICTS: { nl: ServerTeksten; en: DiepDeels<ServerTeksten> } = (() => {
  const en: DiepDeels<ServerTeksten> = { ...deTaal("en") };
  delete en.push;
  delete en.agenda;
  return { nl: deTaal("nl"), en };
})();
