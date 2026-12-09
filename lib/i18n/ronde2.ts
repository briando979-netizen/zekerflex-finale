// De nieuwe werkerteksten van 9 dec 2026 (ronde 2): reactie automatisch intrekken, de vinkjes vóór het reageren, pushmeldingen
// per soort, "niet uitgekozen" op de klus-pagina, het archief van Mijn klussen en de sortering en de dagen op Ontdekken.
// Vijf talen met de hand, zoals de werker-app; een machinetaal krijgt zijn vertaling (lib/i18n/serverteksten.ts) of anders het
// Engels. Alleen tekst, geen functies: plaatshouders als {wanneer} vult vulIn (lib/i18n/vul-in.ts).
// ALLEEN VOOR DE SERVER (metServerVertaling laadt alle talen): een pagina geeft het stuk dat een scherm nodig heeft als props mee.

import type { Locale } from "@/lib/i18n/config";
import type { PushSoort } from "@/lib/notifications/push-soort";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";

export interface IntrekTeksten {
  kop: string;
  uitleg: string;
  aanbevolen: string;
  avond: string;
  uur12: string;
  uur6: string;
  nooit: string;
  /** onder "Nooit" */
  nooitSub: string;
  /** onder een keuze met een moment: "{wanneer}" = dag en tijd */
  op: string;
  /** onder een keuze waarvan het moment al voorbij is (dan niet te kiezen) */
  voorbij: string;
  /** op de klus-pagina, bij je openstaande reactie */
  regel: string;
}

export interface AkkoordTeksten {
  /** het vinkje bij een freelance klus */
  zelfstandig: string;
  /** de knop die de uitleg opent */
  watBetekent: string;
  /** de eerste zin van de uitleg; daaronder staan de kenmerken van een freelance klus (ft.market.typeFreelance) */
  zelfstandigUitleg: string;
  mistAkkoord: string;
  mistKleding: string;
  mistZelfstandig: string;
}

export interface PushVoorkeurTeksten {
  kop: string;
  uitleg: string;
  soorten: Record<PushSoort, { titel: string; uitleg: string }>;
  aan: string;
  uit: string;
  bezig: string;
  fout: string;
}

export interface NietGekozenTeksten {
  kop: string;
  tekst: string;
  verberg: string;
  verborgen: string;
  fout: string;
}

export interface ArchiefTeksten {
  /** {naam} = de voornaam van wie het overnam */
  vervangen: string;
  vervangenZonderNaam: string;
  /** {datum} = de dag waarop het geld is overgemaakt */
  uitbetaaldOp: string;
  /** {datum} = de dag waarop de betaalopdracht naar de bank ging */
  opdrachtOp: string;
}

export interface OntdekkenTeksten {
  /** de sortering die de matchscore, je favorieten en je eerdere bedrijven samen weegt */
  aanbevolen: string;
  dagenKop: string;
  dagenUitleg: string;
  /** zet de dagen uit Beschikbaarheid aan */
  mijnDagen: string;
  alleDagen: string;
}

export interface Ronde2Teksten {
  intrek: IntrekTeksten;
  akkoord: AkkoordTeksten;
  push: PushVoorkeurTeksten;
  nietGekozen: NietGekozenTeksten;
  archief: ArchiefTeksten;
  ontdekken: OntdekkenTeksten;
}

export const RONDE2_TEKSTEN: Record<Locale, Ronde2Teksten> = metServerVertaling({
  nl: {
    intrek: {
      kop: "Reactie automatisch intrekken",
      uitleg: "Nog niets gehoord van het bedrijf? Dan kan je reactie vanzelf vervallen, zodat je vrij bent voor een andere klus. Je krijgt er een melding van.",
      aanbevolen: "Aanbevolen",
      avond: "De avond ervoor",
      uur12: "12 uur voor aanvang",
      uur6: "6 uur voor aanvang",
      nooit: "Nooit",
      nooitSub: "Je reactie blijft staan tot het bedrijf kiest",
      op: "Vervalt op {wanneer}",
      voorbij: "Dit moment is al voorbij",
      regel: "Automatisch intrekken staat aan: je reactie vervalt op {wanneer} als het bedrijf je dan nog niet heeft gekozen.",
    },
    akkoord: {
      zelfstandig: "Ik doe deze klus als zelfstandige en begrijp wat dat betekent",
      watBetekent: "Wat betekent dat?",
      zelfstandigUitleg: "Als zelfstandige (zzp'er) werk je voor eigen rekening en risico: je bent niet in loondienst van het bedrijf of van ZekerFlex.",
      mistAkkoord: "Vink eerst aan dat je akkoord gaat met de overeenkomst.",
      mistKleding: "Vink eerst aan dat je akkoord gaat met de kledingvoorschriften.",
      mistZelfstandig: "Vink eerst aan dat je deze klus als zelfstandige doet.",
    },
    push: {
      kop: "Waarover wil je een pushmelding?",
      uitleg: "Zet uit waarover je geen pushmelding wilt. Meldingen over je account, je uitbetaling, je chats en wijzigingen aan je ingeplande klussen krijg je altijd.",
      soorten: {
        nieuweKlussen: { titel: "Nieuwe klussen", uitleg: "Klussen bij jou in de buurt, je eigen zoekopdrachten en spoedklussen" },
        gevolgdeBedrijven: { titel: "Bedrijven die je volgt", uitleg: "Een nieuwe klus bij een bedrijf dat je volgt" },
        nietUitgekozen: { titel: "Niet uitgekozen", uitleg: "Als het bedrijf iemand anders koos" },
        vervanging: { titel: "Vervanging en reservebank", uitleg: "Als je op de reservebank staat of er een plek vrijkomt" },
        uren: { titel: "Gewerkte uren afhandelen", uitleg: "Uren indienen, goedkeuren en uitbetalen" },
        herinneringen: { titel: "Klusherinneringen", uitleg: "De dag ervoor, vlak voor de start, bij het inchecken en als kosteloos afzeggen bijna niet meer kan" },
      },
      aan: "Aan",
      uit: "Uit",
      bezig: "Opslaan…",
      fout: "Opslaan lukte niet. Probeer het opnieuw.",
    },
    nietGekozen: {
      kop: "Helaas, je bent niet uitgekozen voor deze klus",
      tekst: "Volgende keer beter! Er staan genoeg andere klussen voor je klaar.",
      verberg: "Verberg deze klus",
      verborgen: "Verborgen: je ziet deze klus niet meer bij Mijn klussen.",
      fout: "Verbergen lukte niet. Probeer het opnieuw.",
    },
    archief: {
      vervangen: "Je hebt vervanging geregeld: {naam} heeft deze klus van je overgenomen",
      vervangenZonderNaam: "Je hebt vervanging geregeld: iemand anders heeft deze klus van je overgenomen",
      uitbetaaldOp: "Uitbetaald op {datum}",
      opdrachtOp: "Betaalopdracht verstuurd op {datum}",
    },
    ontdekken: {
      aanbevolen: "Aanbevolen",
      dagenKop: "Jouw beschikbare dagen",
      dagenUitleg: "Alleen klussen op de dagen die je aanzet",
      mijnDagen: "Mijn beschikbaarheid",
      alleDagen: "Alle dagen",
    },
  },
  en: {
    intrek: {
      kop: "Withdraw response automatically",
      uitleg: "Not heard back from the company yet? Your response can then lapse by itself, so you're free for another job. You'll get a notification when it does.",
      aanbevolen: "Recommended",
      avond: "The evening before",
      uur12: "12 hours before the start",
      uur6: "6 hours before the start",
      nooit: "Never",
      nooitSub: "Your response stays until the company chooses",
      op: "Lapses on {wanneer}",
      voorbij: "This moment has already passed",
      regel: "Automatic withdrawal is on: your response lapses on {wanneer} if the company hasn't chosen you by then.",
    },
    akkoord: {
      zelfstandig: "I'm doing this job as a self-employed worker and understand what that means",
      watBetekent: "What does that mean?",
      zelfstandigUitleg: "As a self-employed worker (zzp) you work for your own account and risk: you are not employed by the company or by ZekerFlex.",
      mistAkkoord: "First tick that you agree to the agreement.",
      mistKleding: "First tick that you agree to the dress code.",
      mistZelfstandig: "First tick that you're doing this job as a self-employed worker.",
    },
    push: {
      kop: "What do you want push notifications about?",
      uitleg: "Turn off what you don't want push notifications about. You always get notifications about your account, your payout, your chats and changes to jobs you're booked for.",
      soorten: {
        nieuweKlussen: { titel: "New jobs", uitleg: "Jobs near you, your own job alerts and urgent jobs" },
        gevolgdeBedrijven: { titel: "Companies you follow", uitleg: "A new job at a company you follow" },
        nietUitgekozen: { titel: "Not selected", uitleg: "When the company chose someone else" },
        vervanging: { titel: "Replacement and reserve list", uitleg: "When you're on the reserve list or a spot opens up" },
        uren: { titel: "Handling worked hours", uitleg: "Submitting, approving and paying out hours" },
        herinneringen: { titel: "Job reminders", uitleg: "The day before, just before the start, at check-in and when free cancellation is about to end" },
      },
      aan: "On",
      uit: "Off",
      bezig: "Saving…",
      fout: "Saving didn't work. Please try again.",
    },
    nietGekozen: {
      kop: "Unfortunately, you weren't selected for this job",
      tekst: "Better luck next time! There are plenty of other jobs waiting for you.",
      verberg: "Hide this job",
      verborgen: "Hidden: you won't see this job in My jobs any more.",
      fout: "Hiding didn't work. Please try again.",
    },
    archief: {
      vervangen: "You arranged a replacement: {naam} took this job over from you",
      vervangenZonderNaam: "You arranged a replacement: someone else took this job over from you",
      uitbetaaldOp: "Paid out on {datum}",
      opdrachtOp: "Payment order sent on {datum}",
    },
    ontdekken: {
      aanbevolen: "Recommended",
      dagenKop: "Your available days",
      dagenUitleg: "Only jobs on the days you turn on",
      mijnDagen: "My availability",
      alleDagen: "All days",
    },
  },
  pl: {
    intrek: {
      kop: "Automatyczne wycofanie odpowiedzi",
      uitleg: "Firma jeszcze się nie odezwała? Twoja odpowiedź może wtedy sama wygasnąć, żebyś mógł/mogła wziąć inne zlecenie. Dostaniesz o tym powiadomienie.",
      aanbevolen: "Polecane",
      avond: "Wieczorem dzień wcześniej",
      uur12: "12 godzin przed rozpoczęciem",
      uur6: "6 godzin przed rozpoczęciem",
      nooit: "Nigdy",
      nooitSub: "Twoja odpowiedź pozostaje, dopóki firma nie wybierze",
      op: "Wygasa {wanneer}",
      voorbij: "Ten moment już minął",
      regel: "Automatyczne wycofanie jest włączone: Twoja odpowiedź wygaśnie {wanneer}, jeśli firma do tego czasu Cię nie wybierze.",
    },
    akkoord: {
      zelfstandig: "Wykonuję to zlecenie jako osoba samozatrudniona i rozumiem, co to oznacza",
      watBetekent: "Co to oznacza?",
      zelfstandigUitleg: "Jako osoba samozatrudniona (zzp) pracujesz na własny rachunek i ryzyko: nie jesteś zatrudniony(-a) przez firmę ani przez ZekerFlex.",
      mistAkkoord: "Najpierw zaznacz, że akceptujesz umowę.",
      mistKleding: "Najpierw zaznacz, że akceptujesz zasady ubioru.",
      mistZelfstandig: "Najpierw zaznacz, że wykonujesz to zlecenie jako osoba samozatrudniona.",
    },
    push: {
      kop: "O czym chcesz dostawać powiadomienia push?",
      uitleg: "Wyłącz to, o czym nie chcesz dostawać powiadomień push. Powiadomienia o koncie, wypłacie, czatach i zmianach w Twoich zaplanowanych zleceniach dostajesz zawsze.",
      soorten: {
        nieuweKlussen: { titel: "Nowe zlecenia", uitleg: "Zlecenia w pobliżu, Twoje własne wyszukiwania i pilne zlecenia" },
        gevolgdeBedrijven: { titel: "Obserwowane firmy", uitleg: "Nowe zlecenie w firmie, którą obserwujesz" },
        nietUitgekozen: { titel: "Niewybrane", uitleg: "Gdy firma wybrała kogoś innego" },
        vervanging: { titel: "Zastępstwo i lista rezerwowa", uitleg: "Gdy jesteś na liście rezerwowej lub zwolni się miejsce" },
        uren: { titel: "Rozliczanie przepracowanych godzin", uitleg: "Zgłaszanie, zatwierdzanie i wypłata godzin" },
        herinneringen: { titel: "Przypomnienia o zleceniach", uitleg: "Dzień wcześniej, tuż przed startem, przy zameldowaniu i gdy bezpłatne odwołanie zaraz minie" },
      },
      aan: "Wł.",
      uit: "Wył.",
      bezig: "Zapisywanie…",
      fout: "Nie udało się zapisać. Spróbuj ponownie.",
    },
    nietGekozen: {
      kop: "Niestety, nie wybrano Cię do tego zlecenia",
      tekst: "Następnym razem się uda! Czeka na Ciebie wiele innych zleceń.",
      verberg: "Ukryj to zlecenie",
      verborgen: "Ukryte: nie zobaczysz już tego zlecenia w Moich zleceniach.",
      fout: "Nie udało się ukryć. Spróbuj ponownie.",
    },
    archief: {
      vervangen: "Załatwiłeś(-aś) zastępstwo: {naam} przejął(-ęła) od Ciebie to zlecenie",
      vervangenZonderNaam: "Załatwiłeś(-aś) zastępstwo: ktoś inny przejął od Ciebie to zlecenie",
      uitbetaaldOp: "Wypłacono {datum}",
      opdrachtOp: "Zlecenie płatności wysłano {datum}",
    },
    ontdekken: {
      aanbevolen: "Polecane",
      dagenKop: "Twoje dostępne dni",
      dagenUitleg: "Tylko zlecenia w dni, które włączysz",
      mijnDagen: "Moja dostępność",
      alleDagen: "Wszystkie dni",
    },
  },
  ro: {
    intrek: {
      kop: "Retrage automat răspunsul",
      uitleg: "Încă nu ai primit vești de la firmă? Atunci răspunsul tău poate expira singur, ca să fii liber(ă) pentru alt job. Vei primi o notificare.",
      aanbevolen: "Recomandat",
      avond: "Seara dinainte",
      uur12: "Cu 12 ore înainte de început",
      uur6: "Cu 6 ore înainte de început",
      nooit: "Niciodată",
      nooitSub: "Răspunsul tău rămâne până când firma alege",
      op: "Expiră pe {wanneer}",
      voorbij: "Acest moment a trecut deja",
      regel: "Retragerea automată este activă: răspunsul tău expiră pe {wanneer} dacă firma nu te-a ales până atunci.",
    },
    akkoord: {
      zelfstandig: "Fac acest job ca independent și înțeleg ce înseamnă asta",
      watBetekent: "Ce înseamnă asta?",
      zelfstandigUitleg: "Ca independent (zzp) lucrezi pe cont și risc propriu: nu ești angajat(ă) al firmei sau al ZekerFlex.",
      mistAkkoord: "Bifează mai întâi că ești de acord cu contractul.",
      mistKleding: "Bifează mai întâi că ești de acord cu regulile de îmbrăcăminte.",
      mistZelfstandig: "Bifează mai întâi că faci acest job ca independent.",
    },
    push: {
      kop: "Despre ce vrei notificări push?",
      uitleg: "Dezactivează ce nu vrei să primești ca notificare push. Notificările despre contul tău, plata ta, chaturi și schimbările la joburile tale programate le primești mereu.",
      soorten: {
        nieuweKlussen: { titel: "Joburi noi", uitleg: "Joburi în apropiere, căutările tale salvate și joburi urgente" },
        gevolgdeBedrijven: { titel: "Firme pe care le urmărești", uitleg: "Un job nou la o firmă pe care o urmărești" },
        nietUitgekozen: { titel: "Nu ai fost ales(ă)", uitleg: "Când firma a ales pe altcineva" },
        vervanging: { titel: "Înlocuire și listă de rezervă", uitleg: "Când ești pe lista de rezervă sau se eliberează un loc" },
        uren: { titel: "Gestionarea orelor lucrate", uitleg: "Trimiterea, aprobarea și plata orelor" },
        herinneringen: { titel: "Mementouri pentru joburi", uitleg: "Cu o zi înainte, chiar înainte de început, la check-in și când anularea gratuită e pe cale să expire" },
      },
      aan: "Activ",
      uit: "Inactiv",
      bezig: "Se salvează…",
      fout: "Salvarea nu a reușit. Încearcă din nou.",
    },
    nietGekozen: {
      kop: "Din păcate, nu ai fost ales(ă) pentru acest job",
      tekst: "Mult succes data viitoare! Te așteaptă multe alte joburi.",
      verberg: "Ascunde acest job",
      verborgen: "Ascuns: nu mai vezi acest job la Joburile mele.",
      fout: "Ascunderea nu a reușit. Încearcă din nou.",
    },
    archief: {
      vervangen: "Ai găsit un înlocuitor: {naam} a preluat acest job de la tine",
      vervangenZonderNaam: "Ai găsit un înlocuitor: altcineva a preluat acest job de la tine",
      uitbetaaldOp: "Plătit pe {datum}",
      opdrachtOp: "Ordin de plată trimis pe {datum}",
    },
    ontdekken: {
      aanbevolen: "Recomandat",
      dagenKop: "Zilele tale disponibile",
      dagenUitleg: "Doar joburi în zilele pe care le activezi",
      mijnDagen: "Disponibilitatea mea",
      alleDagen: "Toate zilele",
    },
  },
  uk: {
    intrek: {
      kop: "Автоматично відкликати відповідь",
      uitleg: "Компанія ще не відповіла? Тоді ваша відповідь може сама втратити чинність, щоб ви були вільні для іншої роботи. Ви отримаєте про це сповіщення.",
      aanbevolen: "Рекомендовано",
      avond: "Увечері напередодні",
      uur12: "За 12 годин до початку",
      uur6: "За 6 годин до початку",
      nooit: "Ніколи",
      nooitSub: "Ваша відповідь залишається, доки компанія не обере",
      op: "Втрачає чинність {wanneer}",
      voorbij: "Цей момент уже минув",
      regel: "Автоматичне відкликання увімкнено: ваша відповідь втратить чинність {wanneer}, якщо компанія до того часу вас не обере.",
    },
    akkoord: {
      zelfstandig: "Я виконую цю роботу як самозайнята особа і розумію, що це означає",
      watBetekent: "Що це означає?",
      zelfstandigUitleg: "Як самозайнята особа (zzp) ви працюєте на власний рахунок і ризик: ви не працевлаштовані ні в компанії, ні в ZekerFlex.",
      mistAkkoord: "Спершу позначте, що ви погоджуєтеся з угодою.",
      mistKleding: "Спершу позначте, що ви погоджуєтеся з дрес-кодом.",
      mistZelfstandig: "Спершу позначте, що виконуєте цю роботу як самозайнята особа.",
    },
    push: {
      kop: "Про що ви хочете отримувати push-сповіщення?",
      uitleg: "Вимкніть те, про що не хочете отримувати push-сповіщення. Сповіщення про ваш обліковий запис, виплату, чати та зміни у ваших запланованих роботах ви отримуєте завжди.",
      soorten: {
        nieuweKlussen: { titel: "Нові роботи", uitleg: "Роботи поруч, ваші власні пошуки та термінові роботи" },
        gevolgdeBedrijven: { titel: "Компанії, за якими ви стежите", uitleg: "Нова робота в компанії, за якою ви стежите" },
        nietUitgekozen: { titel: "Вас не обрано", uitleg: "Коли компанія обрала когось іншого" },
        vervanging: { titel: "Заміна та резервний список", uitleg: "Коли ви в резервному списку або звільняється місце" },
        uren: { titel: "Опрацювання відпрацьованих годин", uitleg: "Подання, затвердження та виплата годин" },
        herinneringen: { titel: "Нагадування про роботу", uitleg: "Напередодні, перед початком, під час реєстрації та коли безкоштовне скасування ось-ось закінчиться" },
      },
      aan: "Увімк.",
      uit: "Вимк.",
      bezig: "Збереження…",
      fout: "Не вдалося зберегти. Спробуйте ще раз.",
    },
    nietGekozen: {
      kop: "На жаль, вас не обрано на цю роботу",
      tekst: "Наступного разу пощастить! На вас чекає багато інших робіт.",
      verberg: "Приховати цю роботу",
      verborgen: "Приховано: ви більше не бачите цю роботу в розділі «Мої роботи».",
      fout: "Не вдалося приховати. Спробуйте ще раз.",
    },
    archief: {
      vervangen: "Ви домовилися про заміну: {naam} перейняв(-ла) у вас цю роботу",
      vervangenZonderNaam: "Ви домовилися про заміну: хтось інший перейняв у вас цю роботу",
      uitbetaaldOp: "Виплачено {datum}",
      opdrachtOp: "Платіжне доручення надіслано {datum}",
    },
    ontdekken: {
      aanbevolen: "Рекомендовано",
      dagenKop: "Ваші доступні дні",
      dagenUitleg: "Лише роботи в ті дні, які ви ввімкнете",
      mijnDagen: "Моя доступність",
      alleDagen: "Усі дні",
    },
  },
}, (d) => d.ronde2);
