// De teksten van de vacatures voor werkers (21 dec 2026, lib/vacatures): het scherm Account → Vacatures in de vijf talen van de
// werker-app, met de hand geschreven (nl, en, pl, ro, uk); een machinetaal valt terug op het Engels (zoals de aanbrengbonus,
// lib/i18n/aanbrengbonus.ts). Puur bestand: een invulling is een plaatshouder ({min}, {max}, {n}, {uren}, {loon}) die de
// aanroeper met vulIn (lib/i18n/vul-in.ts) invult, nooit een functie (een servercomponent geeft geen functie aan een clientcomponent).
// De redenen waarom reageren niet kan, staan bij de code die de server teruggeeft (NietReageren in lib/vacatures/regels.ts).

import { metMachineTalen, type Locale } from "@/lib/i18n/config";
import type { NietReageren, VacatureSoort } from "@/lib/vacatures/regels";

export interface VacaturesTeksten {
  /** de rij in Account */
  menu: string;
  titel: string;
  uitleg: string;
  leeg: string;
  openKop: string;
  soort: Record<VacatureSoort, string>;
  /** {uren} */
  uren: string;
  /** {loon} */
  loon: string;
  lees: string;
  sluit: string;
  motivatieLabel: string;
  /** {min}, {max} */
  motivatieHint: string;
  /** {n}, {max} */
  teller: string;
  /** wat het bedrijf van de werker ziet, en dat reageren gratis is */
  delenHint: string;
  reageer: string;
  bezig: string;
  gelukt: string;
  gereageerd: string;
  /** {min} */
  teKort: string;
  /** {max} */
  teLang: string;
  mislukt: string;
  redenen: Record<NietReageren, string>;
  linkProfiel: string;
  linkId: string;
  eerdereKop: string;
  open: string;
  gesloten: string;
}

export const VACATURES_TEKSTEN: Record<Locale, VacaturesTeksten> = metMachineTalen<VacaturesTeksten>({
  nl: {
    menu: "Vacatures",
    titel: "Vacatures voor een vaste baan of parttime",
    uitleg:
      "Bedrijven zoeken hier geen flexwerker, maar iemand voor een vaste baan of een parttimebaan. Reageer met een korte motivatie. Het bedrijf ziet je voornaam, de eerste letter van je achternaam, je woonplaats, je motivatie en je telefoonnummer en e-mailadres, zodat het je kan benaderen. Reageren is gratis voor jou.",
    leeg: "Er staan nu geen open vacatures. Kom later terug.",
    openKop: "Open vacatures",
    soort: { vast: "Vaste baan", parttime: "Parttime", bijbaan: "Bijbaan" },
    uren: "{uren} uur per week",
    loon: "Loon: {loon}",
    lees: "Lees meer en reageer",
    sluit: "Inklappen",
    motivatieLabel: "Je motivatie",
    motivatieHint: "Vertel kort waarom je bij deze baan past. Minstens {min} en hooguit {max} tekens.",
    teller: "{n} van {max} tekens",
    delenHint: "Het bedrijf ziet je voornaam, de eerste letter van je achternaam, je woonplaats, je motivatie en je telefoonnummer en e-mailadres, zodat het je kan benaderen. Reageren is gratis voor jou.",
    reageer: "Reageer",
    bezig: "Versturen…",
    gelukt: "Je reactie is verstuurd. Het bedrijf krijgt een melding.",
    gereageerd: "Je hebt gereageerd",
    teKort: "Schrijf minstens {min} tekens.",
    teLang: "Je motivatie mag hooguit {max} tekens zijn.",
    mislukt: "Versturen lukte niet. Probeer het opnieuw.",
    redenen: {
      "eigen-bedrijf": "Dit is een vacature van je eigen bedrijf. Daar kun je niet op reageren.",
      dicht: "Deze vacature is gesloten.",
      "al-gereageerd": "Je hebt al op deze vacature gereageerd.",
      geblokkeerd: "Je account kan op dit moment niet reageren op vacatures.",
      profiel: "Rond eerst je profiel af om te kunnen reageren.",
      id: "Je ID moet eerst zijn goedgekeurd om te kunnen reageren.",
    },
    linkProfiel: "Profiel afronden",
    linkId: "ID-controle bekijken",
    eerdereKop: "Jouw reacties",
    open: "Open",
    gesloten: "Gesloten",
  },
  en: {
    menu: "Vacancies",
    titel: "Vacancies for a permanent or part-time job",
    uitleg:
      "Companies here are not looking for a flex worker, but for someone for a permanent or part-time job. Respond with a short motivation. The company sees your first name, the first letter of your surname, your town, your motivation, and your phone number and email address so it can contact you. Responding is free for you.",
    leeg: "There are no open vacancies right now. Check back later.",
    openKop: "Open vacancies",
    soort: { vast: "Permanent job", parttime: "Part-time", bijbaan: "Side job" },
    uren: "{uren} hours per week",
    loon: "Pay: {loon}",
    lees: "Read more and respond",
    sluit: "Collapse",
    motivatieLabel: "Your motivation",
    motivatieHint: "Briefly say why you fit this job. At least {min} and at most {max} characters.",
    teller: "{n} of {max} characters",
    delenHint: "The company sees your first name, the first letter of your surname, your town, your motivation, and your phone number and email address so it can contact you. Responding is free for you.",
    reageer: "Respond",
    bezig: "Sending…",
    gelukt: "Your response was sent. The company gets a notification.",
    gereageerd: "You responded",
    teKort: "Write at least {min} characters.",
    teLang: "Your motivation can be at most {max} characters.",
    mislukt: "Sending failed. Please try again.",
    redenen: {
      "eigen-bedrijf": "This is a vacancy of your own company. You can't respond to it.",
      dicht: "This vacancy is closed.",
      "al-gereageerd": "You already responded to this vacancy.",
      geblokkeerd: "Your account can't respond to vacancies right now.",
      profiel: "Finish your profile first to be able to respond.",
      id: "Your ID must be approved first to be able to respond.",
    },
    linkProfiel: "Finish profile",
    linkId: "Check ID verification",
    eerdereKop: "Your responses",
    open: "Open",
    gesloten: "Closed",
  },
  pl: {
    menu: "Oferty pracy",
    titel: "Oferty stałej pracy i pracy na część etatu",
    uitleg:
      "Firmy szukają tu nie pracownika na zlecenia, ale kogoś do stałej pracy lub na część etatu. Odpowiedz krótkim uzasadnieniem. Firma zobaczy Twoje imię, pierwszą literę nazwiska, miejscowość, Twoje uzasadnienie oraz Twój numer telefonu i adres e-mail, żeby mogła się z Tobą skontaktować. Odpowiadanie jest dla Ciebie bezpłatne.",
    leeg: "Teraz nie ma otwartych ofert. Wróć później.",
    openKop: "Otwarte oferty",
    soort: { vast: "Stała praca", parttime: "Część etatu", bijbaan: "Praca dodatkowa" },
    uren: "{uren} godz. tygodniowo",
    loon: "Wynagrodzenie: {loon}",
    lees: "Czytaj dalej i odpowiedz",
    sluit: "Zwiń",
    motivatieLabel: "Twoje uzasadnienie",
    motivatieHint: "Napisz krótko, dlaczego pasujesz do tej pracy. Co najmniej {min} i najwyżej {max} znaków.",
    teller: "{n} z {max} znaków",
    delenHint: "Firma zobaczy Twoje imię, pierwszą literę nazwiska, miejscowość, Twoje uzasadnienie oraz Twój numer telefonu i adres e-mail, żeby mogła się z Tobą skontaktować. Odpowiadanie jest dla Ciebie bezpłatne.",
    reageer: "Odpowiedz",
    bezig: "Wysyłanie…",
    gelukt: "Twoja odpowiedź została wysłana. Firma dostanie powiadomienie.",
    gereageerd: "Odpowiedź wysłana",
    teKort: "Napisz co najmniej {min} znaków.",
    teLang: "Uzasadnienie może mieć najwyżej {max} znaków.",
    mislukt: "Nie udało się wysłać. Spróbuj ponownie.",
    redenen: {
      "eigen-bedrijf": "To oferta Twojej własnej firmy. Nie możesz na nią odpowiedzieć.",
      dicht: "Ta oferta jest zamknięta.",
      "al-gereageerd": "Odpowiedź na tę ofertę została już wysłana.",
      geblokkeerd: "Twoje konto nie może teraz odpowiadać na oferty pracy.",
      profiel: "Najpierw dokończ swój profil, aby móc odpowiedzieć.",
      id: "Twój dokument tożsamości musi najpierw zostać zatwierdzony, aby móc odpowiedzieć.",
    },
    linkProfiel: "Dokończ profil",
    linkId: "Sprawdź weryfikację ID",
    eerdereKop: "Twoje odpowiedzi",
    open: "Otwarta",
    gesloten: "Zamknięta",
  },
  ro: {
    menu: "Posturi vacante",
    titel: "Posturi vacante, cu normă întreagă sau part-time",
    uitleg:
      "Aici firmele nu caută un lucrător flexibil, ci pe cineva pentru un job stabil sau cu jumătate de normă. Răspunde cu o scurtă motivație. Firma vede prenumele tău, prima literă a numelui de familie, localitatea, motivația ta și numărul tău de telefon și adresa de e-mail, ca să te poată contacta. Să răspunzi este gratuit pentru tine.",
    leeg: "Momentan nu există posturi vacante deschise. Revino mai târziu.",
    openKop: "Posturi deschise",
    soort: { vast: "Job stabil", parttime: "Part-time", bijbaan: "Job suplimentar" },
    uren: "{uren} ore pe săptămână",
    loon: "Salariu: {loon}",
    lees: "Citește mai mult și răspunde",
    sluit: "Restrânge",
    motivatieLabel: "Motivația ta",
    motivatieHint: "Spune pe scurt de ce te potrivești pentru acest job. Cel puțin {min} și cel mult {max} de caractere.",
    teller: "{n} din {max} caractere",
    delenHint: "Firma vede prenumele tău, prima literă a numelui de familie, localitatea, motivația ta și numărul tău de telefon și adresa de e-mail, ca să te poată contacta. Să răspunzi este gratuit pentru tine.",
    reageer: "Răspunde",
    bezig: "Se trimite…",
    gelukt: "Răspunsul tău a fost trimis. Firma primește o notificare.",
    gereageerd: "Ai răspuns",
    teKort: "Scrie cel puțin {min} caractere.",
    teLang: "Motivația poate avea cel mult {max} de caractere.",
    mislukt: "Trimiterea nu a reușit. Încearcă din nou.",
    redenen: {
      "eigen-bedrijf": "Acesta este un post al firmei tale. Nu poți răspunde la el.",
      dicht: "Acest post este închis.",
      "al-gereageerd": "Ai răspuns deja la acest post.",
      geblokkeerd: "Contul tău nu poate răspunde momentan la posturi vacante.",
      profiel: "Mai întâi finalizează-ți profilul ca să poți răspunde.",
      id: "Mai întâi trebuie aprobat actul tău de identitate ca să poți răspunde.",
    },
    linkProfiel: "Finalizează profilul",
    linkId: "Vezi verificarea ID",
    eerdereKop: "Răspunsurile tale",
    open: "Deschis",
    gesloten: "Închis",
  },
  uk: {
    menu: "Вакансії",
    titel: "Вакансії на постійну роботу або неповний день",
    uitleg:
      "Тут компанії шукають не тимчасового працівника, а людину на постійну роботу або на неповний робочий день. Відгукнися з коротким поясненням. Компанія побачить твоє ім'я, першу літеру прізвища, місто, твоє пояснення, а також твій номер телефону та електронну адресу, щоб зв'язатися з тобою. Відгукнутися безкоштовно для тебе.",
    leeg: "Зараз немає відкритих вакансій. Зазирни пізніше.",
    openKop: "Відкриті вакансії",
    soort: { vast: "Постійна робота", parttime: "Неповний день", bijbaan: "Підробіток" },
    uren: "{uren} год на тиждень",
    loon: "Зарплата: {loon}",
    lees: "Докладніше й відгукнутися",
    sluit: "Згорнути",
    motivatieLabel: "Твоє пояснення",
    motivatieHint: "Коротко напиши, чому ти підходиш для цієї роботи. Щонайменше {min} і щонайбільше {max} символів.",
    teller: "{n} з {max} символів",
    delenHint: "Компанія побачить твоє ім'я, першу літеру прізвища, місто, твоє пояснення, а також твій номер телефону та електронну адресу, щоб зв'язатися з тобою. Відгукнутися безкоштовно для тебе.",
    reageer: "Відгукнутися",
    bezig: "Надсилаємо…",
    gelukt: "Твій відгук надіслано. Компанія отримає сповіщення.",
    gereageerd: "Відгук надіслано",
    teKort: "Напиши щонайменше {min} символів.",
    teLang: "Пояснення може мати щонайбільше {max} символів.",
    mislukt: "Не вдалося надіслати. Спробуй ще раз.",
    redenen: {
      "eigen-bedrijf": "Це вакансія твоєї власної компанії. Відгукнутися на неї не можна.",
      dicht: "Ця вакансія закрита.",
      "al-gereageerd": "Відгук на цю вакансію вже надіслано.",
      geblokkeerd: "Твій обліковий запис зараз не може відгукуватися на вакансії.",
      profiel: "Спершу заверши профіль, щоб мати змогу відгукнутися.",
      id: "Спершу твій документ має бути підтверджений, щоб мати змогу відгукнутися.",
    },
    linkProfiel: "Завершити профіль",
    linkId: "Перевірка ID",
    eerdereKop: "Твої відгуки",
    open: "Відкрита",
    gesloten: "Закрита",
  },
});
