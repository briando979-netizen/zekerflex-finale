// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 4fdd23d9e963308fe54e3ee3825380009d57d3e2ff30c79faf0b1f571637283b
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "lv",
  "gemaakt": "2026-12-26T00:22:07.724Z",
  "model": "claude-sonnet-5-5",
  "bladeren": 380,
  "vertaald": 338,
  "steekproef": {
    "gekozen": 20,
    "klopt": 18,
    "percentage": 90
  }
} as const;

/** Juridisch staat hier niet: Deze tekst is in het Nederlands en Engels geldig. / This text is valid in Dutch and English. */
export const dict: DiepDeelsLijst<WerkgeverKleinDict> = {
 "hulp": {
  "knop": "Palīdzība",
  "titel": "Palīdzības centrs",
  "onder": "Viss, lai veiksmīgi strādātu ar ZekerFlex",
  "zoek": "Ko tu meklē?",
  "sluit": "Aizvērt",
  "terug": "Atpakaļ",
  "tabs": {
   "home": "Sākums",
   "hulp": "Palīdzība",
   "nieuws": "Jaunumi"
  },
  "home": {
   "vragen": [
    "Biežāk uzdotie jautājumi",
    "Ātras atbildes uz to, ko uzņēmumi jautā visbiežāk"
   ],
   "handleidingen": [
    "Pamācības",
    "Soli pa solim izskaidrots mūsu zināšanu bāzē"
   ],
   "chat": [
    "Raksti mums čatā",
    "Tieša saziņa ar mūsu komandu"
   ],
   "mail": [
    "Raksti mums e-pastu",
    "Kaut kas neizdodas? Palīdzēsim."
   ],
   "feedback": [
    "Sniedz atsauksmi",
    "Ko var uzlabot? Mēs izlasām visu."
   ],
   "community": [
    "ZekerFlex kopiena",
    "Jaunumi, jautājumi un idejas mūsu grupā"
   ],
   "status": {
    "titel": "Statuss",
    "ok": "Viss darbojas, kā nākas",
    "traag": "Daļa darbojas lēnāk nekā parasti",
    "storing": "Ir traucējumi; mēs tos novēršam",
    "onbekend": "Pārbaudi, vai viss darbojas"
   }
  },
  "hulp": {
   "titel": "Biežāk uzdotie jautājumi",
   "leeg": "Atbilde uz „{q}“ nav atrasta.",
   "vraagHet": "Uzdod jautājumu čatā",
   "alles": "Visi biežāk uzdotie jautājumi vietnē"
  },
  "feedback": {
   "titel": "Sniedz atsauksmi",
   "uitleg": "Ko tu domā par ZekerFlex uzņēmumiem? Kā trūkst vai kas nav ērti? Tava ziņa nonāk pie mūsu komandas.",
   "veld": "Tava atsauksme",
   "plaatshouder": "Piem., es gribētu redzēt pārskatu par…",
   "stuur": "Nosūtīt",
   "bezig": "Sūta…",
   "klaar": "Paldies! Mūsu komanda izlasīs tavu ziņu.",
   "fout": "Nosūtīt neizdevās. Pēc brīža mēģini vēlreiz.",
   "teKort": "Uzraksti mazliet vairāk, lai mēs tevi labāk saprastu."
  },
  "nieuws": {
   "titel": "Jaunumi lietotnē",
   "nieuw": "Jauns"
  },
  "rondleiding": [
   "Iepazīšanās ar lietotni",
   "Kur ko atrast un kā tas darbojas, dažos soļos."
  ],
  "kennis": {
   "titel": "No zināšanu bāzes",
   "alles": "Palīdzības centrs darba devējiem vietnē"
  },
  "vragen": [
   {
    "v": "Kā izvietot darbu?",
    "a": "Sadaļā „Tavs sākums“ izvēlies pogu „Izvietot darbu“. Ieraksti, kas jādara, kad un kur, un kādu likmi piedāvā. Pēc tam darbam atbilstoši darbinieki to redz un var pieteikties.",
    "link": {
     "label": "Izvietot darbu"
    }
   },
   {
    "v": "Kāpēc ZekerFlex prasa mana uzņēmuma datus?",
    "a": "Izvietot darbu un apskatīt pieteikumus var uzreiz, bez pārbaudes; sadaļā „Tavs sākums“ redzi, cik tālu esi. Kad izvēlies frīlanseru, palūgsim vēl dažus datus: tavu KVK numuru (ārpus Nīderlandes – PVN vai reģistrācijas numuru), uzņēmuma nosaukumu, kontaktpersonu un to, kas paraksta līgumu. Tā darbinieki zina, ka esi īsts uzņēmums. Tava izvēle tiek saglabāta, un, tiklīdz varēsi plānot, saņemsi paziņojumu.",
    "link": {
     "label": "Uz „Tavs sākums“"
    }
   },
   {
    "v": "Kā izvēlēties, ko ieplānot?",
    "a": "Atver darbu sadaļā „Darbi“. Tur redzi, kas ir pieteicies. Izvēlies darbinieku, kuru vēlies ieplānot. Vispirms vari darbiniekam uzrakstīt sadaļā „Čats“.",
    "link": {
     "label": "Uz „Darbi“"
    }
   },
   {
    "v": "Vai varu atkārtoti uzaicināt darbiniekus, ar kuriem esmu apmierināts?",
    "a": "Saglabā viņus sadaļā „Izlase“. Turklāt darbinieki, kas tev seko, uzreiz saņem paziņojumu, tiklīdz izvieto jaunu darbu.",
    "link": {
     "label": "Uz „Izlase“"
    }
   },
   {
    "v": "Kā apstiprināt stundas?",
    "a": "Pēc darba darbinieks iesniedz savas stundas. Sadaļā „Apstiprināt stundas“ redzi, kas gaida. Rēķinos iekļauj tikai apstiprinātās stundas. Negribi katru reizi klikšķināt pats? Ieslēdz tur automātisko apstiprināšanu.",
    "link": {
     "label": "Uz „Apstiprināt stundas“"
    }
   },
   {
    "v": "Kur atrast rēķinus un kā tos apmaksāt?",
    "a": "Visi tavi rēķini ir sadaļā „Rēķini“. Rēķinā un maksājuma lapā norādīts, kā maksāt, arī ar bankas pārskaitījumu. Ja pārskaiti naudu, ZekerFlex atzīmē rēķinu kā samaksātu, tiklīdz summa ir ieskaitīta.",
    "link": {
     "label": "Uz „Rēķini“"
    }
   },
   {
    "v": "Kā ātri iegūt pārskatu par personāla izmaksām un telpām?",
    "a": "Atver „Uzņēmuma pārskats“. Izvēlies uzņēmuma veidu, ielādē parauga komplektu un ieraksti savus skaitļus: personālu ar slodzēm un izmaksām, telpas (piemēram, konsultāciju kabinetu skaitu) un cik pilnas tās ir katrā diennakts daļā. Tad redzēsi personāla izmaksu procentu, cik telpu patiešām vajag noslogotākajā brīdī, kad ir rosīgi un kad mierīgi, un ko tas nozīmē iekārtojumam un darbinieku izvietojumam.",
    "link": {
     "label": "Uz „Uzņēmuma pārskats“"
    }
   },
   {
    "v": "Kā sazināties ar darbinieku?",
    "a": "Izmantojot „Čats“. Papildus tekstam vari sūtīt fotoattēlus un dokumentus, kopīgot atrašanās vietu (arī tiešraidē), ieplānot ziņu vēlākam laikam un izveidot tikšanos, kurai cilvēki var pieteikties.",
    "link": {
     "label": "Uz „Čats“"
    }
   },
   {
    "v": "Vai arī kolēģis var pieslēgties?",
    "a": "Jā. Uzaicini kolēģus lapā „Komanda“. Viņi pieslēdzas ar savu kontu.",
    "link": {
     "label": "Uz „Komanda“"
    }
   },
   {
    "v": "Kā bloķēt darbinieku?",
    "a": "Sadaļā „Bloķētie“ pārvaldi darbiniekus, kurus vairs nevēlies redzēt savos darbos. Bloķēts darbinieks arī nevar sākt ar tevi jaunu sarunu.",
    "link": {
     "label": "Uz „Bloķētie“"
    }
   },
   {
    "v": "Kur atrast līgumu paraugus?",
    "a": "Sadaļā „Līgumu paraugi“ ir līgumi, ko vari izmantot, un sadaļā „Atbilstība“ redzi, kas tavā situācijā jānokārto attiecībā uz darbiniekiem.",
    "link": {
     "label": "Uz „Līgumu paraugi“"
    }
   },
   {
    "v": "Kā saņemt paziņojumus?",
    "a": "Zvaniņš augšā rāda, kas jauns, piemēram, pieteikumu darbam vai gaidošas stundas. Sadaļā „Iestatījumi“ ieslēdz paziņojumus tālrunī – tad saņemsi tos arī tad, kad ZekerFlex ir aizvērts.",
    "link": {
     "label": "Uz „Iestatījumi“"
    }
   },
   {
    "v": "Ir problēma ar darbinieku vai darbu. Kas man palīdzēs?",
    "a": "Atsūti mums ziņu, izmantojot „Raksti mums čatā“; palīdzēsim, cik ātri vien varam. Jautājums par pašu darbu, piemēram, laiku vai adresi? Tad uzraksti darbiniekam sadaļā „Čats“.",
    "link": {
     "label": "Raksti mums čatā"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "2026. gada 15. novembris",
    "titel": "Jaunums: Uzņēmuma pārskats",
    "tekst": "Dažās minūtēs ievadi personālu, izmaksas un telpas. Redzēsi personāla izmaksu procentu, cik telpu patiešām vajag noslogotākajā brīdī, kad tās ir aizņemtas un ko vari uzlabot.",
    "link": {
     "label": "Uz „Uzņēmuma pārskats“"
    }
   },
   {
    "datum": "2026. gada 15. novembris",
    "titel": "Vairāk iespēju čatā",
    "tekst": "Sūti uzlīmes, kopīgo atrašanās vietu tiešraidē (15 minūtes, 1 stunda vai 8 stundas), ieplāno ziņu vēlākam laikam, ievieto 24 stundu statusu, kopīgo kontaktu kā kartīti un izveido tikšanos, kurai cilvēki var pieteikties. To visu atradīsi sadaļā „Čats“.",
    "link": {
     "label": "Uz „Čats“"
    }
   },
   {
    "datum": "2026. gada 14. novembris",
    "titel": "Apmaksa ar bankas pārskaitījumu",
    "tekst": "Rēķinā un maksājuma lapā tagad arī norādīts, kā maksāt ar bankas pārskaitījumu. Kad summa ir ieskaitīta, ZekerFlex atzīmē rēķinu kā samaksātu.",
    "link": {
     "label": "Uz „Rēķini“"
    }
   },
   {
    "datum": "2026. gada 14. novembris",
    "titel": "Reģistrējoties tavs darbs tiek saglabāts",
    "tekst": "Ja sāc veidot darbu, pirms tev ir konts, pēc reģistrēšanās tas tevi gaida. Tas nav jāaizpilda vēlreiz."
   },
   {
    "datum": "2026. gada 10. novembris",
    "titel": "Uzņēmuma nosaukums redzams pie katra darba",
    "tekst": "Darbinieki pie katra darba un paziņojumos redz, kuram uzņēmumam viņi strādā, arī tad, ja darbs notiek citā adresē."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "pirmdiena",
   "otrdiena",
   "trešdiena",
   "ceturtdiena",
   "piektdiena",
   "sestdiena",
   "svētdiena"
  ],
  "dagdelen": [
   {
    "naam": "rīts",
    "tijd": "plkst. 6–12"
   },
   {
    "naam": "pēcpusdiena",
    "tijd": "plkst. 12–18"
   },
   {
    "naam": "vakars",
    "tijd": "plkst. 18–24"
   }
  ],
  "overig": "Cits",
  "pagina": {
   "titel": "Uzņēmuma pārskats",
   "eyebrow": "Ieskats",
   "subtitel": "Dažās minūtēs ievadi personālu, izmaksas un telpas. Redzēsi, cik maksā personāls, cik telpu patiešām vajag, kad ir rosīgi un ko vari uzlabot."
  },
  "tabs": {
   "label": "Uzņēmuma pārskata sadaļas",
   "resultaat": "Rezultāts",
   "gegevens": "Dati",
   "personeel": "Personāls",
   "ruimtes": "Telpas",
   "bezetting": "Noslodze"
  },
  "voortgang": {
   "titel": "Cik pilnīgs ir tavs priekšstats?",
   "aria": "Ievadīto datu pilnīgums",
   "hint": "Pietiek ar aptuvenu skaitli. Jo vairāk aizpildīsi, jo precīzāk varēsim ko pateikt."
  },
  "balk": {
   "bewaar": "Saglabāt",
   "bezig": "Saglabā…",
   "gewijzigd": "Tev ir vēl nesaglabātas izmaiņas.",
   "klaar": "Viss ir saglabāts.",
   "bewaard": "Saglabāts.",
   "fout": "Neizdevās saglabāt. Pēc brīža mēģini vēlreiz.",
   "alleenLezen": "Šos datus vari tikai skatīt. Tos maina administrators vai vietējais vadītājs."
  },
  "start": {
   "titel": "Sāc ar uzņēmuma veidu",
   "tekst": "Sadaļā „Dati“ izvēlies, kāds ir tavs uzņēmums, un ielādē parauga komplektu: tad atbilstošās telpas un personāla grupas jau būs ierakstītas. Tu ievadi daudzumus un skaitļus, bet mēs aprēķinām, kas no tā izriet.",
   "knop": "Uz „Dati“"
  },
  "kpi": {
   "personeelPct": "Personāla izmaksas, % no apgrozījuma",
   "kostenPerFte": "Izmaksas uz slodzi",
   "ruimtes": "Telpas",
   "gemBezetting": "Vidējā noslodze",
   "omzetPerFte": "Apgrozījums uz slodzi",
   "huurPct": "Īre, % no apgrozījuma",
   "omzetPerM2": "Apgrozījums uz m²",
   "m2PerFte": "m² uz slodzi",
   "perJaar": "{bedrag} gadā",
   "doel": "mērķis {pct}%",
   "fte": "slodzes: {n}",
   "m2Samen": "kopā {n} m²",
   "vulPersoneelOmzet": "Ieraksti personālu un apgrozījumu",
   "vulFte": "Sadaļā „Personāls“ ieraksti slodzes",
   "vulOppervlakte": "Ieraksti platību, lai redzētu m²",
   "vulDrukte": "Sadaļā „Noslodze“ ieraksti noslodzi",
   "overOpen": "par atvērtajām dienas daļām; ievadīti telpu veidi: {n}",
   "kerncijfers": "Galvenie rādītāji",
   "meer": "Vairāk rādītāju"
  },
  "signalen": {
   "kop": "Kas krīt acīs",
   "leeg": "Pagaidām nekā īpaša. Aizpildi vairāk, un mēs paskatīsimies.",
   "aandacht": "Uzmanību",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Pievieno telpas",
     "waarom": "Bez telpām neko nevaram pateikt par noslodzi vai plānojumu. Sadaļā „Telpas“ izvēlies sava uzņēmuma veida parauga komplektu vai pievieno telpas pats."
    },
    "geen-bezetting": {
     "titel": "Ieraksti, kad telpas ir aizņemtas",
     "waarom": "Tev ir telpas, bet vēl nav ierakstīts, cik pilnas tās ir. Sadaļā „Noslodze“ katrai telpai ieraksti procentu katrai dienas daļai (pietiek ar aptuvenu) – tad redzēsi, kur paliek brīva kapacitāte."
    },
    "personeel-boven-doel": {
     "titel": "Personāla izmaksas pārsniedz mērķi par {teveel} procentpunktiem",
     "waarom": "Personāla izmaksas ir {pct}% no apgrozījuma, mērķis ir {doel}%. Apskati brīžus, kad cilvēku ir vairāk, nekā vajag (skat. grafiku zemāk), un elastīgā darba veicējus piesaisti tikai rosīgajos brīžos.",
     "waaromAnders": "Personāla izmaksas ir {pct}% no apgrozījuma, mērķis ir {doel}%. Tas ir aptuveni {bedrag} gadā. Apskati brīžus, kad cilvēku ir vairāk, nekā vajag (skat. grafiku zemāk), un elastīgā darba veicējus piesaisti tikai rosīgajos brīžos.",
     "actie": "Izvietot darbu rosīgam brīdim"
    },
    "personeel-binnen-doel": {
     "titel": "Personāla izmaksas iekļaujas mērķī",
     "waarom": "{pct}% no apgrozījuma, mērķis ir {doel}%."
    },
    "personeel-doel": {
     "titel": "Personāla izmaksas ir {pct}% no apgrozījuma",
     "waarom": "Sadaļā „Dati“ nosaki šī procenta mērķi – tad parādīsim, vai esi virs vai zem tā. Ar citiem uzņēmumiem nesalīdzinām: rezultāts pārāk atkarīgs no darba veida."
    },
    "personeel-omzet": {
     "titel": "Ieraksti apgrozījumu, lai aprēķinātu personāla izmaksu procentu",
     "waarom": "Personāla dati ir, bet gada apgrozījuma (vai budžeta) vēl nav. Bez tā procentu nevaram aprēķināt."
    },
    "rustig": {
     "titel": "{naam}: vidējā noslodze {gemiddeld}%",
     "waarom": "Tas ir zem {grens}% robežas, ko izmantojam, kamēr neesi noteicis mērķi. Vari dalīt telpu ar citu nodaļu, plānot tajā citas aktivitātes vai piešķirt tai citu pielietojumu.",
     "waaromAnders": "Tas ir zem tava {grens}% mērķa. Vari dalīt telpu ar citu nodaļu, plānot tajā citas aktivitātes vai piešķirt tai citu pielietojumu.",
     "erbij": "Kopā šīs telpas tavā darba laikā stāv tukšas aptuveni {uren} stundas nedēļā."
    },
    "minder-nodig": {
     "titel": "{naam}: noslogotākajā brīdī vajag {nodig} no {aantal}",
     "waarom": "Noslogotākais brīdis: {plek} (aizņemts {pct}%). Tad tukšas paliek {leeg}. Tas nenozīmē, ka tās jālikvidē: izvērtē, vai vari izlīdzināt maksimumus un vai telpu var izmantot citādi."
    },
    "vol": {
     "titel": "{naam}: {plek} aizņemts {pct}%",
     "waarom": "Šajā brīdī gandrīz nepaliek vietas kavējumiem vai papildu tikšanās reizei. Paskaties, vai vari daļu noslodzes pārcelt uz mierīgākām dienas daļām."
    },
    "spreiding": {
     "titel": "Noslodze nedēļā ir nevienmērīga",
     "waarom": "Noslogotākā dienas daļa: {piekPlek} ({piekPct}%), mierīgākā: {dalPlek} ({dalPct}%); starpība – {verschil} procentpunkti. Ja maksimumā vajag vairāk cilvēku, bet klusumā mazāk, maksimumā vari piesaistīt elastīgā darba veicējus pastāvīgā personāla vietā.",
     "actie": "Izvietot darbu maksimumam"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² platības uz slodzi",
     "waarom": "Tev ir {m2} m² telpu un {fte} slodzes. Salīdzini šo skaitli ar iepriekšējo gadu vai citu savu objektu; vispārīgu normu nedodam."
    }
   }
  },
  "rooster": {
   "kop": "Kad ir rosīgi",
   "uitleg": "Visu telpu vidējā noslodze pa dienas daļām. Tumšāks nozīmē rosīgāku; svītra – slēgts vai nav ierakstīts.",
   "piekDal": "Noslogotākais brīdis: {piek} ({piekPct}%), mierīgākais: {dal} ({dalPct}%).",
   "gesloten": "slēgts vai nav ierakstīts",
   "bezet": "aizņemts {pct}%",
   "caption": "Vidējā noslodze pa dienām un dienas daļām"
  },
  "perRuimte": {
   "kop": "Pa telpām",
   "caption": "Katras telpas noslodze un ietilpība",
   "ruimte": "Telpa",
   "aantal": "Skaits",
   "gemBezet": "Vid. aizņemts",
   "nodig": "Vajag maksimumā",
   "leeg": "Tukšs maksimumā",
   "uren": "Tukšās stundas nedēļā",
   "noot": "Viss iepriekš minētais balstās uz taviem ievadītajiem datiem; ar citiem uzņēmumiem nesalīdzinām."
  },
  "gegevens": {
   "bedrijfKop": "Kāds tas ir uzņēmums?",
   "soort": "Uzņēmuma veids",
   "soortUitleg": "Pēc tā jau iepriekš ierakstām telpu un personāla grupu nosaukumus. Daudzumus un skaitļus ieraksti tu.",
   "jaar": "Par kuru gadu ir skaitļi?",
   "voorbeeld": "Ielādēt parauga komplektu: {soort}",
   "vervangVraag": "Pašreizējās telpas un personāla grupas tiks aizstātas ar nosaukumiem no parauga komplekta. Ievadītie daudzumi un noslodze tiks zaudēti. Turpināt?",
   "ja": "Jā, aizstāt",
   "nee": "Nē, atstāt kā ir",
   "geldKop": "Nauda",
   "geldUitleg": "Gadā, veselos eiro. Pietiek ar aptuvenu skaitli.",
   "omzet": "Apgrozījums vai budžets",
   "personeelskosten": "Kopējās personāla izmaksas",
   "personeelskostenUitleg": "Tikai tad, ja neievadi tās pa grupām sadaļā „Personāls“. Iekļauj darba devēja nodokļus.",
   "huur": "Telpu īre",
   "perJaarEenheid": "€ gadā",
   "doelenKop": "Tavi mērķi",
   "doelenUitleg": "Ko vēlies sasniegt? Salīdzinām ar tavu mērķi, nevis ar citiem uzņēmumiem. Drīkst atstāt tukšu.",
   "doelPersoneel": "Personāla izmaksu mērķis",
   "doelPersoneelEenheid": "% no apgrozījuma",
   "doelBezetting": "Telpu noslodzes mērķis",
   "doelBezettingEenheid": "% aizņemts",
   "doelBezettingUitleg": "Telpas ar zemāku vidējo noslodzi saņem signālu. Bez mērķa izmantojam 40%.",
   "openKop": "Kad esat atvērti?",
   "openUitleg": "Atzīmē dienas daļas, kurās telpas tiek izmantotas. Tikai tās ieskaita noslodzē.",
   "openCaption": "Atvērtās dienas daļas pa dienām",
   "openLabel": "{dag}, {deel}: atvērts"
  },
  "personeel": {
   "uitleg": "Personāla grupas ar slodzēm (pilna laika ekvivalentiem) un gada izmaksām, ieskaitot darba devēja nodokļus. Zini tikai kopsummu? Ieraksti to sadaļā „Dati“.",
   "groep": "Grupa",
   "fte": "Slodžu skaits",
   "kosten": "Izmaksas",
   "verwijder": "Noņemt grupu {naam}",
   "leeg": "Grupu vēl nav. Pievieno vienu vai sadaļā „Dati“ ielādē parauga komplektu.",
   "voeg": "+ Pievienot grupu"
  },
  "ruimtes": {
   "uitleg": "Viena rinda katram telpu veidam. Tev ir 12 vienādi konsultāciju kabineti? Tad viena rinda ar skaitu 12. Platība ir vienas telpas platība. Nodaļa un stāvs palīdz redzēt, kā viss izkārtots.",
   "naam": "Nosaukums",
   "soort": "Veids",
   "soortUitleg": "Piemēram, konsultāciju kabinets vai mācību telpa",
   "aantal": "Skaits",
   "m2": "Vienas telpas platība",
   "plekken": "Vietas vienā telpā",
   "plekkenUitleg": "Krēsli, gultas vai darba vietas",
   "afdeling": "Nodaļa",
   "verdieping": "Stāvs",
   "notitie": "Piezīme",
   "notitieUitleg": "Piemēram: robežojas ar uzgaidāmo telpu",
   "verwijder": "Noņemt telpu {naam}",
   "leeg": "Telpu vēl nav. Pievieno vienu vai sadaļā „Dati“ ielādē sava uzņēmuma veida parauga komplektu.",
   "voeg": "+ Pievienot telpu",
   "nieuwNaam": "Jauna telpa",
   "nieuweGroep": "Jauna grupa"
  },
  "bezetting": {
   "uitleg": "Cik procentu (šī veida) telpu vidēji ir aizņemti katrā dienas daļā? Pietiek ar aptuvenu skaitli. Dienas daļas, kurās neesat atvērti, neaizpildi; ja tas neatbilst, atzīmē tās sadaļā „Dati“.",
   "eerst": "Vispirms pievieno telpas sadaļā „Telpas“.",
   "ruimte": "Telpa",
   "vul": "Aizpildīt visas atvērtās dienas daļas ar (%)",
   "vulKnop": "Aizpildīt",
   "kopieer": "Kopēt uz visām telpām",
   "geenOpen": "Neviena dienas daļa nav atzīmēta kā atvērta. Sadaļā „Dati“ atzīmē, kad esat atvērti.",
   "caption": "{naam}: noslodze pa dienām un dienas daļām, procentos",
   "cel": "{naam}, {dag}, {deel}, aizņemtība procentos{gesloten}",
   "gesloten": "(slēgts)"
  }
 },
 "rondleiding": {
  "stap": "{n}. solis no {m}",
  "volgende": "Tālāk",
  "vorige": "Atpakaļ",
  "overslaan": "Izlaist",
  "klaar": "Gatavs",
  "opnieuw": [
   "Iepazīšanās ar lietotni",
   "Kur ko atrast un kā tas darbojas, dažos soļos."
  ],
  "stappen": {
   "welkom": [
    "Laipni lūdzam ZekerFlex",
    "Dažos soļos parādīsim, kur uzņēmumam viss atrodams: darbu izvietošana, cilvēku izvēle, stundu apstiprināšana un apmaksa. Izlaist var jebkurā brīdī."
   ],
   "klus": [
    "Izvietot darbu",
    "Izvēlies „Izvietot darbu“, ieraksti, kas jādara, kad un kur, un kādu likmi piedāvā. Pēc tam to redz atbilstoši darbinieki. Visi tavi darbi ir sadaļā „Darbi“."
   ],
   "inplannen": [
    "Kādu ieplānot",
    "Atver darbu sadaļā „Darbi“: tur redzi, kas ir pieteicies. Izvēlies darbinieku, kuru vēlies ieplānot. Vispirms vari uzrakstīt sadaļā „Čats“. Ja kādu izvēlies, bet uzņēmums vēl nav pārbaudīts, vispirms palūgsim dažus uzņēmuma datus; tava izvēle tiks saglabāta."
   ],
   "uren": [
    "Apstiprināt stundas",
    "Pēc darba darbinieks iesniedz stundas. Sadaļā „Apstiprināt stundas“ tās apstiprini vai izlabo. Rēķinos iekļauj tikai apstiprinātās stundas; tur vari ieslēgt automātisko apstiprināšanu."
   ],
   "facturen": [
    "Rēķini un apmaksa",
    "Visi tavi rēķini ir sadaļā „Rēķini“. Maksāt var tiešsaistē vai ar bankas pārskaitījumu; kā – norādīts rēķinā un maksājuma lapā."
   ],
   "chat": [
    "Čats ar darbiniekiem",
    "Izmantojot „Čats“, sūti ziņas, fotoattēlus un dokumentus, kopīgo atrašanās vietu, ieplāno ziņu vēlākam laikam vai izveido tikšanos, kurai cilvēki var pieteikties."
   ],
   "hulp": [
    "Palīdzība un pamācības",
    "Pie jautājuma zīmes atradīsi biežāk uzdotos jautājumus, jaunumus, pamācības un čatu ar mūsu komandu. „Palīdzības centrs“ ir arī izvēlnē. Tur vienmēr vari sākt iepazīšanos no jauna."
   ]
  }
 },
 "kaart": {
  "title": "Tavs pirmais darbs",
  "sub": "Atlikušie soļi: {nog} no {totaal}, apmēram {min} min.",
  "stepOf": "{n}. solis no {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "mēs dosim ziņu",
  "optional": "padoms",
  "start": "Tālāk"
 },
 "stappen": {
  "org": {
   "title": "Pastāsti, kāds ir tavs uzņēmums",
   "why": "Tā pie jauna darba parādīsim atbilstošus kandidātus."
  },
  "adres": {
   "title": "Apstiprini darba vietas adresi",
   "why": "Frīlanseri redz, kur strādās, un mēs aprēķinām viņu ceļā pavadāmo laiku līdz tavai adresei."
  },
  "profiel": {
   "title": "Apskati uzņēmuma profilu",
   "why": "Uzņēmuma nosaukums, kontaktinformācija un logotips: tā frīlanseri uzreiz redz, kas tu esi."
  },
  "email": {
   "title": "Apstiprini e-pasta adresi",
   "why": "Tā zinām, ka tā ir tava adrese. Bez apstiprinājuma nesūtām paziņojumus par pieteikumiem un stundām."
  },
  "klus": {
   "title": "Izvieto savu pirmo darbu",
   "why": "Darba izvietošana aizņem dažas minūtes. Tas uzreiz ir redzams, un tava reģiona frīlanseri var pieteikties."
  },
  "reacties": {
   "title": "Apskati pieteikumus savam darbam",
   "why": "Tiklīdz frīlanseris piesakās, saņemsi paziņojumu. Redzēsi, kas tas ir, cik bieži viņš ir ieradies un ko prasa."
  },
  "kiezen": {
   "title": "Izvēlies frīlanseru",
   "why": "Izvēlies, ko vēlies ieplānot. Tad palūgsim vēl dažus uzņēmuma datus, un tava izvēle tiks saglabāta."
  },
  "afronden": {
   "title": "Pabeidz sākumu",
   "why": "Tiklīdz kādu būsi ieplānojis, sākums ir pabeigts."
  }
 },
 "samen": {
  "groep": {
   "planning": "Plānošana",
   "uren": "Stundas",
   "werkers": "Mani darbinieki",
   "regels": "Noteikumi un līgumi",
   "cijfers": "Skaitļi",
   "chat": "Čats"
  },
  "tab": {
   "kalender": "Kalendārs",
   "week": "Nedēļas grafiks",
   "planner": "Grafika plānotājs",
   "agenda": "Agenda",
   "uren": "Apstiprināt",
   "inchecken": "Reģistrācija ar QR kodu",
   "favorieten": "Izlase",
   "bewaard": "Saglabātie",
   "geblokkeerd": "Bloķētie",
   "compliance": "Atbilstība",
   "rapportages": "Atskaites",
   "inkaart": "Uzņēmuma pārskats",
   "berichten": "Ziņas",
   "assistent": "Asistents"
  }
 },
 "melding": {
  "tegenbodTitel": "Jauns pretpiedāvājums",
  "tegenbodBody": "{naam} piedāvā € {tarief}/st. par {dienst}.",
  "reactieTitel": "Jauns pieteikums",
  "reactieBody": "{naam} vēlas strādāt: {dienst}. Izvēlies pirms darba sākuma.",
  "urenEen": "Apstiprināmā stundu lapa: {n}",
  "urenMeer": "Apstiprināmās stundu lapas: {n}",
  "urenBody": "Apstiprini, lai var sākt izmaksu darbiniekiem.",
  "nietVolTitel": "Maiņa vēl nav pilna",
  "nietVolBody": "{dienst}: brīvas vietas – {vrij}, sākums pēc {uren} st."
 },
 "aanbreng": {
  "tipVan": "Tu reģistrējies pēc ieteikuma no {naam}, ZekerFlex darbinieka.",
  "tipVanWerker": "Tu reģistrējies pēc ZekerFlex darbinieka ieteikuma."
 }
};
