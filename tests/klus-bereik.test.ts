import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// 29 nov 2026 (eigenaar): bedrijven zien bij het plaatsen hoeveel werkers hun klus bereikt (zoals YoungOnes), en daarna
// hoeveel werkers hem bekeken. Het tellen is puur (lib/werkgever/bereik.ts) of gaat via de KV (lib/shifts/bekeken.ts).

const opslag = new Map<string, unknown>();
vi.mock("@/lib/storage/kv", () => ({
  kvGet: async (k: string) => (opslag.has(k) ? structuredClone(opslag.get(k)) : null),
  kvGetMany: async (keys: string[]) => new Map(keys.filter((k) => opslag.has(k)).map((k) => [k, structuredClone(opslag.get(k))])),
  kvSetIfAbsent: async (k: string, v: unknown) => {
    if (opslag.has(k)) return false;
    opslag.set(k, structuredClone(v));
    return true;
  },
  kvVervangAlsVeld: async (k: string, veld: string, oud: string | null, nieuw: unknown) => {
    const cur = opslag.get(k) as Record<string, unknown> | undefined;
    if (!cur) return false;
    const waarde = cur[veld] === undefined ? null : String(cur[veld]);
    if (waarde !== oud) return false;
    opslag.set(k, structuredClone(nieuw));
    return true;
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { telBereik, telWerkers, BEREIK_METERS } = await import("@/lib/werkgever/bereik");
const { registreerBekeken, bekekenAantallen, bekekenDoorSleutel, bekekenTellerSleutel } = await import("@/lib/shifts/bekeken");
const { ERASABLE_KV_PREFIXES } = await import("@/lib/privacy/user-kv");
const { nl } = await import("@/lib/i18n/dictionaries");
const { en } = await import("@/lib/i18n/dictionary-en");

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

// Utrecht centrum; Amersfoort ±20 km, Groningen ±165 km
const UTRECHT = { latitude: 52.0907, longitude: 5.1214 };
const werker = (lat: number | null, lng: number | null, email = "jan@gmail.com", idGecontroleerd = true) => ({ lat, lng, email, idGecontroleerd });

describe("telBereik: werkers binnen 40 km van de vestiging", () => {
  it("telt echte werkers dichtbij, en apart wie een gecontroleerd ID heeft", () => {
    const r = telBereik(
      [
        werker(52.0907, 5.1214),
        werker(52.1561, 5.3878, "piet@gmail.com", false), // Amersfoort
        werker(53.2194, 6.5665), // Groningen: te ver
      ],
      UTRECHT,
    );
    expect(r).toEqual({ totaal: 2, metId: 1 });
    expect(BEREIK_METERS).toBe(40_000);
  });

  it("testaccounts, eigen adressen en werkers zonder bekende woonplek tellen niet mee", () => {
    const r = telBereik(
      [
        werker(52.09, 5.12, "rondgang@zekerflex.test"),
        werker(52.09, 5.12, "iemand@example.com"),
        werker(52.09, 5.12, "info@zekerflex.com"),
        werker(0, 0),
        werker(null, null),
        werker(Number.NaN, 5.12),
      ],
      UTRECHT,
    );
    expect(r).toEqual({ totaal: 0, metId: 0 });
  });

  // 29 nov 2026 (eigenaar: "zet gewoon de 160 gebruikers bij bedrijven"): het grote getal zijn alle echte werkersaccounts, ook
  // zonder ingevuld profiel; test, eigen adressen, beheer en uitgeschakeld niet
  it("telWerkers: alle echte werkers op ZekerFlex", () => {
    expect(
      telWerkers([
        { email: "jan@gmail.com", rollen: ["FREELANCER"], uit: false },
        { email: "zonder-profiel@hotmail.com", rollen: ["FREELANCER"], uit: false },
        { email: "weg@gmail.com", rollen: ["FREELANCER"], uit: true },
        { email: "proef@zekerflex.test", rollen: ["FREELANCER"], uit: false },
        { email: "info@zekerflex.com", rollen: ["FREELANCER"], uit: false },
        { email: "baas@gmail.com", rollen: ["FREELANCER", "PLATFORM_ADMIN"], uit: false },
      ]),
    ).toBe(2);
  });
});

describe("bekeken: elke werker telt één keer per klus", () => {
  beforeEach(() => opslag.clear());

  it("dezelfde werker twee keer telt één keer; een tweede werker maakt er twee", async () => {
    expect(await registreerBekeken("u1", "s1")).toBe(true);
    expect(await registreerBekeken("u1", "s1")).toBe(false);
    expect(await registreerBekeken("u2", "s1")).toBe(true);
    expect(await registreerBekeken("u2", "s2")).toBe(true);
    const n = await bekekenAantallen(["s1", "s2", "s3", "s1"]);
    expect(Object.fromEntries(n)).toEqual({ s1: 2, s2: 1, s3: 0 });
  });

  it("de sleutel per werker begint met een wisbaar voorvoegsel plus de userId (AVG); het aantal zegt niet wie", () => {
    expect(ERASABLE_KV_PREFIXES).toContain("klus-bekeken:");
    expect(bekekenDoorSleutel("u1", "s1").startsWith("klus-bekeken:u1")).toBe(true);
    expect(bekekenTellerSleutel("s1")).toBe("klus-bekeken-n:s1");
    expect(ERASABLE_KV_PREFIXES.some((p) => bekekenTellerSleutel("s1").startsWith(p))).toBe(false);
  });

  it("zonder werker of klus gebeurt er niets", async () => {
    expect(await registreerBekeken("", "s1")).toBe(false);
    expect(await registreerBekeken("u1", "")).toBe(false);
    expect(opslag.size).toBe(0);
  });
});

describe("waar het staat", () => {
  it("de kluspagina van de werker telt na het antwoord, niet bij meekijken of als testaccount", () => {
    const p = lees("app/dashboard/klussen/[shiftId]/page.tsx");
    expect(p).toContain("!(await inKijkSessie()) && !isTestAccount(");
    expect(p).toContain("if (telMee) after(() => registreerBekeken(principal.userId, s.id)");
  });

  it("het bereik staat in het uitgebreide én het snelle formulier, het aantal bekeken in de lijst en op de klus", () => {
    expect(lees("components/app/NewShiftForm.tsx")).toContain("{!edit && !oneOff && branchKeuze && <KlusBereik branchId={branchKeuze} />}");
    expect(lees("components/werkgever/SnelPlaatsen.tsx")).toContain("<KlusBereik branchId={branchId}");
    expect(lees("app/werkgever/diensten/page.tsx")).toContain("bekekenAantallen(shifts.map((s) => s.id))");
    expect(lees("app/werkgever/diensten/[shiftId]/page.tsx")).toContain("bekekenAantallen([s.id])");
  });

  // 29 nov 2026 (eigenaar): "elke keer als er iemand bijkomt moet het bij de werkgevers automatisch bijgeschreven worden"
  it("het bereik telt vanzelf opnieuw op een open scherm, en stopt bij 401/403 (CrowdSec)", () => {
    const c = lees("components/werkgever/KlusBereik.tsx");
    expect(c).toContain("const VERVERS_MS = 60_000;");
    expect(c).toContain("window.setInterval(haal, VERVERS_MS)");
    expect(c).toContain("if (stopMetPollen(r.status))");
    expect(c).toContain('document.addEventListener("visibilitychange", weerZichtbaar)');
    expect(c).toContain("window.clearInterval(timer)");
    expect(lees("app/api/werkgever/bereik/route.ts")).toContain('export const dynamic = "force-dynamic"');
  });

  it("de teksten bestaan in het Nederlands en het Engels", () => {
    for (const k of ["bereikKop", "bereikWerkers", "bereikWerker", "bereikWaar", "bereikDichtbij", "bereikDichtbijEen", "bereikUitleg"] as const) {
      expect(nl.newShiftForm[k].length, k).toBeGreaterThan(0);
      expect(en.newShiftForm[k], k).not.toBe(nl.newShiftForm[k]);
    }
    expect(nl.shifts.rijBekeken).toContain("{n}");
    expect(en.klusPagina.bekeken).toContain("{n}");
  });
});
