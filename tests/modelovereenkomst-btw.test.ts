import { beforeEach, describe, expect, it, vi } from "vitest";

const shift = vi.fn();
const profiel = vi.fn();
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: { findUnique: (...a: unknown[]) => shift(...a) },
    freelancerProfile: { findFirst: (...a: unknown[]) => profiel(...a) },
  },
}));

import { previewAgreementPdf } from "@/lib/pdf/documents";

/** Alle tekst uit de pdf achter elkaar (een lange alinea loopt over meer regels). */
const tekstVan = (bytes: Buffer): string =>
  [...bytes.toString("latin1").matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)].map((m) => (m[1] ?? "").replace(/\\([()\\])/g, "$1")).join(" ").replace(/\s+/g, " ");

// 30 dec 2026, eigenaar: "ik zie het btw-nummer niet terug op de factuur en modelovereenkomst". De factuur toonde het al
// (lib/billing/factuur-partijen.ts); de modelovereenkomst noemde alleen het KVK-nummer.
describe("modelovereenkomst noemt KVK én btw-nummer", () => {
  beforeEach(() => {
    shift.mockResolvedValue({
      title: "Bar & catering",
      startsAt: new Date("2027-02-12T16:00:00+01:00"),
      breakMinutes: 30,
      hourlyRateCents: 1800,
      branch: { addressLine: "Penningweg 27", postalCode: "1507DB", city: "Zaandam", tenant: { name: "Test BV", kvkNumber: "87654321", vatNumber: "NL009876543B01", companyRegistration: null } },
    });
  });

  it("van de werker en van het bedrijf", async () => {
    profiel.mockResolvedValue({ kvkNumber: "12345678", vatNumber: "NL001234567B01", user: { fullName: "Test Werker" }, companyRegistration: null });
    const t = tekstVan((await previewAgreementPdf("s1", "u1"))!.bytes);
    expect(t).toContain("KVK 12345678, btw-id NL001234567B01");
    expect(t).toContain("KVK 87654321, btw-id NL009876543B01");
  });

  it("zonder btw-nummer alleen het KVK-nummer, zonder lege haakjes of komma", async () => {
    profiel.mockResolvedValue({ kvkNumber: "12345678", vatNumber: null, user: { fullName: "Test Werker" }, companyRegistration: null });
    const t = tekstVan((await previewAgreementPdf("s1", "u1"))!.bytes);
    expect(t).toContain("vertegenwoordigd (KVK 12345678), hierna");
    expect(t).not.toContain("btw-id ,");
  });

  it("een werker met alleen een EU-btw-nummer: geen nep-KVK, wel het btw-nummer", async () => {
    profiel.mockResolvedValue({ kvkNumber: "vat-PL5260250995", vatNumber: null, user: { fullName: "Test Werker" }, companyRegistration: null });
    const t = tekstVan((await previewAgreementPdf("s1", "u1"))!.bytes);
    expect(t).toContain("vertegenwoordigd (btw-id PL5260250995)");
    expect(t).not.toContain("KVK vat-");
  });
});
