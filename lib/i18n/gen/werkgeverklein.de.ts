// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 699e375f80ef89806baf46845f739c3a28a3aca517c24cac152c48970d698fbe
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "de",
  "gemaakt": "2026-12-26T00:21:23.921Z",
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
  "knop": "Hilfe",
  "titel": "Hilfecenter",
  "onder": "Alles, um gut mit ZekerFlex zu arbeiten",
  "zoek": "Wonach suchst du?",
  "sluit": "Schließen",
  "terug": "Zurück",
  "tabs": {
   "home": "Start",
   "hulp": "Hilfe",
   "nieuws": "Neuigkeiten"
  },
  "home": {
   "vragen": [
    "Häufige Fragen",
    "Schnelle Antworten auf das, was Unternehmen am häufigsten fragen"
   ],
   "handleidingen": [
    "Anleitungen",
    "Schritt für Schritt erklärt in unserer Wissensdatenbank"
   ],
   "chat": [
    "Chatte mit uns",
    "Direkter Kontakt zu unserem Team"
   ],
   "mail": [
    "Schreib uns",
    "Klappt etwas nicht? Wir helfen dir."
   ],
   "feedback": [
    "Gib uns Feedback",
    "Was können wir besser machen? Wir lesen alles."
   ],
   "community": [
    "ZekerFlex Community",
    "Neuigkeiten, Fragen und Ideen in unserer Gruppe"
   ],
   "status": {
    "titel": "Status",
    "ok": "Alles funktioniert, wie es soll",
    "traag": "Ein Teil läuft langsamer als normal",
    "storing": "Es gibt eine Störung; wir arbeiten daran",
    "onbekend": "Prüfe, ob alles funktioniert"
   }
  },
  "hulp": {
   "titel": "Häufige Fragen",
   "leeg": "Keine Antwort zu „{q}“ gefunden.",
   "vraagHet": "Stell deine Frage im Chat",
   "alles": "Alle häufigen Fragen auf der Website"
  },
  "feedback": {
   "titel": "Gib uns Feedback",
   "uitleg": "Was hältst du von ZekerFlex für Unternehmen? Was fehlt oder was ist unpraktisch? Deine Nachricht kommt bei unserem Team an.",
   "veld": "Dein Feedback",
   "plaatshouder": "Z. B. ich hätte gern eine Übersicht über…",
   "stuur": "Senden",
   "bezig": "Wird gesendet…",
   "klaar": "Danke! Unser Team liest deine Nachricht.",
   "fout": "Senden hat nicht geklappt. Versuche es gleich noch einmal.",
   "teKort": "Schreib etwas mehr, dann verstehen wir dich besser."
  },
  "nieuws": {
   "titel": "Neu in der App",
   "nieuw": "Neu"
  },
  "rondleiding": [
   "Rundgang durch die App",
   "Wo du alles findest und wie es funktioniert, in wenigen Schritten."
  ],
  "kennis": {
   "titel": "Aus der Wissensdatenbank",
   "alles": "Hilfecenter für Auftraggeber auf der Website"
  },
  "vragen": [
   {
    "v": "Wie veröffentliche ich einen Job?",
    "a": "Wähle auf Dein Start den Button Job veröffentlichen. Trage ein, was zu tun ist, wann und wo, und welchen Satz du bietest. Danach sehen passende Arbeitskräfte den Job und können sich bewerben.",
    "link": {
     "label": "Job veröffentlichen"
    }
   },
   {
    "v": "Warum fragt ZekerFlex nach den Daten meines Unternehmens?",
    "a": "Einen Job veröffentlichen und die Bewerbungen ansehen geht sofort, ohne Prüfung; auf Dein Start siehst du, wie weit du bist. Wählst du einen Freelancer aus, fragen wir noch ein paar Angaben ab: deine KVK-Nummer (außerhalb der Niederlande deine MwSt.- oder Registernummer), den Namen deines Unternehmens, eine Ansprechperson und wer die Vereinbarung unterzeichnet. So wissen die Arbeitskräfte, dass du ein echtes Unternehmen bist. Deine Auswahl bleibt gespeichert und du bekommst eine Benachrichtigung, sobald du einplanen kannst.",
    "link": {
     "label": "Zu Dein Start"
    }
   },
   {
    "v": "Wie wähle ich aus, wen ich einplane?",
    "a": "Öffne den Job unter Jobs. Dort siehst du, wer sich beworben hat. Wähle die Arbeitskraft, die du einplanen möchtest. Du kannst ihr vorher eine Nachricht im Chat schicken.",
    "link": {
     "label": "Zu Jobs"
    }
   },
   {
    "v": "Kann ich Arbeitskräfte, mit denen ich zufrieden bin, wieder anfragen?",
    "a": "Speichere sie unter Favoriten. Arbeitskräfte, die dir folgen, bekommen außerdem sofort eine Benachrichtigung, sobald du einen neuen Job veröffentlichst.",
    "link": {
     "label": "Zu Favoriten"
    }
   },
   {
    "v": "Wie gebe ich Stunden frei?",
    "a": "Nach einem Job reicht die Arbeitskraft ihre Stunden ein. Unter Stunden freigeben siehst du, was wartet. Nur freigegebene Stunden werden in Rechnung gestellt. Du willst nicht jedes Mal selbst klicken? Aktiviere dort die automatische Freigabe.",
    "link": {
     "label": "Zu Stunden freigeben"
    }
   },
   {
    "v": "Wo finde ich meine Rechnungen und wie bezahle ich sie?",
    "a": "Unter Rechnungen stehen alle deine Rechnungen. Auf der Rechnung und der Zahlungsseite steht, wie du bezahlst, auch per Banküberweisung. Wenn du überweist, setzt ZekerFlex die Rechnung auf bezahlt, sobald der Betrag gutgeschrieben ist.",
    "link": {
     "label": "Zu Rechnungen"
    }
   },
   {
    "v": "Wie bekomme ich schnell einen Überblick über meine Personalkosten und meine Räume?",
    "a": "Öffne Unternehmensübersicht. Wähle deine Unternehmensart, lade das Beispielset und trage deine Zahlen ein: Personal mit FTE und Kosten, deine Räume (zum Beispiel die Anzahl der Sprechzimmer) und wie voll sie je Tagesabschnitt sind. Dann siehst du den Anteil der Personalkosten, wie viele Räume du zur Spitzenzeit wirklich brauchst, wann viel und wenig los ist und was das für deine Einrichtung und deinen Personaleinsatz bedeutet.",
    "link": {
     "label": "Zur Unternehmensübersicht"
    }
   },
   {
    "v": "Wie nehme ich Kontakt zu einer Arbeitskraft auf?",
    "a": "Über den Chat. Neben Text kannst du Fotos und Dokumente senden, einen Standort teilen (auch live), eine Nachricht für später planen und einen Termin erstellen, zu dem man sich anmelden kann.",
    "link": {
     "label": "Zum Chat"
    }
   },
   {
    "v": "Kann sich auch ein Kollege anmelden?",
    "a": "Ja. Lade deine Kollegen auf der Seite Team ein. Sie melden sich mit ihrem eigenen Konto an.",
    "link": {
     "label": "Zum Team"
    }
   },
   {
    "v": "Wie sperre ich eine Arbeitskraft?",
    "a": "Unter Gesperrt verwaltest du Arbeitskräfte, die du nicht mehr bei deinen Jobs sehen möchtest. Eine gesperrte Arbeitskraft kann auch kein neues Gespräch mit dir beginnen.",
    "link": {
     "label": "Zu Gesperrt"
    }
   },
   {
    "v": "Wo finde ich Mustervereinbarungen?",
    "a": "Unter Mustervereinbarungen stehen die Vereinbarungen, die du nutzen kannst, und unter Compliance siehst du, was du für Arbeitskräfte in deiner Situation regeln musst.",
    "link": {
     "label": "Zu Mustervereinbarungen"
    }
   },
   {
    "v": "Wie bekomme ich Benachrichtigungen?",
    "a": "Die Glocke oben zeigt, was neu ist, zum Beispiel eine Bewerbung auf einen Job oder wartende Stunden. Aktiviere unter Einstellungen die Benachrichtigungen auf deinem Handy, dann bekommst du sie auch, wenn ZekerFlex geschlossen ist.",
    "link": {
     "label": "Zu den Einstellungen"
    }
   },
   {
    "v": "Etwas läuft mit einer Arbeitskraft oder einem Job schief. Wer hilft mir?",
    "a": "Schick uns eine Nachricht über Chatte mit uns; wir helfen dir so schnell wie möglich. Geht es um den Job selbst, etwa die Zeiten oder die Adresse? Dann schick der Arbeitskraft eine Nachricht im Chat.",
    "link": {
     "label": "Chatte mit uns"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15. November 2026",
    "titel": "Neu: Unternehmensübersicht",
    "tekst": "Erfasse Personal, Kosten und Räume in wenigen Minuten. Du siehst deinen Personalkostenanteil, wie viele Räume du zur Spitzenzeit wirklich brauchst, wann sie belegt sind und wo du etwas verbessern kannst.",
    "link": {
     "label": "Zur Unternehmensübersicht"
    }
   },
   {
    "datum": "15. November 2026",
    "titel": "Mehr Möglichkeiten im Chat",
    "tekst": "Sende Sticker, teile deinen Standort live (15 Minuten, 1 Stunde oder 8 Stunden), plane eine Nachricht für später, setze einen 24-Stunden-Status, teile einen Kontakt als Karte und erstelle einen Termin, zu dem man sich anmelden kann. Alles findest du im Chat.",
    "link": {
     "label": "Zum Chat"
    }
   },
   {
    "datum": "14. November 2026",
    "titel": "Bezahlen per Banküberweisung",
    "tekst": "Auf der Rechnung und der Zahlungsseite steht jetzt auch, wie du per Banküberweisung bezahlst. Ist der Betrag gutgeschrieben, setzt ZekerFlex die Rechnung auf bezahlt.",
    "link": {
     "label": "Zu Rechnungen"
    }
   },
   {
    "datum": "14. November 2026",
    "titel": "Dein Job bleibt beim Anmelden gespeichert",
    "tekst": "Beginnst du einen Job, bevor du ein Konto hast, liegt er nach der Registrierung für dich bereit. Du musst ihn nicht neu ausfüllen."
   },
   {
    "datum": "10. November 2026",
    "titel": "Dein Firmenname steht bei jedem Job",
    "tekst": "Arbeitskräfte sehen bei jedem Job und in ihren Benachrichtigungen, für welches Unternehmen sie arbeiten, auch wenn der Job an einer anderen Adresse ist."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "Montag",
   "Dienstag",
   "Mittwoch",
   "Donnerstag",
   "Freitag",
   "Samstag",
   "Sonntag"
  ],
  "dagdelen": [
   {
    "naam": "Vormittag",
    "tijd": "6 bis 12 Uhr"
   },
   {
    "naam": "Nachmittag",
    "tijd": "12 bis 18 Uhr"
   },
   {
    "naam": "Abend",
    "tijd": "18 bis 24 Uhr"
   }
  ],
  "overig": "Sonstiges",
  "pagina": {
   "titel": "Unternehmensübersicht",
   "eyebrow": "Einblick",
   "subtitel": "Erfasse Personal, Kosten und Räume in wenigen Minuten. Du siehst, was dein Personal kostet, wie viele Räume du wirklich brauchst, wann viel los ist und was du verbessern kannst."
  },
  "tabs": {
   "label": "Bereiche der Unternehmensübersicht",
   "resultaat": "Ergebnis",
   "gegevens": "Angaben",
   "personeel": "Personal",
   "ruimtes": "Räume",
   "bezetting": "Auslastung"
  },
  "voortgang": {
   "titel": "Wie vollständig ist dein Bild?",
   "aria": "Vollständigkeit der eingetragenen Angaben",
   "hint": "Eine Schätzung reicht. Je mehr du ausfüllst, desto genauer können wir etwas sagen."
  },
  "balk": {
   "bewaar": "Speichern",
   "bezig": "Wird gespeichert…",
   "gewijzigd": "Du hast Änderungen, die noch nicht gespeichert sind.",
   "klaar": "Alles ist gespeichert.",
   "bewaard": "Gespeichert.",
   "fout": "Speichern hat nicht geklappt. Versuche es gleich noch einmal.",
   "alleenLezen": "Du kannst diese Daten ansehen. Ein Admin oder lokaler Manager kann sie ändern."
  },
  "start": {
   "titel": "Beginne mit deiner Unternehmensart",
   "tekst": "Wähle unter Angaben, was für ein Unternehmen du hast, und lade ein Beispielset: Dann sind die passenden Räume und Personalgruppen schon drin. Du trägst die Anzahlen und Zahlen ein; wir rechnen aus, was daraus folgt.",
   "knop": "Zu den Angaben"
  },
  "kpi": {
   "personeelPct": "Personalkosten, % vom Umsatz",
   "kostenPerFte": "Kosten pro FTE",
   "ruimtes": "Räume",
   "gemBezetting": "Durchschnittliche Auslastung",
   "omzetPerFte": "Umsatz pro FTE",
   "huurPct": "Miete, % vom Umsatz",
   "omzetPerM2": "Umsatz pro m²",
   "m2PerFte": "m² pro FTE",
   "perJaar": "{bedrag} pro Jahr",
   "doel": "Ziel {pct} %",
   "fte": "{n} FTE",
   "m2Samen": "{n} m² insgesamt",
   "vulPersoneelOmzet": "Trage Personal und Umsatz ein",
   "vulFte": "Trage unter Personal die FTE ein",
   "vulOppervlakte": "Trage die Fläche für m² ein",
   "vulDrukte": "Trage unter Auslastung ein, wie viel los ist",
   "overOpen": "über die geöffneten Tagesabschnitte, {n} Raumart(en) erfasst",
   "kerncijfers": "Kennzahlen",
   "meer": "Weitere Zahlen"
  },
  "signalen": {
   "kop": "Was auffällt",
   "leeg": "Noch nichts Besonderes. Trage mehr ein, dann schauen wir mit.",
   "aandacht": "Achtung",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Füge deine Räume hinzu",
     "waarom": "Ohne Räume können wir nichts über Auslastung oder Aufteilung sagen. Wähle unter Räume ein Beispielset für deine Unternehmensart oder füge sie selbst hinzu."
    },
    "geen-bezetting": {
     "titel": "Trage ein, wann deine Räume belegt sind",
     "waarom": "Du hast Räume, aber noch nicht eingetragen, wie voll sie sind. Trage unter Auslastung pro Raum einen Prozentsatz je Tagesabschnitt ein (eine Schätzung reicht), dann siehst du, wo Kapazität frei ist."
    },
    "personeel-boven-doel": {
     "titel": "Personalkosten liegen {teveel} Prozentpunkte über deinem Ziel",
     "waarom": "Deine Personalkosten betragen {pct} % deines Umsatzes, dein Ziel ist {doel} %. Schau dir die Zeiten an, in denen mehr Leute da sind als nötig (siehe Dienstplan unten), und setze Flexkräfte nur zu den Stoßzeiten ein.",
     "waaromAnders": "Deine Personalkosten betragen {pct} % deines Umsatzes, dein Ziel ist {doel} %. Das sind ungefähr {bedrag} pro Jahr. Schau dir die Zeiten an, in denen mehr Leute da sind als nötig (siehe Dienstplan unten), und setze Flexkräfte nur zu den Stoßzeiten ein.",
     "actie": "Job für eine Stoßzeit veröffentlichen"
    },
    "personeel-binnen-doel": {
     "titel": "Personalkosten innerhalb deines Ziels",
     "waarom": "{pct} % deines Umsatzes, dein Ziel ist {doel} %."
    },
    "personeel-doel": {
     "titel": "Personalkosten sind {pct} % deines Umsatzes",
     "waarom": "Lege unter Angaben ein Ziel für diesen Prozentsatz fest, dann zeigen wir, ob du darüber oder darunter liegst. Einen Vergleich mit anderen Unternehmen geben wir nicht: Das Ergebnis hängt zu sehr von deiner Art der Arbeit ab."
    },
    "personeel-omzet": {
     "titel": "Trage deinen Umsatz für den Personalkostenanteil ein",
     "waarom": "Wir haben Personal, aber noch keinen Umsatz (oder Budget) pro Jahr. Ohne den können wir den Prozentsatz nicht berechnen."
    },
    "rustig": {
     "titel": "{naam} ist im Schnitt zu {gemiddeld} % belegt",
     "waarom": "Das liegt unter der Grenze von {grens} %, die wir verwenden, solange du kein Ziel festlegst. Du kannst die Nutzung mit einer anderen Abteilung teilen, andere Aktivitäten darin einplanen oder den Raum anders nutzen.",
     "waaromAnders": "Das liegt unter deinem Ziel von {grens} %. Du kannst die Nutzung mit einer anderen Abteilung teilen, andere Aktivitäten darin einplanen oder den Raum anders nutzen.",
     "erbij": "Zusammen stehen diese Räume innerhalb deiner Öffnungszeiten etwa {uren} Stunden pro Woche leer."
    },
    "minder-nodig": {
     "titel": "{naam}: Zu deiner Spitzenzeit brauchst du {nodig} von {aantal}",
     "waarom": "Die Spitzenzeit ist {plek} ({pct} % belegt). Dann stehen {leeg} leer. Das heißt nicht, dass sie weg müssen: Prüfe, ob du die Spitzen verteilen und den Raum anders nutzen kannst."
    },
    "vol": {
     "titel": "{naam} ist am {plek} bei {pct} %",
     "waarom": "Zu diesem Zeitpunkt ist kaum Platz für Überzug oder einen zusätzlichen Termin. Schau, ob du diesen Zeitpunkt auf ruhigere Tagesabschnitte verteilen kannst."
    },
    "spreiding": {
     "titel": "Der Andrang ist ungleich über die Woche verteilt",
     "waarom": "Der vollste Tagesabschnitt ist {piekPlek} ({piekPct} %), der ruhigste {dalPlek} ({dalPct} %): {verschil} Prozentpunkte Unterschied. Wer zur Spitze mehr Leute und im Tief weniger braucht, kann zur Spitze Flexkräfte statt Stammpersonal einsetzen.",
     "actie": "Job für die Spitze veröffentlichen"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² Fläche pro FTE",
     "waarom": "Du hast {m2} m² an Räumen und {fte} FTE. Vergleiche diese Zahl mit einem früheren Jahr oder einem anderen deiner Standorte; eine allgemeine Norm geben wir nicht vor."
    }
   }
  },
  "rooster": {
   "kop": "Wann ist viel los",
   "uitleg": "Durchschnittliche Auslastung all deiner Räume je Tagesabschnitt. Dunkler bedeutet voller; ein Strich heißt geschlossen oder nicht ausgefüllt.",
   "piekDal": "Die Spitzenzeit ist {piek} ({piekPct} %), die ruhigste {dal} ({dalPct} %).",
   "gesloten": "geschlossen oder nicht ausgefüllt",
   "bezet": "{pct} % belegt",
   "caption": "Durchschnittliche Auslastung je Tag und Tagesabschnitt"
  },
  "perRuimte": {
   "kop": "Pro Raum",
   "caption": "Auslastung und Kapazität pro Raum",
   "ruimte": "Raum",
   "aantal": "Anzahl",
   "gemBezet": "Ø belegt",
   "nodig": "Bei Spitze nötig",
   "leeg": "Bei Spitze leer",
   "uren": "Leerstunden pro Woche",
   "noot": "Alles oben stammt aus deinen eigenen Angaben; wir vergleichen nicht mit anderen Unternehmen."
  },
  "gegevens": {
   "bedrijfKop": "Was für ein Unternehmen ist es?",
   "soort": "Unternehmensart",
   "soortUitleg": "Damit füllen wir die Namen der Räume und Personalgruppen schon vor. Die Anzahlen und Zahlen trägst du ein.",
   "jaar": "Auf welches Jahr beziehen sich die Zahlen?",
   "voorbeeld": "Beispielset für {soort} laden",
   "vervangVraag": "Dies ersetzt deine aktuellen Räume und Personalgruppen durch die Namen aus dem Beispielset. Deine eingetragenen Anzahlen und die Auslastung gehen verloren. Fortfahren?",
   "ja": "Ja, ersetzen",
   "nee": "Nein, so lassen",
   "geldKop": "Geld",
   "geldUitleg": "Pro Jahr, in ganzen Euro. Eine Schätzung reicht.",
   "omzet": "Umsatz oder Budget",
   "personeelskosten": "Gesamte Personalkosten",
   "personeelskostenUitleg": "Nur, wenn du sie nicht je Gruppe unter Personal einträgst. Arbeitgeberabgaben mitrechnen.",
   "huur": "Miete der Räume",
   "perJaarEenheid": "€ pro Jahr",
   "doelenKop": "Deine eigenen Ziele",
   "doelenUitleg": "Wo willst du hin? Wir vergleichen mit deinem eigenen Ziel, nicht mit anderen Unternehmen. Du kannst es leer lassen.",
   "doelPersoneel": "Ziel für Personalkosten",
   "doelPersoneelEenheid": "% vom Umsatz",
   "doelBezetting": "Ziel für die Raumauslastung",
   "doelBezettingEenheid": "% belegt",
   "doelBezettingUitleg": "Räume mit niedrigerer durchschnittlicher Auslastung bekommen einen Hinweis. Ohne Ziel verwenden wir 40 %.",
   "openKop": "Wann hast du geöffnet?",
   "openUitleg": "Hake die Tagesabschnitte an, in denen deine Räume genutzt werden. Nur diese zählen zur Auslastung.",
   "openCaption": "Geöffnete Tagesabschnitte je Tag",
   "openLabel": "{dag} {deel} geöffnet"
  },
  "personeel": {
   "uitleg": "Personalgruppen mit ihren FTE (Vollzeitäquivalenten) und den Kosten pro Jahr, Arbeitgeberabgaben inbegriffen. Kennst du nur die Summe? Trag sie unter Angaben ein.",
   "groep": "Gruppe",
   "fte": "Anzahl FTE",
   "kosten": "Kosten",
   "verwijder": "Gruppe {naam} entfernen",
   "leeg": "Noch keine Gruppen. Füge eine hinzu oder lade unter Angaben ein Beispielset.",
   "voeg": "+ Gruppe hinzufügen"
  },
  "ruimtes": {
   "uitleg": "Eine Zeile pro Raumart. Hast du 12 gleiche Sprechzimmer? Dann eine Zeile mit Anzahl 12. Die Fläche gilt für einen Raum. Abteilung und Etage helfen zu sehen, wie alles aufgeteilt ist.",
   "naam": "Name",
   "soort": "Art",
   "soortUitleg": "Zum Beispiel Sprechzimmer oder Klassenraum",
   "aantal": "Anzahl",
   "m2": "Fläche pro Raum",
   "plekken": "Plätze pro Raum",
   "plekkenUitleg": "Stühle, Betten oder Arbeitsplätze",
   "afdeling": "Abteilung",
   "verdieping": "Etage",
   "notitie": "Notiz",
   "notitieUitleg": "Zum Beispiel: grenzt an den Wartebereich",
   "verwijder": "Raum {naam} entfernen",
   "leeg": "Noch keine Räume. Füge einen hinzu oder lade unter Angaben ein Beispielset für deine Unternehmensart.",
   "voeg": "+ Raum hinzufügen",
   "nieuwNaam": "Neuer Raum",
   "nieuweGroep": "Neue Gruppe"
  },
  "bezetting": {
   "uitleg": "Wie viel Prozent der Räume (dieser Art) sind in jedem Tagesabschnitt im Schnitt belegt? Eine Schätzung reicht. Tagesabschnitte, in denen du nicht geöffnet hast, füllst du nicht aus; öffne sie unter Angaben, falls das nicht stimmt.",
   "eerst": "Füge zuerst unter Räume Räume hinzu.",
   "ruimte": "Raum",
   "vul": "Alle geöffneten Tagesabschnitte füllen mit (%)",
   "vulKnop": "Füllen",
   "kopieer": "Auf alle Räume kopieren",
   "geenOpen": "Kein Tagesabschnitt ist geöffnet. Lege unter Angaben fest, wann du geöffnet hast.",
   "caption": "Auslastung von {naam} je Tag und Tagesabschnitt, in Prozent",
   "cel": "{naam}, {dag} {deel}, Prozent belegt{gesloten}",
   "gesloten": "(geschlossen)"
  }
 },
 "rondleiding": {
  "stap": "Schritt {n} von {m}",
  "volgende": "Weiter",
  "vorige": "Zurück",
  "overslaan": "Überspringen",
  "klaar": "Fertig",
  "opnieuw": [
   "Rundgang durch die App",
   "Wo du alles findest und wie es funktioniert, in wenigen Schritten."
  ],
  "stappen": {
   "welkom": [
    "Willkommen bei ZekerFlex",
    "In wenigen Schritten zeigen wir dir, wo du als Unternehmen alles findest: Jobs veröffentlichen, Leute auswählen, Stunden freigeben und bezahlen. Überspringen geht jederzeit."
   ],
   "klus": [
    "Einen Job veröffentlichen",
    "Wähle Job veröffentlichen, trage ein, was zu tun ist, wann und wo, und welchen Satz du bietest. Danach sehen ihn passende Arbeitskräfte. Alle deine Jobs findest du unter Jobs."
   ],
   "inplannen": [
    "Jemanden einplanen",
    "Öffne einen Job unter Jobs: Dort siehst du, wer sich beworben hat. Wähle die Arbeitskraft, die du einplanen möchtest. Du kannst vorher eine Nachricht im Chat schicken. Wenn du jemanden wählst und dein Unternehmen noch nicht geprüft ist, fragen wir zuerst ein paar Unternehmensdaten ab; deine Auswahl bleibt gespeichert."
   ],
   "uren": [
    "Stunden freigeben",
    "Danach reicht die Arbeitskraft ihre Stunden ein. Unter Stunden freigeben gibst du sie frei oder korrigierst sie. Nur freigegebene Stunden werden in Rechnung gestellt; dort kannst du auch die automatische Freigabe aktivieren."
   ],
   "facturen": [
    "Rechnungen und Bezahlen",
    "Unter Rechnungen stehen alle deine Rechnungen. Du kannst online oder per Banküberweisung bezahlen; wie, steht auf der Rechnung und der Zahlungsseite."
   ],
   "chat": [
    "Chat mit Arbeitskräften",
    "Im Chat sendest du Nachrichten, Fotos und Dokumente, teilst einen Standort, planst eine Nachricht für später oder erstellst einen Termin, zu dem man sich anmelden kann."
   ],
   "hulp": [
    "Hilfe und Anleitungen",
    "Beim Fragezeichen findest du häufige Fragen, Neuigkeiten, Anleitungen und den Chat mit unserem Team. Auch im Menü steht Hilfecenter. Dort kannst du den Rundgang jederzeit neu starten."
   ]
  }
 },
 "kaart": {
  "title": "Dein erster Job",
  "sub": "Noch {nog} von {totaal} Schritten, etwa {min} Min.",
  "stepOf": "Schritt {n} von {totaal}",
  "minutes": "± {min} Min.",
  "minutesNul": "wir sagen dir Bescheid",
  "optional": "Tipp",
  "start": "Weiter"
 },
 "stappen": {
  "org": {
   "title": "Sag uns, was für ein Unternehmen du bist",
   "why": "So zeigen wir dir bei einem neuen Job die passenden Kandidaten."
  },
  "adres": {
   "title": "Bestätige die Adresse deines Arbeitsorts",
   "why": "Freelancer sehen, wo sie arbeiten werden, und wir berechnen ihre Anfahrtszeit zu deiner Adresse."
  },
  "profiel": {
   "title": "Sieh dir dein Unternehmensprofil an",
   "why": "Firmenname, Kontaktdaten und Logo: So sehen Freelancer sofort, wer du bist."
  },
  "email": {
   "title": "Bestätige deine E-Mail-Adresse",
   "why": "So wissen wir, dass es deine Adresse ist. Ohne Bestätigung senden wir keine Benachrichtigungen über Bewerbungen und Stunden."
  },
  "klus": {
   "title": "Veröffentliche deinen ersten Job",
   "why": "Einen Job zu veröffentlichen dauert ein paar Minuten. Er ist sofort live und Freelancer in deiner Region können sich darauf bewerben."
  },
  "reacties": {
   "title": "Sieh dir die Bewerbungen auf deinen Job an",
   "why": "Sobald sich ein Freelancer bewirbt, bekommst du eine Benachrichtigung. Du siehst, wer es ist, wie oft er erschienen ist und was er verlangt."
  },
  "kiezen": {
   "title": "Wähle einen Freelancer",
   "why": "Wähle, wen du einplanen möchtest. Dann fragen wir noch ein paar Unternehmensdaten ab, und deine Auswahl bleibt gespeichert."
  },
  "afronden": {
   "title": "Schließe deinen Start ab",
   "why": "Sobald du jemanden eingeplant hast, ist dein Start abgeschlossen."
  }
 },
 "samen": {
  "groep": {
   "planning": "Planung",
   "uren": "Stunden",
   "werkers": "Meine Arbeitskräfte",
   "regels": "Regeln und Vereinbarungen",
   "cijfers": "Zahlen",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Kalender",
   "week": "Wochenplan",
   "planner": "Dienstplaner",
   "agenda": "Agenda",
   "uren": "Freigeben",
   "inchecken": "Einchecken mit QR-Code",
   "favorieten": "Favoriten",
   "bewaard": "Gespeichert",
   "geblokkeerd": "Gesperrt",
   "compliance": "Compliance",
   "rapportages": "Berichte",
   "inkaart": "Unternehmensübersicht",
   "berichten": "Nachrichten",
   "assistent": "Assistent"
  }
 },
 "melding": {
  "tegenbodTitel": "Neues Gegenangebot",
  "tegenbodBody": "{naam} bietet € {tarief}/Std. für {dienst}.",
  "reactieTitel": "Neue Bewerbung",
  "reactieBody": "{naam} möchte {dienst} übernehmen. Wähle, bevor der Job beginnt.",
  "urenEen": "{n} Stundenzettel zu prüfen",
  "urenMeer": "{n} Stundenzettel zu prüfen",
  "urenBody": "Gib sie frei, damit deine Arbeitskräfte ihre Auszahlung anstoßen können.",
  "nietVolTitel": "Schicht noch nicht voll",
  "nietVolBody": "{dienst}: {vrij} Platz/Plätze offen, Beginn in {uren} Std."
 },
 "aanbreng": {
  "tipVan": "Du meldest dich über einen Tipp von {naam} an, einer Arbeitskraft bei ZekerFlex.",
  "tipVanWerker": "Du meldest dich über den Tipp einer Arbeitskraft bei ZekerFlex an."
 }
};
