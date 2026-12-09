// De nieuwe werkerteksten van 9 dec 2026 (ronde 5): andere werktijden voorstellen bij een reactie (lib/offers/tijden.ts).
// Vijf talen met de hand, zoals de werker-app; een machinetaal krijgt zijn vertaling (lib/i18n/serverteksten.ts) of anders het
// Engels. Alleen tekst, geen functies: plaatshouders vult vulIn (lib/i18n/vul-in.ts).
// ALLEEN VOOR DE SERVER (metServerVertaling laadt alle talen): een pagina geeft het stuk dat een scherm nodig heeft als props mee.

import type { Locale } from "@/lib/i18n/config";
import { metServerVertaling } from "@/lib/i18n/serverteksten-lader";

export interface TijdenTeksten {
  /** onder de tijdvelden bij "Flexibel" */
  uitleg: string;
  /** foutmelding; {van} en {tot} = de tijden van de klus */
  buiten: string;
  /** de regel in de eigen reactie; {van} en {tot} = het voorstel */
  regel: string;
  /** onder die regel; {van} en {tot} = de tijden van de klus */
  blijft: string;
  /** bij "Flexibel" als er ook extra dagen zijn aangevinkt */
  alleenDeze: string;
}

export interface Ronde5Teksten {
  tijden: TijdenTeksten;
}

export const RONDE5_TEKSTEN: Record<Locale, Ronde5Teksten> = metServerVertaling({
  nl: {
    tijden: {
      uitleg: "Het bedrijf ziet je voorstel bij je reactie. De tijden van de klus veranderen niet vanzelf: kiest het bedrijf jou, dan spreken jullie de tijden samen af in de chat.",
      buiten: "Kies tijden binnen de klus ({van}–{tot}).",
      regel: "Voorgestelde tijden: {van}–{tot}",
      blijft: "De klus zelf blijft {van}–{tot}, tot jullie samen iets anders afspreken.",
      alleenDeze: "Andere tijden gelden alleen voor deze klus, niet voor de extra dagen.",
    },
  },
  en: {
    tijden: {
      uitleg: "The company sees your proposal with your reaction. The job times don't change automatically: if the company picks you, you agree on the times together in the chat.",
      buiten: "Choose times within the job ({van}–{tot}).",
      regel: "Proposed times: {van}–{tot}",
      blijft: "The job itself stays {van}–{tot} until you agree on something else together.",
      alleenDeze: "Other times only apply to this job, not to the extra days.",
    },
  },
  pl: {
    tijden: {
      uitleg: "Firma widzi Twoją propozycję przy Twojej odpowiedzi. Godziny zlecenia nie zmieniają się same: jeśli firma Cię wybierze, ustalicie godziny razem na czacie.",
      buiten: "Wybierz godziny w ramach zlecenia ({van}–{tot}).",
      regel: "Proponowane godziny: {van}–{tot}",
      blijft: "Samo zlecenie pozostaje w godzinach {van}–{tot}, dopóki razem nie ustalicie czegoś innego.",
      alleenDeze: "Inne godziny dotyczą tylko tego zlecenia, nie dodatkowych dni.",
    },
  },
  ro: {
    tijden: {
      uitleg: "Firma vede propunerea ta lângă răspunsul tău. Orele jobului nu se schimbă de la sine: dacă firma te alege, stabiliți orele împreună în chat.",
      buiten: "Alege ore în intervalul jobului ({van}–{tot}).",
      regel: "Ore propuse: {van}–{tot}",
      blijft: "Jobul rămâne {van}–{tot}, până când stabiliți împreună altceva.",
      alleenDeze: "Orele diferite se aplică doar acestui job, nu și zilelor suplimentare.",
    },
  },
  uk: {
    tijden: {
      uitleg: "Компанія бачить твою пропозицію разом із реакцією. Час роботи не змінюється сам: якщо компанія обере тебе, ви разом домовитеся про час у чаті.",
      buiten: "Обери час у межах роботи ({van}–{tot}).",
      regel: "Запропонований час: {van}–{tot}",
      blijft: "Сама робота залишається {van}–{tot}, доки ви разом не домовитеся про інше.",
      alleenDeze: "Інший час стосується лише цієї роботи, а не додаткових днів.",
    },
  },
}, (d) => d.ronde5);
