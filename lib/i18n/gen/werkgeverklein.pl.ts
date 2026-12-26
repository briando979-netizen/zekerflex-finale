// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: ace3b9be0f72d334fa80d74dee73c42f50a077c1ab929ecb84077eaf63fa008b
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "pl",
  "gemaakt": "2026-12-26T00:22:20.226Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 380,
  "vertaald": 338,
  "steekproef": {
    "gekozen": 20,
    "klopt": 20,
    "percentage": 100
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeelsLijst<WerkgeverKleinDict> = {
 "hulp": {
  "knop": "Pomoc",
  "titel": "Centrum pomocy",
  "onder": "Wszystko, by dobrze pracować z ZekerFlex",
  "zoek": "Czego szukasz?",
  "sluit": "Zamknij",
  "terug": "Wstecz",
  "tabs": {
   "home": "Start",
   "hulp": "Pomoc",
   "nieuws": "Nowości"
  },
  "home": {
   "vragen": [
    "Częste pytania",
    "Szybkie odpowiedzi na to, o co firmy pytają najczęściej"
   ],
   "handleidingen": [
    "Poradniki",
    "Wyjaśnienia krok po kroku w naszej bazie wiedzy"
   ],
   "chat": [
    "Czatuj z nami",
    "Bezpośredni kontakt z naszym zespołem"
   ],
   "mail": [
    "Napisz e-mail",
    "Coś nie działa? Pomożemy."
   ],
   "feedback": [
    "Przekaż nam opinię",
    "Co można poprawić? Czytamy wszystko."
   ],
   "community": [
    "Społeczność ZekerFlex",
    "Nowości, pytania i pomysły w naszej grupie"
   ],
   "status": {
    "titel": "Status",
    "ok": "Wszystko działa jak należy",
    "traag": "Część platformy działa wolniej niż zwykle",
    "storing": "Występuje awaria; pracujemy nad nią",
    "onbekend": "Sprawdź, czy wszystko działa"
   }
  },
  "hulp": {
   "titel": "Częste pytania",
   "leeg": "Brak odpowiedzi na „{q}”.",
   "vraagHet": "Zadaj pytanie na czacie",
   "alles": "Wszystkie częste pytania na stronie"
  },
  "feedback": {
   "titel": "Przekaż nam opinię",
   "uitleg": "Co sądzisz o ZekerFlex dla firm? Czego brakuje lub co jest niewygodne? Twoja wiadomość trafia do naszego zespołu.",
   "veld": "Twoja opinia",
   "plaatshouder": "Np. przydałoby mi się zestawienie…",
   "stuur": "Wyślij",
   "bezig": "Wysyłanie…",
   "klaar": "Dziękujemy! Nasz zespół czyta Twoją wiadomość.",
   "fout": "Nie udało się wysłać. Spróbuj ponownie za chwilę.",
   "teKort": "Napisz trochę więcej, żebyśmy lepiej Cię zrozumieli."
  },
  "nieuws": {
   "titel": "Nowości w aplikacji",
   "nieuw": "Nowość"
  },
  "rondleiding": [
   "Przewodnik po aplikacji",
   "Gdzie co znaleźć i jak to działa, w kilku krokach."
  ],
  "kennis": {
   "titel": "Z naszej bazy wiedzy",
   "alles": "Centrum pomocy dla zleceniodawców na stronie"
  },
  "vragen": [
   {
    "v": "Jak dodać zlecenie?",
    "a": "Na stronie Twój start wybierz przycisk Dodaj zlecenie. Wpisz, co trzeba zrobić, kiedy i gdzie oraz jaką stawkę oferujesz. Potem pasujący pracownicy zobaczą zlecenie i mogą się zgłosić.",
    "link": {
     "label": "Dodaj zlecenie"
    }
   },
   {
    "v": "Dlaczego ZekerFlex prosi o dane mojej firmy?",
    "a": "Dodać zlecenie i zobaczyć zgłoszenia możesz od razu, bez weryfikacji; na stronie Twój start widzisz, na jakim jesteś etapie. Gdy wybierzesz freelancera, poprosimy jeszcze o kilka danych: numer KVK (poza Holandią numer VAT lub rejestrowy), nazwę firmy, osobę kontaktową i kto podpisuje umowę. Dzięki temu pracownicy wiedzą, że to prawdziwa firma. Twój wybór zostaje zapisany i dostaniesz powiadomienie, gdy tylko będzie można planować.",
    "link": {
     "label": "Przejdź do Twój start"
    }
   },
   {
    "v": "Jak wybrać, kogo zaplanować?",
    "a": "Otwórz zlecenie w sekcji Zlecenia. Widzisz tam, kto się zgłosił. Wybierz pracownika, którego chcesz zaplanować. Najpierw możesz napisać do niego na Czacie.",
    "link": {
     "label": "Przejdź do Zleceń"
    }
   },
   {
    "v": "Czy mogę ponownie zaprosić pracowników, z których jestem zadowolony?",
    "a": "Zapisz ich w sekcji Ulubieni. Pracownicy, którzy Cię obserwują, dostają też od razu powiadomienie, gdy dodasz nowe zlecenie.",
    "link": {
     "label": "Przejdź do Ulubionych"
    }
   },
   {
    "v": "Jak zatwierdzić godziny?",
    "a": "Po zleceniu pracownik przesyła swoje godziny. W sekcji Zatwierdzanie godzin widzisz, co czeka. Fakturowane są tylko zatwierdzone godziny. Nie chcesz klikać za każdym razem? Włącz tam automatyczne zatwierdzanie.",
    "link": {
     "label": "Przejdź do Zatwierdzania godzin"
    }
   },
   {
    "v": "Gdzie znajdę faktury i jak je zapłacić?",
    "a": "Wszystkie Twoje faktury są w sekcji Faktury. Na fakturze i na stronie płatności jest napisane, jak zapłacić, także przelewem bankowym. Jeśli zapłacisz przelewem, ZekerFlex oznaczy fakturę jako opłaconą po zaksięgowaniu kwoty.",
    "link": {
     "label": "Przejdź do Faktur"
    }
   },
   {
    "v": "Jak szybko zobaczyć koszty personelu i wykorzystanie pomieszczeń?",
    "a": "Otwórz Przegląd firmy. Wybierz rodzaj firmy, wczytaj przykładowy zestaw i wpisz swoje liczby: personel z etatami (fte) i kosztami, pomieszczenia (na przykład liczbę gabinetów) i ich obłożenie w poszczególnych porach dnia. Zobaczysz wtedy udział kosztów personelu, ile pomieszczeń naprawdę potrzebujesz w szczycie, kiedy jest tłoczno, a kiedy spokojnie, i co to oznacza dla urządzenia lokalu i obsady.",
    "link": {
     "label": "Przejdź do Przeglądu firmy"
    }
   },
   {
    "v": "Jak skontaktować się z pracownikiem?",
    "a": "Przez Czat. Oprócz tekstu wyślesz zdjęcia i dokumenty, udostępnisz lokalizację (także na żywo), zaplanujesz wiadomość na później i utworzysz spotkanie, na które można się zapisać.",
    "link": {
     "label": "Przejdź do Czatu"
    }
   },
   {
    "v": "Czy współpracownik też może się zalogować?",
    "a": "Tak. Zaproś współpracowników na stronie Zespół. Logują się na własne konta.",
    "link": {
     "label": "Przejdź do Zespołu"
    }
   },
   {
    "v": "Jak zablokować pracownika?",
    "a": "W sekcji Zablokowani zarządzasz pracownikami, których nie chcesz już widzieć przy swoich zleceniach. Zablokowany pracownik nie może też rozpocząć z Tobą nowej rozmowy.",
    "link": {
     "label": "Przejdź do Zablokowanych"
    }
   },
   {
    "v": "Gdzie znajdę wzory umów?",
    "a": "W sekcji Wzory umów są umowy, z których możesz korzystać, a w sekcji Zgodność z przepisami widzisz, co musisz załatwić dla pracowników w swojej sytuacji.",
    "link": {
     "label": "Przejdź do Wzorów umów"
    }
   },
   {
    "v": "Jak dostawać powiadomienia?",
    "a": "Dzwonek na górze pokazuje, co nowego, na przykład zgłoszenie na zlecenie albo czekające godziny. Włącz powiadomienia na telefonie w Ustawieniach, a będziesz je dostawać także przy zamkniętym ZekerFlex.",
    "link": {
     "label": "Przejdź do Ustawień"
    }
   },
   {
    "v": "Jest problem z pracownikiem lub zleceniem. Kto mi pomoże?",
    "a": "Napisz do nas przez Czatuj z nami; pomożemy jak najszybciej. Chodzi o samo zlecenie, np. godziny lub adres? Wtedy napisz do pracownika na Czacie.",
    "link": {
     "label": "Czatuj z nami"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 listopada 2026",
    "titel": "Nowość: Przegląd firmy",
    "tekst": "Wpisz personel, koszty i pomieszczenia w kilka minut. Zobaczysz udział kosztów personelu, ile pomieszczeń naprawdę potrzebujesz w szczycie, kiedy są zajęte i co można poprawić.",
    "link": {
     "label": "Przejdź do Przeglądu firmy"
    }
   },
   {
    "datum": "15 listopada 2026",
    "titel": "Więcej możliwości na czacie",
    "tekst": "Wysyłaj naklejki, udostępniaj lokalizację na żywo (15 minut, 1 godzinę lub 8 godzin), planuj wiadomości na później, ustaw status na 24 godziny, udostępnij kontakt jako wizytówkę i utwórz spotkanie, na które można się zapisać. Wszystko znajdziesz na Czacie.",
    "link": {
     "label": "Przejdź do Czatu"
    }
   },
   {
    "datum": "14 listopada 2026",
    "titel": "Płatność przelewem bankowym",
    "tekst": "Na fakturze i na stronie płatności jest teraz także informacja, jak zapłacić przelewem bankowym. Po zaksięgowaniu kwoty ZekerFlex oznaczy fakturę jako opłaconą.",
    "link": {
     "label": "Przejdź do Faktur"
    }
   },
   {
    "datum": "14 listopada 2026",
    "titel": "Twoje zlecenie zostaje zapisane przy rejestracji",
    "tekst": "Jeśli zaczniesz zlecenie, zanim masz konto, po rejestracji będzie na Ciebie czekać. Nie musisz wpisywać go od nowa."
   },
   {
    "datum": "10 listopada 2026",
    "titel": "Nazwa Twojej firmy widnieje przy każdym zleceniu",
    "tekst": "Pracownicy widzą przy każdym zleceniu i w powiadomieniach, dla jakiej firmy pracują, także gdy zlecenie jest pod osobnym adresem."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "poniedziałek",
   "wtorek",
   "środa",
   "czwartek",
   "piątek",
   "sobota",
   "niedziela"
  ],
  "dagdelen": [
   {
    "naam": "rano",
    "tijd": "od 6 do 12"
   },
   {
    "naam": "po południu",
    "tijd": "od 12 do 18"
   },
   {
    "naam": "wieczorem",
    "tijd": "od 18 do 24"
   }
  ],
  "overig": "Pozostałe",
  "pagina": {
   "titel": "Przegląd firmy",
   "eyebrow": "Wgląd",
   "subtitel": "Wpisz personel, koszty i pomieszczenia w kilka minut. Zobaczysz, ile kosztuje personel, ile pomieszczeń naprawdę potrzebujesz, kiedy jest tłoczno i co można poprawić."
  },
  "tabs": {
   "label": "Części Przeglądu firmy",
   "resultaat": "Wynik",
   "gegevens": "Dane",
   "personeel": "Personel",
   "ruimtes": "Pomieszczenia",
   "bezetting": "Obłożenie"
  },
  "voortgang": {
   "titel": "Jak pełny jest Twój obraz?",
   "aria": "Kompletność wpisanych danych",
   "hint": "Wystarczy szacunek. Im więcej wpiszesz, tym dokładniej możemy coś powiedzieć."
  },
  "balk": {
   "bewaar": "Zapisz",
   "bezig": "Zapisywanie…",
   "gewijzigd": "Masz niezapisane zmiany.",
   "klaar": "Wszystko zapisane.",
   "bewaard": "Zapisano.",
   "fout": "Nie udało się zapisać. Spróbuj ponownie za chwilę.",
   "alleenLezen": "Możesz przeglądać te dane. Zmienia je administrator lub lokalny kierownik."
  },
  "start": {
   "titel": "Zacznij od rodzaju firmy",
   "tekst": "W sekcji Dane wybierz, jaką masz firmę, i wczytaj przykładowy zestaw: pasujące pomieszczenia i grupy personelu będą już wpisane. Ty wpisujesz liczby i kwoty; my obliczamy, co z nich wynika.",
   "knop": "Przejdź do Danych"
  },
  "kpi": {
   "personeelPct": "Koszty personelu, % obrotu",
   "kostenPerFte": "Koszt na fte",
   "ruimtes": "Pomieszczenia",
   "gemBezetting": "Średnie obłożenie",
   "omzetPerFte": "Obrót na fte",
   "huurPct": "Czynsz, % obrotu",
   "omzetPerM2": "Obrót na m²",
   "m2PerFte": "m² na fte",
   "perJaar": "{bedrag} rocznie",
   "doel": "cel {pct}%",
   "fte": "{n} fte",
   "m2Samen": "łącznie {n} m²",
   "vulPersoneelOmzet": "Wpisz personel i obrót",
   "vulFte": "Wpisz fte w sekcji Personel",
   "vulOppervlakte": "Wpisz powierzchnię dla m²",
   "vulDrukte": "Wpisz ruch w sekcji Obłożenie",
   "overOpen": "w otwartych porach dnia, wpisane rodzaje pomieszczeń: {n}",
   "kerncijfers": "Kluczowe liczby",
   "meer": "Więcej liczb"
  },
  "signalen": {
   "kop": "Co zwraca uwagę",
   "leeg": "Na razie nic szczególnego. Wpisz więcej, a przyjrzymy się.",
   "aandacht": "Uwaga",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Dodaj swoje pomieszczenia",
     "waarom": "Bez pomieszczeń nie możemy nic powiedzieć o obłożeniu ani układzie. W sekcji Pomieszczenia wybierz przykładowy zestaw dla swojego rodzaju firmy lub dodaj je ręcznie."
    },
    "geen-bezetting": {
     "titel": "Wpisz, kiedy Twoje pomieszczenia są zajęte",
     "waarom": "Masz pomieszczenia, ale nie wpisano jeszcze ich obłożenia. W sekcji Obłożenie podaj dla każdego pomieszczenia procent na porę dnia (wystarczy szacunek), a zobaczysz, gdzie zostaje wolna przestrzeń."
    },
    "personeel-boven-doel": {
     "titel": "Koszty personelu są o {teveel} pkt proc. powyżej Twojego celu",
     "waarom": "Koszty personelu to {pct}% Twojego obrotu, a Twój cel to {doel}%. Przyjrzyj się momentom, gdy ludzi jest więcej niż trzeba (zobacz grafik poniżej), i korzystaj z pracowników elastycznych tylko w szczycie.",
     "waaromAnders": "Koszty personelu to {pct}% Twojego obrotu, a Twój cel to {doel}%. To około {bedrag} rocznie. Przyjrzyj się momentom, gdy ludzi jest więcej niż trzeba (zobacz grafik poniżej), i korzystaj z pracowników elastycznych tylko w szczycie.",
     "actie": "Dodaj zlecenie na czas szczytu"
    },
    "personeel-binnen-doel": {
     "titel": "Koszty personelu w ramach Twojego celu",
     "waarom": "{pct}% Twojego obrotu, Twój cel to {doel}%."
    },
    "personeel-doel": {
     "titel": "Koszty personelu to {pct}% Twojego obrotu",
     "waarom": "Ustaw w sekcji Dane cel dla tego procentu, a pokażemy, czy jesteś powyżej, czy poniżej. Nie porównujemy z innymi firmami: wynik zbyt mocno zależy od rodzaju Twojej pracy."
    },
    "personeel-omzet": {
     "titel": "Wpisz obrót, aby obliczyć udział kosztów personelu",
     "waarom": "Mamy personel, ale brakuje rocznego obrotu (lub budżetu). Bez tego nie obliczymy procentu."
    },
    "rustig": {
     "titel": "{naam}: średnie obłożenie {gemiddeld}%",
     "waarom": "To poniżej progu {grens}%, który stosujemy, dopóki nie ustawisz celu. Możesz dzielić tę przestrzeń z innym działem, zaplanować w niej inne zajęcia lub nadać jej inne przeznaczenie.",
     "waaromAnders": "To poniżej Twojego celu {grens}%. Możesz dzielić tę przestrzeń z innym działem, zaplanować w niej inne zajęcia lub nadać jej inne przeznaczenie.",
     "erbij": "Łącznie te pomieszczenia stoją puste około {uren} godz. tygodniowo w godzinach otwarcia."
    },
    "minder-nodig": {
     "titel": "{naam}: w szczycie potrzebujesz {nodig} z {aantal}",
     "waarom": "Największy ruch: {plek} ({pct}% zajętych). Wtedy pustych jest: {leeg}. To nie znaczy, że trzeba się ich pozbyć: sprawdź, czy da się rozłożyć szczyty i inaczej wykorzystać przestrzeń."
    },
    "vol": {
     "titel": "{naam}: {plek} – {pct}%",
     "waarom": "W tym czasie prawie nie ma miejsca na opóźnienia ani dodatkowe spotkanie. Sprawdź, czy da się przenieść część na spokojniejsze pory dnia."
    },
    "spreiding": {
     "titel": "Ruch jest nierówno rozłożony w tygodniu",
     "waarom": "Największy ruch: {piekPlek} ({piekPct}%), najmniejszy: {dalPlek} ({dalPct}%): różnica {verschil} pkt proc. Jeśli w szczycie potrzebujesz więcej ludzi, a w dołku mniej, możesz w szczycie korzystać z pracowników elastycznych zamiast stałego personelu.",
     "actie": "Dodaj zlecenie na szczyt"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² powierzchni na fte",
     "waarom": "Masz {m2} m² pomieszczeń i {fte} fte. Porównaj tę liczbę z wcześniejszym rokiem lub inną swoją lokalizacją; ogólnej normy nie podajemy."
    }
   }
  },
  "rooster": {
   "kop": "Kiedy jest tłoczno",
   "uitleg": "Średnie obłożenie wszystkich Twoich pomieszczeń w poszczególnych porach dnia. Ciemniejszy kolor to większy ruch; kreska oznacza zamknięte lub niewpisane.",
   "piekDal": "Największy ruch: {piek} ({piekPct}%), najmniejszy: {dal} ({dalPct}%).",
   "gesloten": "zamknięte lub niewpisane",
   "bezet": "zajęte w {pct}%",
   "caption": "Średnie obłożenie według dnia i pory dnia"
  },
  "perRuimte": {
   "kop": "Według pomieszczeń",
   "caption": "Obłożenie i pojemność każdego pomieszczenia",
   "ruimte": "Pomieszczenie",
   "aantal": "Liczba",
   "gemBezet": "Śr. zajęte",
   "nodig": "Potrzebne w szczycie",
   "leeg": "Puste w szczycie",
   "uren": "Puste godziny w tygodniu",
   "noot": "Wszystko powyżej wynika z tego, co wpisano u Ciebie; nie porównujemy z innymi firmami."
  },
  "gegevens": {
   "bedrijfKop": "Jaka to firma?",
   "soort": "Rodzaj firmy",
   "soortUitleg": "Na tej podstawie wpisujemy od razu nazwy pomieszczeń i grupy personelu. Liczby i kwoty wpisujesz Ty.",
   "jaar": "Którego roku dotyczą liczby?",
   "voorbeeld": "Wczytaj przykładowy zestaw: {soort}",
   "vervangVraag": "Zastąpi to obecne pomieszczenia i grupy personelu nazwami z przykładowego zestawu. Wpisane liczby i obłożenie zostaną utracone. Kontynuować?",
   "ja": "Tak, zastąp",
   "nee": "Nie, zostaw bez zmian",
   "geldKop": "Pieniądze",
   "geldUitleg": "Rocznie, w pełnych euro. Wystarczy szacunek.",
   "omzet": "Obrót lub budżet",
   "personeelskosten": "Łączne koszty personelu",
   "personeelskostenUitleg": "Tylko jeśli nie wpisujesz ich według grup w sekcji Personel. Uwzględnij koszty pracodawcy.",
   "huur": "Czynsz za pomieszczenia",
   "perJaarEenheid": "€ rocznie",
   "doelenKop": "Twoje cele",
   "doelenUitleg": "Dokąd chcesz dojść? Porównujemy z Twoim celem, nie z innymi firmami. Możesz zostawić puste.",
   "doelPersoneel": "Cel dla kosztów personelu",
   "doelPersoneelEenheid": "% obrotu",
   "doelBezetting": "Cel dla obłożenia pomieszczeń",
   "doelBezettingEenheid": "% zajętych",
   "doelBezettingUitleg": "Pomieszczenia o niższej średniej dostają sygnał. Bez celu przyjmujemy 40%.",
   "openKop": "Kiedy masz otwarte?",
   "openUitleg": "Zaznacz pory dnia, w których pomieszczenia są używane. Tylko one liczą się do obłożenia.",
   "openCaption": "Otwarte pory dnia według dni",
   "openLabel": "{dag} {deel} – otwarte"
  },
  "personeel": {
   "uitleg": "Grupy personelu z liczbą fte (ekwiwalent pełnego etatu) i rocznym kosztem, łącznie z kosztami pracodawcy. Znasz tylko sumę? Wpisz ją w sekcji Dane.",
   "groep": "Grupa",
   "fte": "Liczba fte",
   "kosten": "Koszty",
   "verwijder": "Usuń grupę {naam}",
   "leeg": "Brak grup. Dodaj grupę lub wczytaj przykładowy zestaw w sekcji Dane.",
   "voeg": "+ Dodaj grupę"
  },
  "ruimtes": {
   "uitleg": "Jeden wiersz na rodzaj pomieszczenia. Masz 12 jednakowych gabinetów? To jeden wiersz z liczbą 12. Powierzchnia dotyczy jednego pomieszczenia. Dział i piętro pomagają zobaczyć, jak wszystko jest rozmieszczone.",
   "naam": "Nazwa",
   "soort": "Rodzaj",
   "soortUitleg": "Na przykład gabinet lub sala lekcyjna",
   "aantal": "Liczba",
   "m2": "Powierzchnia pomieszczenia",
   "plekken": "Miejsca w pomieszczeniu",
   "plekkenUitleg": "Krzesła, łóżka lub stanowiska pracy",
   "afdeling": "Dział",
   "verdieping": "Piętro",
   "notitie": "Notatka",
   "notitieUitleg": "Na przykład: sąsiaduje z poczekalnią",
   "verwijder": "Usuń pomieszczenie {naam}",
   "leeg": "Brak pomieszczeń. Dodaj je lub wczytaj w sekcji Dane przykładowy zestaw dla swojego rodzaju firmy.",
   "voeg": "+ Dodaj pomieszczenie",
   "nieuwNaam": "Nowe pomieszczenie",
   "nieuweGroep": "Nowa grupa"
  },
  "bezetting": {
   "uitleg": "Jaki procent pomieszczeń (tego rodzaju) jest średnio zajęty w każdej porze dnia? Wystarczy szacunek. Pór dnia, w których masz zamknięte, nie wypełniasz; jeśli to się nie zgadza, otwórz je w sekcji Dane.",
   "eerst": "Najpierw dodaj pomieszczenia w sekcji Pomieszczenia.",
   "ruimte": "Pomieszczenie",
   "vul": "Wypełnij wszystkie otwarte pory dnia wartością (%)",
   "vulKnop": "Wypełnij",
   "kopieer": "Kopiuj do wszystkich pomieszczeń",
   "geenOpen": "Żadna pora dnia nie jest otwarta. Zaznacz w sekcji Dane, kiedy masz otwarte.",
   "caption": "Obłożenie – {naam}, według dnia i pory dnia, w procentach",
   "cel": "{naam}, {dag} {deel}, procent zajętych{gesloten}",
   "gesloten": "(zamknięte)"
  }
 },
 "rondleiding": {
  "stap": "Krok {n} z {m}",
  "volgende": "Dalej",
  "vorige": "Wstecz",
  "overslaan": "Pomiń",
  "klaar": "Gotowe",
  "opnieuw": [
   "Przewodnik po aplikacji",
   "Gdzie co znaleźć i jak to działa, w kilku krokach."
  ],
  "stappen": {
   "welkom": [
    "Witamy w ZekerFlex",
    "W kilku krokach pokażemy, gdzie jako firma znajdziesz wszystko: dodawanie zleceń, wybór ludzi, zatwierdzanie godzin i płatności. Zawsze można pominąć."
   ],
   "klus": [
    "Dodanie zlecenia",
    "Wybierz Dodaj zlecenie, wpisz, co trzeba zrobić, kiedy i gdzie oraz jaką stawkę oferujesz. Potem zobaczą je pasujący pracownicy. Wszystkie zlecenia znajdziesz w sekcji Zlecenia."
   ],
   "inplannen": [
    "Zaplanuj kogoś",
    "Otwórz zlecenie w sekcji Zlecenia: widzisz tam, kto się zgłosił. Wybierz pracownika, którego chcesz zaplanować. Najpierw możesz napisać na Czacie. Jeśli kogoś wybierzesz, a Twoja firma nie została jeszcze sprawdzona, poprosimy najpierw o kilka danych firmy; Twój wybór zostaje zapisany."
   ],
   "uren": [
    "Zatwierdzanie godzin",
    "Po zleceniu pracownik przesyła swoje godziny. W sekcji Zatwierdzanie godzin zatwierdzasz je lub poprawiasz. Fakturowane są tylko zatwierdzone godziny; możesz tam włączyć automatyczne zatwierdzanie."
   ],
   "facturen": [
    "Faktury i płatności",
    "Wszystkie Twoje faktury są w sekcji Faktury. Możesz płacić online lub przelewem bankowym; jak to zrobić, jest napisane na fakturze i na stronie płatności."
   ],
   "chat": [
    "Czat z pracownikami",
    "Przez Czat wysyłasz wiadomości, zdjęcia i dokumenty, udostępniasz lokalizację, planujesz wiadomość na później albo tworzysz spotkanie, na które można się zapisać."
   ],
   "hulp": [
    "Pomoc i poradniki",
    "Pod znakiem zapytania znajdziesz częste pytania, nowości, poradniki i czat z naszym zespołem. Centrum pomocy jest też w menu. Stamtąd zawsze możesz uruchomić przewodnik od nowa."
   ]
  }
 },
 "kaart": {
  "title": "Twoje pierwsze zlecenie",
  "sub": "Pozostałe kroki: {nog} z {totaal}, około {min} min.",
  "stepOf": "Krok {n} z {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "damy Ci znać",
  "optional": "wskazówka",
  "start": "Dalej"
 },
 "stappen": {
  "org": {
   "title": "Powiedz, jaką jesteś firmą",
   "why": "Dzięki temu przy nowym zleceniu pokażemy Ci pasujących kandydatów."
  },
  "adres": {
   "title": "Potwierdź adres miejsca pracy",
   "why": "Freelancerzy widzą, gdzie będą pracować, a my obliczamy ich czas dojazdu pod Twój adres."
  },
  "profiel": {
   "title": "Sprawdź profil swojej firmy",
   "why": "Nazwa firmy, dane kontaktowe i logo: dzięki temu freelancerzy od razu widzą, kim jesteś."
  },
  "email": {
   "title": "Potwierdź swój adres e-mail",
   "why": "Dzięki temu wiemy, że to Twój adres. Bez potwierdzenia nie wysyłamy powiadomień o zgłoszeniach i godzinach."
  },
  "klus": {
   "title": "Dodaj swoje pierwsze zlecenie",
   "why": "Dodanie zlecenia zajmuje kilka minut. Od razu jest aktywne, a freelancerzy w Twoim regionie mogą się na nie zgłaszać."
  },
  "reacties": {
   "title": "Zobacz zgłoszenia na swoje zlecenie",
   "why": "Gdy freelancer się zgłosi, dostaniesz powiadomienie. Widzisz, kto to jest, jak często stawiał się w pracy i jakiej stawki oczekuje."
  },
  "kiezen": {
   "title": "Wybierz freelancera",
   "why": "Wybierz, kogo chcesz zaplanować. Poprosimy wtedy o jeszcze kilka danych firmy, a Twój wybór zostanie zapisany."
  },
  "afronden": {
   "title": "Dokończ swój start",
   "why": "Gdy kogoś zaplanujesz, Twój start będzie gotowy."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planowanie",
   "uren": "Godziny",
   "werkers": "Moi pracownicy",
   "regels": "Zasady i umowy",
   "cijfers": "Liczby",
   "chat": "Czat"
  },
  "tab": {
   "kalender": "Kalendarz",
   "week": "Grafik tygodniowy",
   "planner": "Planer grafiku",
   "agenda": "Terminarz",
   "uren": "Zatwierdź",
   "inchecken": "Check-in kodem QR",
   "favorieten": "Ulubieni",
   "bewaard": "Zapisane",
   "geblokkeerd": "Zablokowani",
   "compliance": "Zgodność z przepisami",
   "rapportages": "Raporty",
   "inkaart": "Przegląd firmy",
   "berichten": "Wiadomości",
   "assistent": "Asystent"
  }
 },
 "melding": {
  "tegenbodTitel": "Nowa kontroferta",
  "tegenbodBody": "{naam} proponuje € {tarief}/godz. za: {dienst}.",
  "reactieTitel": "Nowe zgłoszenie",
  "reactieBody": "{naam} chce wykonać: {dienst}. Wybierz przed rozpoczęciem zlecenia.",
  "urenEen": "Karty godzin do zatwierdzenia: {n}",
  "urenMeer": "Karty godzin do zatwierdzenia: {n}",
  "urenBody": "Zatwierdź je, żeby ruszyła wypłata dla Twoich pracowników.",
  "nietVolTitel": "Zmiana jeszcze nieobsadzona",
  "nietVolBody": "{dienst}: wolne miejsca: {vrij}, start za {uren} godz."
 },
 "aanbreng": {
  "tipVan": "Rejestrujesz się z polecenia: {naam}, pracownik w ZekerFlex.",
  "tipVanWerker": "Rejestrujesz się z polecenia pracownika ZekerFlex."
 }
};
