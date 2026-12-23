import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De uitleg onder de downloadknoppen op /app (23 dec 2026). Search Console (28 dagen t/m 21 dec): "flexwerk app" 147 vertoningen
// op plek 23 en "uitzendbureau app" op plek 16, terwijl de pagina alleen een kop en de knoppen had. Daarom: wat je met de app
// doet, voor wie hij is en vier vragen, in gewone tekst. Geen bedragen, geen aantallen klussen en geen belofte over snelheid.
// Of de app in de App Store staat, zegt het blok met de knoppen (components/marketing/AppDownload.tsx); hier dus niet nog eens.
// Puur bestand: de pagina vertaalt met tx(), tests/app-pagina.test.ts leest het.
// ---------------------------------------------------------------------------

export const APP_PAGINA = {
  watKop: vt("Wat doe je met de flexwerk-app?"),
  watIntro: vt("Met de ZekerFlex-app regel je je flexwerk vanaf je telefoon: van de eerste reactie tot je ingediende uren."),
  punten: [
    [vt("Klussen bekijken en reageren"), vt("Je ziet de open klussen en diensten, met het uurtarief erbij, en je reageert zelf op wat bij je past.")],
    [vt("Inchecken op de locatie"), vt("Bij het begin van je dienst check je in op de locatie, zodat het bedrijf weet dat je er bent.")],
    [vt("Uren indienen"), vt("Na je dienst dien je je gewerkte uren in. Het bedrijf keurt ze goed.")],
    [vt("Meldingen en chat"), vt("Je krijgt een melding als er iets verandert, en je stelt je vraag aan het bedrijf in de chat.")],
  ],
  voorWieKop: vt("Voor wie is de app?"),
  voorWie: [
    [vt("Met een KVK-nummer"), vt("Met een KVK-nummer of EU-btw-nummer werk je als zzp'er voor verschillende opdrachtgevers.")],
    [
      vt("Zonder KVK-nummer"),
      vt("Zonder KVK-nummer werk je als uitzendkracht via een aangesloten uitzendbureau; dat bureau is dan je werkgever. ZekerFlex is zelf geen uitzendbureau."),
    ],
  ],
  faqKop: vt("Vragen over de flexwerk-app"),
  faq: [
    {
      q: vt("Wat is een flexwerk-app?"),
      a: vt("Een flexwerk-app is een app waarin je losse diensten en klussen bij bedrijven vindt en zelf kiest wanneer je werkt. In de ZekerFlex-app reageer je op klussen, check je in op de locatie en dien je je uren in."),
    },
    {
      q: vt("Is ZekerFlex een app van een uitzendbureau?"),
      a: vt("Nee. ZekerFlex is een platform en zelf geen uitzendbureau. Zonder KVK-nummer werk je als uitzendkracht via een aangesloten uitzendbureau, dat dan je werkgever is. Met een KVK-nummer of EU-btw-nummer werk je als zzp'er."),
    },
    {
      q: vt("Werkt de app op iPhone en Android?"),
      a: vt("Ja, er is een app voor iPhone en een app voor Android. Bij de knoppen bovenaan deze pagina staat hoe je hem installeert. Je kunt ZekerFlex ook in de browser op je telefoon gebruiken."),
    },
    {
      q: vt("Kan ik de app gebruiken als bijbaan naast mijn studie of werk?"),
      a: vt("Ja. Je kiest zelf op welke diensten je reageert, dus ook alleen in de avond of in het weekend."),
    },
  ],
  meerKop: vt("Verder lezen"),
  links: [
    ["/werken-als", vt("Alle functies: wat doe je en wat heb je nodig")],
    ["/freelance-werk", vt("Freelance werk via ZekerFlex")],
    ["/starten-als-uitzendkracht", vt("Starten als uitzendkracht")],
  ],
} as const;
