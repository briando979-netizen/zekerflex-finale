import bcrypt from "bcryptjs";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { setFiscal } from "@/lib/fiscal/store";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { APP_COOKIE } from "@/lib/app-mode";
import { beoordeel, type RondgangProbleem } from "@/lib/ops/rondgang-regels";

// ---------------------------------------------------------------------------
// Het werkerdeel van de nachtelijke rondgang (12 nov 2026, ontwerp met 86): de belangrijkste /dashboard-pagina's,
// opgehaald als een vaste .test-werker. Zo zien we een 500 op een werkerpagina voordat een werker klaagt.
//   - Geen achterdeur: de gewone NextAuth-aanmelding (csrf → callback/credentials) met een eigen wachtwoord uit
//     .env.production (RONDGANG_WERKER_PASS, gemaakt door deploy/scripts/env-aanvullen.sh, nooit afgedrukt).
//   - Intern via de app zelf (http://localhost:<poort> in de app-container, met X-Forwarded-Host/-Proto zoals Caddy):
//     CrowdSec en de toegangslogs zien er niets van.
//   - Alleen GET. De sessiecookie leeft alleen in het geheugen van deze ene run: nooit in KV, een log of de uitslag.
//   - Het account is een .test-adres: buiten de onboardingregel, zonder mail, buiten de statistieken; zonder
//     FreelancerProfile en zonder ID-controle telt het niet mee in matching of Beheer → Te keuren.
//   - Alleen pagina's die bij het laden geen betaalde of externe dienst aanroepen (dus niet uitbetalingen of bank,
//     inchecken, de assistent en de modules).
// ---------------------------------------------------------------------------

export const RONDGANG_WERKER_STANDAARD = "rondgang@zekerflex.test";

/** De werkerpagina's van de rondgang (alle vast, geen [id]); tests/rondgang-werker.test.ts eist dat ze bestaan. */
export const WERKER_PAGINAS = [
  "/dashboard/klussen",
  "/dashboard/diensten",
  "/dashboard/uren",
  "/dashboard/berichten",
  "/dashboard/account",
  "/dashboard/profiel",
  "/dashboard/verificatie",
  "/dashboard/fiscaal",
  "/dashboard/administratie",
  "/dashboard/beschikbaarheid",
  "/dashboard/certificaten",
  "/dashboard/favorieten",
  "/dashboard/eerste-indruk",
  "/dashboard/vooruitblik",
  "/dashboard/verzekering",
  "/dashboard/paspoort",
  // "Introduceer een bedrijf" (17 nov): alleen KV en database bij het laden
  "/dashboard/introduceren",
  // "Jouw jaar" (9 dec): alleen de database bij het laden
  "/dashboard/jaar",
  // de aanbrengbonus (10 dec): alleen KV en database bij het laden (de eerste keer krijgt het account zijn code)
  "/dashboard/aanbrengbonus",
  // de machtiging om te factureren (16 dec): alleen KV en database bij het laden
  "/dashboard/machtiging",
  // vacatures (21 dec): alleen KV en database bij het laden; met de vlag uit stuurt de pagina door naar /dashboard
  "/dashboard/vacatures",
] as const;

export interface WerkerRondgang {
  ingelogd: boolean;
  paginas: number;
  /** waarom het werkerdeel niet draaide (geen wachtwoord, geen .test-adres, inloggen mislukt, 403) */
  overgeslagen?: string;
  problemen: RondgangProbleem[];
}

/**
 * Zorgt dat precies dit ene .test-account bestaat, als werker, met het wachtwoord uit de omgeving. Raakt nooit een
 * ander account: alles gaat via het exacte e-mailadres, en een adres dat niet op een testdomein eindigt, weigert hij.
 */
export async function zorgVoorRondgangWerker(email: string, wachtwoord: string): Promise<{ id: string } | null> {
  const adres = email.trim().toLowerCase();
  if (!isReservedTestAddress(adres) || wachtwoord.length < 16) return null;
  const bestaand = await prisma.user.findUnique({ where: { email: adres }, select: { id: true, passwordHash: true } });
  if (!bestaand) {
    const nieuw = await prisma.user.create({
      data: { email: adres, fullName: "Rondgang (controle)", passwordHash: await bcrypt.hash(wachtwoord, 10), emailVerifiedAt: new Date() },
      select: { id: true },
    });
    await prisma.membership.create({ data: { userId: nieuw.id, tenantId: "org_platform", role: "FREELANCER" } });
    // een soort, zodat de werkerpagina's hun gewone inhoud tonen
    await setFiscal(nieuw.id, { workerKind: "uitzendkracht" });
    return nieuw;
  }
  if (!bestaand.passwordHash || !(await bcrypt.compare(wachtwoord, bestaand.passwordHash))) {
    await prisma.user.update({ where: { email: adres }, data: { passwordHash: await bcrypt.hash(wachtwoord, 10) } });
  }
  return { id: bestaand.id };
}

export type Jar = Map<string, string>;

function neemCookies(res: Response, jar: Jar): void {
  const lijst = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  for (const c of lijst) {
    const nv = c.split(";")[0] ?? "";
    const i = nv.indexOf("=");
    if (i > 0) jar.set(nv.slice(0, i).trim(), nv.slice(i + 1));
  }
}

const cookieKop = (jar: Jar): string => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");

function kop(wie = "werker"): Record<string, string> {
  const host = new URL(env.APP_BASE_URL).host;
  return { "x-forwarded-host": host, "x-forwarded-proto": "https", "user-agent": `ZekerFlex-rondgang/1.0 (eigen controle, ${wie})` };
}

/** Meldt het account aan via de gewone NextAuth-route; true = er is een sessiecookie. Logt en bewaart niets. Ook voor de werkgever (rondgang-werkgever.ts). */
export async function meldAan(intern: string, email: string, wachtwoord: string, jar: Jar, terugPad = "/dashboard/klussen", wie = "werker"): Promise<boolean> {
  const csrf = await fetch(`${intern}/api/auth/csrf`, { headers: kop(wie), cache: "no-store", signal: AbortSignal.timeout(15_000) });
  neemCookies(csrf, jar);
  const csrfToken = ((await csrf.json().catch(() => ({}))) as { csrfToken?: unknown }).csrfToken;
  if (typeof csrfToken !== "string") return false;
  const res = await fetch(`${intern}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { ...kop(wie), "content-type": "application/x-www-form-urlencoded", cookie: cookieKop(jar) },
    body: new URLSearchParams({ csrfToken, email, password: wachtwoord, callbackUrl: `${env.APP_BASE_URL.replace(/\/+$/, "")}${terugPad}` }),
    signal: AbortSignal.timeout(15_000),
  });
  neemCookies(res, jar);
  // de sessiecookie zoals lib/auth/session.ts hem noemt (in productie __Secure-zekerflex.session; live gemeten 12 nov)
  return jar.has(SESSION_COOKIE);
}

/** Haalt één ingelogde pagina op (zonder redirects te volgen naar buiten). Ook voor de werkgever. */
export async function haalWerker(intern: string, route: string, jar: Jar, wie = "werker"): Promise<{ status: number | null; body: string; contentType: string; naar: string | null }> {
  try {
    const res = await fetch(`${intern}${route}`, {
      headers: { ...kop(wie), cookie: cookieKop(jar), accept: "text/html" },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    const naar = res.headers.get("location");
    return { status: res.status, body: naar ? "" : await res.text().catch(() => ""), contentType: res.headers.get("content-type") ?? "", naar };
  } catch {
    return { status: null, body: "", contentType: "", naar: null };
  }
}

/** Het pad van een redirect (absoluut of relatief), zonder query. */
export function redirectPad(naar: string): string {
  try {
    return new URL(naar, "http://x").pathname;
  } catch {
    return naar;
  }
}

/** Het werkerdeel: aanmelden en de pagina's beoordelen. Zonder wachtwoord of met een fout adres: overgeslagen. */
export async function draaiWerkerRondgang(gelijktijdig = 3, intern = `http://localhost:${process.env.PORT ?? "3000"}`): Promise<WerkerRondgang> {
  const email = (env.RONDGANG_WERKER_EMAIL ?? RONDGANG_WERKER_STANDAARD).trim().toLowerCase();
  const wachtwoord = env.RONDGANG_WERKER_PASS;
  const leeg = (overgeslagen: string): WerkerRondgang => ({ ingelogd: false, paginas: 0, overgeslagen, problemen: [] });
  if (!wachtwoord) return leeg("geen RONDGANG_WERKER_PASS");
  if (!isReservedTestAddress(email)) return leeg("het werkeradres eindigt niet op een testdomein");
  const account = await zorgVoorRondgangWerker(email, wachtwoord).catch(() => null);
  if (!account) return leeg("het rondgang-account kon niet worden klaargezet");

  // de werker-omgeving draait sinds 21 nov alleen in de app (app/dashboard/layout.tsx): de rondgang doet zich voor als de app,
  // anders ziet hij op elke pagina alleen "Installeer de app" en valt een kapotte pagina 's nachts niet op (rondgang 22 nov)
  const jar: Jar = new Map([[APP_COOKIE, "1"]]);
  const ingelogd = await meldAan(intern, email, wachtwoord, jar).catch(() => false);
  if (!ingelogd) {
    return { ingelogd: false, paginas: 0, overgeslagen: "inloggen mislukt", problemen: [{ route: "/login", status: null, reden: "de rondgang-werker kon niet inloggen" }] };
  }

  const problemen: RondgangProbleem[] = [];
  let i = 0;
  let gestopt = false;
  const loper = async () => {
    for (;;) {
      if (gestopt) return;
      const route = WERKER_PAGINAS[i++];
      if (!route) return;
      const r = await haalWerker(intern, route, jar);
      if (r.status === 403) {
        // nooit een reeks 403's (CrowdSec); voor dit account niet te verwachten, dus stoppen en melden
        gestopt = true;
        problemen.push({ route, status: 403, reden: "geweigerd (403): werkerdeel gestopt" });
        return;
      }
      if (r.naar) {
        const pad = redirectPad(r.naar);
        if (pad.startsWith("/login")) problemen.push({ route, status: r.status, reden: "stuurt de werker naar het inloggen (uitgelogd)" });
        continue; // een andere doorverwijzing binnen de app is geen fout
      }
      const reden = beoordeel(r.status, r.body, r.contentType);
      if (reden) problemen.push({ route, status: r.status, reden });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, gelijktijdig) }, loper));
  jar.clear();
  problemen.sort((a, b) => a.route.localeCompare(b.route));
  return { ingelogd: true, paginas: WERKER_PAGINAS.length, ...(gestopt ? { overgeslagen: "gestopt na een 403" } : {}), problemen };
}
