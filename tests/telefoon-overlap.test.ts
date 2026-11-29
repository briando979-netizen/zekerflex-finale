import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// 22 nov 2026 (gebruikersonderzoek punt 13): op de telefoon lagen de cookiemelding (een derde van het eerste scherm), de
// bezoekerstip en de chatknop over elkaar. Het uiterlijk vanaf 640 px blijft precies zoals het was.

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");

describe("niets over elkaar op de telefoon", () => {
  it("de cookiemelding is op de telefoon een smalle balk; vanaf 640 px en met de instellingen open de kaart van daarvoor", () => {
    const s = lees("components/marketing/CookieConsent.tsx");
    expect(s).toContain('data-cookie-balk className="flex items-center gap-3 sm:hidden"');
    expect(s).toContain('<div className={showDetails ? "" : "hidden sm:block"}>');
    // de kaart vanaf 640 px: dezelfde klassen als daarvoor (rounded-2xl, border, p-5, px-6, pb-4)
    expect(s).toContain("sm:rounded-2xl sm:border sm:p-5");
    expect(s).toContain('"px-0 pb-0 sm:pb-4"} sm:px-6');
    // de teksten staan sinds 29 nov in lib/i18n/cookie.ts (elke taal van de app)
    const teksten = lees("lib/i18n/cookie.ts");
    for (const taal of ["nl", "en", "pl", "ro", "uk"]) expect(teksten).toMatch(new RegExp(`${taal}: \\{ label: "[^"]+", kort: "[^"]+", beleidKort: "[^"]+"`));
  });

  it("de bezoekerstip komt niet op de telefoon, en zolang hij open is wijkt de chatknop", () => {
    const s = lees("components/marketing/VisitorNudge.tsx");
    expect(s).toContain('const TELEFOON = "(max-width: 639px)";');
    expect(s).toContain("if (window.matchMedia?.(TELEFOON).matches) return;");
    expect(s).toContain('html.dataset.tipOpen = "1";');
    expect(s).toContain("delete html.dataset.tipOpen;");
    expect(lees("app/globals.css")).toContain('html[data-tip-open] button[aria-label="Chat openen"] { visibility: hidden; }');
    // de regel hangt aan het label van de chatknop: blijft dat zo heten? (29 nov 2026: het label is nu vertaalbaar, de Nederlandse zin staat
    // in lib/marketing/chat-teksten.ts; in een andere taal verbergt de klasse [html[data-tip-open]_&]:invisible de knop, niet het label)
    const knop = lees("components/marketing/ChatWidget.tsx");
    expect(knop).toContain("aria-label={open ? tx(CHAT_TEKSTEN.chatSluiten) : tx(CHAT_TEKSTEN.chatOpenen)}");
    expect(knop).toContain('${open ? "" : " [html[data-tip-open]_&]:invisible"}');
    expect(lees("lib/marketing/chat-teksten.ts")).toContain('chatOpenen: vt("Chat openen"),');
    expect(lees("lib/marketing/chat-teksten.ts")).toContain('chatSluiten: vt("Chat sluiten"),');
  });

  // 23 nov 2026 (schermcontrole van de live site, 390 px): de chatknop lag op /klus-plaatsen over het pijltje van de keuzelijst en
  // het kalenderpictogram bij Datum. De knop wijkt nu voor elk veld van het formulier dat onder hem ligt (tests/chatknop-vrij.test.ts).
  it("de chatknop wijkt voor de velden van het klusformulier op /klus-plaatsen, en alleen daar", () => {
    const concept = lees("components/marketing/KlusConcept.tsx");
    expect(concept).toContain('onChange={used} data-chatknop-velden=""');
    const knop = lees("components/marketing/ChatWidget.tsx");
    expect(knop).toContain("document.querySelectorAll(VELDEN_SELECTOR)");
    // geen andere pagina krijgt het attribuut: het uiterlijk elders blijft zoals het was
    const anderen = ["app/(marketing)/page.tsx", "app/(marketing)/app/page.tsx", "app/(marketing)/flexwerk/page.tsx", "components/marketing/DemoBooking.tsx", "components/auth/RegisterForm.tsx"];
    for (const f of anderen) expect(lees(f), f).not.toContain("data-chatknop-velden");
  });
});
