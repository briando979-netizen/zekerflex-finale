import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BEWERK_VENSTER_MS, binnenVenster, VERWIJDER_VENSTER_MS } from "@/lib/chat/tijdvensters";
import { canDeleteForAll, canEdit, DELETE_WINDOW_MS, EDIT_WINDOW_MS, type Msg } from "@/components/chat/shared";

// WhatsApp-uitbouw (9 dec 2026): een eigen bericht bewerken kan 15 minuten (was 24 uur), voor iedereen verwijderen 48 uur.
// Eén bron voor de server en de browser.

const lees = (pad: string) => readFileSync(pad, "utf8");
const OP = "2026-12-09T10:00:00+01:00";
const msg = (over: Partial<Msg> = {}): Msg => ({ id: "m1", from: "a", at: OP, text: "hoi", kind: "text", ...over });

describe("binnenVenster", () => {
  it("15 minuten bewerken: tot en met 14:59, niet op 15:00", () => {
    expect(BEWERK_VENSTER_MS).toBe(15 * 60_000);
    expect(binnenVenster(OP, BEWERK_VENSTER_MS, Date.parse("2026-12-09T10:14:59+01:00"))).toBe(true);
    expect(binnenVenster(OP, BEWERK_VENSTER_MS, Date.parse("2026-12-09T10:15:00+01:00"))).toBe(false);
    // dezelfde tijd in UTC, als Date
    expect(binnenVenster(OP, BEWERK_VENSTER_MS, new Date("2026-12-09T09:10:00.000Z"))).toBe(true);
  });

  it("48 uur voor iedereen verwijderen", () => {
    expect(VERWIJDER_VENSTER_MS).toBe(48 * 3_600_000);
    expect(binnenVenster(OP, VERWIJDER_VENSTER_MS, Date.parse("2026-12-11T09:59:00+01:00"))).toBe(true);
    expect(binnenVenster(OP, VERWIJDER_VENSTER_MS, Date.parse("2026-12-11T10:00:00+01:00"))).toBe(false);
  });

  it("een onleesbare tijd telt als buiten het venster", () => {
    expect(binnenVenster("geen-tijd", BEWERK_VENSTER_MS, Date.parse(OP))).toBe(false);
    expect(binnenVenster(OP, BEWERK_VENSTER_MS, Number.NaN)).toBe(false);
  });
});

describe("de browser volgt dezelfde termijnen", () => {
  it("canEdit: alleen je eigen tekstbericht, binnen 15 minuten", () => {
    expect(EDIT_WINDOW_MS).toBe(BEWERK_VENSTER_MS);
    const nu = Date.parse("2026-12-09T10:10:00+01:00");
    expect(canEdit(msg(), "a", nu)).toBe(true);
    expect(canEdit(msg(), "a", Date.parse("2026-12-09T10:16:00+01:00"))).toBe(false);
    expect(canEdit(msg(), "b", nu)).toBe(false);
    expect(canEdit(msg({ kind: "image" }), "a", nu)).toBe(false);
    expect(canEdit(msg({ deleted: true }), "a", nu)).toBe(false);
  });

  it("canDeleteForAll: 48 uur", () => {
    expect(DELETE_WINDOW_MS).toBe(VERWIJDER_VENSTER_MS);
    expect(canDeleteForAll(msg(), "a", Date.parse("2026-12-10T10:00:00+01:00"))).toBe(true);
    expect(canDeleteForAll(msg(), "a", Date.parse("2026-12-11T10:00:01+01:00"))).toBe(false);
  });
});

describe("de server", () => {
  it("store en de bewerkroute gebruiken het venster uit lib/chat/tijdvensters.ts", () => {
    const store = lees("lib/messaging/store.ts");
    expect(store).toContain("export const EDIT_WINDOW_MS = BEWERK_VENSTER_MS;");
    expect(store).toContain("export const DELETE_WINDOW_MS = VERWIJDER_VENSTER_MS;");
    const edit = lees("app/api/inbox/[threadId]/edit/route.ts");
    expect(edit).toContain("if (!binnenVenster(existing.at, EDIT_WINDOW_MS)) throw AppError.validation(");
    expect(edit).toContain("tot 15 minuten na het versturen");
    // alleen de afzender, ook geen beheerder
    expect(edit).toContain("if (existing.from !== p.userId) throw AppError.forbidden(");
  });
});
