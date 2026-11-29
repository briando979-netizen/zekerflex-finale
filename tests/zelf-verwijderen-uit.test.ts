import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Zelf je account verwijderen staat uit (29 nov 2026, eigenaar: "haal de knop van account verwijderen weg, archiveer het,
// dat het niet zichtbaar is voor werknemers en bedrijven"; lib/privacy/zelf-verwijderen.ts). Gearchiveerd: de schermen en
// acties staan er nog, maar geen werker of bedrijf ziet een knop, de schermen sturen terug en een rechtstreekse aanroep wist
// niets. Verwijderen gaat met een mail aan privacy@ (AVG art. 17), en dat staat in de privacyverklaring en op /account-verwijderen.

const h = vi.hoisted(() => ({
  gewist: 0,
  mails: 0,
  bevestigd: 0,
}));
vi.mock("@/lib/auth", () => ({ requirePrincipal: async () => ({ userId: "u1", email: "werker@zekerflex.test" }) }));
vi.mock("@/lib/auth/nextauth", () => ({ signOut: async () => undefined }));
vi.mock("@/lib/privacy/anonymize", () => ({
  anonymizeUser: async () => {
    h.gewist += 1;
  },
}));
vi.mock("@/lib/privacy/bedrijf-vertrek", () => ({ bedrijfBlokkeertVertrek: async () => null }));
vi.mock("@/lib/privacy/deletion-request", () => ({
  requestAccountDeletion: async () => {
    h.mails += 1;
  },
  confirmAccountDeletion: async () => {
    h.bevestigd += 1;
    return { ok: true };
  },
}));
vi.mock("next/navigation", () => ({
  redirect: () => {
    throw new Error("redirect");
  },
}));

import { VERWIJDER_MAIL, ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";
import { deleteOwnAccountAction } from "@/app/dashboard/account/verwijderen/actions";
import { requestAccountDeletionAction } from "@/app/account-verwijderen/actions";
import { confirmAccountDeletionAction } from "@/app/account-verwijderen/bevestigen/actions";

const bron = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");

const formulier = (velden: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(velden)) f.set(k, v);
  return f;
};

beforeEach(() => {
  h.gewist = 0;
  h.mails = 0;
  h.bevestigd = 0;
});

describe("zelf je account verwijderen staat uit", () => {
  it("de schakelaar staat uit (besluit van de eigenaar)", () => {
    expect(ZELF_VERWIJDEREN_AAN).toBe(false);
    expect(VERWIJDER_MAIL).toBe("privacy@zekerflex.com");
  });

  it("elke knop en link naar verwijderen staat achter de schakelaar", () => {
    const plekken: [string, string][] = [
      ["app/dashboard/account/page.tsx", '"/dashboard/account/verwijderen"'],
      ["app/werkgever/instellingen/page.tsx", '"/werkgever/account/verwijderen"'],
      ["components/chat/ChatSettingsPanel.tsx", '"/account-verwijderen"'],
      ["components/marketing/SiteFooter.tsx", '"/account-verwijderen"'],
      ["app/gegevens-verwijderen/page.tsx", '"/account-verwijderen"'],
    ];
    for (const [f, href] of plekken) {
      const s = bron(f);
      const i = s.indexOf(href);
      expect(i, f).toBeGreaterThan(0);
      expect(s.indexOf(href, i + 1), `${f}: maar één keer`).toBe(-1);
      // de schakelaar staat vlak vóór de link (dezelfde regel of de regels erboven)
      expect(s.slice(Math.max(0, i - 260), i), f).toContain("ZELF_VERWIJDEREN_AAN");
    }
  });

  it("de verwijderschermen van werker en bedrijf sturen terug, vóór er iets getoond wordt", () => {
    for (const [f, terug] of [
      ["app/dashboard/account/verwijderen/page.tsx", 'if (!ZELF_VERWIJDEREN_AAN) redirect("/dashboard/account");'],
      ["app/werkgever/account/verwijderen/page.tsx", 'if (!ZELF_VERWIJDEREN_AAN) redirect("/werkgever/instellingen");'],
    ] as const) {
      const s = bron(f);
      expect(s, f).toContain(terug);
      expect(s.indexOf(terug), f).toBeLessThan(s.indexOf("<DeleteOwnAccountForm"));
    }
  });

  it("een rechtstreekse aanroep van de actie wist niets", async () => {
    const uit = await deleteOwnAccountAction({ error: null }, formulier({ confirmText: "VERWIJDEREN" }));
    expect(uit).toEqual({ error: null });
    expect(h.gewist).toBe(0);
  });

  it("de openbare pagina stuurt geen bevestigingsmail meer en een oude link wist niets", async () => {
    const aanvraag = await requestAccountDeletionAction({ done: false, error: null }, formulier({ email: "werker@zekerflex.test" }));
    expect(aanvraag.done).toBe(false);
    expect(aanvraag.error).toContain(VERWIJDER_MAIL);
    expect(h.mails).toBe(0);

    const bevestig = await confirmAccountDeletionAction({ error: null }, formulier({ token: "a".repeat(32), confirmText: "VERWIJDEREN" }));
    expect(bevestig.error).toContain(VERWIJDER_MAIL);
    expect(h.bevestigd).toBe(0);
  });

  it("de openbare pagina (Play Store) en de privacyverklaring zeggen hoe het wel kan: met een mail", () => {
    expect(bron("app/account-verwijderen/page.tsx")).toContain("if (!ZELF_VERWIJDEREN_AAN) {");
    expect(bron("app/(marketing)/privacy/page.tsx")).toContain("Je account laten verwijderen doe je met een mail aan privacy@zekerflex.com");
  });

  it("het hulpcentrum en de chatinstellingen noemen geen verwijderknop meer (vijf handgemaakte talen)", () => {
    const hulp = bron("lib/hulp/teksten.ts");
    for (const oud of ["Account verwijderen.", "Delete account.", "Usuń konto.", "Șterge contul.", "«Видалити обліковий запис»."]) {
      expect(hulp, oud).not.toContain(oud);
    }
    expect(bron("lib/chat/teksten-instellingen.ts")).toContain('accountSub: "Beveiliging en gegevens"');
    expect(bron("lib/chat/teksten-instellingen-talen.ts")).not.toMatch(/accountSub: "[^"]*(delete|usuwanie|ștergerea|видалення)/);
  });
});
