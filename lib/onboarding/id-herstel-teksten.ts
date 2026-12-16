import { BASIS_LOCALES, type BasisLocale, type Locale } from "@/lib/i18n/config";

// De mail "je ID-controle werkt weer" (16 dec 2026, eigenaar: "stuur email naar iedereen en specifiek naar hun"): na het herstel van
// het lege scherm na "Indienen" in de ID-scan (tests/id-scan-leeg-scherm.test.ts). Twee soorten:
//  - algemeen: werkers bij wie de ID-controle nog niet af is;
//  - persoonlijk: werkers die op het lege scherm vastliepen (hun controle kwam nooit binnen), met excuses.
// In de vijf handgemaakte talen; een machinetaal krijgt Engels. Puur bestand.
// Machine-assisted translations: native-speaker review recommended.

export interface IdHerstelTekst {
  subject: string;
  hoi: string;
  alinea1: string;
  alinea2: string;
  stappen: readonly [string, string, string];
  knop: string;
  slot: string;
}

const STAPPEN: Record<BasisLocale, readonly [string, string, string]> = {
  nl: ["Sluit de ZekerFlex-app helemaal af (of ververs de pagina).", "Open hem opnieuw.", "Ga naar je verificatie en begin opnieuw."],
  en: ["Close the ZekerFlex app completely (or refresh the page).", "Open it again.", "Go to your verification and start again."],
  pl: ["Zamknij całkowicie aplikację ZekerFlex (albo odśwież stronę).", "Otwórz ją ponownie.", "Przejdź do weryfikacji i zacznij od nowa."],
  ro: ["Închide complet aplicația ZekerFlex (sau reîmprospătează pagina).", "Deschide-o din nou.", "Mergi la verificare și începe din nou."],
  uk: ["Повністю закрий застосунок ZekerFlex (або онови сторінку).", "Відкрий його знову.", "Перейди до перевірки й почни спочатку."],
};

export const ID_HERSTEL_ALGEMEEN: Record<BasisLocale, IdHerstelTekst> = {
  nl: {
    subject: "Je ID-controle werkt weer",
    hoi: "Hoi {naam},",
    alinea1: "Sommige werkers kwamen bij de ID-controle na \"Indienen\" op een leeg scherm, vooral met een paspoort. Dat is opgelost.",
    alinea2: "Maak je ID-controle nu af. Het duurt een paar minuten:",
    stappen: STAPPEN.nl,
    knop: "ID-controle afmaken",
    slot: "Sorry voor het ongemak.",
  },
  en: {
    subject: "Your ID check works again",
    hoi: "Hi {naam},",
    alinea1: "Some workers got a blank screen after tapping \"Submit\" in the ID check, mostly with a passport. That has been fixed.",
    alinea2: "Please finish your ID check now. It takes a few minutes:",
    stappen: STAPPEN.en,
    knop: "Finish ID check",
    slot: "Sorry for the inconvenience.",
  },
  pl: {
    subject: "Weryfikacja dokumentu znowu działa",
    hoi: "Cześć {naam},",
    alinea1: "Niektórzy pracownicy po kliknięciu \"Wyślij\" w weryfikacji dokumentu widzieli pusty ekran, głównie przy paszporcie. Już to naprawiliśmy.",
    alinea2: "Dokończ teraz weryfikację dokumentu. To zajmie kilka minut:",
    stappen: STAPPEN.pl,
    knop: "Dokończ weryfikację",
    slot: "Przepraszamy za utrudnienia.",
  },
  ro: {
    subject: "Verificarea actului de identitate funcționează din nou",
    hoi: "Salut {naam},",
    alinea1: "Unii lucrători au văzut un ecran gol după ce au apăsat \"Trimite\" la verificarea actului de identitate, mai ales cu pașaportul. Problema a fost rezolvată.",
    alinea2: "Finalizează acum verificarea actului de identitate. Durează câteva minute:",
    stappen: STAPPEN.ro,
    knop: "Finalizează verificarea",
    slot: "Ne pare rău pentru neplăcere.",
  },
  uk: {
    subject: "Перевірка документа знову працює",
    hoi: "Привіт, {naam}!",
    alinea1: "Деякі працівники після натискання \"Надіслати\" під час перевірки документа бачили порожній екран, здебільшого з паспортом. Це виправлено.",
    alinea2: "Заверши перевірку документа зараз. Це займе кілька хвилин:",
    stappen: STAPPEN.uk,
    knop: "Завершити перевірку",
    slot: "Перепрошуємо за незручності.",
  },
};

export const ID_HERSTEL_PERSOONLIJK: Record<BasisLocale, IdHerstelTekst> = {
  nl: {
    subject: "Sorry, je ID-controle liep vast",
    hoi: "Hoi {naam},",
    alinea1: "Je probeerde je ID-controle in te dienen, maar kwam op een leeg scherm. Dat lag aan ons, niet aan jou, en het is nu opgelost.",
    alinea2: "Je controle is toen niet bij ons binnengekomen. Wil je hem nog één keer doen? Het duurt een paar minuten:",
    stappen: STAPPEN.nl,
    knop: "ID-controle afmaken",
    slot: "Sorry voor het ongemak, en bedankt voor je geduld.",
  },
  en: {
    subject: "Sorry, your ID check got stuck",
    hoi: "Hi {naam},",
    alinea1: "You tried to submit your ID check, but got a blank screen. That was our fault, not yours, and it has now been fixed.",
    alinea2: "Your check did not reach us at the time. Could you do it once more? It takes a few minutes:",
    stappen: STAPPEN.en,
    knop: "Finish ID check",
    slot: "Sorry for the inconvenience, and thank you for your patience.",
  },
  pl: {
    subject: "Przepraszamy, weryfikacja dokumentu się zawiesiła",
    hoi: "Cześć {naam},",
    alinea1: "Próbowałeś(-aś) wysłać weryfikację dokumentu, ale pojawił się pusty ekran. To był nasz błąd, nie Twój, i już go naprawiliśmy.",
    alinea2: "Twoja weryfikacja wtedy do nas nie dotarła. Czy możesz zrobić ją jeszcze raz? To zajmie kilka minut:",
    stappen: STAPPEN.pl,
    knop: "Dokończ weryfikację",
    slot: "Przepraszamy za utrudnienia i dziękujemy za cierpliwość.",
  },
  ro: {
    subject: "Ne pare rău, verificarea actului de identitate s-a blocat",
    hoi: "Salut {naam},",
    alinea1: "Ai încercat să trimiți verificarea actului de identitate, dar ai văzut un ecran gol. A fost vina noastră, nu a ta, iar acum problema este rezolvată.",
    alinea2: "Verificarea ta nu a ajuns atunci la noi. Poți să o faci încă o dată? Durează câteva minute:",
    stappen: STAPPEN.ro,
    knop: "Finalizează verificarea",
    slot: "Ne pare rău pentru neplăcere și îți mulțumim pentru răbdare.",
  },
  uk: {
    subject: "Вибач, перевірка документа зависла",
    hoi: "Привіт, {naam}!",
    alinea1: "Ти намагався(-лася) надіслати перевірку документа, але побачив(-ла) порожній екран. Це була наша помилка, не твоя, і її вже виправлено.",
    alinea2: "Тоді твоя перевірка до нас не дійшла. Можеш пройти її ще раз? Це займе кілька хвилин:",
    stappen: STAPPEN.uk,
    knop: "Завершити перевірку",
    slot: "Перепрошуємо за незручності й дякуємо за терпіння.",
  },
};

/** De tekst voor deze taal: een van de vijf handgemaakte talen, anders Engels. */
export function idHerstelTekst(soort: "algemeen" | "persoonlijk", taal: Locale): IdHerstelTekst {
  const tabel = soort === "persoonlijk" ? ID_HERSTEL_PERSOONLIJK : ID_HERSTEL_ALGEMEEN;
  return (BASIS_LOCALES as readonly string[]).includes(taal) ? tabel[taal as BasisLocale] : tabel.en;
}
