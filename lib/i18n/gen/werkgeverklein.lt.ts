// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 1c974e8b08b67757d1afa8121a75aa7f3280ccda25573849d2d3984e9639047e
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "lt",
  "gemaakt": "2026-12-26T00:22:04.381Z",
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
  "knop": "Pagalba",
  "titel": "Pagalbos centras",
  "onder": "Viskas, ko reikia sklandžiam darbui su ZekerFlex",
  "zoek": "Ko ieškai?",
  "sluit": "Uždaryti",
  "terug": "Atgal",
  "tabs": {
   "home": "Pradžia",
   "hulp": "Pagalba",
   "nieuws": "Naujienos"
  },
  "home": {
   "vragen": [
    "Dažniausiai užduodami klausimai",
    "Greiti atsakymai į tai, ko įmonės klausia dažniausiai"
   ],
   "handleidingen": [
    "Vadovai",
    "Paaiškinta žingsnis po žingsnio mūsų žinių bazėje"
   ],
   "chat": [
    "Rašyk mums pokalbiuose",
    "Tiesioginis ryšys su mūsų komanda"
   ],
   "mail": [
    "Parašyk el. laišką",
    "Kažkas nepavyksta? Padėsime."
   ],
   "feedback": [
    "Palik atsiliepimą",
    "Ką galima pagerinti? Viską perskaitome."
   ],
   "community": [
    "ZekerFlex bendruomenė",
    "Naujienos, klausimai ir idėjos mūsų grupėje"
   ],
   "status": {
    "titel": "Būsena",
    "ok": "Viskas veikia kaip turi",
    "traag": "Dalis veikia lėčiau nei įprastai",
    "storing": "Yra sutrikimas; jį šaliname",
    "onbekend": "Patikrink, ar viskas veikia"
   }
  },
  "hulp": {
   "titel": "Dažniausiai užduodami klausimai",
   "leeg": "Atsakymo į „{q}“ nerasta.",
   "vraagHet": "Užduok klausimą pokalbiuose",
   "alles": "Visi dažniausiai užduodami klausimai svetainėje"
  },
  "feedback": {
   "titel": "Palik atsiliepimą",
   "uitleg": "Ką manai apie ZekerFlex įmonėms? Ko trūksta ar kas nepatogu? Tavo žinutė pasieks mūsų komandą.",
   "veld": "Tavo atsiliepimas",
   "plaatshouder": "Pvz., norėčiau matyti apžvalgą apie…",
   "stuur": "Siųsti",
   "bezig": "Siunčiama…",
   "klaar": "Ačiū! Mūsų komanda perskaitys tavo žinutę.",
   "fout": "Išsiųsti nepavyko. Netrukus pabandyk dar kartą.",
   "teKort": "Parašyk šiek tiek daugiau, kad geriau suprastume."
  },
  "nieuws": {
   "titel": "Naujovės programėlėje",
   "nieuw": "Nauja"
  },
  "rondleiding": [
   "Apžvalginis turas po programėlę",
   "Kur viską rasti ir kaip tai veikia – keliais žingsniais."
  ],
  "kennis": {
   "titel": "Iš žinių bazės",
   "alles": "Pagalbos centras darbdaviams svetainėje"
  },
  "vragen": [
   {
    "v": "Kaip paskelbti darbą?",
    "a": "Skiltyje „Tavo pradžia“ spausk mygtuką „Paskelbti darbą“. Įrašyk, ką reikia atlikti, kada ir kur bei kokį įkainį siūlai. Tada darbą matys jam tinkantys darbuotojai ir galės pateikti paraišką.",
    "link": {
     "label": "Paskelbti darbą"
    }
   },
   {
    "v": "Kodėl ZekerFlex prašo mano įmonės duomenų?",
    "a": "Paskelbti darbą ir peržiūrėti paraiškas galima iškart, be patikros; skiltyje „Tavo pradžia“ matai, kiek jau nuveikei. Pasirinkus freelancerį paprašysime dar kelių duomenų: KVK numerio (ne Nyderlanduose – PVM ar registracijos numerio), įmonės pavadinimo, kontaktinio asmens ir kas pasirašo sutartį. Taip darbuotojai žino, kad esi tikra įmonė. Tavo pasirinkimas išsaugomas, o kai galėsi įtraukti į grafiką, gausi pranešimą.",
    "link": {
     "label": "Į „Tavo pradžia“"
    }
   },
   {
    "v": "Kaip pasirinkti, ką įtraukti į grafiką?",
    "a": "Atidaryk darbą skiltyje „Darbai“. Ten matai, kas pateikė paraišką. Pasirink darbuotoją, kurį nori įtraukti į grafiką. Pirmiausia gali parašyti darbuotojui skiltyje „Pokalbiai“.",
    "link": {
     "label": "Į „Darbai“"
    }
   },
   {
    "v": "Ar galiu vėl pakviesti darbuotojus, kuriais esu patenkintas?",
    "a": "Išsaugok juos skiltyje „Mėgstamiausi“. Be to, tave sekantys darbuotojai iškart gauna pranešimą, kai paskelbi naują darbą.",
    "link": {
     "label": "Į „Mėgstamiausi“"
    }
   },
   {
    "v": "Kaip patvirtinti valandas?",
    "a": "Pasibaigus darbui darbuotojas pateikia savo valandas. Skiltyje „Tvirtinti valandas“ matai, kas laukia. Sąskaitos išrašomos tik už patvirtintas valandas. Nenori kaskart spausti pats? Ten įjunk automatinį tvirtinimą.",
    "link": {
     "label": "Į „Tvirtinti valandas“"
    }
   },
   {
    "v": "Kur rasti sąskaitas ir kaip jas apmokėti?",
    "a": "Visos tavo sąskaitos yra skiltyje „Sąskaitos“. Sąskaitoje ir mokėjimo puslapyje nurodyta, kaip mokėti, taip pat ir banko pavedimu. Jei perveda pinigus, ZekerFlex pažymi sąskaitą apmokėta, kai suma įskaitoma.",
    "link": {
     "label": "Į „Sąskaitos“"
    }
   },
   {
    "v": "Kaip greitai apžvelgti personalo išlaidas ir patalpas?",
    "a": "Atidaryk „Įmonės apžvalga“. Pasirink įmonės rūšį, įkelk pavyzdinį rinkinį ir įrašyk savo skaičius: personalą su etatais ir išlaidomis, patalpas (pavyzdžiui, konsultacijų kabinetų skaičių) ir kiek jos užimtos kiekvienu dienos metu. Tada matysi personalo išlaidų procentą, kiek patalpų tikrai reikia didžiausio krūvio metu, kada būna judru ir ramu ir ką tai reiškia įrengimui bei darbuotojų paskirstymui.",
    "link": {
     "label": "Į „Įmonės apžvalga“"
    }
   },
   {
    "v": "Kaip susisiekti su darbuotoju?",
    "a": "Per „Pokalbiai“. Be teksto gali siųsti nuotraukas ir dokumentus, bendrinti vietą (ir tiesiogiai), suplanuoti žinutę vėlesniam laikui ir sukurti susitikimą, į kurį žmonės gali registruotis.",
    "link": {
     "label": "Į „Pokalbiai“"
    }
   },
   {
    "v": "Ar kolega irgi gali prisijungti?",
    "a": "Taip. Pakviesk kolegas puslapyje „Komanda“. Jie prisijungia su savo paskyra.",
    "link": {
     "label": "Į „Komanda“"
    }
   },
   {
    "v": "Kaip užblokuoti darbuotoją?",
    "a": "Skiltyje „Užblokuoti“ tvarkai darbuotojus, kurių nebenori matyti savo darbuose. Užblokuotas darbuotojas taip pat negali pradėti naujo pokalbio su tavimi.",
    "link": {
     "label": "Į „Užblokuoti“"
    }
   },
   {
    "v": "Kur rasti pavyzdines sutartis?",
    "a": "Skiltyje „Pavyzdinės sutartys“ yra sutartys, kurias gali naudoti, o skiltyje „Atitiktis“ matai, ką reikia sutvarkyti dėl darbuotojų tavo situacijoje.",
    "link": {
     "label": "Į „Pavyzdinės sutartys“"
    }
   },
   {
    "v": "Kaip gauti pranešimus?",
    "a": "Varpelis viršuje rodo, kas naujo, pavyzdžiui, paraišką į darbą ar laukiančias valandas. Skiltyje „Nustatymai“ įjunk pranešimus telefone – tada juos gausi ir kai ZekerFlex uždaryta.",
    "link": {
     "label": "Į „Nustatymai“"
    }
   },
   {
    "v": "Kilo problema dėl darbuotojo ar darbo. Kas man padės?",
    "a": "Parašyk mums per „Rašyk mums pokalbiuose“; padėsime kuo greičiau. Klausimas dėl paties darbo, pavyzdžiui, laiko ar adreso? Tada parašyk darbuotojui skiltyje „Pokalbiai“.",
    "link": {
     "label": "Rašyk mums pokalbiuose"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "2026 m. lapkričio 15 d.",
    "titel": "Nauja: Įmonės apžvalga",
    "tekst": "Per kelias minutes suvesk personalą, išlaidas ir patalpas. Matysi personalo išlaidų procentą, kiek patalpų tikrai reikia didžiausio krūvio metu, kada jos užimtos ir ką gali pagerinti.",
    "link": {
     "label": "Į „Įmonės apžvalga“"
    }
   },
   {
    "datum": "2026 m. lapkričio 15 d.",
    "titel": "Daugiau galimybių pokalbiuose",
    "tekst": "Siųsk lipdukus, tiesiogiai bendrink vietą (15 minučių, 1 val. arba 8 val.), suplanuok žinutę vėlesniam laikui, įkelk 24 valandų būseną, bendrink kontaktą kaip kortelę ir sukurk susitikimą, į kurį žmonės gali registruotis. Visa tai rasi skiltyje „Pokalbiai“.",
    "link": {
     "label": "Į „Pokalbiai“"
    }
   },
   {
    "datum": "2026 m. lapkričio 14 d.",
    "titel": "Mokėjimas banko pavedimu",
    "tekst": "Sąskaitoje ir mokėjimo puslapyje dabar taip pat nurodyta, kaip mokėti banko pavedimu. Kai suma įskaitoma, ZekerFlex pažymi sąskaitą apmokėta.",
    "link": {
     "label": "Į „Sąskaitos“"
    }
   },
   {
    "datum": "2026 m. lapkričio 14 d.",
    "titel": "Registruojantis tavo darbas išsaugomas",
    "tekst": "Jei pradedi darbą dar neturėdamas paskyros, po registracijos jis tavęs lauks. Iš naujo pildyti nereikia."
   },
   {
    "datum": "2026 m. lapkričio 10 d.",
    "titel": "Įmonės pavadinimas rodomas prie kiekvieno darbo",
    "tekst": "Darbuotojai prie kiekvieno darbo ir pranešimuose mato, kokiai įmonei dirba, net jei darbas vyksta atskiru adresu."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "pirmadienis",
   "antradienis",
   "trečiadienis",
   "ketvirtadienis",
   "penktadienis",
   "šeštadienis",
   "sekmadienis"
  ],
  "dagdelen": [
   {
    "naam": "rytas",
    "tijd": "6–12 val."
   },
   {
    "naam": "popietė",
    "tijd": "12–18 val."
   },
   {
    "naam": "vakaras",
    "tijd": "18–24 val."
   }
  ],
  "overig": "Kita",
  "pagina": {
   "titel": "Įmonės apžvalga",
   "eyebrow": "Įžvalgos",
   "subtitel": "Per kelias minutes suvesk personalą, išlaidas ir patalpas. Matysi, kiek kainuoja personalas, kiek patalpų tikrai reikia, kada judru ir ką galima pagerinti."
  },
  "tabs": {
   "label": "Įmonės apžvalgos skiltys",
   "resultaat": "Rezultatas",
   "gegevens": "Duomenys",
   "personeel": "Personalas",
   "ruimtes": "Patalpos",
   "bezetting": "Užimtumas"
  },
  "voortgang": {
   "titel": "Kiek išsamus tavo vaizdas?",
   "aria": "Įvestų duomenų išsamumas",
   "hint": "Pakanka apytikslio skaičiaus. Kuo daugiau įrašysi, tuo tikslesnes išvadas galėsime pateikti."
  },
  "balk": {
   "bewaar": "Išsaugoti",
   "bezig": "Saugoma…",
   "gewijzigd": "Turi dar neišsaugotų pakeitimų.",
   "klaar": "Viskas išsaugota.",
   "bewaard": "Išsaugota.",
   "fout": "Išsaugoti nepavyko. Netrukus pabandyk dar kartą.",
   "alleenLezen": "Šiuos duomenis gali tik peržiūrėti. Juos keičia administratorius arba vietinis vadovas."
  },
  "start": {
   "titel": "Pradėk nuo įmonės rūšies",
   "tekst": "Skiltyje „Duomenys“ pasirink, kokia tai įmonė, ir įkelk pavyzdinį rinkinį: tada atitinkamos patalpos ir personalo grupės jau bus įrašytos. Tu įrašai kiekius ir skaičius, o mes apskaičiuojame, kas iš to išplaukia.",
   "knop": "Į „Duomenys“"
  },
  "kpi": {
   "personeelPct": "Personalo išlaidos, % apyvartos",
   "kostenPerFte": "Išlaidos vienam etatui",
   "ruimtes": "Patalpos",
   "gemBezetting": "Vidutinis užimtumas",
   "omzetPerFte": "Apyvarta vienam etatui",
   "huurPct": "Nuoma, % apyvartos",
   "omzetPerM2": "Apyvarta už m²",
   "m2PerFte": "m² vienam etatui",
   "perJaar": "{bedrag} per metus",
   "doel": "tikslas {pct}%",
   "fte": "{n} et.",
   "m2Samen": "iš viso {n} m²",
   "vulPersoneelOmzet": "Įrašyk personalą ir apyvartą",
   "vulFte": "Skiltyje „Personalas“ įrašyk etatus",
   "vulOppervlakte": "Įrašyk plotą, kad matytum m²",
   "vulDrukte": "Skiltyje „Užimtumas“ įrašyk krūvį",
   "overOpen": "per darbo laiko dienos dalis; įrašyta patalpų rūšių: {n}",
   "kerncijfers": "Pagrindiniai rodikliai",
   "meer": "Daugiau rodiklių"
  },
  "signalen": {
   "kop": "Kas krenta į akis",
   "leeg": "Kol kas nieko ypatingo. Įrašyk daugiau, ir mes pažiūrėsime.",
   "aandacht": "Dėmesio",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Pridėk patalpas",
     "waarom": "Be patalpų nieko negalime pasakyti apie užimtumą ar išplanavimą. Skiltyje „Patalpos“ pasirink savo įmonės rūšies pavyzdinį rinkinį arba pridėk patalpas pats."
    },
    "geen-bezetting": {
     "titel": "Įrašyk, kada patalpos užimtos",
     "waarom": "Patalpų turi, bet dar neįrašei, kiek jos užimtos. Skiltyje „Užimtumas“ kiekvienai patalpai įrašyk procentą kiekvienai dienos daliai (pakanka apytikslio) – pamatysi, kur lieka laisvų pajėgumų."
    },
    "personeel-boven-doel": {
     "titel": "Personalo išlaidos {teveel} proc. punkto viršija tikslą",
     "waarom": "Personalo išlaidos sudaro {pct}% apyvartos, o tikslas – {doel}%. Peržiūrėk laiką, kai žmonių daugiau nei reikia (žr. grafiką žemiau), ir lankstaus darbo darbuotojus pasitelk tik judriu metu.",
     "waaromAnders": "Personalo išlaidos sudaro {pct}% apyvartos, o tikslas – {doel}%. Tai maždaug {bedrag} per metus. Peržiūrėk laiką, kai žmonių daugiau nei reikia (žr. grafiką žemiau), ir lankstaus darbo darbuotojus pasitelk tik judriu metu.",
     "actie": "Paskelbti darbą judriam metui"
    },
    "personeel-binnen-doel": {
     "titel": "Personalo išlaidos neviršija tikslo",
     "waarom": "{pct}% apyvartos, tikslas – {doel}%."
    },
    "personeel-doel": {
     "titel": "Personalo išlaidos sudaro {pct}% apyvartos",
     "waarom": "Skiltyje „Duomenys“ nustatyk šio procento tikslą – parodysime, ar esi virš jo, ar žemiau. Su kitomis įmonėmis nelyginame: rezultatas per daug priklauso nuo darbo pobūdžio."
    },
    "personeel-omzet": {
     "titel": "Įrašyk apyvartą, kad būtų apskaičiuotas personalo išlaidų procentas",
     "waarom": "Personalo duomenis turime, bet metinės apyvartos (ar biudžeto) dar ne. Be jos procento apskaičiuoti negalime."
    },
    "rustig": {
     "titel": "{naam}: vidutinis užimtumas {gemiddeld}%",
     "waarom": "Tai žemiau {grens}% ribos, kurią taikome, kol nenustatei tikslo. Gali dalytis patalpa su kitu skyriumi, planuoti joje kitą veiklą arba suteikti jai kitą paskirtį.",
     "waaromAnders": "Tai žemiau tavo {grens}% tikslo. Gali dalytis patalpa su kitu skyriumi, planuoti joje kitą veiklą arba suteikti jai kitą paskirtį.",
     "erbij": "Iš viso šios patalpos per tavo darbo laiką tuščios maždaug {uren} val. per savaitę."
    },
    "minder-nodig": {
     "titel": "{naam}: didžiausio krūvio metu reikia {nodig} iš {aantal}",
     "waarom": "Judriausias metas: {plek} (užimta {pct}%). Tuomet tuščių lieka {leeg}. Tai nereiškia, kad jų reikia atsisakyti: įvertink, ar galima paskirstyti pikus ir ar patalpą galima naudoti kitaip."
    },
    "vol": {
     "titel": "{naam}: {plek} užimta {pct}%",
     "waarom": "Šiuo metu beveik nelieka vietos užsitęsimui ar papildomam susitikimui. Pažiūrėk, ar galima dalį krūvio perkelti į ramesnes dienos dalis."
    },
    "spreiding": {
     "titel": "Krūvis per savaitę pasiskirstęs netolygiai",
     "waarom": "Judriausia dienos dalis: {piekPlek} ({piekPct}%), ramiausia: {dalPlek} ({dalPct}%); skirtumas – {verschil} proc. punkto. Jei piko metu reikia daugiau žmonių, o ramiu – mažiau, piko metu gali pasitelkti lankstaus darbo darbuotojus vietoj nuolatinio personalo.",
     "actie": "Paskelbti darbą piko metui"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² ploto vienam etatui",
     "waarom": "Turi {m2} m² patalpų ir {fte} et. Palygink šį skaičių su ankstesniais metais ar kita savo vieta; bendros normos nepateikiame."
    }
   }
  },
  "rooster": {
   "kop": "Kada judru",
   "uitleg": "Vidutinis visų patalpų užimtumas pagal dienos dalį. Tamsiau – judriau; brūkšnys reiškia, kad uždaryta arba neįrašyta.",
   "piekDal": "Judriausias metas: {piek} ({piekPct}%), ramiausias: {dal} ({dalPct}%).",
   "gesloten": "uždaryta arba neįrašyta",
   "bezet": "užimta {pct}%",
   "caption": "Vidutinis užimtumas pagal dieną ir dienos dalį"
  },
  "perRuimte": {
   "kop": "Pagal patalpas",
   "caption": "Kiekvienos patalpos užimtumas ir talpa",
   "ruimte": "Patalpa",
   "aantal": "Kiekis",
   "gemBezet": "Vid. užimta",
   "nodig": "Reikia piko metu",
   "leeg": "Tuščia piko metu",
   "uren": "Tuščios val. per savaitę",
   "noot": "Viskas, kas pateikta aukščiau, paremta tavo paties įrašytais duomenimis; su kitomis įmonėmis nelyginame."
  },
  "gegevens": {
   "bedrijfKop": "Kokia tai įmonė?",
   "soort": "Įmonės rūšis",
   "soortUitleg": "Pagal tai iš anksto įrašome patalpų ir personalo grupių pavadinimus. Kiekius ir skaičius įrašai tu.",
   "jaar": "Kurių metų tai skaičiai?",
   "voorbeeld": "Įkelti pavyzdinį rinkinį: {soort}",
   "vervangVraag": "Dabartinės patalpos ir personalo grupės bus pakeistos pavadinimais iš pavyzdinio rinkinio. Įrašyti kiekiai ir užimtumas bus prarasti. Tęsti?",
   "ja": "Taip, pakeisti",
   "nee": "Ne, palikti kaip yra",
   "geldKop": "Pinigai",
   "geldUitleg": "Per metus, sveikais eurais. Pakanka apytikslio skaičiaus.",
   "omzet": "Apyvarta arba biudžetas",
   "personeelskosten": "Visos personalo išlaidos",
   "personeelskostenUitleg": "Tik jei neįrašai jų pagal grupes skiltyje „Personalas“. Įskaičiuok darbdavio mokesčius.",
   "huur": "Patalpų nuoma",
   "perJaarEenheid": "€ per metus",
   "doelenKop": "Tavo tikslai",
   "doelenUitleg": "Ko nori pasiekti? Lyginame su tavo paties tikslu, ne su kitomis įmonėmis. Galima palikti tuščia.",
   "doelPersoneel": "Personalo išlaidų tikslas",
   "doelPersoneelEenheid": "% apyvartos",
   "doelBezetting": "Patalpų užimtumo tikslas",
   "doelBezettingEenheid": "% užimta",
   "doelBezettingUitleg": "Patalpos, kurių vidutinis užimtumas mažesnis, bus pažymėtos. Be tikslo taikome 40%.",
   "openKop": "Kada dirbate?",
   "openUitleg": "Pažymėk dienos dalis, kai patalpos naudojamos. Tik jos įskaičiuojamos į užimtumą.",
   "openCaption": "Darbo laiko dienos dalys pagal dieną",
   "openLabel": "{dag}, {deel}: dirbama"
  },
  "personeel": {
   "uitleg": "Personalo grupės su etatais (visos darbo dienos ekvivalentais) ir metinėmis išlaidomis, įskaitant darbdavio mokesčius. Žinai tik bendrą sumą? Įrašyk ją skiltyje „Duomenys“.",
   "groep": "Grupė",
   "fte": "Etatų skaičius",
   "kosten": "Išlaidos",
   "verwijder": "Pašalinti grupę {naam}",
   "leeg": "Grupių dar nėra. Pridėk vieną arba įkelk pavyzdinį rinkinį skiltyje „Duomenys“.",
   "voeg": "+ Pridėti grupę"
  },
  "ruimtes": {
   "uitleg": "Viena eilutė kiekvienai patalpų rūšiai. Turi 12 vienodų konsultacijų kabinetų? Tada viena eilutė, kiekis 12. Plotas – vienos patalpos. Skyrius ir aukštas padeda matyti, kaip viskas išdėstyta.",
   "naam": "Pavadinimas",
   "soort": "Rūšis",
   "soortUitleg": "Pavyzdžiui, konsultacijų kabinetas ar klasė",
   "aantal": "Kiekis",
   "m2": "Vienos patalpos plotas",
   "plekken": "Vietų vienoje patalpoje",
   "plekkenUitleg": "Kėdės, lovos ar darbo vietos",
   "afdeling": "Skyrius",
   "verdieping": "Aukštas",
   "notitie": "Pastaba",
   "notitieUitleg": "Pavyzdžiui: ribojasi su laukiamuoju",
   "verwijder": "Pašalinti patalpą {naam}",
   "leeg": "Patalpų dar nėra. Pridėk vieną arba skiltyje „Duomenys“ įkelk savo įmonės rūšies pavyzdinį rinkinį.",
   "voeg": "+ Pridėti patalpą",
   "nieuwNaam": "Nauja patalpa",
   "nieuweGroep": "Nauja grupė"
  },
  "bezetting": {
   "uitleg": "Kiek procentų (šios rūšies) patalpų vidutiniškai užimta kiekvienoje dienos dalyje? Pakanka apytikslio skaičiaus. Dienos dalių, kai nedirbate, nepildyk; jei tai netikslu, pažymėk jas skiltyje „Duomenys“.",
   "eerst": "Pirmiausia pridėk patalpų skiltyje „Patalpos“.",
   "ruimte": "Patalpa",
   "vul": "Visas darbo laiko dienos dalis užpildyti (%)",
   "vulKnop": "Užpildyti",
   "kopieer": "Kopijuoti į visas patalpas",
   "geenOpen": "Nepažymėta nė viena darbo laiko dienos dalis. Skiltyje „Duomenys“ pažymėk, kada dirbate.",
   "caption": "{naam}: užimtumas pagal dieną ir dienos dalį, procentais",
   "cel": "{naam}, {dag}, {deel}, užimta procentų{gesloten}",
   "gesloten": "(uždaryta)"
  }
 },
 "rondleiding": {
  "stap": "Žingsnis {n} iš {m}",
  "volgende": "Toliau",
  "vorige": "Atgal",
  "overslaan": "Praleisti",
  "klaar": "Baigta",
  "opnieuw": [
   "Apžvalginis turas po programėlę",
   "Kur viską rasti ir kaip tai veikia – keliais žingsniais."
  ],
  "stappen": {
   "welkom": [
    "Sveiki atvykę į ZekerFlex",
    "Keliais žingsniais parodysime, kur įmonė viską randa: darbų skelbimas, žmonių pasirinkimas, valandų tvirtinimas ir mokėjimas. Visada gali praleisti."
   ],
   "klus": [
    "Paskelbti darbą",
    "Spausk „Paskelbti darbą“, įrašyk, ką reikia atlikti, kada ir kur bei kokį įkainį siūlai. Tada jį matys tinkami darbuotojai. Visus savo darbus rasi skiltyje „Darbai“."
   ],
   "inplannen": [
    "Įtraukti į grafiką",
    "Atidaryk darbą skiltyje „Darbai“: ten matai, kas pateikė paraišką. Pasirink darbuotoją, kurį nori įtraukti į grafiką. Pirmiausia gali parašyti skiltyje „Pokalbiai“. Jei pasirinksi žmogų, o įmonė dar nepatikrinta, paprašysime kelių įmonės duomenų; pasirinkimas bus išsaugotas."
   ],
   "uren": [
    "Tvirtinti valandas",
    "Pasibaigus darbui darbuotojas pateikia valandas. Skiltyje „Tvirtinti valandas“ jas patvirtini arba pataisai. Sąskaitos išrašomos tik už patvirtintas valandas; ten gali įjungti automatinį tvirtinimą."
   ],
   "facturen": [
    "Sąskaitos ir mokėjimas",
    "Visos tavo sąskaitos yra skiltyje „Sąskaitos“. Mokėti galima internetu arba banko pavedimu; kaip – nurodyta sąskaitoje ir mokėjimo puslapyje."
   ],
   "chat": [
    "Pokalbiai su darbuotojais",
    "Per „Pokalbiai“ siunti žinutes, nuotraukas ir dokumentus, bendrini vietą, suplanuoji žinutę vėlesniam laikui arba sukuri susitikimą, į kurį žmonės gali registruotis."
   ],
   "hulp": [
    "Pagalba ir vadovai",
    "Ties klaustuku rasi dažniausiai užduodamus klausimus, naujienas, vadovus ir pokalbį su mūsų komanda. „Pagalbos centras“ yra ir meniu. Ten visada gali iš naujo pradėti turą."
   ]
  }
 },
 "kaart": {
  "title": "Tavo pirmasis darbas",
  "sub": "Liko žingsnių: {nog} iš {totaal}, apie {min} min.",
  "stepOf": "Žingsnis {n} iš {totaal}",
  "minutes": "± {min} min.",
  "minutesNul": "mes pranešime",
  "optional": "patarimas",
  "start": "Toliau"
 },
 "stappen": {
  "org": {
   "title": "Papasakok, kokia tai įmonė",
   "why": "Taip skelbiant naują darbą parodysime tinkamus kandidatus."
  },
  "adres": {
   "title": "Patvirtink darbo vietos adresą",
   "why": "Freelanceriai mato, kur dirbs, o mes apskaičiuojame jų kelionės laiką iki tavo adreso."
  },
  "profiel": {
   "title": "Peržiūrėk įmonės profilį",
   "why": "Įmonės pavadinimas, kontaktai ir logotipas: taip freelanceriai iškart mato, kas esi."
  },
  "email": {
   "title": "Patvirtink el. pašto adresą",
   "why": "Taip žinome, kad tai tavo adresas. Be patvirtinimo nesiunčiame pranešimų apie paraiškas ir valandas."
  },
  "klus": {
   "title": "Paskelbk pirmąjį darbą",
   "why": "Paskelbti darbą užtrunka kelias minutes. Jis iškart matomas, ir tavo regiono freelanceriai gali pateikti paraišką."
  },
  "reacties": {
   "title": "Peržiūrėk paraiškas į darbą",
   "why": "Kai freelanceris pateiks paraišką, gausi pranešimą. Matysi, kas tai, kaip dažnai atvykdavo ir kiek prašo."
  },
  "kiezen": {
   "title": "Pasirink freelancerį",
   "why": "Pasirink, ką nori įtraukti į grafiką. Tada paprašysime kelių įmonės duomenų, o tavo pasirinkimas bus išsaugotas."
  },
  "afronden": {
   "title": "Užbaik pradžią",
   "why": "Kai ką nors įtrauksi į grafiką, pradžia bus baigta."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planavimas",
   "uren": "Valandos",
   "werkers": "Mano darbuotojai",
   "regels": "Taisyklės ir sutartys",
   "cijfers": "Skaičiai",
   "chat": "Pokalbiai"
  },
  "tab": {
   "kalender": "Kalendorius",
   "week": "Savaitės grafikas",
   "planner": "Grafiko planuoklis",
   "agenda": "Darbotvarkė",
   "uren": "Tvirtinti",
   "inchecken": "Registracija su QR kodu",
   "favorieten": "Mėgstamiausi",
   "bewaard": "Išsaugoti",
   "geblokkeerd": "Užblokuoti",
   "compliance": "Atitiktis",
   "rapportages": "Ataskaitos",
   "inkaart": "Įmonės apžvalga",
   "berichten": "Žinutės",
   "assistent": "Asistentas"
  }
 },
 "melding": {
  "tegenbodTitel": "Naujas priešpasiūlymas",
  "tegenbodBody": "{naam} siūlo € {tarief}/val. už {dienst}.",
  "reactieTitel": "Nauja paraiška",
  "reactieBody": "{naam} nori dirbti: {dienst}. Pasirink prieš darbo pradžią.",
  "urenEen": "Tvirtintinas valandų lapas: {n}",
  "urenMeer": "Tvirtintini valandų lapai: {n}",
  "urenBody": "Patvirtink, kad būtų galima pradėti išmokėjimą darbuotojams.",
  "nietVolTitel": "Pamaina dar neužpildyta",
  "nietVolBody": "{dienst}: laisvų vietų – {vrij}, pradžia po {uren} val."
 },
 "aanbreng": {
  "tipVan": "Registruojiesi pagal {naam}, ZekerFlex darbuotojo, patarimą.",
  "tipVanWerker": "Registruojiesi pagal ZekerFlex darbuotojo patarimą."
 }
};
