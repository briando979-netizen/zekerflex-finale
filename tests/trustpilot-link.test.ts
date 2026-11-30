import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SOCIALS } from "@/lib/seo";

// 30 nov 2026 (eigenaar): het geclaimde Trustpilot-profiel staat bij de sociale knoppen en in sameAs (organizationJsonLd).
describe("Trustpilot", () => {
  it("staat in de lijst met het bedrijfsprofiel en heeft een eigen pictogram", () => {
    expect(SOCIALS.find((s) => s.name === "Trustpilot")?.href).toBe("https://nl.trustpilot.com/review/zekerflex.com");
    const knoppen = readFileSync(path.join(process.cwd(), "components/marketing/SocialLinks.tsx"), "utf8");
    expect(knoppen).toContain("Trustpilot: <path");
  });
});
