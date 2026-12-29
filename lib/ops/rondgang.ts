import { env } from "@/lib/env";
import { APP_PAGES } from "@/lib/dev/app-pages.generated";
import { journal } from "@/lib/ops/error-journal";
import { logger } from "@/lib/logger";
import { kvGet, kvSet } from "@/lib/storage/kv";
import { beoordeel, type RondgangProbleem } from "@/lib/ops/rondgang-regels";
import { draaiWerkerRondgang, type WerkerRondgang } from "@/lib/ops/rondgang-werker";
import { draaiWerkgeverRondgang, type WerkgeverRondgang } from "@/lib/ops/rondgang-werkgever";
import { CITIES, REGIO_STEDEN } from "@/lib/seo-cities";
import { SECTORS } from "@/lib/seo-sectors";
import { FUNCTIES, functiePad } from "@/lib/seo-functies";
import { BEDRIJFS_VRAGEN, vraagPad } from "@/lib/seo-vragen";
import { FREELANCE_BRANCHES, branchePad } from "@/lib/seo-freelance";
import { INHUUR_FUNCTIES, inhuurPad } from "@/lib/seo-inhuren";
import { UITZEND_BRANCHES, uitzendPad } from "@/lib/seo-uitzendbureau";
import { BELGIE_ONDERWERPEN, BELGISCHE_STEDEN, belgiePad } from "@/lib/seo-belgie";
import { BUITENLAND_STEDEN, buitenlandPad } from "@/lib/seo-buitenland-stad";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { isNietFlexwerkPad } from "@/lib/marketing/flexwerk-only";
import { alleenFlexwerkAan } from "@/lib/seo/verbergen";

export { beoordeel, type RondgangProbleem };

// ---------------------------------------------------------------------------
// Nachtelijke rondgang (6 nov 2026): elke openbare, vaste pagina van de site
// wordt één keer opgehaald zoals een bezoeker dat doet. Een pagina die niet
// 200 geeft, bijna leeg is of de foutgrens toont, komt als "pagina kapot" in
// het foutenlogboek (Admin → Systeem → Foutmeldingen). De uitkomst staat in
// KV `rondgang:laatste`. Draait via de cron (deploy/cron/entrypoint.sh) op
// /api/internal/rondgang. De pagina's achter de login (werkgever, beheer) vallen
// erbuiten; de belangrijkste werkerpagina's haalt sinds 12 nov een vaste .test-werker
// op (lib/ops/rondgang-werker.ts), met de gewone aanmelding en intern via de app.
// Beheer (/admin, met de verkoopkaart) bewust niet: daarvoor zou de rondgang een
// PLATFORM_ADMIN-account nodig hebben, en zo'n vast beheeraccount met een wachtwoord
// in de omgeving is een groter risico dan wat de controle oplevert (14 nov).
// ---------------------------------------------------------------------------

export interface RondgangUitslag {
  at: string;
  totaal: number;
  ok: number;
  ms: number;
  problemen: RondgangProbleem[];
  /** het werkerdeel (lib/ops/rondgang-werker.ts); de problemen daarvan staan ook in `problemen` (route /dashboard/…) */
  werker?: { ingelogd: boolean; paginas: number; overgeslagen?: string };
  /** het werkgeversdeel (lib/ops/rondgang-werkgever.ts); de problemen daarvan staan ook in `problemen` (route /werkgever/…) */
  werkgever?: { ingelogd: boolean; paginas: number; overgeslagen?: string };
}

export const KV_RONDGANG = "rondgang:laatste";

/** Vaste routes die zonder login bereikbaar horen te zijn. */
const PRIVE = ["/admin", "/dashboard", "/werkgever", "/sales", "/start", "/berichten", "/kyc", "/verifieer-email", "/terminal", "/i/", "/klantenservice"];
/** Uitgezonderd: pagina's die bewust een lege, kleine of bijzondere staat hebben (ook een inlogpoort met alleen een knop; /welkom is de welkomstcarrousel van de app, ±220 tekens). */
const OVERSLAAN = new Set(["/account-verwijderen/voltooid", "/ouder", "/kyc/callback", "/wachtwoord-herstellen", "/mail/voorkeuren", "/nieuwsbrief/bevestigen", "/nieuwsbrief/afmelden", "/kaart", "/id-scan", "/welkom"]);

// Stadspagina's (14 nov): die zijn dynamisch ([stad]) en vielen dus altijd buiten de ronde, ook de regio rond de eigen
// vestiging. Niet alle ±300: per soort twee per nacht, één uit alle steden en één regiostad, steeds een andere, zodat
// elke regiostad binnen 5 nachten en elke stad binnen ±4 weken langskomt. Plus vaste adressen met een querystring.
/** Regiosteden rond de eigen vestiging (Zuidbroek); de lijst zelf staat in lib/seo-cities.ts. */
export { REGIO_STEDEN };
/**
 * Adressen die geen eigen pagina zijn maar wel een eigen weergave hebben. Het welkomstonderwerp van de community (22 nov 2026,
 * lib/community) staat er altijd: zo komt ook de pagina van één onderwerp (/community/[id]) elke nacht langs; /community en
 * /community/regels zelf zijn vaste pagina's en staan al in de lijst.
 */
export const EXTRA_ADRESSEN = ["/register?type=bedrijf", "/community/welkom-stel-je-voor"] as const;

/** De soorten stadspagina: /personeel-inhuren/<stad>, /freelance-werk/<stad>, /bijbaan/<stad> (22 nov 2026) en per sector de werkgevers- en de werkerkant. */
export function stadSoorten(): string[] {
  return ["personeel-inhuren", "freelance-werk", "bijbaan", ...SECTORS.flatMap((s) => [s.slug, s.workerSlug])];
}

/** Het dagnummer van een Amsterdamse dag (een stad per nacht verder). */
export function dagNummer(nu: Date): number {
  const [y, m, d] = amsterdamDayKey(nu).split("-").map(Number);
  return Math.floor(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 86_400_000);
}

/** De steekproef van stadspagina's voor deze nacht: per soort hooguit twee, zonder dubbele. */
export function stadSteekproef(dag: number, steden: readonly string[] = CITIES.map((c) => c.slug), regio: readonly string[] = REGIO_STEDEN, soorten: readonly string[] = stadSoorten()): string[] {
  const regioHier = regio.filter((r) => steden.includes(r));
  const uit: string[] = [];
  soorten.forEach((soort, i) => {
    const keuzes = [steden[(dag + i) % steden.length], regioHier.length ? regioHier[(dag + i) % regioHier.length] : undefined];
    for (const stad of keuzes) {
      const route = stad ? `/${soort}/${stad}` : null;
      if (route && !uit.includes(route)) uit.push(route);
    }
  });
  return uit;
}

export function openbareRoutes(
  paginas: readonly { route: string; dynamic: boolean }[] = APP_PAGES,
  // vlag `publiek-alleen-flexwerk`: dan vallen de verborgen niet-flexwerk-pagina's ook buiten de rondgang (anders melden ze vals kapot)
  alleenFlexwerk = false,
): string[] {
  return paginas
    .filter((p) => !p.dynamic)
    .map((p) => p.route)
    .filter((r) => !PRIVE.some((p) => r === p || r.startsWith(p.endsWith("/") ? p : `${p}/`)))
    .filter((r) => !OVERSLAAN.has(r))
    .filter((r) => !alleenFlexwerk || !isNietFlexwerkPad(r))
    .sort();
}

/** De functiepagina's /werken-als/<functie> (22 nov 2026, lib/seo-functies.ts): dynamisch, maar een korte vaste lijst, dus elke nacht allemaal. */
export function functiePaden(): string[] {
  return FUNCTIES.map(functiePad);
}

/** De vragen van bedrijven /vragen/<vraag> (22 nov 2026, lib/seo-vragen.ts): dynamisch, een korte vaste lijst, dus elke nacht allemaal. */
export function vraagPaden(): string[] {
  return BEDRIJFS_VRAGEN.map(vraagPad);
}

/** Freelance werk per branche /freelance-werk/<branche> (10 dec 2026, lib/seo-freelance.ts): dynamisch, een korte vaste lijst, dus elke nacht allemaal. */
export function freelanceBranchePaden(): string[] {
  return FREELANCE_BRANCHES.map(branchePad);
}

/**
 * "<functie> inhuren" (/inhuren/<functie>, lib/seo-inhuren.ts) en "<branche> uitzendbureau" (/uitzendbureau/<branche>,
 * lib/seo-uitzendbureau.ts), 28 dec 2026: korte vaste lijsten, dus elke nacht allemaal. De stadspagina's
 * /uitzendbureau/<stad> gaan mee in de steekproef (twee per nacht), maar niet in stadSoorten(): hun segment heet [slug].
 */
export function inhuurEnUitzendPaden(dag: number): string[] {
  return [
    ...INHUUR_FUNCTIES.map((i) => inhuurPad(i.functie)),
    ...UITZEND_BRANCHES.map((b) => uitzendPad(b.slug)),
    ...stadSteekproef(dag, CITIES.map((c) => c.slug), REGIO_STEDEN, ["uitzendbureau"]),
  ];
}

/** België, Duits en Engels (29 dec 2026): de vaste pagina's voor bedrijven elke nacht, van de steden per soort één per nacht. */
export function buitenlandRondgangPaden(dag: number): string[] {
  const be = BELGISCHE_STEDEN[dag % BELGISCHE_STEDEN.length];
  const de = BUITENLAND_STEDEN.de[(dag + 1) % BUITENLAND_STEDEN.de.length];
  const en = BUITENLAND_STEDEN.en[(dag + 2) % BUITENLAND_STEDEN.en.length];
  return [
    ...BELGIE_ONDERWERPEN.map((o) => belgiePad(o.slug)),
    ...(be ? [belgiePad(be.slug)] : []),
    ...(de ? [buitenlandPad("de", de.slug)] : []),
    ...(en ? [buitenlandPad("en", en.slug)] : []),
  ];
}

/** Alle openbare adressen van deze nacht: de vaste pagina's, de vaste extra adressen, de functie-, vragen- en freelancebranchepagina's en de steekproef van stadspagina's. */
export function rondgangRoutes(nu: Date = new Date(), alleenFlexwerk = false): string[] {
  const dag = dagNummer(nu);
  return [...openbareRoutes(APP_PAGES, alleenFlexwerk), ...EXTRA_ADRESSEN, ...functiePaden(), ...vraagPaden(), ...freelanceBranchePaden(), ...stadSteekproef(dag), ...inhuurEnUitzendPaden(dag), ...buitenlandRondgangPaden(dag)];
}

async function haal(url: string): Promise<{ status: number | null; body: string; contentType: string }> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "ZekerFlex-rondgang/1.0 (eigen controle)", Accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    });
    return { status: res.status, body: await res.text().catch(() => ""), contentType: res.headers.get("content-type") ?? "" };
  } catch {
    return { status: null, body: "", contentType: "" };
  }
}

/** Haalt elke openbare vaste pagina op (3 tegelijk) en meldt wat kapot is. */
export async function draaiRondgang(basis = env.APP_BASE_URL, gelijktijdig = 3): Promise<RondgangUitslag> {
  const t0 = Date.now();
  const alleenFlexwerk = await alleenFlexwerkAan().catch(() => false);
  const routes = rondgangRoutes(new Date(), alleenFlexwerk);
  const base = basis.replace(/\/+$/, "");
  const problemen: RondgangProbleem[] = [];
  let i = 0;
  const werker = async () => {
    for (;;) {
      const route = routes[i++];
      if (!route) return;
      const r = await haal(`${base}${route}`);
      const reden = beoordeel(r.status, r.body, r.contentType);
      if (reden) problemen.push({ route, status: r.status, reden });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, gelijktijdig) }, werker));
  problemen.sort((a, b) => a.route.localeCompare(b.route));
  for (const p of problemen) journal("error", "pagina kapot", { route: p.route, status: p.status, reason: p.reden });

  // de werkerpagina's als een vaste .test-werker (een storing hier laat de rest van de rondgang staan)
  const w: WerkerRondgang = await draaiWerkerRondgang(gelijktijdig).catch(() => ({ ingelogd: false, paginas: 0, overgeslagen: "werkerdeel mislukt", problemen: [] }));
  for (const p of w.problemen) journal("error", "werkerpagina kapot", { route: p.route, status: p.status, reason: p.reden });
  // en de werkgeverspagina's als een vaste .test-werkgever (zelfde aanpak; een storing laat de rest staan)
  const wg: WerkgeverRondgang = await draaiWerkgeverRondgang(gelijktijdig).catch(() => ({ ingelogd: false, paginas: 0, overgeslagen: "werkgeversdeel mislukt", problemen: [] }));
  for (const p of wg.problemen) journal("error", "werkgeverpagina kapot", { route: p.route, status: p.status, reason: p.reden });
  const alle = [...problemen, ...w.problemen, ...wg.problemen];
  const totaal = routes.length + w.paginas + wg.paginas;
  const uitslag: RondgangUitslag = {
    at: new Date().toISOString(),
    totaal,
    ok: totaal - alle.length,
    ms: Date.now() - t0,
    problemen: alle,
    werker: { ingelogd: w.ingelogd, paginas: w.paginas, ...(w.overgeslagen ? { overgeslagen: w.overgeslagen } : {}) },
    werkgever: { ingelogd: wg.ingelogd, paginas: wg.paginas, ...(wg.overgeslagen ? { overgeslagen: wg.overgeslagen } : {}) },
  };
  await kvSet(KV_RONDGANG, uitslag).catch(() => undefined);
  logger.info("rondgang klaar", { totaal: uitslag.totaal, problemen: problemen.length, ms: uitslag.ms });
  return uitslag;
}

export async function laatsteRondgang(): Promise<RondgangUitslag | null> {
  return kvGet<RondgangUitslag>(KV_RONDGANG);
}
