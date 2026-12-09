// De nieuwe werkerteksten van 9 dec 2026 (ronde 3): de maandkalender en de tariefschuif op Ontdekken, het verschil tussen
// freelance en uitzend in het filter, de weergave "automatisch" en de routeknoppen op de klus-pagina.
// Vijf talen met de hand, zoals de werker-app; een machinetaal krijgt zijn vertaling (lib/i18n/serverteksten.ts) of anders het
// Engels. Alleen tekst, geen functies: plaatshouders vult vulIn (lib/i18n/vul-in.ts).
// ALLEEN VOOR DE SERVER (metServerVertaling laadt alle talen): een pagina geeft het stuk dat een scherm nodig heeft als props mee.

import type { Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";

/** De filters op Ontdekken (components/app/MarketplaceView.tsx). */
export interface OntdekkenFilterTeksten {
  /** de maandkalender bij Dagen */
  kalender: {
    vorige: string;
    volgende: string;
    vandaag: string;
    wis: string;
    /** onder de kalender: wat de stip betekent */
    uitleg: string;
  };
  /** de schuif bij Min. uurtarief */
  tarief: {
    schuif: string;
    geenMinimum: string;
  };
  /** het uitklapblok bij Type klus: freelance en uitzend naast elkaar */
  type: {
    open: string;
    dicht: string;
  };
}

export interface ThemaAutoTeksten {
  automatisch: string;
  uitleg: string;
}

/** De routeknoppen op de klus-pagina: openen de route in de kaarten-app van de telefoon. */
export interface RouteTeksten {
  kop: string;
  uitleg: string;
  modi: { driving: string; transit: string; bicycling: string; walking: string };
}

export interface Ronde3Teksten {
  ontdekken: OntdekkenFilterTeksten;
  thema: ThemaAutoTeksten;
  route: RouteTeksten;
}

export const RONDE3_TEKSTEN: Record<Locale, Ronde3Teksten> = metServerVertaling({
  nl: {
    ontdekken: {
      kalender: {
        vorige: "Vorige maand",
        volgende: "Volgende maand",
        vandaag: "Vandaag",
        wis: "Wis",
        uitleg: "Tik op een of meer dagen. Een stip betekent dat er die dag klussen zijn.",
      },
      tarief: { schuif: "Schuif naar je minimale uurtarief", geenMinimum: "Geen minimum" },
      type: { open: "Wat is het verschil?", dicht: "Verberg het verschil" },
    },
    thema: { automatisch: "Automatisch", uitleg: "Automatisch volgt de instelling van je telefoon of computer." },
    route: {
      kop: "Route plannen",
      uitleg: "Opent de route in de kaarten-app van je telefoon.",
      modi: { driving: "Auto", transit: "OV", bicycling: "Fiets", walking: "Lopen" },
    },
  },
  en: {
    ontdekken: {
      kalender: {
        vorige: "Previous month",
        volgende: "Next month",
        vandaag: "Today",
        wis: "Clear",
        uitleg: "Tap one or more days. A dot means there are jobs on that day.",
      },
      tarief: { schuif: "Slide to your minimum hourly rate", geenMinimum: "No minimum" },
      type: { open: "What's the difference?", dicht: "Hide the difference" },
    },
    thema: { automatisch: "Automatic", uitleg: "Automatic follows the setting of your phone or computer." },
    route: {
      kop: "Plan your route",
      uitleg: "Opens the route in your phone's maps app.",
      modi: { driving: "Car", transit: "Public transport", bicycling: "Bike", walking: "Walk" },
    },
  },
  pl: {
    ontdekken: {
      kalender: {
        vorige: "Poprzedni miesiąc",
        volgende: "Następny miesiąc",
        vandaag: "Dziś",
        wis: "Wyczyść",
        uitleg: "Stuknij jeden lub więcej dni. Kropka oznacza, że tego dnia są zlecenia.",
      },
      tarief: { schuif: "Przesuń do swojej minimalnej stawki godzinowej", geenMinimum: "Bez minimum" },
      type: { open: "Jaka jest różnica?", dicht: "Ukryj różnicę" },
    },
    thema: { automatisch: "Automatyczny", uitleg: "Tryb automatyczny działa tak jak ustawienie Twojego telefonu lub komputera." },
    route: {
      kop: "Zaplanuj trasę",
      uitleg: "Otwiera trasę w aplikacji z mapami na Twoim telefonie.",
      modi: { driving: "Samochód", transit: "Komunikacja", bicycling: "Rower", walking: "Pieszo" },
    },
  },
  ro: {
    ontdekken: {
      kalender: {
        vorige: "Luna anterioară",
        volgende: "Luna următoare",
        vandaag: "Azi",
        wis: "Șterge",
        uitleg: "Atinge una sau mai multe zile. Un punct înseamnă că în ziua aceea sunt joburi.",
      },
      tarief: { schuif: "Glisează până la tariful tău orar minim", geenMinimum: "Fără minim" },
      type: { open: "Care este diferența?", dicht: "Ascunde diferența" },
    },
    thema: { automatisch: "Automat", uitleg: "Modul automat urmează setarea telefonului sau a calculatorului tău." },
    route: {
      kop: "Planifică traseul",
      uitleg: "Deschide traseul în aplicația de hărți a telefonului tău.",
      modi: { driving: "Mașină", transit: "Transport public", bicycling: "Bicicletă", walking: "Pe jos" },
    },
  },
  uk: {
    ontdekken: {
      kalender: {
        vorige: "Попередній місяць",
        volgende: "Наступний місяць",
        vandaag: "Сьогодні",
        wis: "Очистити",
        uitleg: "Торкнися одного або кількох днів. Крапка означає, що цього дня є роботи.",
      },
      tarief: { schuif: "Посунь до своєї мінімальної погодинної ставки", geenMinimum: "Без мінімуму" },
      type: { open: "Яка різниця?", dicht: "Сховати різницю" },
    },
    thema: { automatisch: "Автоматично", uitleg: "Автоматичний режим повторює налаштування твого телефона чи комп'ютера." },
    route: {
      kop: "Прокласти маршрут",
      uitleg: "Відкриває маршрут у застосунку карт на твоєму телефоні.",
      modi: { driving: "Авто", transit: "Громадський транспорт", bicycling: "Велосипед", walking: "Пішки" },
    },
  },
}, (d) => d.ronde3);
