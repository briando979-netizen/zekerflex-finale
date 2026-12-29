import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VOLLE_BREEDTE, isVolleBreedte } from "@/lib/admin/volle-breedte";

// 29 dec 2026, eigenaar over Beheer → Klantenservice → Inbox: "die klantenservice wordt te klein". Op een pagina die de hele
// breedte nodig heeft begint de kolom met pagina's dicht, vervalt het kruimelpad en is er geen maximale breedte.

describe("beheerpagina's op de hele breedte", () => {
  it("de klantenservice-inbox, en niets anders", () => {
    expect(VOLLE_BREEDTE).toEqual(["/admin/klantenservice-inbox"]);
    expect(isVolleBreedte("/admin/klantenservice-inbox")).toBe(true);
    expect(isVolleBreedte("/admin/klantenservice-inbox/iets")).toBe(true);
    expect(isVolleBreedte("/admin/klantenservice-inboxen")).toBe(false);
    expect(isVolleBreedte("/admin/klantenservice-team")).toBe(false);
    expect(isVolleBreedte("/admin")).toBe(false);
    expect(isVolleBreedte(null)).toBe(false);
  });

  it("het beheer klapt de kolom dicht zonder de opgeslagen keuze te veranderen, en laat het kruimelpad weg", () => {
    const shell = readFileSync("components/admin/AdminShell.tsx", "utf8");
    expect(shell).toContain("const volleBreedte = isVolleBreedte(pathname);");
    expect(shell).toContain("const dicht = volleBreedte ? !kolomHier : collapsed;");
    expect(shell).toContain("volleBreedte ? setKolomHier((v) => !v) : toggleCollapsed()");
    expect(shell).toMatch(/\{!volleBreedte && \(\s*<nav aria-label="Kruimelpad"/);
  });

  it("de inbox vult het scherm onder de bovenbalk", () => {
    const pagina = readFileSync("app/admin/klantenservice-inbox/page.tsx", "utf8");
    expect(pagina).toContain("h-[calc(100dvh-4.5rem)]");
    expect(pagina).not.toContain("-mb-11");
  });
});
