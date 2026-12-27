import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Review } from "@/lib/reviews/store";
import { MAX_BEOORDELINGEN, beoordelingenVoorWerkers, voornaam } from "@/lib/reviews/voor-werkers";

// 27 dec 2026, eigenaar: bij "Over {bedrijf}" onderaan een klus ziet de freelancer na een tik de beoordelingen van andere
// freelancers over dat bedrijf.

const review = (i: number, extra: Partial<Review> = {}): Review => ({
  id: `r${i}`,
  subjectType: "company",
  subjectId: "t1",
  authorId: `u${i}`,
  authorName: "Sanne de Vries",
  authorRole: "freelancer",
  rating: 4,
  text: "Fijne ploeg",
  at: new Date(Date.UTC(2026, 11, 1 + (i % 28), 10)).toISOString(),
  ...extra,
});

describe("beoordelingen van een bedrijf voor freelancers", () => {
  it("toont alleen de voornaam van de schrijver", () => {
    expect(voornaam("  Sanne   de Vries ")).toBe("Sanne");
    expect(voornaam("")).toBe("");
    const [b] = beoordelingenVoorWerkers([review(1)]);
    expect(b?.voornaam).toBe("Sanne");
    expect(JSON.stringify(b)).not.toContain("Vries");
    expect(JSON.stringify(b)).not.toContain("u1");
  });

  it("alleen wat freelancers over het bedrijf schreven, nieuwste eerst", () => {
    const lijst = beoordelingenVoorWerkers([
      review(1, { at: "2026-12-01T10:00:00.000Z" }),
      review(2, { authorRole: "employer" }),
      review(3, { subjectType: "freelancer" }),
      review(4, { at: "2026-12-20T10:00:00.000Z" }),
    ]);
    expect(lijst.map((b) => b.id)).toEqual(["r4", "r1"]);
  });

  it("hoogstens twintig, sterren tussen 1 en 5, tekst zonder witruimte eromheen", () => {
    const veel = Array.from({ length: 30 }, (_, i) => review(i));
    expect(beoordelingenVoorWerkers(veel)).toHaveLength(MAX_BEOORDELINGEN);
    const [b] = beoordelingenVoorWerkers([review(1, { rating: 9, text: "  Goed geregeld  " })]);
    expect(b?.rating).toBe(5);
    expect(b?.text).toBe("Goed geregeld");
    expect(beoordelingenVoorWerkers([review(1, { rating: 0 })])[0]?.rating).toBe(1);
  });

  it("de klus-pagina klapt de beoordelingen uit bij de sterren van het bedrijf", () => {
    const s = readFileSync("app/dashboard/klussen/[shiftId]/page.tsx", "utf8");
    expect(s).toContain("beoordelingenVoorWerkers(bedrijfReviews)");
    expect(s).toContain('listReviews("company", s.clientTenantId)');
    expect(s).toContain("D.readReviews");
    expect(s).toMatch(/<details[^>]*>\s*<summary/);
  });
});
