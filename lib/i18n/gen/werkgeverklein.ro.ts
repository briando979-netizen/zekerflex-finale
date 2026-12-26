// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: ebb98a3b5ee194bd42a7427a40b524879705afec0234f69d43d95548ad8c8a9c
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "ro",
  "gemaakt": "2026-12-26T00:22:22.433Z",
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
  "knop": "Ajutor",
  "titel": "Centru de ajutor",
  "onder": "Tot ce îți trebuie ca să lucrezi bine cu ZekerFlex",
  "zoek": "Ce cauți?",
  "sluit": "Închide",
  "terug": "Înapoi",
  "tabs": {
   "home": "Acasă",
   "hulp": "Ajutor",
   "nieuws": "Noutăți"
  },
  "home": {
   "vragen": [
    "Întrebări frecvente",
    "Răspunsuri rapide la ce întreabă companiile cel mai des"
   ],
   "handleidingen": [
    "Ghiduri",
    "Explicate pas cu pas în baza noastră de cunoștințe"
   ],
   "chat": [
    "Scrie-ne în chat",
    "Contact direct cu echipa noastră"
   ],
   "mail": [
    "Trimite-ne e-mail",
    "Ceva nu merge? Te ajutăm."
   ],
   "feedback": [
    "Trimite-ne feedback",
    "Ce se poate îmbunătăți? Citim totul."
   ],
   "community": [
    "Comunitatea ZekerFlex",
    "Noutăți, întrebări și idei în grupul nostru"
   ],
   "status": {
    "titel": "Status",
    "ok": "Totul funcționează cum trebuie",
    "traag": "O parte funcționează mai lent decât de obicei",
    "storing": "Există o defecțiune; lucrăm la ea",
    "onbekend": "Verifică dacă totul funcționează"
   }
  },
  "hulp": {
   "titel": "Întrebări frecvente",
   "leeg": "Niciun răspuns găsit pentru „{q}”.",
   "vraagHet": "Întreabă în chat",
   "alles": "Toate întrebările frecvente pe site"
  },
  "feedback": {
   "titel": "Trimite-ne feedback",
   "uitleg": "Ce părere ai despre ZekerFlex pentru companii? Ce lipsește sau ce nu e practic? Mesajul tău ajunge la echipa noastră.",
   "veld": "Feedbackul tău",
   "plaatshouder": "De ex. aș vrea o privire de ansamblu asupra…",
   "stuur": "Trimite",
   "bezig": "Se trimite…",
   "klaar": "Mulțumim! Echipa noastră citește mesajul tău.",
   "fout": "Trimiterea nu a reușit. Încearcă din nou în scurt timp.",
   "teKort": "Scrie puțin mai mult, ca să te înțelegem mai bine."
  },
  "nieuws": {
   "titel": "Nou în aplicație",
   "nieuw": "Nou"
  },
  "rondleiding": [
   "Tur prin aplicație",
   "Unde găsești totul și cum funcționează, în câțiva pași."
  ],
  "kennis": {
   "titel": "Din baza de cunoștințe",
   "alles": "Centrul de ajutor pentru angajatori pe site"
  },
  "vragen": [
   {
    "v": "Cum public un job?",
    "a": "Pe Pagina de start alege butonul Publică un job. Completează ce trebuie făcut, când și unde și ce tarif oferi. Apoi lucrătorii potriviți pentru job îl văd și pot aplica.",
    "link": {
     "label": "Publică un job"
    }
   },
   {
    "v": "De ce cere ZekerFlex datele companiei mele?",
    "a": "Să publici un job și să vezi aplicările se poate imediat, fără verificare; pe Pagina de start vezi cât ai parcurs. Când alegi un freelancer, îți cerem câteva date în plus: numărul KVK (în afara Țărilor de Jos, codul TVA sau numărul de înregistrare), numele companiei, o persoană de contact și cine semnează contractul. Astfel lucrătorii știu că ești o companie reală. Alegerea ta se păstrează și primești o notificare de îndată ce poți programa.",
    "link": {
     "label": "Către Pagina de start"
    }
   },
   {
    "v": "Cum aleg pe cine programez?",
    "a": "Deschide jobul în Joburi. Acolo vezi cine a aplicat. Alege lucrătorul pe care vrei să-l programezi. Poți să-i trimiți mai întâi un mesaj în Chat.",
    "link": {
     "label": "Către Joburi"
    }
   },
   {
    "v": "Pot chema din nou lucrătorii de care sunt mulțumit?",
    "a": "Salvează-i la Favoriți. În plus, lucrătorii care te urmăresc primesc imediat o notificare când publici un job nou.",
    "link": {
     "label": "Către Favoriți"
    }
   },
   {
    "v": "Cum aprob orele?",
    "a": "După un job, lucrătorul își trimite orele. La Aprobă orele vezi ce așteaptă. Se facturează doar orele aprobate. Nu vrei să apeși de fiecare dată? Activează acolo aprobarea automată.",
    "link": {
     "label": "Către Aprobă orele"
    }
   },
   {
    "v": "Unde găsesc facturile și cum le plătesc?",
    "a": "La Facturi găsești toate facturile. Pe factură și pe pagina de plată scrie cum plătești, inclusiv prin transfer bancar. Dacă transferi banii, ZekerFlex marchează factura ca plătită de îndată ce suma intră în cont.",
    "link": {
     "label": "Către Facturi"
    }
   },
   {
    "v": "Cum obțin repede o imagine asupra costurilor cu personalul și a spațiilor?",
    "a": "Deschide Prezentare companie. Alege tipul de companie, încarcă setul exemplu și completează cifrele: personalul cu FTE și costuri, spațiile (de exemplu numărul de cabinete) și cât de ocupate sunt pe fiecare parte a zilei. Vezi apoi procentul costurilor cu personalul, câte spații îți trebuie cu adevărat în momentul cel mai aglomerat, când e aglomerat și când e liniște și ce înseamnă asta pentru amenajare și folosirea personalului.",
    "link": {
     "label": "Către Prezentare companie"
    }
   },
   {
    "v": "Cum contactez un lucrător?",
    "a": "Prin Chat. Pe lângă text, trimiți fotografii și documente, partajezi o locație (și live), programezi un mesaj pentru mai târziu și creezi un eveniment la care oamenii se pot înscrie.",
    "link": {
     "label": "Către Chat"
    }
   },
   {
    "v": "Se poate conecta și un coleg?",
    "a": "Da. Invită-ți colegii pe pagina Echipă. Ei se conectează cu propriul cont.",
    "link": {
     "label": "Către Echipă"
    }
   },
   {
    "v": "Cum blochez un lucrător?",
    "a": "La Blocați administrezi lucrătorii pe care nu mai vrei să-i vezi la joburile tale. Un lucrător blocat nu poate începe nici o conversație nouă cu tine.",
    "link": {
     "label": "Către Blocați"
    }
   },
   {
    "v": "Unde găsesc contractele-model?",
    "a": "La Contracte sunt contractele pe care le poți folosi, iar la Conformitate vezi ce trebuie să rezolvi pentru lucrători în situația ta.",
    "link": {
     "label": "Către Contracte"
    }
   },
   {
    "v": "Cum primesc notificări?",
    "a": "Clopoțelul de sus arată ce e nou, de exemplu o aplicare la un job sau ore în așteptare. Activează notificările pe telefon în Setări și le primești și când ZekerFlex e închis.",
    "link": {
     "label": "Către Setări"
    }
   },
   {
    "v": "Ceva nu merge bine cu un lucrător sau cu un job. Cine mă ajută?",
    "a": "Trimite-ne un mesaj prin Scrie-ne în chat; te ajutăm cât mai repede. E vorba de jobul în sine, de ex. ore sau adresă? Atunci trimite un mesaj lucrătorului în Chat.",
    "link": {
     "label": "Scrie-ne în chat"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 noiembrie 2026",
    "titel": "Nou: Prezentare companie",
    "tekst": "Introdu personalul, costurile și spațiile în câteva minute. Vezi procentul costurilor cu personalul, câte spații îți trebuie cu adevărat în momentul cel mai aglomerat, când sunt ocupate și unde poți îmbunătăți.",
    "link": {
     "label": "Către Prezentare companie"
    }
   },
   {
    "datum": "15 noiembrie 2026",
    "titel": "Mai multe posibilități în chat",
    "tekst": "Trimite stickere, partajează locația live (15 minute, 1 oră sau 8 ore), programează un mesaj pentru mai târziu, pune un status de 24 de ore, trimite un contact ca fișă și creează un eveniment la care oamenii se pot înscrie. Le găsești pe toate în Chat.",
    "link": {
     "label": "Către Chat"
    }
   },
   {
    "datum": "14 noiembrie 2026",
    "titel": "Plată prin transfer bancar",
    "tekst": "Pe factură și pe pagina de plată scrie acum și cum plătești prin transfer bancar. După ce suma intră în cont, ZekerFlex marchează factura ca plătită.",
    "link": {
     "label": "Către Facturi"
    }
   },
   {
    "datum": "14 noiembrie 2026",
    "titel": "Jobul tău se păstrează la înscriere",
    "tekst": "Dacă începi un job înainte să ai cont, îl găsești pregătit după înscriere. Nu trebuie să-l completezi din nou."
   },
   {
    "datum": "10 noiembrie 2026",
    "titel": "Numele companiei apare la fiecare job",
    "tekst": "Lucrătorii văd la fiecare job și în notificări pentru ce companie lucrează, chiar dacă jobul are o adresă separată."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "luni",
   "marți",
   "miercuri",
   "joi",
   "vineri",
   "sâmbătă",
   "duminică"
  ],
  "dagdelen": [
   {
    "naam": "dimineață",
    "tijd": "de la 6 la 12"
   },
   {
    "naam": "după-amiază",
    "tijd": "de la 12 la 18"
   },
   {
    "naam": "seară",
    "tijd": "de la 18 la 24"
   }
  ],
  "overig": "Altele",
  "pagina": {
   "titel": "Prezentare companie",
   "eyebrow": "Perspectivă",
   "subtitel": "Introdu personalul, costurile și spațiile în câteva minute. Vezi cât te costă personalul, câte spații îți trebuie cu adevărat, când e aglomerat și ce poți îmbunătăți."
  },
  "tabs": {
   "label": "Secțiuni din Prezentare companie",
   "resultaat": "Rezultat",
   "gegevens": "Date",
   "personeel": "Personal",
   "ruimtes": "Spații",
   "bezetting": "Grad de ocupare"
  },
  "voortgang": {
   "titel": "Cât de completă e imaginea ta?",
   "aria": "Gradul de completare a datelor introduse",
   "hint": "O estimare e suficientă. Cu cât completezi mai mult, cu atât putem spune mai precis."
  },
  "balk": {
   "bewaar": "Salvează",
   "bezig": "Se salvează…",
   "gewijzigd": "Ai modificări încă nesalvate.",
   "klaar": "Totul este salvat.",
   "bewaard": "Salvat.",
   "fout": "Salvarea nu a reușit. Încearcă din nou în scurt timp.",
   "alleenLezen": "Poți vedea aceste date. Un administrator sau manager local le poate modifica."
  },
  "start": {
   "titel": "Începe cu tipul companiei",
   "tekst": "La Date alege ce fel de companie ai și încarcă un set exemplu: spațiile și grupele de personal potrivite apar deja. Tu completezi numerele și cifrele; noi calculăm ce rezultă.",
   "knop": "Către Date"
  },
  "kpi": {
   "personeelPct": "Costuri cu personalul, % din cifra de afaceri",
   "kostenPerFte": "Cost pe FTE",
   "ruimtes": "Spații",
   "gemBezetting": "Grad mediu de ocupare",
   "omzetPerFte": "Cifră de afaceri pe FTE",
   "huurPct": "Chirie, % din cifra de afaceri",
   "omzetPerM2": "Cifră de afaceri pe m²",
   "m2PerFte": "m² pe FTE",
   "perJaar": "{bedrag} pe an",
   "doel": "țintă {pct}%",
   "fte": "{n} FTE",
   "m2Samen": "{n} m² în total",
   "vulPersoneelOmzet": "Completează personalul și cifra de afaceri",
   "vulFte": "Completează FTE la Personal",
   "vulOppervlakte": "Completează suprafața pentru m²",
   "vulDrukte": "Completează aglomerația la Grad de ocupare",
   "overOpen": "pe părțile de zi deschise, {n} tip(uri) de spații completate",
   "kerncijfers": "Cifre cheie",
   "meer": "Mai multe cifre"
  },
  "signalen": {
   "kop": "Ce iese în evidență",
   "leeg": "Încă nimic deosebit. Completează mai mult și ne uităm împreună.",
   "aandacht": "Atenție",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Adaugă spațiile tale",
     "waarom": "Fără spații nu putem spune nimic despre ocupare sau împărțire. La Spații alege un set exemplu pentru tipul tău de companie sau adaugă-le singur."
    },
    "geen-bezetting": {
     "titel": "Completează când sunt ocupate spațiile",
     "waarom": "Ai spații, dar nu ai completat încă cât de pline sunt. La Grad de ocupare pune pentru fiecare spațiu un procent pe fiecare parte a zilei (o estimare e suficientă), ca să vezi unde rămâne capacitate."
    },
    "personeel-boven-doel": {
     "titel": "Costurile cu personalul sunt cu {teveel} puncte procentuale peste ținta ta",
     "waarom": "Costurile cu personalul sunt {pct}% din cifra de afaceri, ținta ta este {doel}%. Uită-te la momentele în care sunt mai mulți oameni decât e nevoie (vezi orarul de mai jos) și folosește lucrători flexibili doar în momentele aglomerate.",
     "waaromAnders": "Costurile cu personalul sunt {pct}% din cifra de afaceri, ținta ta este {doel}%. Adică aproximativ {bedrag} pe an. Uită-te la momentele în care sunt mai mulți oameni decât e nevoie (vezi orarul de mai jos) și folosește lucrători flexibili doar în momentele aglomerate.",
     "actie": "Publică un job pentru un moment aglomerat"
    },
    "personeel-binnen-doel": {
     "titel": "Costurile cu personalul sunt în ținta ta",
     "waarom": "{pct}% din cifra de afaceri, ținta ta este {doel}%."
    },
    "personeel-doel": {
     "titel": "Costurile cu personalul sunt {pct}% din cifra de afaceri",
     "waarom": "La Date stabilește o țintă pentru acest procent și îți arătăm dacă ești peste sau sub ea. Nu facem comparații cu alte companii: rezultatul depinde prea mult de tipul activității tale."
    },
    "personeel-omzet": {
     "titel": "Completează cifra de afaceri pentru procentul costurilor cu personalul",
     "waarom": "Avem personalul, dar încă nu avem cifra de afaceri (sau bugetul) pe an. Fără ea nu putem calcula procentul."
    },
    "rustig": {
     "titel": "{naam} este ocupat în medie {gemiddeld}%",
     "waarom": "Este sub limita de {grens}% pe care o folosim cât timp nu stabilești o țintă. Poți împărți folosirea cu alt departament, poți planifica acolo alte activități sau poți da spațiului altă destinație.",
     "waaromAnders": "Este sub ținta ta de {grens}%. Poți împărți folosirea cu alt departament, poți planifica acolo alte activități sau poți da spațiului altă destinație.",
     "erbij": "Împreună, aceste spații stau goale aproximativ {uren} ore pe săptămână în programul tău de lucru."
    },
    "minder-nodig": {
     "titel": "{naam}: în momentul cel mai aglomerat ai nevoie de {nodig} din {aantal}",
     "waarom": "Momentul cel mai aglomerat este {plek} ({pct}% ocupat). Atunci rămân goale {leeg}. Asta nu înseamnă că trebuie să dispară: verifică dacă poți distribui vârfurile și folosi spațiul altfel."
    },
    "vol": {
     "titel": "{naam}: {plek}, ocupare {pct}%",
     "waarom": "În acest moment aproape nu rămâne loc pentru întârzieri sau o programare în plus. Vezi dacă poți distribui acest moment pe părți de zi mai liniștite."
    },
    "spreiding": {
     "titel": "Aglomerația este repartizată inegal în săptămână",
     "waarom": "Cea mai aglomerată parte a zilei este {piekPlek} ({piekPct}%), cea mai liniștită {dalPlek} ({dalPct}%): diferență de {verschil} puncte procentuale. Dacă la vârf ai nevoie de mai mulți oameni și în rest de mai puțini, poți folosi lucrători flexibili la vârf în locul personalului permanent.",
     "actie": "Publică un job pentru vârf"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² de spațiu pe FTE",
     "waarom": "Ai {m2} m² de spații și {fte} FTE. Compară acest număr cu un an anterior sau cu altă locație a ta; nu dăm o normă generală."
    }
   }
  },
  "rooster": {
   "kop": "Când e aglomerat",
   "uitleg": "Gradul mediu de ocupare al tuturor spațiilor tale pe părți de zi. Mai închis înseamnă mai aglomerat; o liniuță înseamnă închis sau necompletat.",
   "piekDal": "Momentul cel mai aglomerat este {piek} ({piekPct}%), cel mai liniștit {dal} ({dalPct}%).",
   "gesloten": "închis sau necompletat",
   "bezet": "{pct}% ocupat",
   "caption": "Grad mediu de ocupare pe zi și parte a zilei"
  },
  "perRuimte": {
   "kop": "Pe spațiu",
   "caption": "Ocupare și capacitate pe spațiu",
   "ruimte": "Spațiu",
   "aantal": "Număr",
   "gemBezet": "Ocupare medie",
   "nodig": "Necesar la vârf",
   "leeg": "Goale la vârf",
   "uren": "Ore goale pe săptămână",
   "noot": "Totul de mai sus provine din ce ai completat tu; nu comparăm cu alte companii."
  },
  "gegevens": {
   "bedrijfKop": "Ce fel de companie este?",
   "soort": "Tipul companiei",
   "soortUitleg": "Cu el completăm dinainte numele spațiilor și grupele de personal. Numerele și cifrele le completezi tu.",
   "jaar": "Pentru ce an sunt cifrele?",
   "voorbeeld": "Încarcă setul exemplu pentru {soort}",
   "vervangVraag": "Spațiile și grupele de personal actuale vor fi înlocuite cu numele din setul exemplu. Numerele și ocuparea completate se pierd. Continui?",
   "ja": "Da, înlocuiește",
   "nee": "Nu, lasă așa cum este",
   "geldKop": "Bani",
   "geldUitleg": "Pe an, în euro întregi. O estimare e suficientă.",
   "omzet": "Cifră de afaceri sau buget",
   "personeelskosten": "Costuri totale cu personalul",
   "personeelskostenUitleg": "Doar dacă nu le completezi pe grupe la Personal. Include contribuțiile angajatorului.",
   "huur": "Chiria spațiilor",
   "perJaarEenheid": "€ pe an",
   "doelenKop": "Țintele tale",
   "doelenUitleg": "Unde vrei să ajungi? Comparăm cu ținta ta, nu cu alte companii. Poți lăsa necompletat.",
   "doelPersoneel": "Ținta pentru costurile cu personalul",
   "doelPersoneelEenheid": "% din cifra de afaceri",
   "doelBezetting": "Ținta pentru ocuparea spațiilor",
   "doelBezettingEenheid": "% ocupat",
   "doelBezettingUitleg": "Spațiile cu ocupare medie mai mică primesc un semnal. Fără țintă folosim 40%.",
   "openKop": "Când ești deschis?",
   "openUitleg": "Bifează părțile de zi în care spațiile sunt folosite. Doar acestea se iau în calcul la ocupare.",
   "openCaption": "Părți de zi deschise pentru fiecare zi",
   "openLabel": "{dag} {deel} deschis"
  },
  "personeel": {
   "uitleg": "Grupe de personal cu FTE (echivalent normă întreagă) și cât costă pe an, inclusiv contribuțiile angajatorului. Știi doar totalul? Completează-l la Date.",
   "groep": "Grupă",
   "fte": "Număr de FTE",
   "kosten": "Costuri",
   "verwijder": "Șterge grupa {naam}",
   "leeg": "Încă nu ai grupe. Adaugă una sau încarcă un set exemplu la Date.",
   "voeg": "+ Adaugă grupă"
  },
  "ruimtes": {
   "uitleg": "Un rând pentru fiecare tip de spațiu. Ai 12 cabinete identice? Atunci un rând cu numărul 12. Suprafața este a unui singur spațiu. Departamentul și etajul ajută să vezi cum e totul organizat.",
   "naam": "Nume",
   "soort": "Tip",
   "soortUitleg": "De exemplu cabinet sau sală de clasă",
   "aantal": "Număr",
   "m2": "Suprafață pe spațiu",
   "plekken": "Locuri pe spațiu",
   "plekkenUitleg": "Scaune, paturi sau posturi de lucru",
   "afdeling": "Departament",
   "verdieping": "Etaj",
   "notitie": "Notiță",
   "notitieUitleg": "De exemplu: lângă sala de așteptare",
   "verwijder": "Șterge spațiul {naam}",
   "leeg": "Încă nu ai spații. Adaugă unul sau încarcă un set exemplu pentru tipul tău de companie la Date.",
   "voeg": "+ Adaugă spațiu",
   "nieuwNaam": "Spațiu nou",
   "nieuweGroep": "Grupă nouă"
  },
  "bezetting": {
   "uitleg": "Ce procent din spații (de acest tip) este ocupat în medie în fiecare parte a zilei? O estimare e suficientă. Părțile de zi în care nu ești deschis nu le completezi; dacă nu e corect, marchează-le deschise la Date.",
   "eerst": "Adaugă mai întâi spații la Spații.",
   "ruimte": "Spațiu",
   "vul": "Completează toate părțile de zi deschise cu (%)",
   "vulKnop": "Completează",
   "kopieer": "Copiază la toate spațiile",
   "geenOpen": "Nu e marcată nicio parte de zi deschisă. La Date stabilește când ești deschis.",
   "caption": "Ocuparea pentru {naam} pe zi și parte a zilei, în procente",
   "cel": "{naam}, {dag} {deel}, procent ocupat{gesloten}",
   "gesloten": "(închis)"
  }
 },
 "rondleiding": {
  "stap": "Pasul {n} din {m}",
  "volgende": "Următorul",
  "vorige": "Anterior",
  "overslaan": "Omite",
  "klaar": "Gata",
  "opnieuw": [
   "Tur prin aplicație",
   "Unde găsești totul și cum funcționează, în câțiva pași."
  ],
  "stappen": {
   "welkom": [
    "Bun venit la ZekerFlex",
    "În câțiva pași îți arătăm unde găsești totul ca firmă: publicarea joburilor, alegerea oamenilor, aprobarea orelor și plata. Poți omite oricând."
   ],
   "klus": [
    "Publicarea unui job",
    "Alege Publică un job, completează ce trebuie făcut, când și unde și ce tarif oferi. Apoi lucrătorii potriviți îl văd. Toate joburile sunt în Joburi."
   ],
   "inplannen": [
    "Programează pe cineva",
    "Deschide un job în Joburi: acolo vezi cine a aplicat. Alege lucrătorul pe care vrei să-l programezi. Poți trimite mai întâi un mesaj în Chat. Dacă alegi pe cineva și compania ta nu e încă verificată, îți cerem întâi câteva date despre companie; alegerea ta se păstrează."
   ],
   "uren": [
    "Aprobă orele",
    "După un job, lucrătorul își trimite orele. La Aprobă orele le aprobi sau le corectezi. Se facturează doar orele aprobate; aprobarea automată o poți activa acolo."
   ],
   "facturen": [
    "Facturi și plată",
    "La Facturi găsești toate facturile. Poți plăti online sau prin transfer bancar; cum anume scrie pe factură și pe pagina de plată."
   ],
   "chat": [
    "Chat cu lucrătorii",
    "Prin Chat trimiți mesaje, fotografii și documente, partajezi o locație, programezi un mesaj pentru mai târziu sau creezi un eveniment la care oamenii se pot înscrie."
   ],
   "hulp": [
    "Ajutor și ghiduri",
    "La semnul de întrebare găsești întrebări frecvente, noutăți, ghiduri și chatul cu echipa noastră. Centrul de ajutor este și în meniu. De acolo poți relua oricând turul."
   ]
  }
 },
 "kaart": {
  "title": "Primul tău job",
  "sub": "Încă {nog} din {totaal} pași, aproximativ {min} min.",
  "stepOf": "Pasul {n} din {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "îți dăm de știre",
  "optional": "pont",
  "start": "Continuă"
 },
 "stappen": {
  "org": {
   "title": "Spune-ne ce fel de companie ești",
   "why": "Astfel îți arătăm candidații potriviți la un job nou."
  },
  "adres": {
   "title": "Confirmă adresa locului de muncă",
   "why": "Freelancerii văd unde vin să lucreze, iar noi calculăm timpul lor de deplasare până la adresa ta."
  },
  "profiel": {
   "title": "Verifică profilul companiei",
   "why": "Numele companiei, date de contact și logo: așa văd freelancerii imediat cine ești."
  },
  "email": {
   "title": "Confirmă adresa de e-mail",
   "why": "Astfel știm că e adresa ta. Fără confirmare nu trimitem notificări despre aplicări și ore."
  },
  "klus": {
   "title": "Publică primul tău job",
   "why": "Publicarea unui job durează câteva minute. Apare imediat live, iar freelancerii din regiunea ta pot aplica la el."
  },
  "reacties": {
   "title": "Vezi aplicările la jobul tău",
   "why": "De îndată ce un freelancer aplică, primești o notificare. Vezi cine este, de câte ori s-a prezentat și ce cere."
  },
  "kiezen": {
   "title": "Alege un freelancer",
   "why": "Alege pe cine vrei să programezi. Îți mai cerem apoi câteva date despre companie, iar alegerea ta se păstrează."
  },
  "afronden": {
   "title": "Finalizează startul",
   "why": "De îndată ce ai programat pe cineva, startul tău e gata."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planificare",
   "uren": "Ore",
   "werkers": "Lucrătorii mei",
   "regels": "Reguli și contracte",
   "cijfers": "Cifre",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Calendar",
   "week": "Orar săptămânal",
   "planner": "Planificator de ture",
   "agenda": "Agendă",
   "uren": "Aprobare",
   "inchecken": "Check-in cu cod QR",
   "favorieten": "Favoriți",
   "bewaard": "Salvate",
   "geblokkeerd": "Blocați",
   "compliance": "Conformitate",
   "rapportages": "Rapoarte",
   "inkaart": "Prezentare companie",
   "berichten": "Mesaje",
   "assistent": "Asistent"
  }
 },
 "melding": {
  "tegenbodTitel": "Contraofertă nouă",
  "tegenbodBody": "{naam} oferă € {tarief}/h pentru {dienst}.",
  "reactieTitel": "Aplicare nouă",
  "reactieBody": "{naam} vrea să facă {dienst}. Alege înainte să înceapă jobul.",
  "urenEen": "{n} foaie de pontaj de aprobat",
  "urenMeer": "{n} foi de pontaj de aprobat",
  "urenBody": "Aprobă-le, ca plata lucrătorilor tăi să poată porni.",
  "nietVolTitel": "Tura încă nu e completă",
  "nietVolBody": "{dienst}: {vrij} loc(uri) liber(e), începe în {uren} ore."
 },
 "aanbreng": {
  "tipVan": "Te înscrii printr-un pont de la {naam}, un lucrător ZekerFlex.",
  "tipVanWerker": "Te înscrii printr-un pont de la un lucrător ZekerFlex."
 }
};
