import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { APP_BLOCKED_PATHS, isAppBlockedPath } from "@/lib/app-mode";
import { WERKER_PAGINAS } from "@/lib/ops/rondgang-werker";
import { GEPLAATSTE_COOKIES, cookiesNu } from "@/lib/privacy/cookies";
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";
import { ADMIN_HUBS } from "@/lib/admin/nav";
import { AANBRENG_PAGINA, TIP_COOKIE } from "@/lib/rewards/aanbrengbonus";

// Bewaker van de aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus.ts). Doorzoekt app/, lib/ en components/ (staat in
// tests/bewakers.json):
//   - alleen op de website: in de apps uit de winkels geblokkeerd (een geldbeloning voor aanbrengen geeft de app een
//     18+-keuring), de rij in Account alleen buiten de app;
//   - wie de server-module gebruikt is een vaste lijst servercode; nooit een clientcomponent;
//   - alleen de server-module schrijft de sleutels van de bonus (de toekenning is een compare-and-swap: precies één keer);
//   - de app verplaatst zelf geen geld: geen bank, geen betaalopdracht in de bonuscode.

const ROOT = process.cwd();
const lees = (f: string) => readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

function bestanden(): string[] {
  const uit: string[] = [];
  for (const map of ["app", "lib", "components"]) {
    for (const f of readdirSync(path.join(ROOT, map), { recursive: true }) as string[]) {
      const rel = `${map}/${f.split(path.sep).join("/")}`;
      if (/\.(ts|tsx)$/.test(rel)) uit.push(rel);
    }
  }
  return uit;
}

/** Wie de server-module mag laden (pagina's, routes, de bel, Te doen, de dagronde, de goedkeuring). */
const GEBRUIKERS = new Set([
  "app/admin/aanbrengbonus/actions.ts",
  "app/admin/aanbrengbonus/page.tsx",
  "app/api/internal/worker/milestones/route.ts",
  "app/api/register/route.ts",
  "app/dashboard/aanbrengbonus/page.tsx",
  "app/register/actions.ts",
  "app/register/page.tsx",
  "app/tip/[code]/route.ts",
  "lib/admin/owner-todos.ts",
  // de eenmalige nieuwsbrief over de bonus (16 dec 2026): alleen de link van de werker (aanbrengLink), geen sleutels
  "lib/newsletter/aanbrengbonus-melding.ts",
  "lib/notifications/feed.ts",
  "lib/timesheets/approve.ts",
]);

describe("de aanbrengbonus: alleen op de website", () => {
  it("het werkerscherm is in de apps geblokkeerd", () => {
    expect(APP_BLOCKED_PATHS).toContain(AANBRENG_PAGINA);
    expect(isAppBlockedPath(AANBRENG_PAGINA)).toBe(true);
  });

  it("de rij in Account staat er alleen buiten de app en met de vlag aan", () => {
    const s = lees("app/dashboard/account/page.tsx");
    expect(s).toContain("...(!inApp && (await featureEnabled(AANBRENGBONUS_VLAG");
    const pagina = lees("app/dashboard/aanbrengbonus/page.tsx");
    expect(pagina).toContain("(await inAndroidApp())");
    expect(pagina).toContain("featureEnabled(AANBRENGBONUS_VLAG");
  });

  it("de link /tip/ hoort niet bij de app (geen universele link) en niet in Google", () => {
    expect(lees("middleware.ts")).not.toMatch(/"\/tip"/);
    expect(lees("app/robots.ts")).toContain('"/tip/"');
    expect(lees("app/tip/[code]/route.ts")).toContain("featureEnabled(AANBRENGBONUS_VLAG)");
  });

  it("de rondgang, het menu van Beheer, de cookielijst en het wissen kennen de bonus", () => {
    expect(WERKER_PAGINAS as readonly string[]).toContain(AANBRENG_PAGINA);
    expect(ADMIN_HUBS.flatMap((h) => h.pages.map((p) => p.href))).toContain("/admin/aanbrengbonus");
    expect(cookiesNu().some((c) => c.namen.includes(TIP_COOKIE))).toBe(true);
    expect(GEPLAATSTE_COOKIES.find((c) => c.namen.includes(TIP_COOKIE))?.looptijd).toBe(30 * 86_400);
    expect(ERASABLE_KV_PREFIXES as readonly string[]).toContain("aanbreng:");
  });
});

describe("de aanbrengbonus in de code", () => {
  const alles = bestanden().map((f) => ({ f, s: lees(f) }));

  it("alleen een vaste lijst servercode laadt de server-module; nooit een clientcomponent", () => {
    const laders = alles.filter(({ s }) => s.includes('"@/lib/rewards/aanbrengbonus-server"')).map(({ f }) => f);
    expect(laders.filter((f) => !GEBRUIKERS.has(f)), "nieuwe plek: zet hem in GEBRUIKERS als het servercode is").toEqual([]);
    for (const f of laders) expect(lees(f).trimStart().startsWith('"use client"'), f).toBe(false);
  });

  it("alleen de server-module schrijft de sleutels van de bonus", () => {
    const schrijvers = alles.filter(({ s }) => /\b(recordSleutel|claimSleutel)\(|\bkv\w+\(\s*[`"']aanbreng/.test(s)).map(({ f }) => f);
    expect(schrijvers).toEqual(["lib/rewards/aanbrengbonus-server.ts"]);
  });

  it("de bonuscode verplaatst geen geld en raakt de bank niet", () => {
    for (const f of ["lib/rewards/aanbrengbonus.ts", "lib/rewards/aanbrengbonus-server.ts", "app/admin/aanbrengbonus/actions.ts"]) {
      const s = lees(f);
      expect(s, f).not.toMatch(/@\/lib\/bank\/|@\/lib\/payouts\/|dispatchPayout|transfer\(|stripe/i);
    }
  });

  it("geen rekeningnummer in een logregel van de bonuscode", () => {
    for (const f of ["lib/rewards/aanbrengbonus-server.ts", "app/tip/[code]/route.ts", "app/admin/aanbrengbonus/actions.ts"]) {
      for (const m of lees(f).matchAll(/logger\.\w+\(([^;]*)\);/g)) expect(m[1] ?? "", f).not.toMatch(/iban/i);
    }
  });
});
