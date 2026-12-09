import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  INTREK_KEUZES,
  STANDAARD_INTREK_KEUZE,
  intrekMoment,
  intrekSleutel,
  intrekkenAanDeBeurt,
  isIntrekKeuze,
  isIntrekRecord,
  keuzeMogelijk,
} from "@/lib/shifts/auto-intrekken-kern";
// user-kv bouwt ook een databasevraag: de echte database is hier niet nodig
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { ERASABLE_KV_PREFIXES } from "@/lib/privacy/user-kv";

// Automatisch reactie intrekken (9 dec 2026, ronde 2): het moment waarop een reactie vervalt, in Nederlandse tijd.
describe("auto-intrekken: het moment", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T10:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("de keuzes en de standaard: zonder keuze verandert er niets", () => {
    expect([...INTREK_KEUZES]).toEqual(["avond", "6u", "12u", "nooit"]);
    expect(STANDAARD_INTREK_KEUZE).toBe("nooit");
    expect(isIntrekKeuze("avond")).toBe(true);
    expect(isIntrekKeuze("24u")).toBe(false);
    expect(isIntrekKeuze(undefined)).toBe(false);
    expect(intrekMoment("nooit", "2026-07-15T06:00:00Z")).toBeNull();
  });

  it("de avond ervoor in de zomer: 23:00 zomertijd = 21:00 UTC", () => {
    // klus woensdag 15 juli 08:00 (zomertijd, +02:00)
    expect(intrekMoment("avond", "2026-07-15T06:00:00Z")?.toISOString()).toBe("2026-07-14T21:00:00.000Z");
  });

  it("de avond ervoor in de winter: 23:00 wintertijd = 22:00 UTC", () => {
    // klus dinsdag 15 december 09:00 (wintertijd, +01:00)
    expect(intrekMoment("avond", "2026-12-15T08:00:00Z")?.toISOString()).toBe("2026-12-14T22:00:00.000Z");
  });

  it("de jaargrens: een klus op 1 januari vervalt op 31 december 23:00", () => {
    expect(intrekMoment("avond", "2027-01-01T09:00:00Z")?.toISOString()).toBe("2026-12-31T22:00:00.000Z");
  });

  it("de maandgrens: een klus op 1 maart vervalt op de laatste dag van februari", () => {
    expect(intrekMoment("avond", "2027-03-01T08:00:00Z")?.toISOString()).toBe("2027-02-28T22:00:00.000Z");
  });

  it("de dag telt in Nederlandse tijd, niet in UTC (klus om 00:30 's nachts)", () => {
    // 15 juli 00:30 zomertijd = 14 juli 22:30 UTC: de dag ervoor is 14 juli, niet 13 juli
    expect(intrekMoment("avond", "2026-07-14T22:30:00Z")?.toISOString()).toBe("2026-07-14T21:00:00.000Z");
  });

  it("rond de klokwissel: de avond ervoor valt op de dag van de wissel", () => {
    // 29 maart 2026 gaat de klok vooruit: 23:00 die avond is al zomertijd
    expect(intrekMoment("avond", "2026-03-30T07:00:00Z")?.toISOString()).toBe("2026-03-29T21:00:00.000Z");
    // 25 oktober 2026 gaat de klok terug: 23:00 die avond is weer wintertijd
    expect(intrekMoment("avond", "2026-10-26T08:00:00Z")?.toISOString()).toBe("2026-10-25T22:00:00.000Z");
  });

  it("6 en 12 uur van tevoren: precies zoveel uur vóór de start, ook over de klokwissel heen", () => {
    expect(intrekMoment("6u", "2026-07-15T06:00:00Z")?.toISOString()).toBe("2026-07-15T00:00:00.000Z");
    expect(intrekMoment("12u", "2026-07-15T06:00:00Z")?.toISOString()).toBe("2026-07-14T18:00:00.000Z");
    expect(intrekMoment("12u", "2026-10-25T08:00:00Z")?.toISOString()).toBe("2026-10-24T20:00:00.000Z");
  });

  it("een ongeldige begintijd geeft geen moment", () => {
    expect(intrekMoment("avond", "geen datum")).toBeNull();
    expect(intrekMoment("6u", Number.NaN)).toBeNull();
  });

  it("welke keuzes nog kunnen: alleen als het moment nog moet komen; nooit kan altijd", () => {
    // nu = 1 juni 12:00 (zomertijd); klus 2 juni 08:00 → avond ervoor (1 juni 23:00) en 6u (02:00) kunnen nog, 12u (1 juni 20:00) ook
    const start = "2026-06-02T06:00:00Z";
    expect(keuzeMogelijk("avond", start)).toBe(true);
    expect(keuzeMogelijk("12u", start)).toBe(true);
    // om 21:30 is 12u voorbij, de avond ervoor nog net niet
    const laat = new Date("2026-06-01T19:30:00Z");
    expect(keuzeMogelijk("12u", start, laat)).toBe(false);
    expect(keuzeMogelijk("avond", start, laat)).toBe(true);
    expect(keuzeMogelijk("6u", start, laat)).toBe(true);
    // precies op het moment telt als voorbij
    expect(keuzeMogelijk("avond", start, new Date("2026-06-01T21:00:00Z"))).toBe(false);
    expect(keuzeMogelijk("nooit", start, new Date("2030-01-01T00:00:00Z"))).toBe(true);
  });

  it("intrekken is aan de beurt vanaf het moment, nooit bij 'nooit'", () => {
    const start = "2026-06-02T06:00:00Z";
    expect(intrekkenAanDeBeurt("avond", start, new Date("2026-06-01T20:59:59Z"))).toBe(false);
    expect(intrekkenAanDeBeurt("avond", start, new Date("2026-06-01T21:00:00Z"))).toBe(true);
    expect(intrekkenAanDeBeurt("nooit", start, new Date("2030-01-01T00:00:00Z"))).toBe(false);
  });
});

describe("auto-intrekken: opslag", () => {
  it("de sleutel per werker en klus, en die is wisbaar (AVG)", () => {
    expect(intrekSleutel("u1", "s1")).toBe("reactie-intrekken:u1:s1");
    expect(ERASABLE_KV_PREFIXES).toContain("reactie-intrekken:");
  });

  it("alleen een volledig record telt; 'nooit' wordt niet bewaard", () => {
    const goed = { userId: "u1", shiftId: "s1", keuze: "avond", intrekOm: "2026-07-14T21:00:00.000Z", at: "2026-07-01T10:00:00.000Z" };
    expect(isIntrekRecord(goed)).toBe(true);
    expect(isIntrekRecord({ ...goed, keuze: "nooit" })).toBe(false);
    expect(isIntrekRecord({ ...goed, at: undefined })).toBe(false);
    expect(isIntrekRecord(null)).toBe(false);
    expect(isIntrekRecord("x")).toBe(false);
  });
});

describe("ronde 2: de aansluitingen in de schermen en de ronde", () => {
  const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

  it("de reageerknop geeft de keuze mee en meldt een ontbrekend vinkje in plaats van een dode knop", () => {
    const modal = lees("components/app/ReageerModal.tsx");
    expect(modal).toContain("counterOfferAction(shiftId, rateCents, note, false, intrek, tijden)");
    expect(modal).toContain('role="alert"');
    expect(modal).not.toContain("canConfirm");
  });

  it("de pushronde trekt in met dezelfde functie als de knop van de werker", () => {
    expect(lees("lib/notifications/worker-push.ts")).toContain("trekReactiesAutomatischIn(now)");
    expect(lees("lib/shifts/auto-intrekken.ts")).toContain("trekReactieIn(");
    expect(lees("app/dashboard/klussen/actions.ts")).toContain("trekReactieIn(principal.userId, shiftId)");
  });

  it("pushvoorkeuren op Account, archiefregels en niet uitgekozen op de klus-pagina", () => {
    expect(lees("app/dashboard/account/page.tsx")).toContain("<PushVoorkeuren teksten={RONDE2_TEKSTEN[locale].push} />");
    expect(lees("components/app/MyKlussenView.tsx")).toContain("item.vervangenDoor !== undefined");
    expect(lees("app/dashboard/klussen/[shiftId]/page.tsx")).toContain("<NietGekozenBlok");
  });
});
