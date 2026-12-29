import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// De chat van de werker op de telefoon (/dashboard/berichten).
// 20 nov 2026: onderin stonden twee balken boven elkaar (de onderbalk van de app en de tabs van de chat); de tabs gingen
// toen naar boven. 29 dec 2026 (eigenaar): "de balk met chats, updates, oproepen en tools beneden, zoals WhatsApp".
// Nu verbergt de app op het chatscherm onder md zijn eigen onderbalk; de balk van de chat staat onderin, met Ontdekken
// vooraan als weg terug (prop appTerug). Er is dus nog steeds maar één balk onderin, maar nu die van de chat.
// De opdrachtgever en beheer geven de prop niet mee: daar stond de balk al onderin.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

describe("werker-chat: één balk onderin op de telefoon, zoals WhatsApp", () => {
  const inbox = lees("components/chat/InboxPage.tsx");
  const shell = lees("components/app/FreelancerShell.tsx");

  it("alleen de werkerpagina geeft een weg terug naar de app mee; opdrachtgever en beheer niet", () => {
    const werker = lees("app/dashboard/berichten/page.tsx");
    expect(werker).toContain('appTerug={{ href: "/dashboard/klussen", label: ft.nav.discover }}');
    for (const f of ["app/werkgever/berichten/page.tsx", "app/admin/berichten/page.tsx"]) {
      expect(lees(f), f).not.toContain("appTerug");
    }
  });

  it("de balk van de chat staat altijd onderin, nergens meer bovenaan", () => {
    expect(inbox).not.toContain("tabsBoven");
    expect(inbox).not.toContain('tabBalk("boven")');
    expect(inbox.split("{tabBalk}").length - 1).toBe(1);
    // na de lijst, dus onderaan de kolom
    expect(inbox.indexOf("{tabBalk}")).toBeGreaterThan(inbox.indexOf('{tab === "settings" && ('));
    expect(inbox).toContain('${appTerug ? "grid-cols-5 md:grid-cols-4" : "grid-cols-4"}');
  });

  it("de knop terug naar de app staat alleen op de telefoon; vanaf md is de onderbalk van de app er weer", () => {
    expect(inbox).toMatch(/<Link href=\{appTerug\.href\}[^>]*md:hidden/);
    expect(shell).toContain('const chatScherm = pathname === "/dashboard/berichten" || pathname.startsWith("/dashboard/berichten/");');
    expect(shell).toContain('${chatScherm ? "hidden md:block " : ""}fixed inset-x-0 bottom-0 z-40');
  });

  it("de vier tabs blijven bereikbaar; Instellingen is uit de balk (7 dec 2026, eigenaar)", () => {
    expect(inbox).not.toContain('["settings", Icon');
    for (const k of ["chats", "updates", "calls", "tools"]) {
      expect(inbox.split(`["${k}", Icon`).length - 1, k).toBe(1);
    }
    expect(inbox).toContain("onClick={() => setTab(k)}");
  });
});

describe("chat: geen Mijn status meer", () => {
  it("de statusrij zoals in WhatsApp staat niet meer boven de gesprekken (21 nov 2026, eigenaar: niet relevant)", () => {
    const inbox = lees("components/chat/InboxPage.tsx");
    expect(inbox).not.toContain("<StatusRij");
    expect(inbox).not.toContain("statusCompact");
    expect(lees("app/dashboard/berichten/page.tsx")).not.toContain("statusCompact");
  });
});
