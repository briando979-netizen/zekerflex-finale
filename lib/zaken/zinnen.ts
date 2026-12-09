import { BASIS_LOCALES, type BasisLocale } from "@/lib/i18n/config";

// ---------------------------------------------------------------------------
// De vaste zinnen van de zaken in de supportchat (lib/zaken/haken.ts), in de taal van de gebruiker, zoals
// lib/messaging/support-zinnen.ts. Een machinetaal krijgt het Engels.
// ---------------------------------------------------------------------------

export interface ZaakZinnen {
  /** systeemregel bij een nieuwe zaak; {nummer} */
  nummer: string;
  /** systeemregel bij heropenen; {nummer} */
  heropend: string;
  /** bericht als de zaak is opgelost, met de vraag om een cijfer; {nummer} */
  opgelost: string;
  /** antwoord op een cijfer van 9 of 10 */
  dankHoog: string;
  /** antwoord op een cijfer van 7 of 8 */
  dankMidden: string;
  /** antwoord op een cijfer van 0 tot 6 */
  dankLaag: string;
  /** bericht bij een cadeaubon; {bedrag} {winkel} {code} */
  cadeaubon: string;
}

const ZINNEN: Record<BasisLocale, ZaakZinnen> = {
  nl: {
    nummer: "Je vraag heeft zaaknummer {nummer}. Noem dit nummer als je er later op terugkomt.",
    heropend: "Zaak {nummer} is weer geopend. We kijken er opnieuw naar.",
    opgelost: "Zaak {nummer} is afgerond. Hoe waarschijnlijk is het dat je ZekerFlex aanraadt aan iemand anders? Antwoord met een cijfer van 0 (zeker niet) tot 10 (zeker wel). Is je vraag nog niet opgelost? Schrijf het hier, dan gaan we verder.",
    dankHoog: "Dank je wel, daar zijn we blij mee!",
    dankMidden: "Dank je wel voor je cijfer. Wat kunnen we beter doen? Schrijf het gerust hier.",
    dankLaag: "Dank je wel voor je eerlijke cijfer. Het spijt ons dat het niet goed ging. Schrijf hier wat er beter moet, dan kijkt een medewerker ernaar.",
    cadeaubon: "Gefeliciteerd! Je hebt dit kwartaal veel en goed gewerkt via ZekerFlex. Als dank krijg je een cadeaubon van {bedrag} voor {winkel}. Je code: {code}",
  },
  en: {
    nummer: "Your question has case number {nummer}. Mention this number if you come back to it later.",
    heropend: "Case {nummer} has been reopened. We'll take another look.",
    opgelost: "Case {nummer} is closed. How likely are you to recommend ZekerFlex to someone else? Reply with a number from 0 (not at all) to 10 (definitely). Is your question not solved yet? Write it here and we'll continue.",
    dankHoog: "Thank you, we're glad to hear that!",
    dankMidden: "Thank you for your score. What can we do better? Feel free to write it here.",
    dankLaag: "Thank you for your honest score. We're sorry it didn't go well. Write here what should be better and a team member will look at it.",
    cadeaubon: "Congratulations! You worked a lot and did well via ZekerFlex this quarter. As a thank you, you get a gift card of {bedrag} for {winkel}. Your code: {code}",
  },
  pl: {
    nummer: "Twoje pytanie ma numer sprawy {nummer}. Podaj ten numer, jeśli wrócisz do niej później.",
    heropend: "Sprawa {nummer} została ponownie otwarta. Przyjrzymy się jej jeszcze raz.",
    opgelost: "Sprawa {nummer} została zamknięta. Jak bardzo prawdopodobne jest, że polecisz ZekerFlex komuś innemu? Odpowiedz liczbą od 0 (na pewno nie) do 10 (na pewno tak). Twoje pytanie nie zostało jeszcze rozwiązane? Napisz tutaj, a zajmiemy się tym dalej.",
    dankHoog: "Dziękujemy, bardzo nas to cieszy!",
    dankMidden: "Dziękujemy za ocenę. Co możemy zrobić lepiej? Napisz tutaj.",
    dankLaag: "Dziękujemy za szczerą ocenę. Przykro nam, że nie poszło dobrze. Napisz tutaj, co trzeba poprawić, a pracownik się tym zajmie.",
    cadeaubon: "Gratulacje! W tym kwartale dużo i dobrze pracujesz przez ZekerFlex. W podziękowaniu dostajesz kartę podarunkową o wartości {bedrag} do {winkel}. Twój kod: {code}",
  },
  ro: {
    nummer: "Întrebarea ta are numărul de caz {nummer}. Menționează acest număr dacă revii mai târziu.",
    heropend: "Cazul {nummer} a fost redeschis. Ne uităm din nou.",
    opgelost: "Cazul {nummer} este închis. Cât de probabil este să recomanzi ZekerFlex altcuiva? Răspunde cu un număr de la 0 (deloc) la 10 (sigur). Întrebarea ta nu este încă rezolvată? Scrie aici și continuăm.",
    dankHoog: "Mulțumim, ne bucurăm să auzim asta!",
    dankMidden: "Mulțumim pentru notă. Ce putem face mai bine? Scrie aici.",
    dankLaag: "Mulțumim pentru nota sinceră. Ne pare rău că nu a mers bine. Scrie aici ce trebuie îmbunătățit și un angajat se va uita.",
    cadeaubon: "Felicitări! Ai lucrat mult și bine prin ZekerFlex în acest trimestru. Drept mulțumire primești un card cadou de {bedrag} pentru {winkel}. Codul tău: {code}",
  },
  uk: {
    nummer: "Твоє питання має номер справи {nummer}. Назви цей номер, якщо повернешся до нього пізніше.",
    heropend: "Справу {nummer} знову відкрито. Ми подивимося ще раз.",
    opgelost: "Справу {nummer} закрито. Наскільки ймовірно, що ти порадиш ZekerFlex комусь іншому? Відповідай числом від 0 (точно ні) до 10 (точно так). Питання ще не вирішено? Напиши тут, і ми продовжимо.",
    dankHoog: "Дякуємо, нам дуже приємно!",
    dankMidden: "Дякуємо за оцінку. Що ми можемо зробити краще? Напиши тут.",
    dankLaag: "Дякуємо за чесну оцінку. Нам шкода, що вийшло не так. Напиши тут, що треба покращити, і співробітник подивиться.",
    cadeaubon: "Вітаємо! Цього кварталу ти багато і добре працюєш через ZekerFlex. На подяку отримуєш подарункову картку на {bedrag} для {winkel}. Твій код: {code}",
  },
};

export function zaakZinnen(taal: string): ZaakZinnen {
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? ZINNEN[taal as BasisLocale] : ZINNEN.en;
}

export function vul(zin: string, waarden: Record<string, string>): string {
  return zin.replace(/\{(\w+)\}/g, (m, k: string) => waarden[k] ?? m);
}
