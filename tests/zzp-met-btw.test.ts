import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { lijktBtwNummer, schoonBtwNummer, wordZzpMetBtw, type ZzpMetBtwDeps } from "@/lib/fiscal/zzp-met-btw";
import type { FiscalProfile } from "@/lib/fiscal/store";
import type { ViesResult } from "@/lib/integrations/vies";

// Een uitzendkracht wordt zzp'er zodra hij een btw-nummer invult dat VIES goedkeurt (30 dec 2026, eigenaar). Bij elke
// fout blijft zijn account zoals het was: dan geen proefklussen zonder nummer.

function fiscaal(over: Partial<FiscalProfile> = {}): FiscalProfile {
  return { workerKind: "uitzendkracht", vatNumber: null, vatValid: false, invoiceMode: null, ...over } as FiscalProfile;
}

function vies(status: ViesResult["status"], vatNumber = "NL123456789B01"): ViesResult {
  return { status, vatNumber, countryCode: vatNumber.slice(0, 2), name: null, address: null };
}

function deps(over: Partial<ZzpMetBtwDeps> = {}, voor: FiscalProfile = fiscaal()) {
  const setFiscal = vi.fn(async (_id: string, patch: Partial<FiscalProfile>) => ({ ...voor, ...patch }));
  const naarProfiel = vi.fn(async () => undefined);
  const d: ZzpMetBtwDeps = {
    getFiscal: async () => voor,
    setFiscal,
    checkVies: async (n) => vies("valid", n),
    btwBijAnderAccount: async () => false,
    naarProfiel,
    now: () => new Date("2026-12-30T10:00:00+01:00"),
    ...over,
  };
  return { d, setFiscal, naarProfiel };
}

describe("schoonBtwNummer en lijktBtwNummer", () => {
  it("haalt spaties, punten en streepjes weg en zet hoofdletters", () => {
    expect(schoonBtwNummer(" nl 1234.56789-b01 ")).toBe("NL123456789B01");
  });
  it("herkent een btw-nummer uit de EU, geen KVK-nummer of losse tekst", () => {
    expect(lijktBtwNummer("NL123456789B01")).toBe(true);
    expect(lijktBtwNummer("PL1234567890")).toBe(true);
    expect(lijktBtwNummer("12345678")).toBe(false);
    expect(lijktBtwNummer("HALLO")).toBe(false);
  });
});

describe("wordZzpMetBtw", () => {
  it("maakt van een uitzendkracht een zzp'er met een gecontroleerd btw-nummer", async () => {
    const { d, setFiscal, naarProfiel } = deps();
    const uit = await wordZzpMetBtw("u1", "nl123456789b01", d);
    expect(uit).toEqual({ ok: true, vatNumber: "NL123456789B01", werdZzp: true });
    expect(setFiscal).toHaveBeenCalledWith("u1", {
      workerKind: "zzp",
      vatNumber: "NL123456789B01",
      vatValid: true,
      vatStatus: "validated",
      vatCheckedAt: "2026-12-30T09:00:00.000Z",
    });
    expect(naarProfiel).toHaveBeenCalledWith("u1", { vatNumber: "NL123456789B01", vatValid: true });
  });

  it("zet een vastgezette verloning uit de uitzendtijd terug", async () => {
    const { d, setFiscal } = deps({}, fiscaal({ invoiceMode: "payroll" }));
    await wordZzpMetBtw("u1", "NL123456789B01", d);
    expect(setFiscal.mock.calls[0]?.[1]).toMatchObject({ workerKind: "zzp", invoiceMode: null });
  });

  it("laat een flexwerker flexwerker en voegt alleen het nummer toe", async () => {
    const { d, setFiscal } = deps({}, fiscaal({ workerKind: "flexwerker" }));
    const uit = await wordZzpMetBtw("u1", "NL123456789B01", d);
    expect(uit).toMatchObject({ ok: true, werdZzp: false });
    expect(setFiscal.mock.calls[0]?.[1]).toMatchObject({ workerKind: "flexwerker", vatValid: true });
  });

  it.each([
    ["geen btw-nummer (een KVK-nummer)", "12345678", {}, "btw-vorm"],
    ["VIES kent de vorm niet", "XX12", { checkVies: async () => vies("malformed", "XX12") }, "btw-vorm"],
    ["VIES zegt ongeldig", "NL123456789B01", { checkVies: async () => vies("invalid") }, "btw-ongeldig"],
    ["VIES is even weg", "NL123456789B01", { checkVies: async () => vies("unavailable") }, "btw-onbereikbaar"],
    ["het nummer hoort bij een ander account", "NL123456789B01", { btwBijAnderAccount: async () => true }, "btw-dubbel"],
  ] as const)("verandert niets als %s", async (_naam, invoer, over, code) => {
    const { d, setFiscal, naarProfiel } = deps(over);
    expect(await wordZzpMetBtw("u1", invoer, d)).toEqual({ ok: false, code });
    expect(setFiscal).not.toHaveBeenCalled();
    expect(naarProfiel).not.toHaveBeenCalled();
  });
});

describe("het scherm en de route", () => {
  const sheet = readFileSync("components/app/ReageerBlokSheet.tsx", "utf8");
  const route = readFileSync("app/api/me/werkvorm/btw/route.ts", "utf8");

  it("de uitzendkracht op een gewone klus krijgt de btw-stap met de stappen, de links en een veld", () => {
    expect(sheet).toContain("{werkvorm ? (");
    expect(sheet).toContain("<BtwStap onClose={onClose} />");
    expect(sheet).toContain('fetch("/api/me/werkvorm/btw"');
    expect(sheet).toContain("https://www.kvk.nl/inschrijven/");
    expect(sheet).toContain("belastingdienst.nl");
    expect(sheet).toContain('role="alert"');
    expect(sheet).toContain('htmlFor="btw-nummer"');
    // na het opslaan ververst de pagina; dan opent de knop het gewone reageervenster
    expect(sheet).toContain("router.refresh()");
  });

  it("de route weigert met 422 en een eigen code, nooit 403", () => {
    expect(route).toContain("status: 422");
    expect(route).not.toMatch(/status: 403|forbidden\(/);
    expect(route).toContain('requireRole(principal, "FREELANCER")');
  });
});
