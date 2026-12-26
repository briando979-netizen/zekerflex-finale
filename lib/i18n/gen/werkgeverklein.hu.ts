// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 8ecb16bc8b9066d8f8c2c385dfc9f65eb2df0c0630ad06f93073431a3e77357b
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "hu",
  "gemaakt": "2026-12-26T00:21:55.902Z",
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
  "knop": "Súgó",
  "titel": "Súgóközpont",
  "onder": "Minden, ami ahhoz kell, hogy jól dolgozz a ZekerFlexszel",
  "zoek": "Mit keresel?",
  "sluit": "Bezárás",
  "terug": "Vissza",
  "tabs": {
   "home": "Kezdőlap",
   "hulp": "Súgó",
   "nieuws": "Hírek"
  },
  "home": {
   "vragen": [
    "Gyakori kérdések",
    "Gyors válasz arra, amit a cégek a leggyakrabban kérdeznek"
   ],
   "handleidingen": [
    "Útmutatók",
    "Lépésről lépésre elmagyarázva a tudástárunkban"
   ],
   "chat": [
    "Csevegj velünk",
    "Közvetlen kapcsolat a csapatunkkal"
   ],
   "mail": [
    "Írj e-mailt",
    "Valami nem megy? Segítünk."
   ],
   "feedback": [
    "Küldj visszajelzést",
    "Min javíthatnánk? Mindent elolvasunk."
   ],
   "community": [
    "ZekerFlex közösség",
    "Hírek, kérdések és ötletek a csoportunkban"
   ],
   "status": {
    "titel": "Állapot",
    "ok": "Minden rendben működik",
    "traag": "Egy rész a szokásosnál lassabban működik",
    "storing": "Üzemzavar van; dolgozunk a megoldáson",
    "onbekend": "Nézd meg, minden működik-e"
   }
  },
  "hulp": {
   "titel": "Gyakori kérdések",
   "leeg": "Nincs válasz erre: „{q}”.",
   "vraagHet": "Kérdezz a chatben",
   "alles": "Az összes gyakori kérdés a weboldalon"
  },
  "feedback": {
   "titel": "Küldj visszajelzést",
   "uitleg": "Mit gondolsz a cégeknek szóló ZekerFlexről? Mi hiányzik, vagy mi nem kényelmes? Az üzeneted a csapatunkhoz kerül.",
   "veld": "Visszajelzésed",
   "plaatshouder": "Pl. szeretnék egy áttekintést erről…",
   "stuur": "Küldés",
   "bezig": "Küldés…",
   "klaar": "Köszönjük! A csapatunk elolvassa az üzeneted.",
   "fout": "A küldés nem sikerült. Próbáld meg mindjárt újra.",
   "teKort": "Írj egy kicsit többet, így jobban megértünk."
  },
  "nieuws": {
   "titel": "Újdonságok az alkalmazásban",
   "nieuw": "Új"
  },
  "rondleiding": [
   "Körbevezetés az alkalmazásban",
   "Néhány lépésben, mit hol találsz, és hogyan működik."
  ],
  "kennis": {
   "titel": "A tudástárból",
   "alles": "Súgóközpont munkáltatóknak a weboldalon"
  },
  "vragen": [
   {
    "v": "Hogyan hirdetek meg egy munkát?",
    "a": "A Kezdőlapon válaszd a Munka meghirdetése gombot. Írd le, mit kell elvégezni, mikor és hol, és milyen díjat kínálsz. Ezután a munkához illő dolgozók látják, és jelentkezhetnek rá.",
    "link": {
     "label": "Munka meghirdetése"
    }
   },
   {
    "v": "Miért kéri a ZekerFlex a cégem adatait?",
    "a": "Munkát meghirdetni és a jelentkezéseket megnézni azonnal lehet, ellenőrzés nélkül; a Kezdőlapon látod, hol tartasz. Amikor kiválasztasz egy szabadúszót, még néhány adatot kérünk: a KVK-számodat (Hollandián kívül az áfa- vagy nyilvántartási számot), a cég nevét, egy kapcsolattartót és azt, hogy ki írja alá a szerződést. Így a dolgozók tudják, hogy valódi cég vagy. A választásodat megőrizzük, és értesítést kapsz, amint beoszthatsz.",
    "link": {
     "label": "A Kezdőlapra"
    }
   },
   {
    "v": "Hogyan választom ki, kit osztok be?",
    "a": "Nyisd meg a munkát a Munkák alatt. Ott látod, ki jelentkezett. Válaszd ki a dolgozót, akit be szeretnél osztani. Előtte küldhetsz neki üzenetet a Chatben.",
    "link": {
     "label": "A Munkákhoz"
    }
   },
   {
    "v": "Visszahívhatom azokat a dolgozókat, akikkel elégedett vagyok?",
    "a": "Mentsd el őket a Kedvencek közé. A téged követő dolgozók ráadásul azonnal értesítést kapnak, amint új munkát hirdetsz meg.",
    "link": {
     "label": "A Kedvencekhez"
    }
   },
   {
    "v": "Hogyan hagyom jóvá az órákat?",
    "a": "A munka után a dolgozó beadja az óráit. Az Órák jóváhagyása alatt látod, mi vár rád. Csak a jóváhagyott órák kerülnek számlára. Nem akarsz minden alkalommal kattintani? Kapcsold be ott az automatikus jóváhagyást.",
    "link": {
     "label": "Az Órák jóváhagyásához"
    }
   },
   {
    "v": "Hol találom a számláimat, és hogyan fizetem ki őket?",
    "a": "A Számlák alatt megtalálod az összes számlád. A számlán és a fizetési oldalon látod, hogyan fizethetsz, banki átutalással is. Ha átutalod a pénzt, a ZekerFlex fizetettre állítja a számlát, amint az összeg megérkezett.",
    "link": {
     "label": "A Számlákhoz"
    }
   },
   {
    "v": "Hogyan kapok gyorsan áttekintést a személyi költségeimről és a helyiségeimről?",
    "a": "Nyisd meg a Cég áttekintése oldalt. Válaszd ki a céged típusát, töltsd be a mintakészletet, és add meg a számaidat: személyzet fte-vel és költségekkel, a helyiségeid (például a rendelők száma), és hogy napszakonként mennyire vannak tele. Ezután látod a személyi költség arányát, hány helyiségre van valóban szükséged a legzsúfoltabb pillanatban, mikor van nagy és kis forgalom, és mit jelent ez a berendezésre és a beosztásra.",
    "link": {
     "label": "A Cég áttekintéséhez"
    }
   },
   {
    "v": "Hogyan lépek kapcsolatba egy dolgozóval?",
    "a": "A Chaten keresztül. A szövegen kívül fotókat és dokumentumokat küldhetsz, megoszthatsz helyzetet (élőben is), időzíthetsz üzenetet későbbre, és létrehozhatsz eseményt, amelyre jelentkezni lehet.",
    "link": {
     "label": "A Chathez"
    }
   },
   {
    "v": "Egy kolléga is bejelentkezhet?",
    "a": "Igen. Hívd meg a kollégáidat a Csapat oldalon. Ők a saját fiókjukkal jelentkeznek be.",
    "link": {
     "label": "A Csapathoz"
    }
   },
   {
    "v": "Hogyan tiltok le egy dolgozót?",
    "a": "A Letiltottak alatt kezeled azokat a dolgozókat, akiket nem szeretnél többé a munkáidon látni. A letiltott dolgozó új beszélgetést sem kezdhet veled.",
    "link": {
     "label": "A Letiltottakhoz"
    }
   },
   {
    "v": "Hol találom a mintaszerződéseket?",
    "a": "A Mintaszerződések alatt megtalálod a használható szerződéseket, a Megfelelés alatt pedig azt, mit kell elintézned a helyzetedben dolgozók után.",
    "link": {
     "label": "A Mintaszerződésekhez"
    }
   },
   {
    "v": "Hogyan kapok értesítéseket?",
    "a": "A fenti csengő mutatja az újdonságokat, például egy jelentkezést egy munkára vagy a várakozó órákat. Kapcsold be a telefonos értesítéseket a Beállításokban, akkor zárt ZekerFlex mellett is megkapod őket.",
    "link": {
     "label": "A Beállításokhoz"
    }
   },
   {
    "v": "Gond van egy dolgozóval vagy egy munkával. Ki segít?",
    "a": "Írj nekünk a Csevegj velünk menüponton keresztül; a lehető leggyorsabban segítünk. Magáról a munkáról van szó, például az időpontokról vagy a címről? Akkor írj a dolgozónak a Chatben.",
    "link": {
     "label": "Csevegj velünk"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "2026. november 15.",
    "titel": "Új: Cég áttekintése",
    "tekst": "Vidd fel néhány perc alatt a személyzeted, a költségeidet és a helyiségeidet. Látod a személyi költség arányát, hogy hány helyiségre van valóban szükséged a legzsúfoltabb pillanatban, mikor foglaltak, és hol javíthatsz.",
    "link": {
     "label": "A Cég áttekintéséhez"
    }
   },
   {
    "datum": "2026. november 15.",
    "titel": "Több lehetőség a chatben",
    "tekst": "Küldj matricákat, oszd meg élőben a helyzeted (15 perc, 1 óra vagy 8 óra), időzíts üzenetet későbbre, tegyél ki 24 órás állapotot, oszd meg egy névjegyet kártyaként, és hozz létre eseményt, amelyre jelentkezni lehet. Mindet megtalálod a Chatben.",
    "link": {
     "label": "A Chathez"
    }
   },
   {
    "datum": "2026. november 14.",
    "titel": "Fizetés banki átutalással",
    "tekst": "A számlán és a fizetési oldalon most az is szerepel, hogyan fizethetsz banki átutalással. Ha az összeg megérkezett, a ZekerFlex fizetettre állítja a számlát.",
    "link": {
     "label": "A Számlákhoz"
    }
   },
   {
    "datum": "2026. november 14.",
    "titel": "A munkád megmarad a regisztrációkor",
    "tekst": "Ha még fiók nélkül kezdesz el egy munkát, a regisztráció után ott vár rád. Nem kell újra kitöltened."
   },
   {
    "datum": "2026. november 10.",
    "titel": "A cégneved minden munkánál látszik",
    "tekst": "A dolgozók minden munkánál és az értesítéseikben látják, melyik cégnek dolgoznak, akkor is, ha a munka külön címen van."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "hétfő",
   "kedd",
   "szerda",
   "csütörtök",
   "péntek",
   "szombat",
   "vasárnap"
  ],
  "dagdelen": [
   {
    "naam": "délelőtt",
    "tijd": "6–12 óra"
   },
   {
    "naam": "délután",
    "tijd": "12–18 óra"
   },
   {
    "naam": "este",
    "tijd": "18–24 óra"
   }
  ],
  "overig": "Egyéb",
  "pagina": {
   "titel": "Cég áttekintése",
   "eyebrow": "Betekintés",
   "subtitel": "Vidd fel néhány perc alatt a személyzeted, a költségeidet és a helyiségeidet. Látod, mennyibe kerül a személyzet, hány helyiségre van valóban szükséged, mikor van nagy forgalom, és min javíthatsz."
  },
  "tabs": {
   "label": "A Cég áttekintése részei",
   "resultaat": "Eredmény",
   "gegevens": "Adatok",
   "personeel": "Személyzet",
   "ruimtes": "Helyiségek",
   "bezetting": "Kihasználtság"
  },
  "voortgang": {
   "titel": "Mennyire teljes a kép?",
   "aria": "A megadott adatok teljessége",
   "hint": "Elég egy becslés. Minél többet töltesz ki, annál pontosabbat tudunk mondani."
  },
  "balk": {
   "bewaar": "Mentés",
   "bezig": "Mentés…",
   "gewijzigd": "Vannak még nem mentett módosításaid.",
   "klaar": "Minden el van mentve.",
   "bewaard": "Mentve.",
   "fout": "A mentés nem sikerült. Próbáld meg mindjárt újra.",
   "alleenLezen": "Ezeket az adatokat megtekintheted. Módosítani adminisztrátor vagy helyi vezető tudja."
  },
  "start": {
   "titel": "Kezdd a céged típusával",
   "tekst": "Az Adatok alatt válaszd ki, milyen céged van, és tölts be egy mintakészletet: a hozzá tartozó helyiségek és személyzeti csoportok már benne lesznek. A számokat te írod be; mi kiszámoljuk, mi következik belőlük.",
   "knop": "Az Adatokhoz"
  },
  "kpi": {
   "personeelPct": "Személyi költség, az árbevétel %-a",
   "kostenPerFte": "Költség / fte",
   "ruimtes": "Helyiségek",
   "gemBezetting": "Átlagos kihasználtság",
   "omzetPerFte": "Árbevétel / fte",
   "huurPct": "Bérleti díj, az árbevétel %-a",
   "omzetPerM2": "Árbevétel / m²",
   "m2PerFte": "m² / fte",
   "perJaar": "{bedrag} évente",
   "doel": "cél: {pct}%",
   "fte": "{n} fte",
   "m2Samen": "összesen {n} m²",
   "vulPersoneelOmzet": "Add meg a személyzetet és az árbevételt",
   "vulFte": "Add meg az fte-t a Személyzet alatt",
   "vulOppervlakte": "A m²-hez add meg az alapterületet",
   "vulDrukte": "Add meg a forgalmat a Kihasználtság alatt",
   "overOpen": "a nyitva tartó napszakokra, {n} helyiségtípus kitöltve",
   "kerncijfers": "Fő mutatók",
   "meer": "További mutatók"
  },
  "signalen": {
   "kop": "Ami feltűnik",
   "leeg": "Még nincs semmi különös. Tölts ki többet, és megnézzük.",
   "aandacht": "Figyelem",
   "info": "Infó",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Add hozzá a helyiségeidet",
     "waarom": "Helyiségek nélkül semmit sem tudunk mondani a kihasználtságról vagy az elrendezésről. A Helyiségek alatt válassz mintakészletet a céged típusához, vagy add hozzá őket magad."
    },
    "geen-bezetting": {
     "titel": "Add meg, mikor foglaltak a helyiségeid",
     "waarom": "Vannak helyiségeid, de még nem adtad meg, mennyire vannak tele. A Kihasználtság alatt adj meg helyiségenként és napszakonként egy százalékot (elég egy becslés), és látni fogod, hol van szabad kapacitás."
    },
    "personeel-boven-doel": {
     "titel": "A személyi költség {teveel} százalékponttal a célod felett van",
     "waarom": "A személyi költség az árbevételed {pct}%-a, a célod {doel}%. Nézd meg azokat az időszakokat, amikor a szükségesnél többen vannak (lásd a lenti beosztást), és a rugalmas munkavállalókat csak a csúcsidőben vesd be.",
     "waaromAnders": "A személyi költség az árbevételed {pct}%-a, a célod {doel}%. Ez évente körülbelül {bedrag}. Nézd meg azokat az időszakokat, amikor a szükségesnél többen vannak (lásd a lenti beosztást), és a rugalmas munkavállalókat csak a csúcsidőben vesd be.",
     "actie": "Munka meghirdetése egy forgalmas időszakra"
    },
    "personeel-binnen-doel": {
     "titel": "A személyi költség a célon belül van",
     "waarom": "Az árbevételed {pct}%-a, a célod {doel}%."
    },
    "personeel-doel": {
     "titel": "A személyi költség az árbevételed {pct}%-a",
     "waarom": "Az Adatok alatt állíts be célt erre a százalékra, és megmutatjuk, felette vagy alatta vagy-e. Más cégekkel nem hasonlítunk össze: az eredmény túlságosan függ a munka jellegétől."
    },
    "personeel-omzet": {
     "titel": "Add meg az árbevételt a személyi költség arányához",
     "waarom": "A személyzet megvan, de az éves árbevétel (vagy költségkeret) még nincs. Enélkül nem tudjuk kiszámítani az arányt."
    },
    "rustig": {
     "titel": "{naam} átlagos kihasználtsága {gemiddeld}%",
     "waarom": "Ez a {grens}%-os határ alatt van, amelyet addig használunk, amíg nem állítasz be célt. Megoszthatod a használatot egy másik részleggel, szervezhetsz oda más tevékenységet, vagy adhatsz neki más rendeltetést.",
     "waaromAnders": "Ez a {grens}%-os célod alatt van. Megoszthatod a használatot egy másik részleggel, szervezhetsz oda más tevékenységet, vagy adhatsz neki más rendeltetést.",
     "erbij": "Ezek a helyiségek összesen körülbelül heti {uren} órát állnak üresen a nyitvatartási időn belül."
    },
    "minder-nodig": {
     "titel": "{naam}: a legzsúfoltabb pillanatban a(z) {aantal} helyiségből {nodig} kell",
     "waarom": "A legzsúfoltabb időszak: {plek} ({pct}% foglalt). Ekkor {leeg} üresen áll. Ez nem jelenti, hogy meg kell szabadulni tőlük: számold ki, el tudod-e osztani a csúcsokat, és használható-e másképp a helyiség."
    },
    "vol": {
     "titel": "{naam}: {plek} – {pct}% foglalt",
     "waarom": "Ebben az időszakban alig marad hely csúszásra vagy egy plusz időpontra. Nézd meg, átoszthatod-e nyugodtabb napszakokra."
    },
    "spreiding": {
     "titel": "A forgalom egyenetlenül oszlik el a héten",
     "waarom": "A legforgalmasabb napszak: {piekPlek} ({piekPct}%), a legnyugodtabb: {dalPlek} ({dalPct}%): {verschil} százalékpont különbség. Ha a csúcsban több, a holtidőben kevesebb ember kell, állandó személyzet helyett rugalmas munkavállalókat vethetsz be a csúcsban.",
     "actie": "Munka meghirdetése a csúcsidőre"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² hely fte-nként",
     "waarom": "{m2} m² helyiséged és {fte} fte-d van. Hasonlítsd össze ezt a számot egy korábbi évvel vagy egy másik saját telephelyeddel; általános normát nem adunk."
    }
   }
  },
  "rooster": {
   "kop": "Mikor van nagy forgalom",
   "uitleg": "Az összes helyiséged átlagos kihasználtsága napszakonként. A sötétebb forgalmasabb; a vonal azt jelenti, hogy zárva vagy nincs kitöltve.",
   "piekDal": "A legforgalmasabb időszak: {piek} ({piekPct}%), a legnyugodtabb: {dal} ({dalPct}%).",
   "gesloten": "zárva vagy nincs kitöltve",
   "bezet": "{pct}% foglalt",
   "caption": "Átlagos kihasználtság naponta és napszakonként"
  },
  "perRuimte": {
   "kop": "Helyiségenként",
   "caption": "Kihasználtság és kapacitás helyiségenként",
   "ruimte": "Helyiség",
   "aantal": "Darabszám",
   "gemBezet": "Átl. foglalt",
   "nodig": "Csúcsban szükséges",
   "leeg": "Csúcsban üres",
   "uren": "Üres órák hetente",
   "noot": "A fentiek mind abból származnak, amit te adtál meg; más cégekkel nem hasonlítunk össze."
  },
  "gegevens": {
   "bedrijfKop": "Milyen cégről van szó?",
   "soort": "A cég típusa",
   "soortUitleg": "Ez alapján előre kitöltjük a helyiségek és a személyzeti csoportok nevét. A darabszámokat és adatokat te írod be.",
   "jaar": "Melyik évre vonatkoznak a számok?",
   "voorbeeld": "Mintakészlet betöltése: {soort}",
   "vervangVraag": "Ez lecseréli a jelenlegi helyiségeidet és személyzeti csoportjaidat a mintakészlet neveire. A megadott darabszámok és kihasználtság elvesznek. Folytatod?",
   "ja": "Igen, cserélje le",
   "nee": "Nem, maradjon így",
   "geldKop": "Pénz",
   "geldUitleg": "Évente, egész euróban. Elég egy becslés.",
   "omzet": "Árbevétel vagy költségkeret",
   "personeelskosten": "Teljes személyi költség",
   "personeelskostenUitleg": "Csak akkor, ha nem adod meg csoportonként a Személyzet alatt. A munkáltatói terheket is számold bele.",
   "huur": "A helyiségek bérleti díja",
   "perJaarEenheid": "€ évente",
   "doelenKop": "Saját céljaid",
   "doelenUitleg": "Hová szeretnél eljutni? A saját célodhoz hasonlítunk, nem más cégekhez. Üresen is hagyhatod.",
   "doelPersoneel": "Személyi költség célértéke",
   "doelPersoneelEenheid": "az árbevétel %-a",
   "doelBezetting": "Helyiség-kihasználtság célértéke",
   "doelBezettingEenheid": "% foglalt",
   "doelBezettingUitleg": "Az átlagosan ez alatt lévő helyiségek jelzést kapnak. Cél nélkül 40%-ot használunk.",
   "openKop": "Mikor vagy nyitva?",
   "openUitleg": "Jelöld be azokat a napszakokat, amikor a helyiségeid használatban vannak. Csak ezek számítanak a kihasználtságba.",
   "openCaption": "Nyitva tartó napszakok naponta",
   "openLabel": "{dag} {deel} nyitva"
  },
  "personeel": {
   "uitleg": "Személyzeti csoportok az fte-jükkel (teljes munkaidős egyenérték) és az éves költségükkel, a munkáltatói terhekkel együtt. Csak az összeget tudod? Írd be az Adatok alatt.",
   "groep": "Csoport",
   "fte": "Fte száma",
   "kosten": "Költség",
   "verwijder": "{naam} csoport törlése",
   "leeg": "Még nincs csoport. Adj hozzá egyet, vagy tölts be mintakészletet az Adatok alatt.",
   "voeg": "+ Csoport hozzáadása"
  },
  "ruimtes": {
   "uitleg": "Helyiségtípusonként egy sor. 12 egyforma rendelőd van? Akkor egy sor 12-es darabszámmal. Az alapterület egy helyiségé. A részleg és az emelet segít átlátni az elrendezést.",
   "naam": "Név",
   "soort": "Típus",
   "soortUitleg": "Például rendelő vagy tanterem",
   "aantal": "Darabszám",
   "m2": "Alapterület helyiségenként",
   "plekken": "Férőhely helyiségenként",
   "plekkenUitleg": "Székek, ágyak vagy munkaállomások",
   "afdeling": "Részleg",
   "verdieping": "Emelet",
   "notitie": "Megjegyzés",
   "notitieUitleg": "Például: a váróterem mellett van",
   "verwijder": "{naam} helyiség törlése",
   "leeg": "Még nincs helyiség. Adj hozzá egyet, vagy tölts be az Adatok alatt a céged típusához illő mintakészletet.",
   "voeg": "+ Helyiség hozzáadása",
   "nieuwNaam": "Új helyiség",
   "nieuweGroep": "Új csoport"
  },
  "bezetting": {
   "uitleg": "Az (ilyen típusú) helyiségek átlagosan hány százaléka foglalt az egyes napszakokban? Elég egy becslés. Azokat a napszakokat, amikor nem vagy nyitva, nem kell kitölteni; ha ez nem stimmel, állítsd nyitvára az Adatok alatt.",
   "eerst": "Először adj hozzá helyiségeket a Helyiségek alatt.",
   "ruimte": "Helyiség",
   "vul": "Minden nyitva tartó napszak kitöltése ezzel (%)",
   "vulKnop": "Kitöltés",
   "kopieer": "Másolás minden helyiségre",
   "geenOpen": "Egyetlen napszak sincs nyitvára állítva. Az Adatok alatt add meg, mikor vagy nyitva.",
   "caption": "{naam} kihasználtsága naponta és napszakonként, százalékban",
   "cel": "{naam}, {dag} {deel}, foglaltság százalékban{gesloten}",
   "gesloten": "(zárva)"
  }
 },
 "rondleiding": {
  "stap": "{n}. lépés / {m}",
  "volgende": "Tovább",
  "vorige": "Vissza",
  "overslaan": "Kihagyás",
  "klaar": "Kész",
  "opnieuw": [
   "Körbevezetés az alkalmazásban",
   "Néhány lépésben, mit hol találsz, és hogyan működik."
  ],
  "stappen": {
   "welkom": [
    "Üdv a ZekerFlexnél",
    "Néhány lépésben megmutatjuk, mit hol találsz cégként: munkák meghirdetése, emberek kiválasztása, órák jóváhagyása és fizetés. Bármikor kihagyhatod."
   ],
   "klus": [
    "Munka meghirdetése",
    "Válaszd a Munka meghirdetése gombot, írd le, mit kell elvégezni, mikor és hol, és milyen díjat kínálsz. Ezután a megfelelő dolgozók látják. Az összes munkád a Munkák alatt találod."
   ],
   "inplannen": [
    "Valaki beosztása",
    "Nyiss meg egy munkát a Munkák alatt: ott látod, ki jelentkezett. Válaszd ki a dolgozót, akit be szeretnél osztani. Előtte küldhetsz üzenetet a Chatben. Ha kiválasztasz valakit, és a cégedet még nem ellenőriztük, először néhány cégadatot kérünk; a választásodat megőrizzük."
   ],
   "uren": [
    "Órák jóváhagyása",
    "A munka után a dolgozó beadja az óráit. Az Órák jóváhagyása alatt jóváhagyod vagy kijavítod őket. Csak a jóváhagyott órák kerülnek számlára; az automatikus jóváhagyást ott kapcsolhatod be."
   ],
   "facturen": [
    "Számlák és fizetés",
    "A Számlák alatt megtalálod az összes számlád. Fizethetsz online vagy banki átutalással; a módja a számlán és a fizetési oldalon szerepel."
   ],
   "chat": [
    "Csevegés a dolgozókkal",
    "A Chaten üzeneteket, fotókat és dokumentumokat küldhetsz, megoszthatsz helyzetet, időzíthetsz üzenetet, vagy létrehozhatsz eseményt, amelyre jelentkezni lehet."
   ],
   "hulp": [
    "Súgó és útmutatók",
    "A kérdőjelnél találod a gyakori kérdéseket, a híreket, az útmutatókat és a csapatunkkal való csevegést. A Súgóközpont a menüben is ott van. A körbevezetést onnan bármikor újraindíthatod."
   ]
  }
 },
 "kaart": {
  "title": "Az első munkád",
  "sub": "Még {nog} lépés a(z) {totaal} közül, kb. {min} perc.",
  "stepOf": "{n}. lépés / {totaal}",
  "minutes": "± {min} perc",
  "minutesNul": "majd szólunk",
  "optional": "tipp",
  "start": "Tovább"
 },
 "stappen": {
  "org": {
   "title": "Mondd el, milyen céged van",
   "why": "Így egy új munkánál a megfelelő jelölteket mutatjuk."
  },
  "adres": {
   "title": "Erősítsd meg a munkavégzés helyének címét",
   "why": "A szabadúszók látják, hová jönnek dolgozni, mi pedig kiszámoljuk az utazási idejüket a címedig."
  },
  "profiel": {
   "title": "Nézd meg a cégprofilodat",
   "why": "Cégnév, elérhetőség és logó: így a szabadúszók rögtön látják, ki vagy."
  },
  "email": {
   "title": "Erősítsd meg az e-mail-címed",
   "why": "Így tudjuk, hogy a cím a tiéd. Megerősítés nélkül nem küldünk értesítést a jelentkezésekről és az órákról."
  },
  "klus": {
   "title": "Hirdesd meg az első munkádat",
   "why": "Egy munka meghirdetése néhány perc. Azonnal élesben van, és a régiód szabadúszói jelentkezhetnek rá."
  },
  "reacties": {
   "title": "Nézd meg a jelentkezéseket a munkádra",
   "why": "Amint egy szabadúszó jelentkezik, értesítést kapsz. Látod, ki az, hányszor jelent meg, és mennyit kér."
  },
  "kiezen": {
   "title": "Válassz egy szabadúszót",
   "why": "Válaszd ki, kit szeretnél beosztani. Ekkor még néhány cégadatot kérünk, a választásodat pedig megőrizzük."
  },
  "afronden": {
   "title": "Fejezd be az indulást",
   "why": "Amint beosztottál valakit, az indulás kész."
  }
 },
 "samen": {
  "groep": {
   "planning": "Tervezés",
   "uren": "Órák",
   "werkers": "Dolgozóim",
   "regels": "Szabályok és szerződések",
   "cijfers": "Számok",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Naptár",
   "week": "Heti beosztás",
   "planner": "Beosztástervező",
   "agenda": "Időpontok",
   "uren": "Jóváhagyás",
   "inchecken": "Becsekkolás QR-kóddal",
   "favorieten": "Kedvencek",
   "bewaard": "Mentett",
   "geblokkeerd": "Letiltottak",
   "compliance": "Megfelelés",
   "rapportages": "Jelentések",
   "inkaart": "Cég áttekintése",
   "berichten": "Üzenetek",
   "assistent": "Asszisztens"
  }
 },
 "melding": {
  "tegenbodTitel": "Új ellenajánlat",
  "tegenbodBody": "{naam} ajánlata: € {tarief}/óra ({dienst}).",
  "reactieTitel": "Új jelentkezés",
  "reactieBody": "{naam} vállalná ezt: {dienst}. Válassz, mielőtt a munka elkezdődik.",
  "urenEen": "{n} óralap vár jóváhagyásra",
  "urenMeer": "{n} óralap vár jóváhagyásra",
  "urenBody": "Hagyd jóvá, hogy a dolgozóid kifizetése elindulhasson.",
  "nietVolTitel": "A műszak még nincs tele",
  "nietVolBody": "{dienst}: {vrij} szabad hely, {uren} óra múlva kezdődik."
 },
 "aanbreng": {
  "tipVan": "{naam} ajánlására regisztrálsz, aki a ZekerFlex dolgozója.",
  "tipVanWerker": "Egy ZekerFlex-dolgozó ajánlására regisztrálsz."
 }
};
