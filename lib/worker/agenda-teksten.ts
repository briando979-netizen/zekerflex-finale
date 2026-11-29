import { vulIn } from "@/lib/i18n/vul-in";
import type { BasisLocale, Locale } from "@/lib/i18n/config";
import { isBasisLocale, serverVertaling } from "@/lib/i18n/serverteksten-lader";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

// De teksten in de agenda-feed van een werker (lib/worker/calendar-feed.ts), losgezet op 29 nov 2026 zodat de talen-motor ze kan
// vertalen zonder de feed (prisma, kv) te laden. Alleen voor de server.

/** Teksten in de feed, in de app-taal van de werker (een agenda-app stuurt geen taal mee). */
export interface AgendaTekst {
  calName: string;
  intro: (company: string) => string;
  pause: (minutes: number) => string;
  dress: (text: string) => string;
  cancelledLine: string;
  checkIn: string;
  cancelledPrefix: string;
  alarm: (company: string) => string;
}

/** de vijf handgemaakte talen; een machinetaal komt uit agendaTeksten hieronder */
export const FEED_TEXT: Record<BasisLocale, AgendaTekst> = {
  nl: {
    calName: "ZekerFlex diensten",
    intro: (c) => `Je dienst via ZekerFlex bij ${c}.`,
    pause: (n) => `Pauze: ${n} minuten.`,
    dress: (x) => `Kleding: ${x}`,
    cancelledLine: "Deze dienst gaat niet door.",
    checkIn: "Check op tijd in op locatie.",
    cancelledPrefix: "Gaat niet door: ",
    alarm: (c) => `Over 2 uur begint je dienst bij ${c}`,
  },
  en: {
    calName: "ZekerFlex shifts",
    intro: (c) => `Your shift via ZekerFlex at ${c}.`,
    pause: (n) => `Break: ${n} minutes.`,
    dress: (x) => `Clothing: ${x}`,
    cancelledLine: "This shift is cancelled.",
    checkIn: "Check in on site on time.",
    cancelledPrefix: "Cancelled: ",
    alarm: (c) => `Your shift at ${c} starts in 2 hours`,
  },
  pl: {
    calName: "Zmiany ZekerFlex",
    intro: (c) => `Twoja zmiana przez ZekerFlex u ${c}.`,
    pause: (n) => `Przerwa: ${n} min.`,
    dress: (x) => `Strój: ${x}`,
    cancelledLine: "Ta zmiana jest odwołana.",
    checkIn: "Zamelduj się na miejscu na czas.",
    cancelledPrefix: "Odwołana: ",
    alarm: (c) => `Za 2 godziny zaczyna się Twoja zmiana u ${c}`,
  },
  ro: {
    calName: "Ture ZekerFlex",
    intro: (c) => `Tura ta prin ZekerFlex la ${c}.`,
    pause: (n) => `Pauză: ${n} minute.`,
    dress: (x) => `Îmbrăcăminte: ${x}`,
    cancelledLine: "Această tură a fost anulată.",
    checkIn: "Fă check-in la locație la timp.",
    cancelledPrefix: "Anulată: ",
    alarm: (c) => `Tura ta la ${c} începe în 2 ore`,
  },
  uk: {
    calName: "Зміни ZekerFlex",
    intro: (c) => `Ваша зміна через ZekerFlex у ${c}.`,
    pause: (n) => `Перерва: ${n} хв.`,
    dress: (x) => `Одяг: ${x}`,
    cancelledLine: "Цю зміну скасовано.",
    checkIn: "Вчасно відмітьтеся на місці.",
    cancelledPrefix: "Скасовано: ",
    alarm: (c) => `Через 2 години починається ваша зміна у ${c}`,
  },
};

/** Het Nederlands als sjabloon met plaatshouders: de bron voor de vertaling (lib/i18n/serverteksten.ts). */
export const AGENDA_SJABLOON_NL = {
  calName: "ZekerFlex diensten",
  intro: "Je dienst via ZekerFlex bij {bedrijf}.",
  pause: "Pauze: {minuten} minuten.",
  dress: "Kleding: {tekst}",
  cancelledLine: "Deze dienst gaat niet door.",
  checkIn: "Check op tijd in op locatie.",
  cancelledPrefix: "Gaat niet door:",
  alarm: "Over 2 uur begint je dienst bij {bedrijf}",
};
export type AgendaSjabloon = typeof AGENDA_SJABLOON_NL;

/** Een vertaald sjabloon weer als feedteksten; wat ontbreekt blijft de Engelse tekst. */
export function maakAgenda(s: DiepDeelsLijst<AgendaSjabloon> | undefined, en: AgendaTekst): AgendaTekst {
  if (!s) return en;
  const { intro, pause, dress, alarm } = s;
  return {
    calName: s.calName ?? en.calName,
    intro: intro ? (c) => vulIn(intro, { bedrijf: c }) : en.intro,
    pause: pause ? (n) => vulIn(pause, { minuten: n }) : en.pause,
    dress: dress ? (x) => vulIn(dress, { tekst: x }) : en.dress,
    cancelledLine: s.cancelledLine ?? en.cancelledLine,
    checkIn: s.checkIn ?? en.checkIn,
    // de motor haalt spaties rond een zin weg: de spatie na het voorvoegsel komt hier terug
    cancelledPrefix: s.cancelledPrefix ? `${s.cancelledPrefix} ` : en.cancelledPrefix,
    alarm: alarm ? (c) => vulIn(alarm, { bedrijf: c }) : en.alarm,
  };
}

/** De feedteksten in de app-taal; een machinetaal uit zijn vertaling (lib/i18n/serverteksten-lader.ts). */
export function agendaTeksten(lang: Locale): AgendaTekst {
  if (isBasisLocale(lang)) return FEED_TEXT[lang];
  return maakAgenda(serverVertaling(lang)?.agenda, FEED_TEXT.en);
}
