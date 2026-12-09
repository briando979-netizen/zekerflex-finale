// De nieuwe teksten bij Ontdekken en de kluspagina van de werker (9 dec 2026): de seizoensknop en het snelle filter "Waar ik favoriet
// ben", de gemeten cijfers in "Over {bedrijf}", de ondertitel bij ingediende uren en de kaart "Extra info voor jou". Vijf talen, zoals
// de werker-app (nl, en, pl, ro, uk echt vertaald); een machinetaal valt terug op het Engels (zelfde terugval als
// lib/i18n/profielfoto.ts). Puur bestand: een invulling is een plaatshouder ({n}, {bedrijf}, {duur}) die de aanroeper met vulIn
// (lib/i18n/vul-in.ts) of vulGetal invult, nooit een functie (een servercomponent geeft geen functie aan een clientcomponent).
// Bestaande teksten blijven in lib/i18n/freelancer.ts (de kop van "Extra info voor jou" is ft.act.extraTitle).

import { metMachineTalen, type Locale } from "@/lib/i18n/config";
import { vulIn } from "@/lib/i18n/vul-in";
import type { SeizoenId } from "@/lib/shifts/seizoen-filter";

export { vulIn };

/**
 * Een tekst met een getal erin ({n}), per meervoudsvorm van de taal: `een` voor 1 (in het Oekraïens ook 21, 31, …), `weinig` voor de
 * kleine meervoudsvorm van het Pools en Oekraïens (2 t/m 4) en het Roemeens (2 t/m 19), `meer` voor de rest. Talen zonder
 * kleine meervoudsvorm (nl, en) zetten bij `weinig` dezelfde tekst als bij `meer`.
 */
export interface Getalstekst {
  een: string;
  weinig: string;
  meer: string;
}

export interface KlusExtraTeksten {
  /** Ontdekken: het snelle filter naast "Favoriete opdrachtgevers" (met pictogram, zoals de andere snelle filters) */
  favorietHier: string;
  /** Ontdekken: de seizoensknop per seizoen (lib/shifts/seizoen-filter.ts), zonder pictogram: dat staat bij het seizoen */
  seizoen: Record<SeizoenId, string>;
  /** Kluspagina, "Over {bedrijf}": gemeten cijfers (lib/employer/bedrijf-cijfers.ts) */
  cijfers: {
    /** "Reageert gemiddeld binnen {n} dagen op een reactie" */
    reageert: Getalstekst;
    /** "Kiest bij {n}% van de geplaatste klussen iemand uit" */
    kiest: string;
    /** "Betaalt facturen gemiddeld binnen {n} dagen" */
    betaalt: Getalstekst;
  };
  /** Kluspagina, na de klus: de ondertitel onder "Je uren zijn ingediend" */
  uren: {
    /** "Je hebt {duur} ingediend bij {bedrijf}." */
    ingediend: string;
    /** de zin erachter: de melding bij het goedkeuren bestaat (lib/notifications/approved-push.ts) */
    melding: string;
    uur: Getalstekst;
    minuut: Getalstekst;
    /** tussen de uren en de minuten: "6 uur en 30 minuten" */
    en: string;
  };
  /** Kluspagina: de kaart met de extra informatie van het bedrijf, alleen voor wie is uitgekozen */
  extraInfo: {
    /** "Van {bedrijf}" */
    van: string;
  };
}

export const KLUS_EXTRA_TEKSTEN: Record<Locale, KlusExtraTeksten> = metMachineTalen<KlusExtraTeksten>({
  nl: {
    favorietHier: "⭐ Waar ik favoriet ben",
    seizoen: { kerst: "Kerstklussen", koningsdag: "Koningsdagklussen", festival: "Festivalklussen" },
    cijfers: {
      reageert: {
        een: "Reageert gemiddeld binnen {n} dag op een reactie",
        weinig: "Reageert gemiddeld binnen {n} dagen op een reactie",
        meer: "Reageert gemiddeld binnen {n} dagen op een reactie",
      },
      kiest: "Kiest bij {n}% van de geplaatste klussen iemand uit",
      betaalt: {
        een: "Betaalt facturen gemiddeld binnen {n} dag",
        weinig: "Betaalt facturen gemiddeld binnen {n} dagen",
        meer: "Betaalt facturen gemiddeld binnen {n} dagen",
      },
    },
    uren: {
      ingediend: "Je hebt {duur} ingediend bij {bedrijf}.",
      melding: "Je krijgt een melding zodra je uren zijn gecontroleerd.",
      uur: { een: "{n} uur", weinig: "{n} uur", meer: "{n} uur" },
      minuut: { een: "{n} minuut", weinig: "{n} minuten", meer: "{n} minuten" },
      en: " en ",
    },
    extraInfo: { van: "Van {bedrijf}" },
  },
  en: {
    favorietHier: "⭐ Where I'm a favourite",
    seizoen: { kerst: "Christmas jobs", koningsdag: "King's Day jobs", festival: "Festival jobs" },
    cijfers: {
      reageert: {
        een: "Replies to responses within {n} day on average",
        weinig: "Replies to responses within {n} days on average",
        meer: "Replies to responses within {n} days on average",
      },
      kiest: "Picks someone for {n}% of posted jobs",
      betaalt: {
        een: "Pays invoices within {n} day on average",
        weinig: "Pays invoices within {n} days on average",
        meer: "Pays invoices within {n} days on average",
      },
    },
    uren: {
      ingediend: "You submitted {duur} to {bedrijf}.",
      melding: "You'll get a notification as soon as your hours have been checked.",
      uur: { een: "{n} hour", weinig: "{n} hours", meer: "{n} hours" },
      minuut: { een: "{n} minute", weinig: "{n} minutes", meer: "{n} minutes" },
      en: " and ",
    },
    extraInfo: { van: "From {bedrijf}" },
  },
  pl: {
    favorietHier: "⭐ Gdzie jestem ulubieńcem",
    seizoen: { kerst: "Zlecenia świąteczne", koningsdag: "Zlecenia na Dzień Króla", festival: "Zlecenia na festiwalach" },
    cijfers: {
      reageert: {
        een: "Odpowiada na zgłoszenia średnio w ciągu {n} dnia",
        weinig: "Odpowiada na zgłoszenia średnio w ciągu {n} dni",
        meer: "Odpowiada na zgłoszenia średnio w ciągu {n} dni",
      },
      kiest: "Wybiera kogoś przy {n}% opublikowanych zleceń",
      betaalt: {
        een: "Płaci faktury średnio w ciągu {n} dnia",
        weinig: "Płaci faktury średnio w ciągu {n} dni",
        meer: "Płaci faktury średnio w ciągu {n} dni",
      },
    },
    uren: {
      ingediend: "Wysłano {duur} do {bedrijf}.",
      melding: "Dostaniesz powiadomienie, gdy tylko twoje godziny zostaną sprawdzone.",
      uur: { een: "{n} godzinę", weinig: "{n} godziny", meer: "{n} godzin" },
      minuut: { een: "{n} minutę", weinig: "{n} minuty", meer: "{n} minut" },
      en: " i ",
    },
    extraInfo: { van: "Od: {bedrijf}" },
  },
  ro: {
    favorietHier: "⭐ Unde sunt favorit",
    seizoen: { kerst: "Joburi de Crăciun", koningsdag: "Joburi de Ziua Regelui", festival: "Joburi la festivaluri" },
    cijfers: {
      reageert: {
        een: "Răspunde la reacții în medie în {n} zi",
        weinig: "Răspunde la reacții în medie în {n} zile",
        meer: "Răspunde la reacții în medie în {n} de zile",
      },
      kiest: "Alege pe cineva la {n}% din joburile postate",
      betaalt: {
        een: "Plătește facturile în medie în {n} zi",
        weinig: "Plătește facturile în medie în {n} zile",
        meer: "Plătește facturile în medie în {n} de zile",
      },
    },
    uren: {
      ingediend: "Ai trimis {duur} către {bedrijf}.",
      melding: "Primești o notificare imediat ce orele tale au fost verificate.",
      uur: { een: "{n} oră", weinig: "{n} ore", meer: "{n} de ore" },
      minuut: { een: "{n} minut", weinig: "{n} minute", meer: "{n} de minute" },
      en: " și ",
    },
    extraInfo: { van: "De la {bedrijf}" },
  },
  uk: {
    favorietHier: "⭐ Де я у фаворитах",
    seizoen: { kerst: "Різдвяні роботи", koningsdag: "Роботи до Дня короля", festival: "Роботи на фестивалях" },
    cijfers: {
      reageert: {
        een: "Відповідає на відгуки в середньому протягом {n} дня",
        weinig: "Відповідає на відгуки в середньому протягом {n} днів",
        meer: "Відповідає на відгуки в середньому протягом {n} днів",
      },
      kiest: "Обирає когось для {n}% опублікованих робіт",
      betaalt: {
        een: "Сплачує рахунки в середньому протягом {n} дня",
        weinig: "Сплачує рахунки в середньому протягом {n} днів",
        meer: "Сплачує рахунки в середньому протягом {n} днів",
      },
    },
    uren: {
      ingediend: "Надіслано {duur} до {bedrijf}.",
      melding: "Ви отримаєте сповіщення, щойно ваші години перевірять.",
      uur: { een: "{n} годину", weinig: "{n} години", meer: "{n} годин" },
      minuut: { een: "{n} хвилину", weinig: "{n} хвилини", meer: "{n} хвилин" },
      en: " і ",
    },
    extraInfo: { van: "Від {bedrijf}" },
  },
});

/** Welke vorm van een Getalstekst bij dit getal hoort in deze taal (meervoudsregels van nl/en, pl, uk en ro; een machinetaal volgt het Engels). */
export function getalVorm(taal: Locale, n: number): keyof Getalstekst {
  const m10 = n % 10;
  const m100 = n % 100;
  if (taal === "pl") {
    if (n === 1) return "een";
    return m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14) ? "weinig" : "meer";
  }
  if (taal === "uk") {
    if (m10 === 1 && m100 !== 11) return "een";
    return m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14) ? "weinig" : "meer";
  }
  if (taal === "ro") {
    if (n === 1) return "een";
    return n === 0 || (m100 >= 1 && m100 <= 19) ? "weinig" : "meer";
  }
  return n === 1 ? "een" : "meer";
}

/** "Reageert gemiddeld binnen {n} dagen …" met n ingevuld, in de juiste meervoudsvorm. */
export function vulGetal(taal: Locale, tekst: Getalstekst, n: number): string {
  return vulIn(tekst[getalVorm(taal, n)], { n });
}

/** Een duur in minuten als tekst: "6 uur en 30 minuten", "6 uur" (de minuten vallen weg bij 0), "45 minuten". Leeg bij 0 of minder. */
export function duurTekst(taal: Locale, t: KlusExtraTeksten["uren"], minuten: number): string {
  const totaal = Math.max(0, Math.round(minuten));
  const uren = Math.floor(totaal / 60);
  const rest = totaal % 60;
  const delen: string[] = [];
  if (uren > 0) delen.push(vulGetal(taal, t.uur, uren));
  if (rest > 0) delen.push(vulGetal(taal, t.minuut, rest));
  return delen.join(t.en);
}
