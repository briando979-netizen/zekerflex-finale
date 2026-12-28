import { BANK_AAN } from "@/lib/app-mode";

// ---------------------------------------------------------------------------
// De cookies van zekerflex.com en de app (14 nov 2026): de lijst in /cookiebeleid §6. Per cookie de echte naam (zoals in
// productie), het doel en de looptijd uit de code. Vroeger stonden er drie soorten zonder looptijd, en "tijdens je bezoek"
// voor een inlog van 8 uur of 30 dagen. tests/cookiebeleid-cookies.test.ts houdt deze lijst gelijk aan de code: een nieuwe
// cookie of een andere looptijd laat de test falen. Websites van klanten (lib/sites) staan op hun eigen domein en vallen
// hierbuiten. Puur: de pagina en de test gebruiken dit.
// ---------------------------------------------------------------------------

const MINUUT = 60;
const UUR = 60 * MINUUT;
const DAG = 24 * UUR;
const JAAR = 365 * DAG;

/** Seconden, of "sessie": weg zodra je de browser sluit. */
export type Looptijd = number | "sessie";

export interface GeplaatsteCookie {
  /** de naam of namen zoals de browser ze ziet (in productie) */
  namen: readonly string[];
  doel: string;
  /** hoe lang de cookie in de browser blijft */
  looptijd: Looptijd;
  /** alleen de inlogcookie: de inlog erin verloopt eerder dan de cookie zelf, tenzij … */
  inlog?: { verloopt: Looptijd; tenzij: string };
  /** false = deze cookie wordt nu niet gezet (de functie staat uit) en hoort dan niet in de lijst */
  aan?: boolean;
}

export const GEPLAATSTE_COOKIES: readonly GeplaatsteCookie[] = [
  // de cookie zelf leeft zo lang als de langste inlog (session.maxAge van NextAuth); de inlog erin heeft zijn eigen einde
  { namen: ["__Secure-zekerflex.session"], doel: "houdt je ingelogd", looptijd: 30 * DAG, inlog: { verloopt: 8 * UUR, tenzij: "tenzij je \"ingelogd blijven\" kiest" } },
  { namen: ["__Secure-authjs.state", "__Secure-authjs.nonce", "__Secure-authjs.pkce.code_verifier"], doel: "rondt inloggen met Google of Apple veilig af", looptijd: 15 * MINUUT },
  { namen: ["__Secure-authjs.callback-url"], doel: "onthoudt waar je na het inloggen met Google of Apple terugkomt", looptijd: "sessie" },
  { namen: ["__Host-authjs.csrf-token"], doel: "beschermt het inloggen tegen misbruik vanaf een andere website", looptijd: "sessie" },
  { namen: ["zf_passkey"], doel: "rondt inloggen met een passkey af", looptijd: 5 * MINUUT },
  { namen: ["zf_tweestap"], doel: "vraagt na inloggen met Google of Apple om je tweestapscode", looptijd: 10 * MINUUT },
  { namen: ["zf_cookie_consent"], doel: "onthoudt dat je de cookiemelding hebt gezien", looptijd: JAAR },
  { namen: ["zf_locale"], doel: "onthoudt je taal", looptijd: JAAR },
  { namen: ["zf_theme"], doel: "onthoudt of je de lichte, de donkere of de automatische weergave (die van je toestel) koos", looptijd: JAAR },
  { namen: ["zf_feestthema"], doel: "onthoudt of je het feestdagenthema (sneeuw in de kopbalk in de winter) aan of uit zette", looptijd: JAAR },
  { namen: ["zf_tekst"], doel: "onthoudt de tekstgrootte die je in de app koos (normaal, groot of extra groot)", looptijd: JAAR },
  { namen: ["zf_welkom"], doel: "onthoudt dat je het welkomstscherm al hebt gezien", looptijd: JAAR },
  { namen: ["zf_balk_dicht"], doel: "onthoudt dat je de aankondigingsbalk hebt weggeklikt", looptijd: 30 * DAG },
  { namen: ["zf_app", "zf_app_ios", "zf_app_chip"], doel: "onthoudt dat je de Android- of iPhone-app gebruikt (en of die de chip van een ID-kaart kan lezen), zodat je de app-weergave krijgt", looptijd: JAAR },
  { namen: ["zf_pwa"], doel: "onthoudt dat je ZekerFlex als geïnstalleerde web-app op je telefoon gebruikt, zodat je als werker het dashboard krijgt in plaats van het scherm 'Installeer de app'", looptijd: JAAR },
  { namen: ["zf_taal_geteld"], doel: "zorgt dat de taal van je browser maar één keer per bezoek anoniem wordt meegeteld; zonder id", looptijd: "sessie" },
  { namen: ["zf_view_as"], doel: "alleen voor beheerders: een scherm alleen-lezend bekijken zoals een gebruiker het ziet", looptijd: 2 * UUR },
  // de doorverwijsbonus werd op ZekerFlex Bank gestort en staat met de bank uit (lib/app-mode.ts): dan zet /r/<code> niets
  { namen: ["zf_ref"], doel: "onthoudt via welke doorverwijslink je binnenkwam, voor de doorverwijsbonus", looptijd: 30 * DAG, aan: BANK_AAN },
  // de aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus.ts): /tip/<code> onthoudt welke werker een bedrijf de link gaf.
  // Alleen gezet als de regeling aan staat (vlag aanbrengbonus); het bedrijf ziet alleen de voornaam van de werker.
  { namen: ["zf_tip"], doel: "onthoudt via de link van welke werker een bedrijf binnenkwam, voor de aanbrengbonus van die werker", looptijd: 30 * DAG },
];

/** De cookies die nu echt gezet kunnen worden (de lijst op /cookiebeleid). */
export function cookiesNu(): readonly GeplaatsteCookie[] {
  return GEPLAATSTE_COOKIES.filter((c) => c.aan !== false);
}

const meervoud = (n: number, een: string, meer: string) => `${n} ${n === 1 ? een : meer}`;

export function looptijdTekst(l: Looptijd): string {
  if (l === "sessie") return "tot je de browser sluit";
  if (l % JAAR === 0) return meervoud(l / JAAR, "jaar", "jaar");
  if (l % DAG === 0) return meervoud(l / DAG, "dag", "dagen");
  if (l % UUR === 0) return meervoud(l / UUR, "uur", "uur");
  if (l % MINUUT === 0) return meervoud(l / MINUUT, "minuut", "minuten");
  return meervoud(l, "seconde", "seconden");
}

/** Eén regel voor de lijst: namen, doel en looptijd. */
export function cookieRegel(c: GeplaatsteCookie): string {
  const looptijd = c.inlog
    ? `blijft tot ${looptijdTekst(c.looptijd)} in je browser; je inlog erin verloopt na ${looptijdTekst(c.inlog.verloopt)}, ${c.inlog.tenzij}`
    : looptijdTekst(c.looptijd);
  return `${c.namen.join(", ")}: ${c.doel}. Looptijd: ${looptijd}.`;
}
