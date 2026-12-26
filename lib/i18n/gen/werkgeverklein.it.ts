// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 9b6f7535f4d9f0decaa1123ed2f42015432b6b99d2b031470d46a1da19b07465
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "it",
  "gemaakt": "2026-12-26T00:21:41.388Z",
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
  "knop": "Aiuto",
  "titel": "Centro assistenza",
  "onder": "Tutto ciò che serve per lavorare bene con ZekerFlex",
  "zoek": "Cosa stai cercando?",
  "sluit": "Chiudi",
  "terug": "Indietro",
  "tabs": {
   "home": "Home",
   "hulp": "Aiuto",
   "nieuws": "Novità"
  },
  "home": {
   "vragen": [
    "Domande frequenti",
    "Risposte rapide a ciò che le aziende chiedono più spesso"
   ],
   "handleidingen": [
    "Guide",
    "Spiegate passo dopo passo nella nostra base di conoscenza"
   ],
   "chat": [
    "Chatta con noi",
    "Contatto diretto con il nostro team"
   ],
   "mail": [
    "Scrivici",
    "Qualcosa non va? Ti aiutiamo."
   ],
   "feedback": [
    "Dacci il tuo parere",
    "Cosa possiamo migliorare? Leggiamo tutto."
   ],
   "community": [
    "Community ZekerFlex",
    "Novità, domande e idee nel nostro gruppo"
   ],
   "status": {
    "titel": "Stato",
    "ok": "Tutto funziona come dovrebbe",
    "traag": "Una parte è più lenta del normale",
    "storing": "C'è un guasto; ci stiamo lavorando",
    "onbekend": "Controlla se tutto funziona"
   }
  },
  "hulp": {
   "titel": "Domande frequenti",
   "leeg": "Nessuna risposta trovata per “{q}”.",
   "vraagHet": "Fai la tua domanda in chat",
   "alles": "Tutte le domande frequenti sul sito"
  },
  "feedback": {
   "titel": "Dacci il tuo parere",
   "uitleg": "Cosa pensi di ZekerFlex per le aziende? Cosa manca, o cosa non è comodo? Il tuo messaggio arriva al nostro team.",
   "veld": "Il tuo parere",
   "plaatshouder": "Es. vorrei una panoramica di…",
   "stuur": "Invia",
   "bezig": "Invio…",
   "klaar": "Grazie! Il nostro team legge il tuo messaggio.",
   "fout": "Invio non riuscito. Riprova tra poco.",
   "teKort": "Scrivi un po' di più, così ti capiamo meglio."
  },
  "nieuws": {
   "titel": "Novità nell'app",
   "nieuw": "Nuovo"
  },
  "rondleiding": [
   "Tour dell'app",
   "Dove trovi tutto e come funziona, in pochi passaggi."
  ],
  "kennis": {
   "titel": "Dalla base di conoscenza",
   "alles": "Centro assistenza per datori di lavoro sul sito"
  },
  "vragen": [
   {
    "v": "Come pubblico un lavoro?",
    "a": "In Il tuo avvio scegli il pulsante Pubblica un lavoro. Indica cosa c'è da fare, quando e dove, e quale tariffa offri. Poi i lavoratori adatti al lavoro lo vedono e possono candidarsi.",
    "link": {
     "label": "Pubblica un lavoro"
    }
   },
   {
    "v": "Perché ZekerFlex mi chiede i dati della mia azienda?",
    "a": "Pubblicare un lavoro e vedere le candidature si può fare subito, senza controlli; in Il tuo avvio vedi a che punto sei. Quando scegli un freelance ti chiediamo ancora qualche dato: il tuo numero KVK (fuori dai Paesi Bassi il tuo numero IVA o di registrazione), il nome della tua azienda, un referente e chi firma il contratto. Così i lavoratori sanno che sei un'azienda vera. La tua scelta viene salvata e ricevi una notifica appena puoi pianificare.",
    "link": {
     "label": "Vai a Il tuo avvio"
    }
   },
   {
    "v": "Come scelgo chi pianificare?",
    "a": "Apri il lavoro in Lavori. Lì vedi chi si è candidato. Scegli il lavoratore che vuoi pianificare. Prima puoi mandargli un messaggio nella Chat.",
    "link": {
     "label": "Vai a Lavori"
    }
   },
   {
    "v": "Posso richiamare i lavoratori di cui sono soddisfatto?",
    "a": "Salvali in Preferiti. I lavoratori che ti seguono ricevono inoltre subito una notifica quando pubblichi un nuovo lavoro.",
    "link": {
     "label": "Vai a Preferiti"
    }
   },
   {
    "v": "Come approvo le ore?",
    "a": "Al termine di un lavoro il lavoratore invia le sue ore. In Approva ore vedi cosa è in attesa. Vengono fatturate solo le ore approvate. Non vuoi cliccare ogni volta? Attiva lì l'approvazione automatica.",
    "link": {
     "label": "Vai a Approva ore"
    }
   },
   {
    "v": "Dove trovo le mie fatture e come le pago?",
    "a": "In Fatture trovi tutte le tue fatture. Sulla fattura e sulla pagina di pagamento è indicato come pagare, anche con bonifico. Se fai un bonifico, ZekerFlex segna la fattura come pagata appena l'importo è accreditato.",
    "link": {
     "label": "Vai a Fatture"
    }
   },
   {
    "v": "Come ottengo rapidamente una panoramica dei costi del personale e dei miei spazi?",
    "a": "Apri Panoramica azienda. Scegli il tipo di azienda, carica il set di esempio e inserisci i tuoi numeri: personale con fte e costi, i tuoi spazi (per esempio il numero di ambulatori) e quanto sono pieni per fascia della giornata. Vedrai la percentuale dei costi del personale, quanti spazi ti servono davvero nel momento di punta, quando c'è affluenza e quando c'è calma, e cosa significa per l'allestimento e l'organico.",
    "link": {
     "label": "Vai a Panoramica azienda"
    }
   },
   {
    "v": "Come contatto un lavoratore?",
    "a": "Tramite Chat. Oltre al testo puoi inviare foto e documenti, condividere una posizione (anche in tempo reale), programmare un messaggio per più tardi e creare un appuntamento a cui le persone possono iscriversi.",
    "link": {
     "label": "Vai a Chat"
    }
   },
   {
    "v": "Anche un collega può accedere?",
    "a": "Sì. Invita i tuoi colleghi dalla pagina Team. Accedono con il loro account.",
    "link": {
     "label": "Vai a Team"
    }
   },
   {
    "v": "Come blocco un lavoratore?",
    "a": "In Bloccati gestisci i lavoratori che non vuoi più vedere nei tuoi lavori. Un lavoratore bloccato non può nemmeno avviare una nuova conversazione con te.",
    "link": {
     "label": "Vai a Bloccati"
    }
   },
   {
    "v": "Dove trovo i contratti modello?",
    "a": "In Contratti trovi i contratti che puoi usare, e in Compliance vedi cosa devi sistemare per i lavoratori nella tua situazione.",
    "link": {
     "label": "Vai a Contratti"
    }
   },
   {
    "v": "Come ricevo le notifiche?",
    "a": "La campanella in alto mostra le novità, per esempio una candidatura a un lavoro o ore in attesa. Attiva le notifiche sul telefono in Impostazioni, così le ricevi anche quando ZekerFlex è chiuso.",
    "link": {
     "label": "Vai a Impostazioni"
    }
   },
   {
    "v": "Qualcosa va storto con un lavoratore o un lavoro. Chi mi aiuta?",
    "a": "Scrivici tramite Chatta con noi; ti aiutiamo il prima possibile. Riguarda il lavoro stesso, come orari o indirizzo? Allora manda un messaggio al lavoratore nella Chat.",
    "link": {
     "label": "Chatta con noi"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15 novembre 2026",
    "titel": "Novità: Panoramica azienda",
    "tekst": "Inserisci personale, costi e spazi in pochi minuti. Vedi la percentuale dei costi del personale, quanti spazi ti servono davvero nel momento di punta, quando sono occupati e dove puoi migliorare.",
    "link": {
     "label": "Vai a Panoramica azienda"
    }
   },
   {
    "datum": "15 novembre 2026",
    "titel": "Più possibilità nella chat",
    "tekst": "Invia sticker, condividi la posizione in tempo reale (15 minuti, 1 ora o 8 ore), programma un messaggio per più tardi, imposta uno stato di 24 ore, condividi un contatto come scheda e crea un appuntamento a cui le persone possono iscriversi. Trovi tutto in Chat.",
    "link": {
     "label": "Vai a Chat"
    }
   },
   {
    "datum": "14 novembre 2026",
    "titel": "Pagare con bonifico",
    "tekst": "Sulla fattura e sulla pagina di pagamento ora è indicato anche come pagare con bonifico. Quando l'importo è accreditato, ZekerFlex segna la fattura come pagata.",
    "link": {
     "label": "Vai a Fatture"
    }
   },
   {
    "datum": "14 novembre 2026",
    "titel": "Il tuo lavoro viene salvato durante l'iscrizione",
    "tekst": "Se inizi un lavoro prima di avere un account, dopo l'iscrizione è pronto ad aspettarti. Non devi compilarlo di nuovo."
   },
   {
    "datum": "10 novembre 2026",
    "titel": "Il nome della tua azienda compare su ogni lavoro",
    "tekst": "I lavoratori vedono su ogni lavoro e nelle notifiche per quale azienda lavorano, anche se il lavoro è a un indirizzo diverso."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "lunedì",
   "martedì",
   "mercoledì",
   "giovedì",
   "venerdì",
   "sabato",
   "domenica"
  ],
  "dagdelen": [
   {
    "naam": "mattina",
    "tijd": "dalle 6 alle 12"
   },
   {
    "naam": "pomeriggio",
    "tijd": "dalle 12 alle 18"
   },
   {
    "naam": "sera",
    "tijd": "dalle 18 alle 24"
   }
  ],
  "overig": "Altro",
  "pagina": {
   "titel": "Panoramica azienda",
   "eyebrow": "Analisi",
   "subtitel": "Inserisci personale, costi e spazi in pochi minuti. Vedi quanto ti costa il personale, quanti spazi ti servono davvero, quando c'è affluenza e cosa puoi migliorare."
  },
  "tabs": {
   "label": "Sezioni di Panoramica azienda",
   "resultaat": "Esito",
   "gegevens": "Dati",
   "personeel": "Personale",
   "ruimtes": "Spazi",
   "bezetting": "Occupazione"
  },
  "voortgang": {
   "titel": "Quanto è completo il tuo quadro?",
   "aria": "Completezza dei dati inseriti",
   "hint": "Basta una stima. Più inserisci, più possiamo essere precisi."
  },
  "balk": {
   "bewaar": "Salva",
   "bezig": "Salvataggio…",
   "gewijzigd": "Hai modifiche non ancora salvate.",
   "klaar": "Tutto è salvato.",
   "bewaard": "Salvato.",
   "fout": "Salvataggio non riuscito. Riprova tra poco.",
   "alleenLezen": "Puoi consultare questi dati. Li modifica un amministratore o un responsabile di sede."
  },
  "start": {
   "titel": "Inizia dal tipo di azienda",
   "tekst": "In Dati scegli che tipo di azienda hai e carica un set di esempio: gli spazi e i gruppi di personale corrispondenti saranno già inseriti. Tu inserisci numeri e cifre; noi calcoliamo cosa ne deriva.",
   "knop": "Vai a Dati"
  },
  "kpi": {
   "personeelPct": "Costi del personale, % del fatturato",
   "kostenPerFte": "Costo per fte",
   "ruimtes": "Spazi",
   "gemBezetting": "Occupazione media",
   "omzetPerFte": "Fatturato per fte",
   "huurPct": "Affitto, % del fatturato",
   "omzetPerM2": "Fatturato per m²",
   "m2PerFte": "m² per fte",
   "perJaar": "{bedrag} all'anno",
   "doel": "obiettivo {pct}%",
   "fte": "{n} fte",
   "m2Samen": "{n} m² in totale",
   "vulPersoneelOmzet": "Inserisci personale e fatturato",
   "vulFte": "Inserisci gli fte in Personale",
   "vulOppervlakte": "Inserisci la superficie per i m²",
   "vulDrukte": "Inserisci l'affluenza in Occupazione",
   "overOpen": "sulle fasce aperte, {n} tipo/i di spazio inseriti",
   "kerncijfers": "Cifre chiave",
   "meer": "Altre cifre"
  },
  "signalen": {
   "kop": "Cosa emerge",
   "leeg": "Ancora nulla di particolare. Inserisci altro e diamo un'occhiata.",
   "aandacht": "Attenzione",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Aggiungi i tuoi spazi",
     "waarom": "Senza spazi non possiamo dire nulla su occupazione o disposizione. In Spazi scegli un set di esempio per il tuo tipo di azienda o aggiungili tu."
    },
    "geen-bezetting": {
     "titel": "Indica quando i tuoi spazi sono occupati",
     "waarom": "Hai degli spazi, ma non hai ancora indicato quanto sono pieni. In Occupazione inserisci per ogni spazio una percentuale per fascia della giornata (basta una stima) e vedrai dove c'è capacità libera."
    },
    "personeel-boven-doel": {
     "titel": "I costi del personale superano l'obiettivo di {teveel} punti percentuali",
     "waarom": "I costi del personale sono il {pct}% del fatturato, il tuo obiettivo è {doel}%. Guarda i momenti in cui ci sono più persone del necessario (vedi la pianificazione qui sotto) e usa lavoratori flessibili solo nei momenti di punta.",
     "waaromAnders": "I costi del personale sono il {pct}% del fatturato, il tuo obiettivo è {doel}%. Sono circa {bedrag} all'anno. Guarda i momenti in cui ci sono più persone del necessario (vedi la pianificazione qui sotto) e usa lavoratori flessibili solo nei momenti di punta.",
     "actie": "Pubblica un lavoro per un momento di punta"
    },
    "personeel-binnen-doel": {
     "titel": "Costi del personale entro l'obiettivo",
     "waarom": "{pct}% del fatturato, il tuo obiettivo è {doel}%."
    },
    "personeel-doel": {
     "titel": "I costi del personale sono il {pct}% del fatturato",
     "waarom": "In Dati imposta un obiettivo per questa percentuale e ti mostreremo se sei sopra o sotto. Non facciamo confronti con altre aziende: il risultato dipende troppo dal tipo di lavoro."
    },
    "personeel-omzet": {
     "titel": "Inserisci il fatturato per la percentuale dei costi del personale",
     "waarom": "Abbiamo il personale, ma non ancora un fatturato (o budget) annuo. Senza non possiamo calcolare la percentuale."
    },
    "rustig": {
     "titel": "{naam}: occupazione media del {gemiddeld}%",
     "waarom": "È sotto la soglia del {grens}% che usiamo finché non imposti un obiettivo. Puoi condividerne l'uso con un altro reparto, programmarvi altre attività o dargli un'altra destinazione.",
     "waaromAnders": "È sotto il tuo obiettivo del {grens}%. Puoi condividerne l'uso con un altro reparto, programmarvi altre attività o dargli un'altra destinazione.",
     "erbij": "Insieme questi spazi restano vuoti per circa {uren} ore a settimana negli orari di apertura."
    },
    "minder-nodig": {
     "titel": "{naam}: nel momento di punta te ne servono {nodig} su {aantal}",
     "waarom": "Il momento più affollato è {plek} ({pct}% occupato). Allora ne restano vuoti {leeg}. Non significa che vadano eliminati: valuta se puoi distribuire i picchi e usare lo spazio in altro modo."
    },
    "vol": {
     "titel": "{naam}: {pct}% di occupazione {plek}",
     "waarom": "In questo momento non c'è quasi margine per ritardi o un appuntamento extra. Valuta se puoi distribuire questo momento su fasce più tranquille."
    },
    "spreiding": {
     "titel": "L'affluenza è distribuita in modo irregolare nella settimana",
     "waarom": "La fascia più affollata è {piekPlek} ({piekPct}%), la più tranquilla {dalPlek} ({dalPct}%): {verschil} punti percentuali di differenza. Se ti servono più persone nel picco e meno nei momenti calmi, puoi impiegare lavoratori flessibili nel picco invece di personale fisso.",
     "actie": "Pubblica un lavoro per il picco"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² di spazio per fte",
     "waarom": "Hai {m2} m² di spazi e {fte} fte. Confronta questo numero con un anno precedente o con un'altra tua sede; non diamo una norma generale."
    }
   }
  },
  "rooster": {
   "kop": "Quando c'è affluenza",
   "uitleg": "Occupazione media di tutti i tuoi spazi per fascia della giornata. Più scuro significa più affollato; un trattino significa chiuso o non compilato.",
   "piekDal": "Il momento più affollato è {piek} ({piekPct}%), il più tranquillo {dal} ({dalPct}%).",
   "gesloten": "chiuso o non compilato",
   "bezet": "{pct}% occupato",
   "caption": "Occupazione media per giorno e fascia della giornata"
  },
  "perRuimte": {
   "kop": "Per spazio",
   "caption": "Occupazione e capacità per spazio",
   "ruimte": "Spazio",
   "aantal": "Quantità",
   "gemBezet": "Occup. media",
   "nodig": "Necessari nel picco",
   "leeg": "Vuoti nel picco",
   "uren": "Ore vuote a settimana",
   "noot": "Tutto quanto sopra viene da ciò che hai inserito tu; non facciamo confronti con altre aziende."
  },
  "gegevens": {
   "bedrijfKop": "Che tipo di azienda è?",
   "soort": "Tipo di azienda",
   "soortUitleg": "Serve a precompilare i nomi degli spazi e dei gruppi di personale. Numeri e cifre li inserisci tu.",
   "jaar": "A quale anno si riferiscono i dati?",
   "voorbeeld": "Carica set di esempio per {soort}",
   "vervangVraag": "Gli spazi e i gruppi di personale attuali vengono sostituiti con i nomi del set di esempio. I numeri e l'occupazione inseriti andranno persi. Continuare?",
   "ja": "Sì, sostituisci",
   "nee": "No, lascia com'è",
   "geldKop": "Denaro",
   "geldUitleg": "All'anno, in euro interi. Basta una stima.",
   "omzet": "Fatturato o budget",
   "personeelskosten": "Costi totali del personale",
   "personeelskostenUitleg": "Solo se non li inserisci per gruppo in Personale. Includi gli oneri a carico del datore di lavoro.",
   "huur": "Affitto degli spazi",
   "perJaarEenheid": "€ all'anno",
   "doelenKop": "I tuoi obiettivi",
   "doelenUitleg": "Dove vuoi arrivare? Confrontiamo con il tuo obiettivo, non con altre aziende. Puoi lasciare vuoto.",
   "doelPersoneel": "Obiettivo per i costi del personale",
   "doelPersoneelEenheid": "% del fatturato",
   "doelBezetting": "Obiettivo di occupazione degli spazi",
   "doelBezettingEenheid": "% occupato",
   "doelBezettingUitleg": "Gli spazi con occupazione media più bassa ricevono un segnale. Senza obiettivo usiamo il 40%.",
   "openKop": "Quando sei aperto?",
   "openUitleg": "Spunta le fasce in cui i tuoi spazi sono in uso. Solo queste contano per l'occupazione.",
   "openCaption": "Fasce di apertura per giorno",
   "openLabel": "{dag} {deel} aperto"
  },
  "personeel": {
   "uitleg": "Gruppi di personale con i loro fte (equivalenti a tempo pieno) e il costo annuo, oneri del datore di lavoro inclusi. Conosci solo il totale? Inseriscilo in Dati.",
   "groep": "Gruppo",
   "fte": "Numero di fte",
   "kosten": "Costi",
   "verwijder": "Rimuovi gruppo {naam}",
   "leeg": "Ancora nessun gruppo. Aggiungine uno, oppure carica un set di esempio in Dati.",
   "voeg": "+ Aggiungi gruppo"
  },
  "ruimtes": {
   "uitleg": "Una riga per tipo di spazio. Hai 12 ambulatori uguali? Allora una riga con quantità 12. La superficie è quella di un singolo spazio. Reparto e piano aiutano a vedere com'è organizzato tutto.",
   "naam": "Nome",
   "soort": "Tipo",
   "soortUitleg": "Per esempio ambulatorio o aula",
   "aantal": "Quantità",
   "m2": "Superficie per spazio",
   "plekken": "Posti per spazio",
   "plekkenUitleg": "Sedie, letti o postazioni di lavoro",
   "afdeling": "Reparto",
   "verdieping": "Piano",
   "notitie": "Nota",
   "notitieUitleg": "Per esempio: confina con la sala d'attesa",
   "verwijder": "Rimuovi spazio {naam}",
   "leeg": "Ancora nessuno spazio. Aggiungine uno, oppure carica in Dati un set di esempio per il tuo tipo di azienda.",
   "voeg": "+ Aggiungi spazio",
   "nieuwNaam": "Nuovo spazio",
   "nieuweGroep": "Nuovo gruppo"
  },
  "bezetting": {
   "uitleg": "In media, quale percentuale degli spazi (di questo tipo) è occupata in ogni fascia della giornata? Basta una stima. Non compilare le fasce in cui sei chiuso; se non è corretto, aprile in Dati.",
   "eerst": "Aggiungi prima degli spazi in Spazi.",
   "ruimte": "Spazio",
   "vul": "Riempi tutte le fasce aperte con (%)",
   "vulKnop": "Riempi",
   "kopieer": "Copia in tutti gli spazi",
   "geenOpen": "Nessuna fascia è impostata come aperta. In Dati indica quando sei aperto.",
   "caption": "Occupazione di {naam} per giorno e fascia, in percentuale",
   "cel": "{naam}, {dag} {deel}, percentuale occupata{gesloten}",
   "gesloten": "(chiuso)"
  }
 },
 "rondleiding": {
  "stap": "Passaggio {n} di {m}",
  "volgende": "Avanti",
  "vorige": "Indietro",
  "overslaan": "Salta",
  "klaar": "Fatto",
  "opnieuw": [
   "Tour dell'app",
   "Dove trovi tutto e come funziona, in pochi passaggi."
  ],
  "stappen": {
   "welkom": [
    "Benvenuto su ZekerFlex",
    "In pochi passaggi ti mostriamo dove trovare tutto come azienda: pubblicare lavori, scegliere le persone, approvare le ore e pagare. Puoi saltare in qualsiasi momento."
   ],
   "klus": [
    "Pubblicare un lavoro",
    "Scegli Pubblica un lavoro, indica cosa c'è da fare, quando e dove, e quale tariffa offri. Poi i lavoratori adatti lo vedono. Tutti i tuoi lavori sono in Lavori."
   ],
   "inplannen": [
    "Pianificare qualcuno",
    "Apri un lavoro in Lavori: lì vedi chi si è candidato. Scegli il lavoratore che vuoi pianificare. Prima puoi mandargli un messaggio nella Chat. Se scegli qualcuno e la tua azienda non è ancora stata controllata, ti chiediamo prima alcuni dati aziendali; la tua scelta viene salvata."
   ],
   "uren": [
    "Approvare le ore",
    "Alla fine il lavoratore invia le sue ore. In Approva ore le approvi o le correggi. Si fatturano solo le ore approvate; lì puoi attivare l'approvazione automatica."
   ],
   "facturen": [
    "Fatture e pagamento",
    "In Fatture trovi tutte le tue fatture. Puoi pagare online o con bonifico; come si fa è indicato sulla fattura e sulla pagina di pagamento."
   ],
   "chat": [
    "Chat con i lavoratori",
    "Nella Chat invii messaggi, foto e documenti, condividi una posizione, programmi un messaggio per più tardi o crei un appuntamento a cui le persone possono iscriversi."
   ],
   "hulp": [
    "Aiuto e guide",
    "Nel punto interrogativo trovi domande frequenti, novità, guide e la chat con il nostro team. Nel menu c'è anche Centro assistenza. Da lì puoi sempre rifare il tour."
   ]
  }
 },
 "kaart": {
  "title": "Il tuo primo lavoro",
  "sub": "Ancora {nog} di {totaal} passaggi, circa {min} min.",
  "stepOf": "Passaggio {n} di {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "ti avvisiamo noi",
  "optional": "consiglio",
  "start": "Continua"
 },
 "stappen": {
  "org": {
   "title": "Raccontaci che tipo di azienda sei",
   "why": "Così ti mostriamo i candidati giusti per un nuovo lavoro."
  },
  "adres": {
   "title": "Conferma l'indirizzo della sede di lavoro",
   "why": "I freelance vedono dove lavoreranno, e calcoliamo il loro tempo di viaggio fino al tuo indirizzo."
  },
  "profiel": {
   "title": "Controlla il tuo profilo aziendale",
   "why": "Nome dell'azienda, contatti e logo: così i freelance capiscono subito chi sei."
  },
  "email": {
   "title": "Conferma il tuo indirizzo e-mail",
   "why": "Così sappiamo che è il tuo indirizzo. Senza conferma non inviamo notifiche su candidature e ore."
  },
  "klus": {
   "title": "Pubblica il tuo primo lavoro",
   "why": "Pubblicare un lavoro richiede pochi minuti. È subito online e i freelance della tua zona possono candidarsi."
  },
  "reacties": {
   "title": "Guarda le candidature al tuo lavoro",
   "why": "Appena un freelance si candida, ricevi una notifica. Vedi chi è, quante volte si è presentato e cosa chiede."
  },
  "kiezen": {
   "title": "Scegli un freelance",
   "why": "Scegli chi vuoi pianificare. Poi ti chiediamo ancora alcuni dati aziendali, e la tua scelta viene salvata."
  },
  "afronden": {
   "title": "Completa il tuo avvio",
   "why": "Appena hai pianificato qualcuno, il tuo avvio è completo."
  }
 },
 "samen": {
  "groep": {
   "planning": "Pianificazione",
   "uren": "Ore",
   "werkers": "I miei lavoratori",
   "regels": "Regole e contratti",
   "cijfers": "Cifre",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Calendario",
   "week": "Programma settimanale",
   "planner": "Pianificatore turni",
   "agenda": "Agenda",
   "uren": "Approva",
   "inchecken": "Check-in con codice QR",
   "favorieten": "Preferiti",
   "bewaard": "Salvati",
   "geblokkeerd": "Bloccati",
   "compliance": "Compliance",
   "rapportages": "Report",
   "inkaart": "Panoramica azienda",
   "berichten": "Messaggi",
   "assistent": "Assistente"
  }
 },
 "melding": {
  "tegenbodTitel": "Nuova controproposta",
  "tegenbodBody": "{naam} offre € {tarief}/h per {dienst}.",
  "reactieTitel": "Nuova candidatura",
  "reactieBody": "{naam} vuole fare {dienst}. Scegli prima che inizi il lavoro.",
  "urenEen": "{n} foglio ore da approvare",
  "urenMeer": "{n} fogli ore da approvare",
  "urenBody": "Approvali così i tuoi lavoratori possono avviare il loro pagamento.",
  "nietVolTitel": "Turno non ancora al completo",
  "nietVolBody": "{dienst}: {vrij} posto/i libero/i, inizio tra {uren} ore."
 },
 "aanbreng": {
  "tipVan": "Ti stai iscrivendo su suggerimento di {naam}, che lavora con ZekerFlex.",
  "tipVanWerker": "Ti stai iscrivendo su suggerimento di un lavoratore di ZekerFlex."
 }
};
