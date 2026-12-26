// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 97da7133a7b12ad19442689a169222dca495d088663ca421396b0bff713cda5c
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "sk",
  "gemaakt": "2026-12-26T00:22:11.696Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 380,
  "vertaald": 338,
  "steekproef": {
    "gekozen": 20,
    "klopt": 19,
    "percentage": 95
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeelsLijst<WerkgeverKleinDict> = {
 "hulp": {
  "knop": "Pomoc",
  "titel": "Centrum pomoci",
  "onder": "Všetko na dobrú prácu so ZekerFlex",
  "zoek": "Čo hľadáš?",
  "sluit": "Zavrieť",
  "terug": "Späť",
  "tabs": {
   "home": "Domov",
   "hulp": "Pomoc",
   "nieuws": "Novinky"
  },
  "home": {
   "vragen": [
    "Časté otázky",
    "Rýchle odpovede na to, čo sa firmy pýtajú najčastejšie"
   ],
   "handleidingen": [
    "Návody",
    "Krok za krokom v našej databáze znalostí"
   ],
   "chat": [
    "Chatuj s nami",
    "Priamy kontakt s naším tímom"
   ],
   "mail": [
    "Napíš nám e-mail",
    "Niečo nejde? Pomôžeme ti."
   ],
   "feedback": [
    "Daj nám spätnú väzbu",
    "Čo sa dá zlepšiť? Čítame všetko."
   ],
   "community": [
    "Komunita ZekerFlex",
    "Novinky, otázky a nápady v našej skupine"
   ],
   "status": {
    "titel": "Stav",
    "ok": "Všetko funguje ako má",
    "traag": "Časť funguje pomalšie než zvyčajne",
    "storing": "Vyskytla sa porucha; pracujeme na nej",
    "onbekend": "Pozri, či všetko funguje"
   }
  },
  "hulp": {
   "titel": "Časté otázky",
   "leeg": "Na „{q}“ sa nenašla odpoveď.",
   "vraagHet": "Opýtaj sa v chate",
   "alles": "Všetky časté otázky na webe"
  },
  "feedback": {
   "titel": "Daj nám spätnú väzbu",
   "uitleg": "Čo si myslíš o ZekerFlex pre firmy? Čo chýba alebo čo nie je praktické? Tvoja správa sa dostane k nášmu tímu.",
   "veld": "Tvoja spätná väzba",
   "plaatshouder": "Napr. chcel by som prehľad…",
   "stuur": "Odoslať",
   "bezig": "Odosiela sa…",
   "klaar": "Ďakujeme! Náš tím si tvoju správu prečíta.",
   "fout": "Odoslanie sa nepodarilo. Skús to o chvíľu znova.",
   "teKort": "Napíš o trochu viac, lepšie ti porozumieme."
  },
  "nieuws": {
   "titel": "Novinky v aplikácii",
   "nieuw": "Nové"
  },
  "rondleiding": [
   "Prehliadka aplikácie",
   "Kde všetko nájdeš a ako to funguje, v niekoľkých krokoch."
  ],
  "kennis": {
   "titel": "Z databázy znalostí",
   "alles": "Centrum pomoci pre zamestnávateľov na webe"
  },
  "vragen": [
   {
    "v": "Ako zverejním zákazku?",
    "a": "V časti Tvoj štart klikni na tlačidlo Zverejniť zákazku. Vyplň, čo treba urobiť, kedy a kde, a akú sadzbu ponúkaš. Potom ju uvidia vhodní pracovníci a môžu reagovať.",
    "link": {
     "label": "Zverejniť zákazku"
    }
   },
   {
    "v": "Prečo ZekerFlex žiada údaje o mojej firme?",
    "a": "Zverejniť zákazku a pozrieť reakcie môžeš hneď, bez kontroly; v časti Tvoj štart vidíš, ako ďaleko si. Keď si vyberieš freelancera, opýtame sa ešte na pár údajov: číslo KVK (mimo Holandska číslo DPH alebo registračné číslo), názov firmy, kontaktnú osobu a kto podpisuje zmluvu. Pracovníci tak vedia, že si skutočná firma. Tvoj výber sa uloží a dostaneš upozornenie, hneď ako budeš môcť plánovať.",
    "link": {
     "label": "Do časti Tvoj štart"
    }
   },
   {
    "v": "Ako vyberiem, koho naplánujem?",
    "a": "Otvor zákazku v časti Zákazky. Uvidíš tam, kto zareagoval. Vyber pracovníka, ktorého chceš naplánovať. Najprv mu môžeš poslať správu v časti Chat.",
    "link": {
     "label": "Do časti Zákazky"
    }
   },
   {
    "v": "Môžem si znova vyžiadať pracovníkov, s ktorými som spokojný?",
    "a": "Ulož si ich do časti Obľúbení. Pracovníci, ktorí ťa sledujú, navyše dostanú upozornenie hneď, ako zverejníš novú zákazku.",
    "link": {
     "label": "Do časti Obľúbení"
    }
   },
   {
    "v": "Ako schválim hodiny?",
    "a": "Po skončení zákazky pracovník odošle hodiny. V časti Schvaľovanie hodín vidíš, čo čaká. Fakturujú sa iba schválené hodiny. Nechceš zakaždým klikať sám? Zapni si tam automatické schvaľovanie.",
    "link": {
     "label": "Do časti Schvaľovanie hodín"
    }
   },
   {
    "v": "Kde nájdem faktúry a ako ich zaplatím?",
    "a": "V časti Faktúry máš všetky svoje faktúry. Na faktúre a na platobnej stránke je uvedené, ako zaplatiť, aj bankovým prevodom. Ak pošleš peniaze, ZekerFlex označí faktúru ako zaplatenú, len čo suma príde na účet.",
    "link": {
     "label": "Do časti Faktúry"
    }
   },
   {
    "v": "Ako si rýchlo urobím prehľad o personálnych nákladoch a priestoroch?",
    "a": "Otvor Prehľad firmy. Vyber typ firmy, načítaj vzorovú sadu a vyplň počty: personál s úväzkami a nákladmi, priestory (napríklad počet konzultačných miestností) a ich vyťaženie podľa častí dňa. Potom uvidíš podiel personálnych nákladov, koľko priestorov naozaj potrebuješ v najrušnejšej chvíli, kedy je rušno a kedy pokoj a čo to znamená pre zariadenie a nasadenie ľudí.",
    "link": {
     "label": "Do časti Prehľad firmy"
    }
   },
   {
    "v": "Ako kontaktujem pracovníka?",
    "a": "Cez Chat. Okrem textu môžeš posielať fotky a dokumenty, zdieľať polohu (aj naživo), naplánovať správu na neskôr a vytvoriť stretnutie, na ktoré sa ľudia môžu prihlásiť.",
    "link": {
     "label": "Do časti Chat"
    }
   },
   {
    "v": "Môže sa prihlásiť aj kolega?",
    "a": "Áno. Pozvi kolegov na stránke Tím. Prihlasujú sa vlastným účtom.",
    "link": {
     "label": "Do časti Tím"
    }
   },
   {
    "v": "Ako zablokujem pracovníka?",
    "a": "V časti Zablokovaní spravuješ pracovníkov, ktorých už nechceš mať na svojich zákazkách. Zablokovaný pracovník s tebou nemôže začať ani nový rozhovor.",
    "link": {
     "label": "Do časti Zablokovaní"
    }
   },
   {
    "v": "Kde nájdem vzorové zmluvy?",
    "a": "V časti Vzorové zmluvy sú zmluvy, ktoré môžeš použiť, a v časti Súlad s predpismi vidíš, čo treba vybaviť pre pracovníkov v tvojej situácii.",
    "link": {
     "label": "Do časti Vzorové zmluvy"
    }
   },
   {
    "v": "Ako dostanem upozornenia?",
    "a": "Zvonček hore ukazuje, čo je nové, napríklad reakciu na zákazku alebo čakajúce hodiny. Zapni si upozornenia na telefóne v časti Nastavenia, budú ti chodiť aj pri zatvorenom ZekerFlex.",
    "link": {
     "label": "Do časti Nastavenia"
    }
   },
   {
    "v": "Niečo je zle s pracovníkom alebo zákazkou. Kto mi pomôže?",
    "a": "Pošli nám správu cez Chatuj s nami; pomôžeme ti čo najskôr. Ide o samotnú zákazku, napríklad časy alebo adresu? Potom pošli správu pracovníkovi v časti Chat.",
    "link": {
     "label": "Chatuj s nami"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15. novembra 2026",
    "titel": "Novinka: Prehľad firmy",
    "tekst": "Za pár minút zadaj personál, náklady a priestory. Uvidíš podiel personálnych nákladov, koľko priestorov naozaj potrebuješ v najrušnejšej chvíli, kedy sú obsadené a kde sa môžeš zlepšiť.",
    "link": {
     "label": "Do časti Prehľad firmy"
    }
   },
   {
    "datum": "15. novembra 2026",
    "titel": "Viac možností v chate",
    "tekst": "Posielaj nálepky, zdieľaj polohu naživo (15 minút, 1 hodina alebo 8 hodín), naplánuj správu na neskôr, nastav si 24-hodinový stav, pošli kontakt ako kartičku a vytvor stretnutie, na ktoré sa ľudia môžu prihlásiť. Všetko nájdeš v časti Chat.",
    "link": {
     "label": "Do časti Chat"
    }
   },
   {
    "datum": "14. novembra 2026",
    "titel": "Platba bankovým prevodom",
    "tekst": "Na faktúre a na platobnej stránke je teraz uvedené aj to, ako zaplatiť bankovým prevodom. Keď suma príde na účet, ZekerFlex označí faktúru ako zaplatenú.",
    "link": {
     "label": "Do časti Faktúry"
    }
   },
   {
    "datum": "14. novembra 2026",
    "titel": "Tvoja zákazka zostane uložená pri registrácii",
    "tekst": "Ak začneš zákazku skôr, než máš účet, po registrácii ťa bude čakať. Nemusíš ju vypĺňať znova."
   },
   {
    "datum": "10. novembra 2026",
    "titel": "Názov tvojej firmy pri každej zákazke",
    "tekst": "Pracovníci pri každej zákazke aj v upozorneniach vidia, pre ktorú firmu pracujú, aj keď je zákazka na samostatnej adrese."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "pondelok",
   "utorok",
   "streda",
   "štvrtok",
   "piatok",
   "sobota",
   "nedeľa"
  ],
  "dagdelen": [
   {
    "naam": "dopoludnie",
    "tijd": "6 až 12 h"
   },
   {
    "naam": "popoludnie",
    "tijd": "12 až 18 h"
   },
   {
    "naam": "večer",
    "tijd": "18 až 24 h"
   }
  ],
  "overig": "Ostatné",
  "pagina": {
   "titel": "Prehľad firmy",
   "eyebrow": "Prehľad",
   "subtitel": "Za pár minút zadaj personál, náklady a priestory. Uvidíš, koľko stojí personál, koľko priestorov naozaj potrebuješ, kedy je rušno a čo sa dá zlepšiť."
  },
  "tabs": {
   "label": "Časti Prehľadu firmy",
   "resultaat": "Výsledok",
   "gegevens": "Údaje",
   "personeel": "Personál",
   "ruimtes": "Priestory",
   "bezetting": "Obsadenosť"
  },
  "voortgang": {
   "titel": "Aký úplný je tvoj obraz?",
   "aria": "Úplnosť vyplnených údajov",
   "hint": "Stačí odhad. Čím viac vyplníš, tým presnejšie ti vieme poradiť."
  },
  "balk": {
   "bewaar": "Uložiť",
   "bezig": "Ukladá sa…",
   "gewijzigd": "Máš neuložené zmeny.",
   "klaar": "Všetko je uložené.",
   "bewaard": "Uložené.",
   "fout": "Uloženie sa nepodarilo. Skús to o chvíľu znova.",
   "alleenLezen": "Tieto údaje si môžeš pozerať. Upravuje ich správca alebo lokálny manažér."
  },
  "start": {
   "titel": "Začni typom firmy",
   "tekst": "V časti Údaje vyber, akú firmu máš, a načítaj vzorovú sadu: príslušné priestory a skupiny personálu už v nej budú. Ty vyplníš počty a čísla; my vypočítame, čo z toho vyplýva.",
   "knop": "Do časti Údaje"
  },
  "kpi": {
   "personeelPct": "Personálne náklady, % z tržieb",
   "kostenPerFte": "Náklady na plný úväzok",
   "ruimtes": "Priestory",
   "gemBezetting": "Priemerná obsadenosť",
   "omzetPerFte": "Tržby na plný úväzok",
   "huurPct": "Nájom, % z tržieb",
   "omzetPerM2": "Tržby na m²",
   "m2PerFte": "m² na plný úväzok",
   "perJaar": "{bedrag} ročne",
   "doel": "cieľ {pct}%",
   "fte": "{n} úväzkov",
   "m2Samen": "spolu {n} m²",
   "vulPersoneelOmzet": "Vyplň personál a tržby",
   "vulFte": "V časti Personál vyplň úväzky",
   "vulOppervlakte": "Vyplň plochu pre m²",
   "vulDrukte": "V časti Obsadenosť vyplň vyťaženie",
   "overOpen": "za otvorené časti dňa, vyplnené typy priestorov: {n}",
   "kerncijfers": "Kľúčové čísla",
   "meer": "Viac čísel"
  },
  "signalen": {
   "kop": "Čo si všimnúť",
   "leeg": "Zatiaľ nič zvláštne. Vyplň viac a pozrieme sa s tebou.",
   "aandacht": "Pozor",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Pridaj priestory",
     "waarom": "Bez priestorov nevieme nič povedať o obsadenosti ani o rozdelení. V časti Priestory vyber vzorovú sadu pre svoj typ firmy alebo ich pridaj sám."
    },
    "geen-bezetting": {
     "titel": "Vyplň, kedy sú priestory obsadené",
     "waarom": "Máš priestory, ale ešte nie je vyplnené, ako sú vyťažené. V časti Obsadenosť zadaj pre každý priestor percento podľa častí dňa (stačí odhad) a uvidíš, kde zostáva kapacita."
    },
    "personeel-boven-doel": {
     "titel": "Personálne náklady sú o {teveel} percentuálnych bodov nad cieľom",
     "waarom": "Personálne náklady tvoria {pct}% tržieb, tvoj cieľ je {doel}%. Pozri sa na chvíle, keď je ľudí viac, než treba (pozri rozpis nižšie), a flexibilných pracovníkov nasadzuj iba v rušných chvíľach.",
     "waaromAnders": "Personálne náklady tvoria {pct}% tržieb, tvoj cieľ je {doel}%. To je približne {bedrag} ročne. Pozri sa na chvíle, keď je ľudí viac, než treba (pozri rozpis nižšie), a flexibilných pracovníkov nasadzuj iba v rušných chvíľach.",
     "actie": "Zverejniť zákazku na rušnú chvíľu"
    },
    "personeel-binnen-doel": {
     "titel": "Personálne náklady sú v rámci cieľa",
     "waarom": "{pct}% tržieb, tvoj cieľ je {doel}%."
    },
    "personeel-doel": {
     "titel": "Personálne náklady tvoria {pct}% tržieb",
     "waarom": "V časti Údaje nastav cieľ pre toto percento a ukážeme ti, či si nad ním alebo pod ním. Porovnanie s inými firmami neposkytujeme: výsledok príliš závisí od druhu práce."
    },
    "personeel-omzet": {
     "titel": "Vyplň tržby na výpočet podielu personálnych nákladov",
     "waarom": "Máme personál, ale ešte nie ročné tržby (alebo rozpočet). Bez nich percento nevypočítame."
    },
    "rustig": {
     "titel": "{naam}: priemerná obsadenosť {gemiddeld}%",
     "waarom": "To je pod hranicou {grens}%, ktorú používame, kým nenastavíš cieľ. Môžeš sa o využitie podeliť s iným oddelením, naplánovať tam iné činnosti alebo dať priestoru iné určenie.",
     "waaromAnders": "To je pod tvojím cieľom {grens}%. Môžeš sa o využitie podeliť s iným oddelením, naplánovať tam iné činnosti alebo dať priestoru iné určenie.",
     "erbij": "Spolu tieto priestory stoja prázdne približne {uren} h týždenne v rámci otváracích hodín."
    },
    "minder-nodig": {
     "titel": "{naam}: v najrušnejšej chvíli potrebuješ {nodig} z {aantal}",
     "waarom": "Najrušnejšia chvíľa je {plek} (obsadenosť {pct}%). Vtedy zostáva voľných {leeg}. Neznamená to, že ich treba zrušiť: prepočítaj, či sa dajú špičky rozložiť a či sa priestor dá využiť inak."
    },
    "vol": {
     "titel": "{naam}: {plek} obsadenosť {pct}%",
     "waarom": "V tejto chvíli takmer nezostáva miesto na presah ani na ďalší termín. Skús túto chvíľu rozložiť do pokojnejších častí dňa."
    },
    "spreiding": {
     "titel": "Vyťaženie je počas týždňa rozložené nerovnomerne",
     "waarom": "Najrušnejšia časť dňa je {piekPlek} ({piekPct}%), najpokojnejšia {dalPlek} ({dalPct}%): rozdiel {verschil} percentuálnych bodov. Kto v špičke potrebuje viac ľudí a v útlme menej, môže v špičke nasadiť flexibilných pracovníkov namiesto stáleho personálu.",
     "actie": "Zverejniť zákazku na špičku"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² priestoru na plný úväzok",
     "waarom": "Máš {m2} m² priestorov a {fte} úväzkov. Porovnaj toto číslo s predchádzajúcim rokom alebo s inou vlastnou pobočkou; všeobecnú normu neuvádzame."
    }
   }
  },
  "rooster": {
   "kop": "Kedy je rušno",
   "uitleg": "Priemerná obsadenosť všetkých priestorov podľa častí dňa. Tmavšie znamená rušnejšie; pomlčka znamená zatvorené alebo nevyplnené.",
   "piekDal": "Najrušnejšia chvíľa je {piek} ({piekPct}%), najpokojnejšia {dal} ({dalPct}%).",
   "gesloten": "zatvorené alebo nevyplnené",
   "bezet": "obsadenosť {pct}%",
   "caption": "Priemerná obsadenosť podľa dní a častí dňa"
  },
  "perRuimte": {
   "kop": "Podľa priestorov",
   "caption": "Obsadenosť a kapacita podľa priestorov",
   "ruimte": "Priestor",
   "aantal": "Počet",
   "gemBezet": "Priem. obsad.",
   "nodig": "Potrebné v špičke",
   "leeg": "Voľné v špičke",
   "uren": "Voľné hodiny týždenne",
   "noot": "Všetko vyššie vychádza z toho, čo si sám vyplnil; s inými firmami neporovnávame."
  },
  "gegevens": {
   "bedrijfKop": "Aký je to typ firmy?",
   "soort": "Typ firmy",
   "soortUitleg": "Podľa toho vopred vyplníme názvy priestorov a skupín personálu. Počty a čísla vyplníš ty.",
   "jaar": "Za ktorý rok sú čísla?",
   "voorbeeld": "Načítať vzorovú sadu pre {soort}",
   "vervangVraag": "Tvoje aktuálne priestory a skupiny personálu sa nahradia názvami zo vzorovej sady. Vyplnené počty a obsadenosť sa stratia. Pokračovať?",
   "ja": "Áno, nahradiť",
   "nee": "Nie, nechať tak",
   "geldKop": "Peniaze",
   "geldUitleg": "Ročne, v celých eurách. Stačí odhad.",
   "omzet": "Tržby alebo rozpočet",
   "personeelskosten": "Celkové personálne náklady",
   "personeelskostenUitleg": "Iba ak ich nevypĺňaš po skupinách v časti Personál. Započítaj aj odvody zamestnávateľa.",
   "huur": "Nájom priestorov",
   "perJaarEenheid": "€ ročne",
   "doelenKop": "Tvoje vlastné ciele",
   "doelenUitleg": "Kam sa chceš dostať? Porovnávame s tvojím vlastným cieľom, nie s inými firmami. Môžeš nechať prázdne.",
   "doelPersoneel": "Cieľ pre personálne náklady",
   "doelPersoneelEenheid": "% z tržieb",
   "doelBezetting": "Cieľ pre obsadenosť priestorov",
   "doelBezettingEenheid": "% obsadenosť",
   "doelBezettingUitleg": "Priestory, ktoré sú v priemere nižšie, dostanú upozornenie. Bez cieľa používame 40%.",
   "openKop": "Kedy máš otvorené?",
   "openUitleg": "Zaškrtni časti dňa, v ktorých sa priestory používajú. Iba tie sa rátajú do obsadenosti.",
   "openCaption": "Otvorené časti dňa podľa dní",
   "openLabel": "{dag} {deel} otvorené"
  },
  "personeel": {
   "uitleg": "Skupiny personálu s ich úväzkami (ekvivalent plného úväzku) a ročnými nákladmi vrátane odvodov zamestnávateľa. Poznáš iba súčet? Vyplň ho v časti Údaje.",
   "groep": "Skupina",
   "fte": "Počet úväzkov",
   "kosten": "Náklady",
   "verwijder": "Odstrániť skupinu {naam}",
   "leeg": "Zatiaľ žiadne skupiny. Pridaj jednu alebo v časti Údaje načítaj vzorovú sadu.",
   "voeg": "+ Pridať skupinu"
  },
  "ruimtes": {
   "uitleg": "Jeden riadok na každý typ priestoru. Máš 12 rovnakých konzultačných miestností? Stačí jeden riadok s počtom 12. Plocha je plocha jedného priestoru. Oddelenie a poschodie pomáhajú vidieť, ako je všetko rozdelené.",
   "naam": "Názov",
   "soort": "Typ",
   "soortUitleg": "Napríklad konzultačná miestnosť alebo učebňa",
   "aantal": "Počet",
   "m2": "Plocha na priestor",
   "plekken": "Miesta na priestor",
   "plekkenUitleg": "Stoličky, lôžka alebo pracovné miesta",
   "afdeling": "Oddelenie",
   "verdieping": "Poschodie",
   "notitie": "Poznámka",
   "notitieUitleg": "Napríklad: susedí s čakárňou",
   "verwijder": "Odstrániť priestor {naam}",
   "leeg": "Zatiaľ žiadne priestory. Pridaj jeden alebo v časti Údaje načítaj vzorovú sadu pre svoj typ firmy.",
   "voeg": "+ Pridať priestor",
   "nieuwNaam": "Nový priestor",
   "nieuweGroep": "Nová skupina"
  },
  "bezetting": {
   "uitleg": "Koľko percent priestorov (tohto typu) je v priemere obsadených v každej časti dňa? Stačí odhad. Časti dňa, keď nemáš otvorené, nevypĺňaj; ak to nesedí, zapni ich ako otvorené v časti Údaje.",
   "eerst": "Najprv pridaj priestory v časti Priestory.",
   "ruimte": "Priestor",
   "vul": "Vyplniť všetky otvorené časti dňa hodnotou (%)",
   "vulKnop": "Vyplniť",
   "kopieer": "Skopírovať do všetkých priestorov",
   "geenOpen": "Žiadna časť dňa nie je nastavená ako otvorená. V časti Údaje zapni, kedy máš otvorené.",
   "caption": "Obsadenosť priestoru {naam} podľa dní a častí dňa, v percentách",
   "cel": "{naam}, {dag} {deel}, percento obsadenosti{gesloten}",
   "gesloten": "(zatvorené)"
  }
 },
 "rondleiding": {
  "stap": "Krok {n} z {m}",
  "volgende": "Ďalej",
  "vorige": "Späť",
  "overslaan": "Preskočiť",
  "klaar": "Hotovo",
  "opnieuw": [
   "Prehliadka aplikácie",
   "Kde všetko nájdeš a ako to funguje, v niekoľkých krokoch."
  ],
  "stappen": {
   "welkom": [
    "Vitaj v ZekerFlex",
    "V niekoľkých krokoch ti ukážeme, kde ako firma všetko nájdeš: zverejňovanie zákaziek, výber ľudí, schvaľovanie hodín a platby. Preskočiť môžeš kedykoľvek."
   ],
   "klus": [
    "Zverejnenie zákazky",
    "Klikni na Zverejniť zákazku, vyplň, čo treba urobiť, kedy a kde, a akú sadzbu ponúkaš. Potom ju uvidia vhodní pracovníci. Všetky zákazky nájdeš v časti Zákazky."
   ],
   "inplannen": [
    "Naplánovanie pracovníka",
    "Otvor zákazku v časti Zákazky: uvidíš, kto zareagoval. Vyber pracovníka, ktorého chceš naplánovať. Najprv mu môžeš poslať správu v časti Chat. Ak si vyberieš a tvoja firma ešte nie je overená, najprv sa opýtame na pár firemných údajov; tvoj výber sa uloží."
   ],
   "uren": [
    "Schvaľovanie hodín",
    "Po skončení pracovník odošle hodiny. V časti Schvaľovanie hodín ich schváliš alebo opravíš. Fakturujú sa iba schválené hodiny; automatické schvaľovanie si tam môžeš zapnúť."
   ],
   "facturen": [
    "Faktúry a platby",
    "V časti Faktúry máš všetky svoje faktúry. Zaplatiť môžeš online alebo bankovým prevodom; ako na to, je uvedené na faktúre a na platobnej stránke."
   ],
   "chat": [
    "Chat s pracovníkmi",
    "Cez Chat posielaš správy, fotky a dokumenty, zdieľaš polohu, plánuješ správu na neskôr alebo vytvoríš stretnutie, na ktoré sa ľudia môžu prihlásiť."
   ],
   "hulp": [
    "Pomoc a návody",
    "Pod otáznikom nájdeš časté otázky, novinky, návody a chat s naším tímom. V menu je aj Centrum pomoci. Prehliadku si tam môžeš kedykoľvek spustiť znova."
   ]
  }
 },
 "kaart": {
  "title": "Tvoja prvá zákazka",
  "sub": "Ešte {nog} z {totaal} krokov, približne {min} min.",
  "stepOf": "Krok {n} z {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "dáme ti vedieť",
  "optional": "tip",
  "start": "Pokračovať"
 },
 "stappen": {
  "org": {
   "title": "Povedz, aká je tvoja firma",
   "why": "Tak ti pri novej zákazke ukážeme vhodných kandidátov."
  },
  "adres": {
   "title": "Potvrď adresu pracoviska",
   "why": "Freelanceri vidia, kam prídu pracovať, a vypočítame ich čas cesty na tvoju adresu."
  },
  "profiel": {
   "title": "Pozri si firemný profil",
   "why": "Názov firmy, kontaktné údaje a logo: freelanceri tak hneď vidia, kto si."
  },
  "email": {
   "title": "Potvrď svoju e-mailovú adresu",
   "why": "Tak vieme, že je to tvoja adresa. Bez potvrdenia neposielame upozornenia o reakciách a hodinách."
  },
  "klus": {
   "title": "Zverejni prvú zákazku",
   "why": "Zverejnenie zákazky trvá pár minút. Hneď je online a freelanceri v tvojom regióne môžu reagovať."
  },
  "reacties": {
   "title": "Pozri reakcie na zákazku",
   "why": "Keď freelancer zareaguje, dostaneš upozornenie. Uvidíš, kto to je, ako často prišiel a akú sadzbu žiada."
  },
  "kiezen": {
   "title": "Vyber freelancera",
   "why": "Vyber, koho chceš naplánovať. Potom sa opýtame ešte na pár firemných údajov a tvoj výber sa uloží."
  },
  "afronden": {
   "title": "Dokonči svoj štart",
   "why": "Keď niekoho naplánuješ, tvoj štart je hotový."
  }
 },
 "samen": {
  "groep": {
   "planning": "Plánovanie",
   "uren": "Hodiny",
   "werkers": "Moji pracovníci",
   "regels": "Pravidlá a zmluvy",
   "cijfers": "Čísla",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Kalendár",
   "week": "Týždenný rozpis",
   "planner": "Plánovač rozpisu",
   "agenda": "Agenda",
   "uren": "Schvaľovanie",
   "inchecken": "Check-in pomocou QR kódu",
   "favorieten": "Obľúbení",
   "bewaard": "Uložené",
   "geblokkeerd": "Zablokovaní",
   "compliance": "Súlad s predpismi",
   "rapportages": "Reporty",
   "inkaart": "Prehľad firmy",
   "berichten": "Správy",
   "assistent": "Asistent"
  }
 },
 "melding": {
  "tegenbodTitel": "Nová protiponuka",
  "tegenbodBody": "{naam} ponúka € {tarief}/h za {dienst}.",
  "reactieTitel": "Nová reakcia",
  "reactieBody": "{naam} chce robiť {dienst}. Vyber pred začiatkom zákazky.",
  "urenEen": "Výkazy hodín na schválenie: {n}",
  "urenMeer": "Výkazy hodín na schválenie: {n}",
  "urenBody": "Schváľ ich, aby pracovníci mohli spustiť svoju výplatu.",
  "nietVolTitel": "Zmena ešte nie je obsadená",
  "nietVolBody": "{dienst}: voľné miesta: {vrij}, začína o {uren} h."
 },
 "aanbreng": {
  "tipVan": "Registruješ sa na tip od: {naam}, pracovníka v ZekerFlex.",
  "tipVanWerker": "Registruješ sa na tip od pracovníka v ZekerFlex."
 }
};
