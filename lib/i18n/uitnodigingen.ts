// De teksten van het tabblad "Uitnodigingen" bij Mijn klussen (9 dec 2026, lib/uitnodigingen): een bedrijf dat je kent nodigt je
// persoonlijk uit voor een klus. Vijf talen, zoals de werker-app; een machinetaal krijgt zijn vertaling of anders het Engels.
// Puur bestand: de pagina (server) geeft de teksten als gewone props aan components/app/MyKlussenView.tsx.

import type { Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";

export interface UitnodigingTeksten {
  /** het tabblad bij Mijn klussen */
  tab: string;
  /** de chip op de kaart */
  chip: string;
  /** de knop naar de klus */
  bekijk: string;
  /** de knop om af te slaan */
  nee: string;
  bezig: string;
  fout: string;
  /** de lege staat: wat een persoonlijke uitnodiging is, dat je hem hier vindt en hoe lang hij blijft staan */
  leeg: string;
}

export const UITNODIGING_TEKSTEN: Record<Locale, UitnodigingTeksten> = metServerVertaling({
  nl: {
    tab: "Uitnodigingen",
    chip: "Persoonlijk uitgenodigd",
    bekijk: "Bekijk en reageer",
    nee: "Nee, bedankt",
    bezig: "Bezig…",
    fout: "Dat lukte niet. Probeer het opnieuw.",
    leeg: "Bedrijven die je kennen, kunnen je persoonlijk uitnodigen voor een klus. Die uitnodigingen vind je hier. Een uitnodiging blijft staan tot je reageert of tot de klus niet meer beschikbaar is.",
  },
  en: {
    tab: "Invitations",
    chip: "Personally invited",
    bekijk: "View and respond",
    nee: "No, thanks",
    bezig: "Busy…",
    fout: "That didn't work. Please try again.",
    leeg: "Companies that know you can invite you personally for a job. You'll find those invitations here. An invitation stays until you respond or until the job is no longer available.",
  },
  pl: {
    tab: "Zaproszenia",
    chip: "Osobiste zaproszenie",
    bekijk: "Zobacz i odpowiedz",
    nee: "Nie, dziękuję",
    bezig: "Chwileczkę…",
    fout: "Nie udało się. Spróbuj ponownie.",
    leeg: "Firmy, które Cię znają, mogą zaprosić Cię osobiście do zlecenia. Takie zaproszenia znajdziesz tutaj. Zaproszenie pozostaje, dopóki nie odpowiesz albo zlecenie nie będzie już dostępne.",
  },
  ro: {
    tab: "Invitații",
    chip: "Invitat personal",
    bekijk: "Vezi și răspunde",
    nee: "Nu, mulțumesc",
    bezig: "Se încarcă…",
    fout: "Nu a mers. Încearcă din nou.",
    leeg: "Firmele care te cunosc te pot invita personal la un job. Aceste invitații le găsești aici. O invitație rămâne până când răspunzi sau până când jobul nu mai este disponibil.",
  },
  uk: {
    tab: "Запрошення",
    chip: "Особисте запрошення",
    bekijk: "Переглянути й відповісти",
    nee: "Ні, дякую",
    bezig: "Зачекай…",
    fout: "Не вдалося. Спробуй ще раз.",
    leeg: "Компанії, які тебе знають, можуть особисто запросити тебе на роботу. Такі запрошення ти знайдеш тут. Запрошення залишається, доки ти не відповіси або доки робота більше не буде доступна.",
  },
}, (d) => d.uitnodigingen);
