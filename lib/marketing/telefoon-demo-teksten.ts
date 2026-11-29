import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De zinnen van de telefoon bij "De app" (components/marketing/TelefoonDemo.tsx, 29 nov 2026). Dat is een clientonderdeel: het
// krijgt geen vertaalfunctie van de server, dus staan de zinnen hier met vt("…") voor het zoekscript, en de pagina geeft ze via
// <SiteZinnen> vertaald mee. Puur bestand: ook het clientonderdeel importeert het.
// ---------------------------------------------------------------------------

const TAB = {
  klussen: vt("Klussen"),
  agenda: vt("Agenda"),
  berichten: vt("Berichten"),
  uren: vt("Uren"),
} as const;

export const TELEFOON_TABS = [TAB.klussen, TAB.agenda, TAB.berichten, TAB.uren] as const;

/**
 * De zeven dagafkortingen als één zin, ma t/m zo: een afkorting als "ma" of "di" los laten vertalen gaat mis (zonder
 * samenhang weet een vertaler niet dat het een dag is). Zie korteDagen() voor het terugsplitsen.
 */
const DAGEN_KORT = vt("ma, di, wo, do, vr, za, zo");

export const TELEFOON_TEKSTEN = {
  voorbeeld: vt("Voorbeeld van de app"),
  veeg: vt("Veeg door de app, of tik op een tab"),
  // scherm Klussen
  gematcht: vt("Gematcht in 6 min"),
  functie: vt("Horeca-medewerker"),
  functieRegel: vt("Vakkenvuller · Amsterdam-West"),
  kaartMagazijn: vt("Magazijn · Utrecht"),
  kaartMorgen: vt("Morgen · 07:00 - 15:30"),
  reageer: vt("Reageer"),
  inchecken: vt("Inchecken op locatie"),
  incheckenSub: vt("Automatisch via je telefoon"),
  urenIndienen: vt("Uren indienen"),
  urenIndienenSub: vt("Na je dienst, in een paar tikken"),
  // scherm Agenda
  agendaSub: vt("Deze week · 2 diensten"),
  // scherm Berichten
  berichtenSub: vt("Chat met je opdrachtgever en met ons"),
  typ: vt("Typ een bericht…"),
  // scherm Uren
  urenSub: vt("Deze week"),
  urenTotaal: vt("14 uur"),
  urenTotaalSub: vt("gewerkt in 2 diensten"),
} as const;

export const TELEFOON_DAGEN = {
  kort: DAGEN_KORT,
  /** welke van de zeven dagen een dienst heeft (ma t/m zo) */
  vol: [false, true, false, false, true, false, false],
} as const;

/** Splitst de vertaalde dagenzin terug in zeven afkortingen; klopt het aantal niet, dan blijft het Nederlands. */
export function korteDagen(vertaald: string): readonly string[] {
  const lijst = vertaald.split(/\s*[,،、]\s*/u).filter((d) => d !== "");
  return lijst.length === 7 ? lijst : DAGEN_KORT.split(", ");
}

export const TELEFOON_MELDINGEN = [
  { van: "ZekerFlex", tekst: vt("Nieuwe klus bij jou in de buurt: Magazijn · Utrecht") },
  { van: vt("Magazijn · Utrecht"), tekst: vt("Je bent gekozen. Tot morgen om 07:00!") },
  { van: "ZekerFlex", tekst: vt("Je uren zijn goedgekeurd") },
] as const;

export const TELEFOON_AFSPRAKEN = [
  { dag: vt("Dinsdag"), tijd: "07:00 - 15:30", wat: vt("Magazijn · Utrecht"), status: vt("Bevestigd"), klaar: true },
  { dag: vt("Vrijdag"), tijd: "17:00 - 23:00", wat: vt("Horeca · Amsterdam-West"), status: vt("Bevestigd"), klaar: true },
  { dag: vt("Zaterdag"), tijd: vt("Hele dag"), wat: vt("Je staat op beschikbaar"), status: vt("Open"), klaar: false },
] as const;

/** `tijd` is een tijdstip, een woord of (getal) de index van een dag in korteDagen(): "ma" is dan de eerste. */
export const TELEFOON_GESPREKKEN = [
  { naam: vt("Magazijn · Utrecht"), tekst: vt("Top, tot morgen om 07:00!"), tijd: "09:12", nieuw: 1 },
  { naam: vt("Horeca · Amsterdam-West"), tekst: vt("Kun je vrijdag ook een uur eerder?"), tijd: vt("gisteren"), nieuw: 2 },
  { naam: "ZekerFlex", tekst: vt("Je ID is goedgekeurd. Je kunt aan de slag."), tijd: 0, nieuw: 0 },
] as const;

export const TELEFOON_UREN = [
  { wat: vt("Di · Magazijn"), uren: vt("8 uur"), status: vt("Goedgekeurd"), klaar: true },
  { wat: vt("Vr · Horeca"), uren: vt("6 uur"), status: vt("Ingediend"), klaar: false },
] as const;

/** Alle zinnen van de telefoon, voor <SiteZinnen>. */
export const TELEFOON_ZINNEN: readonly string[] = [
  ...TELEFOON_TABS,
  DAGEN_KORT,
  ...Object.values(TELEFOON_TEKSTEN),
  ...TELEFOON_MELDINGEN.flatMap((m) => [m.van, m.tekst]),
  ...TELEFOON_AFSPRAKEN.flatMap((a) => [a.dag, a.tijd, a.wat, a.status]),
  ...TELEFOON_GESPREKKEN.flatMap((g) => [g.naam, g.tekst, ...(typeof g.tijd === "string" ? [g.tijd] : [])]),
  ...TELEFOON_UREN.flatMap((u) => [u.wat, u.uren, u.status]),
];
