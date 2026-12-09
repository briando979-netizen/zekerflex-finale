// De nieuwe werkerteksten van 9 dec 2026 (ronde 4): de rij "hoge kans" op Ontdekken, het blok "Ook op deze dagen", de
// benodigde vaardigheden, meer/minder bij de bedrijfstekst, de uitleg bij een freelance tarief, het zoekveld op Mijn klussen
// en Uren en "bedrijf als favoriet" in het ⋯-menu van een klus.
// Vijf talen met de hand, zoals de werker-app; een machinetaal krijgt zijn vertaling (lib/i18n/serverteksten.ts) of anders het
// Engels. Alleen tekst, geen functies: plaatshouders vult vulIn (lib/i18n/vul-in.ts).
// ALLEEN VOOR DE SERVER (metServerVertaling laadt alle talen): een pagina geeft het stuk dat een scherm nodig heeft als props mee.

import type { Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";

export interface FavorietRijTeksten {
  kop: string;
  uitleg: string;
  hogeKans: string;
}

export interface KlusExtraR4Teksten {
  /** het blok met de andere dagen van dezelfde reeks */
  reeks: { kop: string; deze: string; jouwKlus: string; gereageerd: string; vol: string; reageer: string };
  vaardighedenKop: string;
  meer: string;
  minder: string;
  /** het i-rondje naast een freelance tarief; {totaal} = wat de klus ongeveer oplevert vóór belasting */
  tarief: { info: string; titel: string; intro: string; regels: string[]; sluiten: string };
  /** in het ⋯-menu */
  favorietAan: string;
  favorietUit: string;
}

export interface ZoekTeksten {
  label: string;
  geenResultaat: string;
}

export interface Ronde4Teksten {
  favorietRij: FavorietRijTeksten;
  klus: KlusExtraR4Teksten;
  zoeken: ZoekTeksten;
}

export const RONDE4_TEKSTEN: Record<Locale, Ronde4Teksten> = metServerVertaling({
  nl: {
    favorietRij: {
      kop: "Bij bedrijven waar jij favoriet bent",
      uitleg: "Deze bedrijven hebben jou als favoriet: hier maak je de meeste kans.",
      hogeKans: "Hoge kans",
    },
    klus: {
      reeks: {
        kop: "Ook op deze dagen",
        deze: "Deze dag",
        jouwKlus: "Jouw klus",
        gereageerd: "Je hebt gereageerd",
        vol: "Vol",
        reageer: "Bekijken en reageren",
      },
      vaardighedenKop: "Benodigde vaardigheden",
      meer: "Meer lezen",
      minder: "Minder",
      tarief: {
        info: "Uitleg over je tarief als zzp'er",
        titel: "Wat houd je over als zzp'er?",
        intro: "Met deze klus verdien je ongeveer {totaal}: je tarief keer de uren, zonder pauze. Dat is vóór belasting.",
        regels: [
          "Er wordt niets ingehouden: je regelt je inkomstenbelasting zelf bij de Belastingdienst.",
          "Zet een deel van wat je verdient opzij voor die belasting. Hoeveel, hangt af van je totale inkomen en je aftrekposten.",
          "Vakantiegeld en pensioen bouw je met een freelance klus niet op: die regel je zelf.",
        ],
        sluiten: "Sluiten",
      },
      favorietAan: "Bedrijf als favoriet",
      favorietUit: "Bedrijf niet meer als favoriet",
    },
    zoeken: { label: "Zoek op titel, bedrijf of plaats", geenResultaat: "Niets gevonden voor je zoekopdracht." },
  },
  en: {
    favorietRij: {
      kop: "At companies where you're a favourite",
      uitleg: "These companies have you as a favourite: this is where you stand the best chance.",
      hogeKans: "High chance",
    },
    klus: {
      reeks: {
        kop: "Also on these days",
        deze: "This day",
        jouwKlus: "Your job",
        gereageerd: "You've responded",
        vol: "Full",
        reageer: "View and respond",
      },
      vaardighedenKop: "Required skills",
      meer: "Read more",
      minder: "Less",
      tarief: {
        info: "About your rate as a freelancer",
        titel: "What do you keep as a freelancer?",
        intro: "With this job you earn about {totaal}: your rate times the hours, without the break. That is before tax.",
        regels: [
          "Nothing is withheld: you arrange your income tax yourself with the Dutch tax authority.",
          "Set part of what you earn aside for that tax. How much depends on your total income and your deductions.",
          "You don't build up holiday pay or pension with a freelance job: you arrange that yourself.",
        ],
        sluiten: "Close",
      },
      favorietAan: "Add company as favourite",
      favorietUit: "Remove company from favourites",
    },
    zoeken: { label: "Search by title, company or place", geenResultaat: "Nothing found for your search." },
  },
  pl: {
    favorietRij: {
      kop: "U firm, dla których jesteś ulubieńcem",
      uitleg: "Te firmy mają Cię na liście ulubionych: tu masz największe szanse.",
      hogeKans: "Duża szansa",
    },
    klus: {
      reeks: {
        kop: "Także w te dni",
        deze: "Ten dzień",
        jouwKlus: "Twoje zlecenie",
        gereageerd: "Odpowiedziałeś",
        vol: "Brak miejsc",
        reageer: "Zobacz i odpowiedz",
      },
      vaardighedenKop: "Wymagane umiejętności",
      meer: "Czytaj więcej",
      minder: "Mniej",
      tarief: {
        info: "Wyjaśnienie Twojej stawki jako freelancera",
        titel: "Ile zostaje Ci jako freelancerowi?",
        intro: "Za to zlecenie zarobisz około {totaal}: Twoja stawka razy godziny, bez przerwy. To kwota przed podatkiem.",
        regels: [
          "Nic nie jest potrącane: podatek dochodowy rozliczasz sam w holenderskim urzędzie skarbowym.",
          "Odłóż część zarobków na ten podatek. Ile, zależy od Twojego całkowitego dochodu i odliczeń.",
          "Przy zleceniu freelance nie odkładasz dodatku urlopowego ani emerytury: to organizujesz sam.",
        ],
        sluiten: "Zamknij",
      },
      favorietAan: "Dodaj firmę do ulubionych",
      favorietUit: "Usuń firmę z ulubionych",
    },
    zoeken: { label: "Szukaj po nazwie, firmie lub miejscowości", geenResultaat: "Nic nie znaleziono." },
  },
  ro: {
    favorietRij: {
      kop: "La firmele unde ești favorit",
      uitleg: "Aceste firme te au ca favorit: aici ai cele mai mari șanse.",
      hogeKans: "Șansă mare",
    },
    klus: {
      reeks: {
        kop: "Și în aceste zile",
        deze: "Ziua aceasta",
        jouwKlus: "Jobul tău",
        gereageerd: "Ai răspuns",
        vol: "Complet",
        reageer: "Vezi și răspunde",
      },
      vaardighedenKop: "Abilități necesare",
      meer: "Citește mai mult",
      minder: "Mai puțin",
      tarief: {
        info: "Explicație despre tariful tău ca freelancer",
        titel: "Cât îți rămâne ca freelancer?",
        intro: "Cu acest job câștigi aproximativ {totaal}: tariful tău înmulțit cu orele, fără pauză. Suma este înainte de impozit.",
        regels: [
          "Nu se reține nimic: impozitul pe venit îl declari singur la administrația fiscală olandeză.",
          "Pune deoparte o parte din ce câștigi pentru acest impozit. Cât, depinde de venitul tău total și de deducerile tale.",
          "La un job freelance nu acumulezi indemnizație de concediu sau pensie: pe acestea le organizezi singur.",
        ],
        sluiten: "Închide",
      },
      favorietAan: "Adaugă firma la favorite",
      favorietUit: "Scoate firma de la favorite",
    },
    zoeken: { label: "Caută după titlu, firmă sau localitate", geenResultaat: "Nu s-a găsit nimic." },
  },
  uk: {
    favorietRij: {
      kop: "У компаній, де ти в обраних",
      uitleg: "Ці компанії додали тебе в обрані: тут у тебе найбільше шансів.",
      hogeKans: "Великий шанс",
    },
    klus: {
      reeks: {
        kop: "Також у ці дні",
        deze: "Цей день",
        jouwKlus: "Твоя робота",
        gereageerd: "Ти відгукнувся",
        vol: "Місць немає",
        reageer: "Переглянути й відгукнутися",
      },
      vaardighedenKop: "Потрібні навички",
      meer: "Читати далі",
      minder: "Згорнути",
      tarief: {
        info: "Пояснення до твоєї ставки як фрилансера",
        titel: "Скільки тобі залишається як фрилансеру?",
        intro: "За цю роботу ти заробиш приблизно {totaal}: твоя ставка, помножена на години, без перерви. Це сума до сплати податку.",
        regels: [
          "Нічого не утримується: податок на дохід ти сплачуєш сам через нідерландську податкову службу.",
          "Відклади частину заробітку на цей податок. Скільки саме, залежить від твого загального доходу та відрахувань.",
          "На фриланс-роботі відпускні й пенсія не накопичуються: це ти організовуєш сам.",
        ],
        sluiten: "Закрити",
      },
      favorietAan: "Додати компанію в обрані",
      favorietUit: "Прибрати компанію з обраних",
    },
    zoeken: { label: "Шукати за назвою, компанією чи містом", geenResultaat: "Нічого не знайдено." },
  },
}, (d) => d.ronde4);
