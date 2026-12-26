// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 36578bd9321fb628defedb2d01038e3785edee5d7839462d6d53ec94b9ffa515
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "hr",
  "gemaakt": "2026-12-26T00:22:18.492Z",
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
  "knop": "Pomoć",
  "titel": "Centar za pomoć",
  "onder": "Sve za dobar rad sa ZekerFlexom",
  "zoek": "Što tražiš?",
  "sluit": "Zatvori",
  "terug": "Natrag",
  "tabs": {
   "home": "Početna",
   "hulp": "Pomoć",
   "nieuws": "Novosti"
  },
  "home": {
   "vragen": [
    "Česta pitanja",
    "Brzi odgovori na ono što tvrtke najčešće pitaju"
   ],
   "handleidingen": [
    "Upute",
    "Objašnjeno korak po korak u našoj bazi znanja"
   ],
   "chat": [
    "Piši nam u chatu",
    "Izravan kontakt s našim timom"
   ],
   "mail": [
    "Pošalji nam e-poštu",
    "Nešto ne ide? Pomoći ćemo ti."
   ],
   "feedback": [
    "Daj nam povratne informacije",
    "Što može bolje? Čitamo sve."
   ],
   "community": [
    "ZekerFlex zajednica",
    "Novosti, pitanja i ideje u našoj grupi"
   ],
   "status": {
    "titel": "Status",
    "ok": "Sve radi kako treba",
    "traag": "Dio platforme radi sporije nego inače",
    "storing": "Postoji smetnja; radimo na tome",
    "onbekend": "Provjeri radi li sve"
   }
  },
  "hulp": {
   "titel": "Česta pitanja",
   "leeg": "Nema odgovora za “{q}”.",
   "vraagHet": "Postavi pitanje u chatu",
   "alles": "Sva česta pitanja na web-stranici"
  },
  "feedback": {
   "titel": "Daj nam povratne informacije",
   "uitleg": "Što misliš o ZekerFlexu za tvrtke? Što nedostaje ili što nije praktično? Tvoja poruka stiže našem timu.",
   "veld": "Tvoje povratne informacije",
   "plaatshouder": "Npr. volio bih imati pregled…",
   "stuur": "Pošalji",
   "bezig": "Slanje…",
   "klaar": "Hvala! Naš tim čita tvoju poruku.",
   "fout": "Slanje nije uspjelo. Pokušaj ponovno za koji trenutak.",
   "teKort": "Napiši malo više kako bismo te bolje razumjeli."
  },
  "nieuws": {
   "titel": "Novo u aplikaciji",
   "nieuw": "Novo"
  },
  "rondleiding": [
   "Obilazak aplikacije",
   "Gdje je što i kako radi, u nekoliko koraka."
  ],
  "kennis": {
   "titel": "Iz naše baze znanja",
   "alles": "Centar za pomoć za poslodavce na web-stranici"
  },
  "vragen": [
   {
    "v": "Kako objaviti posao?",
    "a": "Na stranici Tvoj početak odaberi gumb Objavi posao. Upiši što treba napraviti, kada i gdje te koju satnicu nudiš. Zatim ga radnici koji odgovaraju poslu vide i mogu se javiti.",
    "link": {
     "label": "Objavi posao"
    }
   },
   {
    "v": "Zašto ZekerFlex traži podatke o mojoj tvrtki?",
    "a": "Posao možeš objaviti i javljanja pregledati odmah, bez provjere; na stranici Tvoj početak vidiš dokle si stigao. Kad odabereš freelancera, tražimo još nekoliko podataka: KVK broj (izvan Nizozemske PDV ili registracijski broj), naziv tvrtke, kontakt osobu i tko potpisuje ugovor. Tako radnici znaju da si prava tvrtka. Tvoj izbor ostaje spremljen i dobit ćeš obavijest čim budeš mogao raspoređivati.",
    "link": {
     "label": "Na Tvoj početak"
    }
   },
   {
    "v": "Kako odabrati koga ću rasporediti?",
    "a": "Otvori posao u odjeljku Poslovi. Ondje vidiš tko se javio. Odaberi radnika kojeg želiš rasporediti. Radniku najprije možeš poslati poruku u Chatu.",
    "link": {
     "label": "Na Poslove"
    }
   },
   {
    "v": "Mogu li ponovno zatražiti radnike kojima sam zadovoljan?",
    "a": "Spremi ih u Favorite. Radnici koji te prate usto odmah dobivaju obavijest čim objaviš novi posao.",
    "link": {
     "label": "Na Favorite"
    }
   },
   {
    "v": "Kako odobriti sate?",
    "a": "Nakon posla radnik podnosi svoje sate. U odjeljku Odobravanje sati vidiš što čeka. Fakturiraju se samo odobreni sati. Ne želiš svaki put sam klikati? Ondje uključi automatsko odobravanje.",
    "link": {
     "label": "Na Odobravanje sati"
    }
   },
   {
    "v": "Gdje su moje fakture i kako ih platiti?",
    "a": "Sve tvoje fakture nalaze se u odjeljku Fakture. Na fakturi i stranici za plaćanje piše kako platiti, pa i bankovnom doznakom. Ako uplatiš doznakom, ZekerFlex označava fakturu plaćenom čim iznos bude proknjižen.",
    "link": {
     "label": "Na Fakture"
    }
   },
   {
    "v": "Kako brzo dobiti pregled troškova osoblja i prostorija?",
    "a": "Otvori Pregled tvrtke. Odaberi vrstu tvrtke, učitaj primjer i upiši svoje brojke: osoblje s fte i troškovima, prostorije (na primjer broj ordinacija) i koliko su popunjene po dijelu dana. Zatim vidiš udio troškova osoblja, koliko ti prostorija stvarno treba u najprometnijem trenutku, kada je gužva, a kada mirno i što to znači za tvoj prostor i raspored ljudi.",
    "link": {
     "label": "Na Pregled tvrtke"
    }
   },
   {
    "v": "Kako stupiti u kontakt s radnikom?",
    "a": "Putem Chata. Osim teksta šalješ fotografije i dokumente, dijeliš lokaciju (i uživo), zakazuješ poruku za kasnije i stvaraš termin na koji se ljudi mogu prijaviti.",
    "link": {
     "label": "Na Chat"
    }
   },
   {
    "v": "Može li se i kolega prijaviti?",
    "a": "Da. Pozovi kolege na stranici Tim. Prijavljuju se svojim vlastitim računom.",
    "link": {
     "label": "Na Tim"
    }
   },
   {
    "v": "Kako blokirati radnika?",
    "a": "U odjeljku Blokirani upravljaš radnicima koje više ne želiš na svojim poslovima. Blokirani radnik ne može ni započeti novi razgovor s tobom.",
    "link": {
     "label": "Na Blokirane"
    }
   },
   {
    "v": "Gdje su ogledni ugovori?",
    "a": "U odjeljku Ogledni ugovori nalaze se ugovori koje možeš koristiti, a u odjeljku Usklađenost vidiš što moraš urediti za radnike u svojoj situaciji.",
    "link": {
     "label": "Na Ogledne ugovore"
    }
   },
   {
    "v": "Kako dobivati obavijesti?",
    "a": "Zvono na vrhu pokazuje što je novo, na primjer javljanje na posao ili sate koji čekaju. Uključi obavijesti na mobitelu u Postavkama pa ćeš ih dobivati i kad je ZekerFlex zatvoren.",
    "link": {
     "label": "Na Postavke"
    }
   },
   {
    "v": "Nešto nije u redu s radnikom ili poslom. Tko mi može pomoći?",
    "a": "Pošalji nam poruku putem Piši nam u chatu; pomoći ćemo ti što prije. Radi li se o samom poslu, na primjer o vremenu ili adresi? Tada pošalji poruku radniku u Chatu.",
    "link": {
     "label": "Piši nam u chatu"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15. studenoga 2026.",
    "titel": "Novo: Pregled tvrtke",
    "tekst": "Unesi osoblje, troškove i prostorije u nekoliko minuta. Vidiš udio troškova osoblja, koliko ti prostorija stvarno treba u najprometnijem trenutku, kada su zauzete i što možeš poboljšati.",
    "link": {
     "label": "Na Pregled tvrtke"
    }
   },
   {
    "datum": "15. studenoga 2026.",
    "titel": "Više mogućnosti u chatu",
    "tekst": "Šalji naljepnice, dijeli lokaciju uživo (15 minuta, 1 sat ili 8 sati), zakaži poruku za kasnije, postavi status od 24 sata, podijeli kontakt kao karticu i stvori termin na koji se ljudi mogu prijaviti. Sve je to u Chatu.",
    "link": {
     "label": "Na Chat"
    }
   },
   {
    "datum": "14. studenoga 2026.",
    "titel": "Plaćanje bankovnom doznakom",
    "tekst": "Na fakturi i stranici za plaćanje sada piše i kako platiti bankovnom doznakom. Kad iznos bude proknjižen, ZekerFlex označava fakturu plaćenom.",
    "link": {
     "label": "Na Fakture"
    }
   },
   {
    "datum": "14. studenoga 2026.",
    "titel": "Tvoj posao ostaje spremljen pri registraciji",
    "tekst": "Ako počneš unositi posao prije nego što imaš račun, čeka te nakon registracije. Ne moraš ga ponovno upisivati."
   },
   {
    "datum": "10. studenoga 2026.",
    "titel": "Naziv tvoje tvrtke stoji uz svaki posao",
    "tekst": "Radnici uz svaki posao i u obavijestima vide za koju tvrtku rade, čak i kad je posao na zasebnoj adresi."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "ponedjeljak",
   "utorak",
   "srijeda",
   "četvrtak",
   "petak",
   "subota",
   "nedjelja"
  ],
  "dagdelen": [
   {
    "naam": "jutro",
    "tijd": "od 6 do 12 h"
   },
   {
    "naam": "poslijepodne",
    "tijd": "od 12 do 18 h"
   },
   {
    "naam": "večer",
    "tijd": "od 18 do 24 h"
   }
  ],
  "overig": "Ostalo",
  "pagina": {
   "titel": "Pregled tvrtke",
   "eyebrow": "Uvid",
   "subtitel": "Unesi osoblje, troškove i prostorije u nekoliko minuta. Vidiš koliko te osoblje košta, koliko ti prostorija stvarno treba, kada je gužva i što možeš poboljšati."
  },
  "tabs": {
   "label": "Dijelovi Pregleda tvrtke",
   "resultaat": "Rezultat",
   "gegevens": "Podaci",
   "personeel": "Osoblje",
   "ruimtes": "Prostorije",
   "bezetting": "Zauzetost"
  },
  "voortgang": {
   "titel": "Koliko je tvoja slika potpuna?",
   "aria": "Potpunost unesenih podataka",
   "hint": "Procjena je dovoljna. Što više upišeš, to preciznije možemo nešto reći."
  },
  "balk": {
   "bewaar": "Spremi",
   "bezig": "Spremanje…",
   "gewijzigd": "Imaš izmjene koje još nisu spremljene.",
   "klaar": "Sve je spremljeno.",
   "bewaard": "Spremljeno.",
   "fout": "Spremanje nije uspjelo. Pokušaj ponovno za koji trenutak.",
   "alleenLezen": "Ove podatke možeš pregledavati. Mijenja ih administrator ili lokalni voditelj."
  },
  "start": {
   "titel": "Počni s vrstom tvrtke",
   "tekst": "U odjeljku Podaci odaberi kakvu tvrtku imaš i učitaj primjer: pripadajuće prostorije i skupine osoblja tada su već upisane. Ti upisuješ brojeve i iznose; mi računamo što iz toga slijedi.",
   "knop": "Na Podatke"
  },
  "kpi": {
   "personeelPct": "Troškovi osoblja, % prihoda",
   "kostenPerFte": "Trošak po fte",
   "ruimtes": "Prostorije",
   "gemBezetting": "Prosječna zauzetost",
   "omzetPerFte": "Prihod po fte",
   "huurPct": "Najam, % prihoda",
   "omzetPerM2": "Prihod po m²",
   "m2PerFte": "m² po fte",
   "perJaar": "{bedrag} godišnje",
   "doel": "cilj {pct}%",
   "fte": "{n} fte",
   "m2Samen": "ukupno {n} m²",
   "vulPersoneelOmzet": "Upiši osoblje i prihod",
   "vulFte": "U odjeljku Osoblje upiši fte",
   "vulOppervlakte": "Za m² upiši površinu",
   "vulDrukte": "U odjeljku Zauzetost upiši popunjenost",
   "overOpen": "za otvorene dijelove dana, unesene vrste prostorija: {n}",
   "kerncijfers": "Ključne brojke",
   "meer": "Više brojki"
  },
  "signalen": {
   "kop": "Što se ističe",
   "leeg": "Još ništa posebno. Upiši više pa ćemo pogledati.",
   "aandacht": "Pozor",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Dodaj svoje prostorije",
     "waarom": "Bez prostorija ne možemo ništa reći o zauzetosti ni rasporedu. U odjeljku Prostorije odaberi primjer za svoju vrstu tvrtke ili ih dodaj sam."
    },
    "geen-bezetting": {
     "titel": "Upiši kada su tvoje prostorije zauzete",
     "waarom": "Imaš prostorije, ali još nisi upisao koliko su popunjene. U odjeljku Zauzetost za svaku prostoriju upiši postotak po dijelu dana (procjena je dovoljna) pa ćeš vidjeti gdje ima slobodnog kapaciteta."
    },
    "personeel-boven-doel": {
     "titel": "Troškovi osoblja su {teveel} postotnih bodova iznad tvog cilja",
     "waarom": "Troškovi osoblja iznose {pct}% tvog prihoda, a cilj ti je {doel}%. Pogledaj trenutke u kojima ima više ljudi nego što treba (vidi raspored ispod) i fleksibilne radnike angažiraj samo u prometnim trenucima.",
     "waaromAnders": "Troškovi osoblja iznose {pct}% tvog prihoda, a cilj ti je {doel}%. To je otprilike {bedrag} godišnje. Pogledaj trenutke u kojima ima više ljudi nego što treba (vidi raspored ispod) i fleksibilne radnike angažiraj samo u prometnim trenucima.",
     "actie": "Objavi posao za prometan trenutak"
    },
    "personeel-binnen-doel": {
     "titel": "Troškovi osoblja unutar tvog cilja",
     "waarom": "{pct}% tvog prihoda, cilj ti je {doel}%."
    },
    "personeel-doel": {
     "titel": "Troškovi osoblja iznose {pct}% tvog prihoda",
     "waarom": "U odjeljku Podaci postavi cilj za ovaj postotak pa ćemo pokazati jesi li iznad ili ispod njega. Ne uspoređujemo s drugim tvrtkama: ishod previše ovisi o vrsti tvog posla."
    },
    "personeel-omzet": {
     "titel": "Upiši prihod za udio troškova osoblja",
     "waarom": "Imamo osoblje, ali još nemamo godišnji prihod (ili proračun). Bez toga ne možemo izračunati postotak."
    },
    "rustig": {
     "titel": "{naam}: prosječna zauzetost {gemiddeld}%",
     "waarom": "To je ispod granice od {grens}% koju koristimo dok ne postaviš cilj. Prostor možeš dijeliti s drugim odjelom, planirati u njemu druge aktivnosti ili mu dati drugu namjenu.",
     "waaromAnders": "To je ispod tvog cilja od {grens}%. Prostor možeš dijeliti s drugim odjelom, planirati u njemu druge aktivnosti ili mu dati drugu namjenu.",
     "erbij": "Te su prostorije zajedno prazne otprilike {uren} h tjedno unutar tvog radnog vremena."
    },
    "minder-nodig": {
     "titel": "{naam}: u najprometnijem trenutku trebaš {nodig} od {aantal}",
     "waarom": "Najprometniji trenutak: {plek} ({pct}% zauzeto). Tada je praznih: {leeg}. To ne znači da ih se moraš riješiti: provjeri možeš li rasporediti vršna opterećenja i koristiti prostor drukčije."
    },
    "vol": {
     "titel": "{naam}: {plek} – {pct}%",
     "waarom": "U tom trenutku gotovo nema mjesta za kašnjenja ili dodatni termin. Provjeri možeš li dio rasporediti na mirnije dijelove dana."
    },
    "spreiding": {
     "titel": "Gužva je neravnomjerno raspoređena po tjednu",
     "waarom": "Najprometniji dio dana: {piekPlek} ({piekPct}%), najmirniji: {dalPlek} ({dalPct}%): razlika od {verschil} postotnih bodova. Tko na vrhuncu treba više ljudi, a u zatišju manje, može na vrhuncu angažirati fleksibilne radnike umjesto stalnog osoblja.",
     "actie": "Objavi posao za vrhunac"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² prostora po fte",
     "waarom": "Imaš {m2} m² prostorija i {fte} fte. Usporedi taj broj s ranijom godinom ili s drugom svojom lokacijom; općenitu normu ne dajemo."
    }
   }
  },
  "rooster": {
   "kop": "Kada je gužva",
   "uitleg": "Prosječna zauzetost svih tvojih prostorija po dijelu dana. Tamnije znači veća gužva; crtica znači zatvoreno ili nije uneseno.",
   "piekDal": "Najprometniji trenutak: {piek} ({piekPct}%), najmirniji: {dal} ({dalPct}%).",
   "gesloten": "zatvoreno ili nije uneseno",
   "bezet": "zauzeto {pct}%",
   "caption": "Prosječna zauzetost po danu i dijelu dana"
  },
  "perRuimte": {
   "kop": "Po prostoriji",
   "caption": "Zauzetost i kapacitet po prostoriji",
   "ruimte": "Prostorija",
   "aantal": "Količina",
   "gemBezet": "Pros. zauzeto",
   "nodig": "Potrebno na vrhuncu",
   "leeg": "Prazno na vrhuncu",
   "uren": "Prazni sati tjedno",
   "noot": "Sve gore navedeno temelji se na onome što si sam upisao; ne uspoređujemo s drugim tvrtkama."
  },
  "gegevens": {
   "bedrijfKop": "Kakva je to tvrtka?",
   "soort": "Vrsta tvrtke",
   "soortUitleg": "Time unaprijed upisujemo nazive prostorija i skupine osoblja. Brojeve i iznose upisuješ ti.",
   "jaar": "Na koju se godinu odnose brojke?",
   "voorbeeld": "Učitaj primjer za: {soort}",
   "vervangVraag": "Time se tvoje sadašnje prostorije i skupine osoblja zamjenjuju nazivima iz primjera. Upisani brojevi i zauzetost bit će izgubljeni. Nastaviti?",
   "ja": "Da, zamijeni",
   "nee": "Ne, ostavi kako jest",
   "geldKop": "Novac",
   "geldUitleg": "Godišnje, u cijelim eurima. Procjena je dovoljna.",
   "omzet": "Prihod ili proračun",
   "personeelskosten": "Ukupni troškovi osoblja",
   "personeelskostenUitleg": "Samo ako ih ne upisuješ po skupinama u odjeljku Osoblje. Uključi i davanja poslodavca.",
   "huur": "Najam prostorija",
   "perJaarEenheid": "€ godišnje",
   "doelenKop": "Tvoji ciljevi",
   "doelenUitleg": "Kamo želiš stići? Uspoređujemo s tvojim ciljem, ne s drugim tvrtkama. Možeš ostaviti prazno.",
   "doelPersoneel": "Cilj za troškove osoblja",
   "doelPersoneelEenheid": "% prihoda",
   "doelBezetting": "Cilj zauzetosti prostorija",
   "doelBezettingEenheid": "% zauzeto",
   "doelBezettingUitleg": "Prostorije s nižim prosjekom dobivaju upozorenje. Bez cilja koristimo 40%.",
   "openKop": "Kada je otvoreno?",
   "openUitleg": "Označi dijelove dana u kojima se prostorije koriste. Samo se oni računaju u zauzetost.",
   "openCaption": "Otvoreni dijelovi dana po danu",
   "openLabel": "{dag} {deel} – otvoreno"
  },
  "personeel": {
   "uitleg": "Skupine osoblja s njihovim fte (ekvivalent punog radnog vremena) i godišnjim troškom, uključujući davanja poslodavca. Znaš samo ukupni iznos? Upiši ga u odjeljku Podaci.",
   "groep": "Skupina",
   "fte": "Broj fte",
   "kosten": "Troškovi",
   "verwijder": "Ukloni skupinu {naam}",
   "leeg": "Još nema skupina. Dodaj jednu ili u odjeljku Podaci učitaj primjer.",
   "voeg": "+ Dodaj skupinu"
  },
  "ruimtes": {
   "uitleg": "Jedan redak po vrsti prostorije. Imaš 12 jednakih ordinacija? Tada jedan redak s količinom 12. Površina je ona jedne prostorije. Odjel i kat pomažu vidjeti kako je sve raspoređeno.",
   "naam": "Naziv",
   "soort": "Vrsta",
   "soortUitleg": "Na primjer ordinacija ili učionica",
   "aantal": "Količina",
   "m2": "Površina po prostoriji",
   "plekken": "Mjesta po prostoriji",
   "plekkenUitleg": "Stolice, kreveti ili radna mjesta",
   "afdeling": "Odjel",
   "verdieping": "Kat",
   "notitie": "Bilješka",
   "notitieUitleg": "Na primjer: graniči s čekaonicom",
   "verwijder": "Ukloni prostoriju {naam}",
   "leeg": "Još nema prostorija. Dodaj jednu ili u odjeljku Podaci učitaj primjer za svoju vrstu tvrtke.",
   "voeg": "+ Dodaj prostoriju",
   "nieuwNaam": "Nova prostorija",
   "nieuweGroep": "Nova skupina"
  },
  "bezetting": {
   "uitleg": "Koji je postotak prostorija (ove vrste) prosječno zauzet u svakom dijelu dana? Procjena je dovoljna. Dijelove dana u kojima nije otvoreno ne popunjavaš; ako to nije točno, otvori ih u odjeljku Podaci.",
   "eerst": "Najprije dodaj prostorije u odjeljku Prostorije.",
   "ruimte": "Prostorija",
   "vul": "Popuni sve otvorene dijelove dana s (%)",
   "vulKnop": "Popuni",
   "kopieer": "Kopiraj u sve prostorije",
   "geenOpen": "Nijedan dio dana nije označen kao otvoren. U odjeljku Podaci označi kada je otvoreno.",
   "caption": "Zauzetost – {naam}, po danu i dijelu dana, u postocima",
   "cel": "{naam}, {dag} {deel}, postotak zauzetosti{gesloten}",
   "gesloten": "(zatvoreno)"
  }
 },
 "rondleiding": {
  "stap": "Korak {n} od {m}",
  "volgende": "Dalje",
  "vorige": "Natrag",
  "overslaan": "Preskoči",
  "klaar": "Gotovo",
  "opnieuw": [
   "Obilazak aplikacije",
   "Gdje je što i kako radi, u nekoliko koraka."
  ],
  "stappen": {
   "welkom": [
    "Dobro došli u ZekerFlex",
    "U nekoliko koraka pokazujemo gdje kao tvrtka nalaziš sve: objavu poslova, odabir ljudi, odobravanje sati i plaćanje. Uvijek možeš preskočiti."
   ],
   "klus": [
    "Objava posla",
    "Odaberi Objavi posao, upiši što treba napraviti, kada i gdje te koju satnicu nudiš. Zatim ga vide odgovarajući radnici. Svi tvoji poslovi su u odjeljku Poslovi."
   ],
   "inplannen": [
    "Rasporedi nekoga",
    "Otvori posao u odjeljku Poslovi: ondje vidiš tko se javio. Odaberi radnika kojeg želiš rasporediti. Najprije možeš poslati poruku u Chatu. Ako odabereš nekoga, a tvoja tvrtka još nije provjerena, najprije tražimo nekoliko podataka o tvrtki; tvoj izbor ostaje spremljen."
   ],
   "uren": [
    "Odobravanje sati",
    "Nakon posla radnik podnosi svoje sate. U odjeljku Odobravanje sati odobravaš ih ili ispravljaš. Fakturiraju se samo odobreni sati; ondje možeš uključiti automatsko odobravanje."
   ],
   "facturen": [
    "Fakture i plaćanje",
    "Sve tvoje fakture su u odjeljku Fakture. Plaćati možeš putem interneta ili bankovnom doznakom; kako, piše na fakturi i stranici za plaćanje."
   ],
   "chat": [
    "Chat s radnicima",
    "Putem Chata šalješ poruke, fotografije i dokumente, dijeliš lokaciju, zakazuješ poruku za kasnije ili stvaraš termin na koji se ljudi mogu prijaviti."
   ],
   "hulp": [
    "Pomoć i upute",
    "Kod upitnika nalaziš česta pitanja, novosti, upute i chat s našim timom. Centar za pomoć nalazi se i u izborniku. Ondje uvijek možeš ponovno pokrenuti obilazak."
   ]
  }
 },
 "kaart": {
  "title": "Tvoj prvi posao",
  "sub": "Preostalo koraka: {nog} od {totaal}, oko {min} min.",
  "stepOf": "Korak {n} od {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "javit ćemo ti",
  "optional": "savjet",
  "start": "Dalje"
 },
 "stappen": {
  "org": {
   "title": "Reci nam kakva si tvrtka",
   "why": "Tako ti kod novog posla prikazujemo odgovarajuće kandidate."
  },
  "adres": {
   "title": "Potvrdi adresu svoje lokacije rada",
   "why": "Freelanceri vide gdje dolaze raditi, a mi računamo njihovo vrijeme putovanja do tvoje adrese."
  },
  "profiel": {
   "title": "Pogledaj profil svoje tvrtke",
   "why": "Naziv tvrtke, kontaktni podaci i logo: tako freelanceri odmah vide tko si."
  },
  "email": {
   "title": "Potvrdi svoju e-adresu",
   "why": "Tako znamo da je to tvoja adresa. Bez potvrde ne šaljemo obavijesti o javljanjima i satima."
  },
  "klus": {
   "title": "Objavi svoj prvi posao",
   "why": "Objava posla traje nekoliko minuta. Odmah je uživo, a freelanceri u tvojoj regiji mogu se javiti na njega."
  },
  "reacties": {
   "title": "Pogledaj javljanja na svoj posao",
   "why": "Čim se freelancer javi, dobivaš obavijest. Vidiš tko je to, koliko se puta pojavio na poslu i koliko traži."
  },
  "kiezen": {
   "title": "Odaberi freelancera",
   "why": "Odaberi koga želiš rasporediti. Zatim tražimo još nekoliko podataka o tvrtki, a tvoj izbor ostaje spremljen."
  },
  "afronden": {
   "title": "Dovrši svoj početak",
   "why": "Čim nekoga rasporediš, tvoj je početak dovršen."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planiranje",
   "uren": "Sati",
   "werkers": "Moji radnici",
   "regels": "Pravila i ugovori",
   "cijfers": "Brojke",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Kalendar",
   "week": "Tjedni raspored",
   "planner": "Planer rasporeda",
   "agenda": "Agenda",
   "uren": "Odobri",
   "inchecken": "Check-in pomoću QR koda",
   "favorieten": "Favoriti",
   "bewaard": "Spremljeno",
   "geblokkeerd": "Blokirani",
   "compliance": "Usklađenost",
   "rapportages": "Izvještaji",
   "inkaart": "Pregled tvrtke",
   "berichten": "Poruke",
   "assistent": "Asistent"
  }
 },
 "melding": {
  "tegenbodTitel": "Nova protuponuda",
  "tegenbodBody": "{naam} nudi € {tarief}/h za: {dienst}.",
  "reactieTitel": "Novo javljanje",
  "reactieBody": "{naam} želi raditi: {dienst}. Odaberi prije početka posla.",
  "urenEen": "Evidencija sati za odobrenje: {n}",
  "urenMeer": "Evidencije sati za odobrenje: {n}",
  "urenBody": "Odobri ih kako bi isplata tvojim radnicima mogla krenuti.",
  "nietVolTitel": "Smjena još nije popunjena",
  "nietVolBody": "{dienst}: slobodnih mjesta: {vrij}, počinje za {uren} h."
 },
 "aanbreng": {
  "tipVan": "Registriraš se preko preporuke: {naam}, radnik na ZekerFlexu.",
  "tipVanWerker": "Registriraš se preko preporuke radnika na ZekerFlexu."
 }
};
