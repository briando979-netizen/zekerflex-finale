// GEGENEREERD door scripts/talen-motor.mjs: niet met de hand aanpassen. Verbeteringen horen in lib/i18n/overrides/<taal>.ts.
// inhoud-hash: 162b28b8bc283f42c4d69a9db1b4ad03773a8a191c3c93297c7891c4e8b4b6a1
import type { WerkgeverKleinDict } from "@/lib/i18n/werkgeverklein";
import type { DiepDeelsLijst } from "@/lib/i18n/talen-motor";

export const meta = {
  "taal": "cs",
  "gemaakt": "2026-12-26T00:22:15.085Z",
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
  "titel": "Centrum nápovědy",
  "onder": "Všechno pro dobrou práci se ZekerFlex",
  "zoek": "Co hledáš?",
  "sluit": "Zavřít",
  "terug": "Zpět",
  "tabs": {
   "home": "Domů",
   "hulp": "Pomoc",
   "nieuws": "Novinky"
  },
  "home": {
   "vragen": [
    "Časté dotazy",
    "Rychlé odpovědi na to, na co se firmy ptají nejčastěji"
   ],
   "handleidingen": [
    "Návody",
    "Krok za krokem v naší znalostní bázi"
   ],
   "chat": [
    "Chatuj s námi",
    "Přímý kontakt s naším týmem"
   ],
   "mail": [
    "Napiš nám e-mail",
    "Něco nejde? Pomůžeme ti."
   ],
   "feedback": [
    "Dej nám zpětnou vazbu",
    "Co by šlo lépe? Čteme všechno."
   ],
   "community": [
    "Komunita ZekerFlex",
    "Novinky, otázky a nápady v naší skupině"
   ],
   "status": {
    "titel": "Stav",
    "ok": "Vše funguje, jak má",
    "traag": "Část funguje pomaleji než obvykle",
    "storing": "Došlo k poruše; pracujeme na ní",
    "onbekend": "Zkontroluj, jestli vše funguje"
   }
  },
  "hulp": {
   "titel": "Časté dotazy",
   "leeg": "Na „{q}“ se nenašla odpověď.",
   "vraagHet": "Zeptej se v chatu",
   "alles": "Všechny časté dotazy na webu"
  },
  "feedback": {
   "titel": "Dej nám zpětnou vazbu",
   "uitleg": "Co si myslíš o ZekerFlex pro firmy? Co chybí nebo co není praktické? Tvoje zpráva se dostane k našemu týmu.",
   "veld": "Tvoje zpětná vazba",
   "plaatshouder": "Např. uvítal bych přehled…",
   "stuur": "Odeslat",
   "bezig": "Odesílá se…",
   "klaar": "Díky! Náš tým si tvou zprávu přečte.",
   "fout": "Odeslání se nepovedlo. Zkus to za chvíli znovu.",
   "teKort": "Napiš trochu víc, ať ti lépe porozumíme."
  },
  "nieuws": {
   "titel": "Novinky v aplikaci",
   "nieuw": "Nové"
  },
  "rondleiding": [
   "Prohlídka aplikace",
   "Kde všechno najdeš a jak to funguje, v několika krocích."
  ],
  "kennis": {
   "titel": "Ze znalostní báze",
   "alles": "Centrum nápovědy pro zaměstnavatele na webu"
  },
  "vragen": [
   {
    "v": "Jak zveřejním zakázku?",
    "a": "V části Tvůj start klikni na tlačítko Zveřejnit zakázku. Vyplň, co je potřeba udělat, kdy a kde, a jakou sazbu nabízíš. Pak ji uvidí vhodní pracovníci a mohou reagovat.",
    "link": {
     "label": "Zveřejnit zakázku"
    }
   },
   {
    "v": "Proč ZekerFlex chce údaje o mé firmě?",
    "a": "Zveřejnit zakázku a prohlédnout si reakce můžeš hned, bez kontroly; v části Tvůj start vidíš, jak daleko jsi. Když si vybereš freelancera, zeptáme se ještě na pár údajů: číslo KVK (mimo Nizozemsko číslo DPH nebo registrační číslo), název firmy, kontaktní osobu a kdo podepisuje smlouvu. Pracovníci tak vědí, že jsi skutečná firma. Tvůj výběr se uloží a dostaneš upozornění, jakmile budeš moct plánovat.",
    "link": {
     "label": "Do části Tvůj start"
    }
   },
   {
    "v": "Jak vyberu, koho naplánuji?",
    "a": "Otevři zakázku v části Zakázky. Uvidíš tam, kdo zareagoval. Vyber pracovníka, kterého chceš naplánovat. Nejdřív mu můžeš poslat zprávu v části Chat.",
    "link": {
     "label": "Do části Zakázky"
    }
   },
   {
    "v": "Můžu si znovu vyžádat pracovníky, se kterými jsem spokojený?",
    "a": "Ulož si je do části Oblíbení. Pracovníci, kteří tě sledují, navíc dostanou upozornění hned, jak zveřejníš novou zakázku.",
    "link": {
     "label": "Do části Oblíbení"
    }
   },
   {
    "v": "Jak schválím hodiny?",
    "a": "Po skončení zakázky pracovník odešle hodiny. V části Schvalování hodin vidíš, co čeká. Fakturují se jen schválené hodiny. Nechceš pokaždé klikat sám? Zapni si tam automatické schvalování.",
    "link": {
     "label": "Do části Schvalování hodin"
    }
   },
   {
    "v": "Kde najdu faktury a jak je zaplatím?",
    "a": "V části Faktury máš všechny své faktury. Na faktuře a na platební stránce je uvedeno, jak zaplatit, i bankovním převodem. Pošleš-li peníze, ZekerFlex označí fakturu jako zaplacenou, jakmile částka dorazí na účet.",
    "link": {
     "label": "Do části Faktury"
    }
   },
   {
    "v": "Jak si rychle udělám přehled o personálních nákladech a prostorech?",
    "a": "Otevři Přehled firmy. Vyber typ firmy, načti vzorovou sadu a vyplň počty: personál s úvazky a náklady, prostory (například počet konzultačních místností) a jejich vytížení podle částí dne. Pak uvidíš podíl personálních nákladů, kolik prostorů opravdu potřebuješ v nejrušnější chvíli, kdy je rušno a kdy klid a co to znamená pro vybavení a nasazení lidí.",
    "link": {
     "label": "Do části Přehled firmy"
    }
   },
   {
    "v": "Jak kontaktuji pracovníka?",
    "a": "Přes Chat. Kromě textu můžeš posílat fotky a dokumenty, sdílet polohu (i živě), naplánovat zprávu na později a vytvořit schůzku, na kterou se lidé mohou přihlásit.",
    "link": {
     "label": "Do části Chat"
    }
   },
   {
    "v": "Může se přihlásit i kolega?",
    "a": "Ano. Pozvi kolegy na stránce Tým. Přihlašují se vlastním účtem.",
    "link": {
     "label": "Do části Tým"
    }
   },
   {
    "v": "Jak zablokuji pracovníka?",
    "a": "V části Zablokovaní spravuješ pracovníky, které už na svých zakázkách nechceš. Zablokovaný pracovník s tebou nemůže začít ani novou konverzaci.",
    "link": {
     "label": "Do části Zablokovaní"
    }
   },
   {
    "v": "Kde najdu vzorové smlouvy?",
    "a": "V části Vzorové smlouvy jsou smlouvy, které můžeš použít, a v části Compliance vidíš, co je potřeba zařídit pro pracovníky ve tvé situaci.",
    "link": {
     "label": "Do části Vzorové smlouvy"
    }
   },
   {
    "v": "Jak dostanu upozornění?",
    "a": "Zvoneček nahoře ukazuje, co je nového, například reakci na zakázku nebo čekající hodiny. Zapni si upozornění v telefonu v části Nastavení, budou ti chodit i při zavřeném ZekerFlex.",
    "link": {
     "label": "Do části Nastavení"
    }
   },
   {
    "v": "Něco je špatně s pracovníkem nebo zakázkou. Kdo mi pomůže?",
    "a": "Pošli nám zprávu přes Chatuj s námi; pomůžeme ti co nejdřív. Jde o samotnou zakázku, například časy nebo adresu? Pak pošli zprávu pracovníkovi v části Chat.",
    "link": {
     "label": "Chatuj s námi"
    }
   }
  ],
  "nieuwsItems": [
   {
    "datum": "15. listopadu 2026",
    "titel": "Novinka: Přehled firmy",
    "tekst": "Za pár minut zadej personál, náklady a prostory. Uvidíš podíl personálních nákladů, kolik prostorů opravdu potřebuješ v nejrušnější chvíli, kdy jsou obsazené a kde se můžeš zlepšit.",
    "link": {
     "label": "Do části Přehled firmy"
    }
   },
   {
    "datum": "15. listopadu 2026",
    "titel": "Více možností v chatu",
    "tekst": "Posílej nálepky, sdílej polohu živě (15 minut, 1 hodina nebo 8 hodin), naplánuj zprávu na později, nastav si stav na 24 hodin, pošli kontakt jako vizitku a vytvoř schůzku, na kterou se lidé mohou přihlásit. Všechno najdeš v části Chat.",
    "link": {
     "label": "Do části Chat"
    }
   },
   {
    "datum": "14. listopadu 2026",
    "titel": "Platba bankovním převodem",
    "tekst": "Na faktuře a na platební stránce je nyní uvedeno i to, jak zaplatit bankovním převodem. Jakmile částka dorazí na účet, ZekerFlex označí fakturu jako zaplacenou.",
    "link": {
     "label": "Do části Faktury"
    }
   },
   {
    "datum": "14. listopadu 2026",
    "titel": "Tvá zakázka zůstane uložená při registraci",
    "tekst": "Začneš-li zakázku dřív, než máš účet, po registraci na tebe bude čekat. Nemusíš ji vyplňovat znovu."
   },
   {
    "datum": "10. listopadu 2026",
    "titel": "Název tvé firmy u každé zakázky",
    "tekst": "Pracovníci u každé zakázky i v upozorněních vidí, pro kterou firmu pracují, i když je zakázka na samostatné adrese."
   }
  ]
 },
 "inkaart": {
  "dagen": [
   "pondělí",
   "úterý",
   "středa",
   "čtvrtek",
   "pátek",
   "sobota",
   "neděle"
  ],
  "dagdelen": [
   {
    "naam": "dopoledne",
    "tijd": "6 až 12 h"
   },
   {
    "naam": "odpoledne",
    "tijd": "12 až 18 h"
   },
   {
    "naam": "večer",
    "tijd": "18 až 24 h"
   }
  ],
  "overig": "Ostatní",
  "pagina": {
   "titel": "Přehled firmy",
   "eyebrow": "Přehled",
   "subtitel": "Za pár minut zadej personál, náklady a prostory. Uvidíš, kolik stojí personál, kolik prostorů opravdu potřebuješ, kdy je rušno a co se dá zlepšit."
  },
  "tabs": {
   "label": "Části Přehledu firmy",
   "resultaat": "Výsledek",
   "gegevens": "Údaje",
   "personeel": "Personál",
   "ruimtes": "Prostory",
   "bezetting": "Obsazenost"
  },
  "voortgang": {
   "titel": "Jak úplný je tvůj obraz?",
   "aria": "Úplnost vyplněných údajů",
   "hint": "Stačí odhad. Čím víc vyplníš, tím přesněji ti můžeme poradit."
  },
  "balk": {
   "bewaar": "Uložit",
   "bezig": "Ukládání…",
   "gewijzigd": "Máš neuložené změny.",
   "klaar": "Vše je uloženo.",
   "bewaard": "Uloženo.",
   "fout": "Uložení se nepovedlo. Zkus to za chvíli znovu.",
   "alleenLezen": "Tyto údaje si můžeš prohlížet. Upravuje je správce nebo místní manažer."
  },
  "start": {
   "titel": "Začni typem firmy",
   "tekst": "V části Údaje vyber, jakou firmu máš, a načti vzorovou sadu: příslušné prostory a skupiny personálu už v ní budou. Ty vyplníš počty a čísla; my spočítáme, co z toho vyplývá.",
   "knop": "Do části Údaje"
  },
  "kpi": {
   "personeelPct": "Personální náklady, % z tržeb",
   "kostenPerFte": "Náklady na plný úvazek",
   "ruimtes": "Prostory",
   "gemBezetting": "Průměrná obsazenost",
   "omzetPerFte": "Tržby na plný úvazek",
   "huurPct": "Nájem, % z tržeb",
   "omzetPerM2": "Tržby na m²",
   "m2PerFte": "m² na plný úvazek",
   "perJaar": "{bedrag} ročně",
   "doel": "cíl {pct}%",
   "fte": "{n} úvazků",
   "m2Samen": "celkem {n} m²",
   "vulPersoneelOmzet": "Vyplň personál a tržby",
   "vulFte": "V části Personál vyplň úvazky",
   "vulOppervlakte": "Vyplň plochu pro m²",
   "vulDrukte": "V části Obsazenost vyplň vytížení",
   "overOpen": "za otevřené části dne, vyplněné typy prostorů: {n}",
   "kerncijfers": "Klíčová čísla",
   "meer": "Další čísla"
  },
  "signalen": {
   "kop": "Čeho si všimnout",
   "leeg": "Zatím nic zvláštního. Vyplň víc a podíváme se s tebou.",
   "aandacht": "Pozor",
   "info": "Info",
   "sjablonen": {
    "geen-ruimtes": {
     "titel": "Přidej prostory",
     "waarom": "Bez prostorů nemůžeme nic říct o obsazenosti ani o rozdělení. V části Prostory vyber vzorovou sadu pro svůj typ firmy, nebo je přidej sám."
    },
    "geen-bezetting": {
     "titel": "Vyplň, kdy jsou prostory obsazené",
     "waarom": "Máš prostory, ale ještě není vyplněno, jak jsou vytížené. V části Obsazenost zadej u každého prostoru procento podle částí dne (stačí odhad) a uvidíš, kde zbývá kapacita."
    },
    "personeel-boven-doel": {
     "titel": "Personální náklady jsou o {teveel} procentních bodů nad cílem",
     "waarom": "Personální náklady tvoří {pct}% tržeb, tvůj cíl je {doel}%. Podívej se na chvíle, kdy je lidí víc, než je potřeba (viz rozpis níže), a flexibilní pracovníky nasazuj jen v rušných chvílích.",
     "waaromAnders": "Personální náklady tvoří {pct}% tržeb, tvůj cíl je {doel}%. To je přibližně {bedrag} ročně. Podívej se na chvíle, kdy je lidí víc, než je potřeba (viz rozpis níže), a flexibilní pracovníky nasazuj jen v rušných chvílích.",
     "actie": "Zveřejnit zakázku na rušnou chvíli"
    },
    "personeel-binnen-doel": {
     "titel": "Personální náklady jsou v rámci cíle",
     "waarom": "{pct}% tržeb, tvůj cíl je {doel}%."
    },
    "personeel-doel": {
     "titel": "Personální náklady tvoří {pct}% tržeb",
     "waarom": "V části Údaje nastav cíl pro toto procento a ukážeme ti, jestli jsi nad ním, nebo pod ním. Srovnání s jinými firmami neposkytujeme: výsledek příliš závisí na druhu práce."
    },
    "personeel-omzet": {
     "titel": "Vyplň tržby pro výpočet podílu personálních nákladů",
     "waarom": "Máme personál, ale zatím ne roční tržby (nebo rozpočet). Bez nich procento nespočítáme."
    },
    "rustig": {
     "titel": "{naam}: průměrná obsazenost {gemiddeld}%",
     "waarom": "To je pod hranicí {grens}%, kterou používáme, dokud nenastavíš cíl. Můžeš využití sdílet s jiným oddělením, naplánovat tam jiné činnosti, nebo dát prostoru jiné určení.",
     "waaromAnders": "To je pod tvým cílem {grens}%. Můžeš využití sdílet s jiným oddělením, naplánovat tam jiné činnosti, nebo dát prostoru jiné určení.",
     "erbij": "Dohromady tyto prostory stojí prázdné asi {uren} h týdně v rámci otevírací doby."
    },
    "minder-nodig": {
     "titel": "{naam}: v nejrušnější chvíli potřebuješ {nodig} z {aantal}",
     "waarom": "Nejrušnější chvíle je {plek} (obsazenost {pct}%). Tehdy zůstává volných {leeg}. Neznamená to, že je třeba je zrušit: spočítej, jestli jdou špičky rozložit a jestli lze prostor využít jinak."
    },
    "vol": {
     "titel": "{naam}: {plek} obsazenost {pct}%",
     "waarom": "V tuto chvíli skoro nezbývá místo na přetažení ani na další termín. Zkus tuto chvíli rozložit do klidnějších částí dne."
    },
    "spreiding": {
     "titel": "Vytížení je během týdne rozložené nerovnoměrně",
     "waarom": "Nejrušnější část dne je {piekPlek} ({piekPct}%), nejklidnější {dalPlek} ({dalPct}%): rozdíl {verschil} procentních bodů. Kdo potřebuje ve špičce víc lidí a v útlumu méně, může ve špičce nasadit flexibilní pracovníky místo stálého personálu.",
     "actie": "Zveřejnit zakázku na špičku"
    },
    "m2-per-fte": {
     "titel": "{m2fte} m² prostoru na plný úvazek",
     "waarom": "Máš {m2} m² prostorů a {fte} úvazků. Porovnej toto číslo s předchozím rokem nebo s jinou vlastní pobočkou; obecnou normu neuvádíme."
    }
   }
  },
  "rooster": {
   "kop": "Kdy je rušno",
   "uitleg": "Průměrná obsazenost všech prostorů podle částí dne. Tmavší znamená rušnější; pomlčka znamená zavřeno nebo nevyplněno.",
   "piekDal": "Nejrušnější chvíle je {piek} ({piekPct}%), nejklidnější {dal} ({dalPct}%).",
   "gesloten": "zavřeno nebo nevyplněno",
   "bezet": "obsazenost {pct}%",
   "caption": "Průměrná obsazenost podle dnů a částí dne"
  },
  "perRuimte": {
   "kop": "Podle prostorů",
   "caption": "Obsazenost a kapacita podle prostorů",
   "ruimte": "Prostor",
   "aantal": "Počet",
   "gemBezet": "Prům. obsaz.",
   "nodig": "Potřeba ve špičce",
   "leeg": "Volné ve špičce",
   "uren": "Volné hodiny týdně",
   "noot": "Vše výše vychází z toho, co jsi sám vyplnil; s jinými firmami nesrovnáváme."
  },
  "gegevens": {
   "bedrijfKop": "O jaký typ firmy jde?",
   "soort": "Typ firmy",
   "soortUitleg": "Podle toho předem vyplníme názvy prostorů a skupin personálu. Počty a čísla vyplníš ty.",
   "jaar": "Za který rok jsou čísla?",
   "voorbeeld": "Načíst vzorovou sadu pro {soort}",
   "vervangVraag": "Tvé současné prostory a skupiny personálu se nahradí názvy ze vzorové sady. Vyplněné počty a obsazenost se ztratí. Pokračovat?",
   "ja": "Ano, nahradit",
   "nee": "Ne, nechat tak",
   "geldKop": "Peníze",
   "geldUitleg": "Ročně, v celých eurech. Stačí odhad.",
   "omzet": "Tržby nebo rozpočet",
   "personeelskosten": "Celkové personální náklady",
   "personeelskostenUitleg": "Jen pokud je nevyplňuješ po skupinách v části Personál. Započítej i odvody zaměstnavatele.",
   "huur": "Nájem prostorů",
   "perJaarEenheid": "€ ročně",
   "doelenKop": "Tvé vlastní cíle",
   "doelenUitleg": "Kam se chceš dostat? Srovnáváme s tvým vlastním cílem, ne s jinými firmami. Můžeš nechat prázdné.",
   "doelPersoneel": "Cíl pro personální náklady",
   "doelPersoneelEenheid": "% z tržeb",
   "doelBezetting": "Cíl pro obsazenost prostorů",
   "doelBezettingEenheid": "% obsazenost",
   "doelBezettingUitleg": "Prostory, které jsou v průměru níž, dostanou upozornění. Bez cíle používáme 40%.",
   "openKop": "Kdy máš otevřeno?",
   "openUitleg": "Zaškrtni části dne, kdy se prostory používají. Jen ty se počítají do obsazenosti.",
   "openCaption": "Otevřené části dne podle dnů",
   "openLabel": "{dag} {deel} otevřeno"
  },
  "personeel": {
   "uitleg": "Skupiny personálu s jejich úvazky (ekvivalent plného úvazku) a ročními náklady včetně odvodů zaměstnavatele. Znáš jen součet? Vyplň ho v části Údaje.",
   "groep": "Skupina",
   "fte": "Počet úvazků",
   "kosten": "Náklady",
   "verwijder": "Smazat skupinu {naam}",
   "leeg": "Zatím žádné skupiny. Přidej jednu, nebo v části Údaje načti vzorovou sadu.",
   "voeg": "+ Přidat skupinu"
  },
  "ruimtes": {
   "uitleg": "Jeden řádek pro každý typ prostoru. Máš 12 stejných konzultačních místností? Stačí jeden řádek s počtem 12. Plocha je plocha jednoho prostoru. Oddělení a patro pomáhají vidět, jak je vše rozdělené.",
   "naam": "Název",
   "soort": "Typ",
   "soortUitleg": "Například konzultační místnost nebo učebna",
   "aantal": "Počet",
   "m2": "Plocha na prostor",
   "plekken": "Místa na prostor",
   "plekkenUitleg": "Židle, lůžka nebo pracovní místa",
   "afdeling": "Oddělení",
   "verdieping": "Patro",
   "notitie": "Poznámka",
   "notitieUitleg": "Například: sousedí s čekárnou",
   "verwijder": "Smazat prostor {naam}",
   "leeg": "Zatím žádné prostory. Přidej jeden, nebo v části Údaje načti vzorovou sadu pro svůj typ firmy.",
   "voeg": "+ Přidat prostor",
   "nieuwNaam": "Nový prostor",
   "nieuweGroep": "Nová skupina"
  },
  "bezetting": {
   "uitleg": "Kolik procent prostorů (tohoto typu) je v průměru obsazeno v každé části dne? Stačí odhad. Části dne, kdy nemáš otevřeno, nevyplňuj; pokud to nesedí, zapni je jako otevřené v části Údaje.",
   "eerst": "Nejdřív přidej prostory v části Prostory.",
   "ruimte": "Prostor",
   "vul": "Vyplnit všechny otevřené části dne hodnotou (%)",
   "vulKnop": "Vyplnit",
   "kopieer": "Zkopírovat do všech prostorů",
   "geenOpen": "Žádná část dne není nastavená jako otevřená. V části Údaje zapni, kdy máš otevřeno.",
   "caption": "Obsazenost prostoru {naam} podle dnů a částí dne, v procentech",
   "cel": "{naam}, {dag} {deel}, procento obsazenosti{gesloten}",
   "gesloten": "(zavřeno)"
  }
 },
 "rondleiding": {
  "stap": "Krok {n} z {m}",
  "volgende": "Další",
  "vorige": "Předchozí",
  "overslaan": "Přeskočit",
  "klaar": "Hotovo",
  "opnieuw": [
   "Prohlídka aplikace",
   "Kde všechno najdeš a jak to funguje, v několika krocích."
  ],
  "stappen": {
   "welkom": [
    "Vítej v ZekerFlex",
    "V několika krocích ti ukážeme, kde jako firma všechno najdeš: zveřejňování zakázek, výběr lidí, schvalování hodin a placení. Přeskočit můžeš kdykoliv."
   ],
   "klus": [
    "Zveřejnění zakázky",
    "Klikni na Zveřejnit zakázku, vyplň, co je potřeba udělat, kdy a kde, a jakou sazbu nabízíš. Pak ji uvidí vhodní pracovníci. Všechny zakázky najdeš v části Zakázky."
   ],
   "inplannen": [
    "Naplánování pracovníka",
    "Otevři zakázku v části Zakázky: uvidíš, kdo zareagoval. Vyber pracovníka, kterého chceš naplánovat. Nejdřív mu můžeš poslat zprávu v části Chat. Pokud si někoho vybereš a tvá firma ještě není ověřená, nejdřív se zeptáme na pár firemních údajů; tvůj výběr se uloží."
   ],
   "uren": [
    "Schvalování hodin",
    "Po skončení pracovník odešle hodiny. V části Schvalování hodin je schválíš nebo opravíš. Fakturují se jen schválené hodiny; automatické schvalování si tam můžeš zapnout."
   ],
   "facturen": [
    "Faktury a placení",
    "V části Faktury máš všechny své faktury. Zaplatit můžeš online nebo bankovním převodem; jak na to, je uvedeno na faktuře a na platební stránce."
   ],
   "chat": [
    "Chat s pracovníky",
    "Přes Chat posíláš zprávy, fotky a dokumenty, sdílíš polohu, plánuješ zprávu na později nebo vytvoříš schůzku, na kterou se lidé mohou přihlásit."
   ],
   "hulp": [
    "Pomoc a návody",
    "Pod otazníkem najdeš časté dotazy, novinky, návody a chat s naším týmem. V menu je také Centrum nápovědy. Prohlídku si tam můžeš kdykoliv spustit znovu."
   ]
  }
 },
 "kaart": {
  "title": "Tvoje první zakázka",
  "sub": "Ještě {nog} z {totaal} kroků, asi {min} min.",
  "stepOf": "Krok {n} z {totaal}",
  "minutes": "± {min} min",
  "minutesNul": "dáme ti vědět",
  "optional": "tip",
  "start": "Pokračovat"
 },
 "stappen": {
  "org": {
   "title": "Řekni, jaká je tvoje firma",
   "why": "Díky tomu ti u nové zakázky ukážeme vhodné kandidáty."
  },
  "adres": {
   "title": "Potvrď adresu pracoviště",
   "why": "Freelanceři vidí, kam přijdou pracovat, a spočítáme jejich dobu cesty na tvou adresu."
  },
  "profiel": {
   "title": "Podívej se na profil firmy",
   "why": "Název firmy, kontaktní údaje a logo: freelanceři tak hned vidí, kdo jsi."
  },
  "email": {
   "title": "Potvrď svou e-mailovou adresu",
   "why": "Tak víme, že je to tvoje adresa. Bez potvrzení neposíláme upozornění na reakce a hodiny."
  },
  "klus": {
   "title": "Zveřejni první zakázku",
   "why": "Zveřejnění zakázky trvá pár minut. Hned je online a freelanceři ve tvém regionu mohou reagovat."
  },
  "reacties": {
   "title": "Podívej se na reakce na zakázku",
   "why": "Jakmile freelancer zareaguje, dostaneš upozornění. Uvidíš, kdo to je, jak často dorazil a jakou sazbu chce."
  },
  "kiezen": {
   "title": "Vyber freelancera",
   "why": "Vyber, koho chceš naplánovat. Pak se zeptáme ještě na pár firemních údajů a tvůj výběr se uloží."
  },
  "afronden": {
   "title": "Dokonči svůj start",
   "why": "Jakmile někoho naplánuješ, tvůj start je hotový."
  }
 },
 "samen": {
  "groep": {
   "planning": "Plánování",
   "uren": "Hodiny",
   "werkers": "Moji pracovníci",
   "regels": "Pravidla a smlouvy",
   "cijfers": "Čísla",
   "chat": "Chat"
  },
  "tab": {
   "kalender": "Kalendář",
   "week": "Týdenní rozpis",
   "planner": "Plánovač rozpisu",
   "agenda": "Diář",
   "uren": "Schvalování",
   "inchecken": "Check-in pomocí QR kódu",
   "favorieten": "Oblíbení",
   "bewaard": "Uložené",
   "geblokkeerd": "Zablokovaní",
   "compliance": "Compliance",
   "rapportages": "Reporty",
   "inkaart": "Přehled firmy",
   "berichten": "Zprávy",
   "assistent": "Asistent"
  }
 },
 "melding": {
  "tegenbodTitel": "Nová protinabídka",
  "tegenbodBody": "{naam} nabízí € {tarief}/h za {dienst}.",
  "reactieTitel": "Nová reakce",
  "reactieBody": "{naam} chce dělat {dienst}. Vyber před začátkem zakázky.",
  "urenEen": "Výkazy hodin ke schválení: {n}",
  "urenMeer": "Výkazy hodin ke schválení: {n}",
  "urenBody": "Schval je, aby pracovníci mohli spustit svou výplatu.",
  "nietVolTitel": "Směna ještě není obsazená",
  "nietVolBody": "{dienst}: volná místa: {vrij}, začíná za {uren} h."
 },
 "aanbreng": {
  "tipVan": "Registruješ se na tip od: {naam}, pracovníka v ZekerFlex.",
  "tipVanWerker": "Registruješ se na tip od pracovníka v ZekerFlex."
 }
};
