import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { APP_PAGES } from "@/lib/dev/app-pages.generated";
import { JONGEREN_ANTWOORD, JONGEREN_PAD, JONGEREN_VRAAG } from "@/lib/marketing/jongeren";
import { topicAnswer } from "@/lib/chat/public-intents";
import { PUBLIEK_SYSTEEM } from "@/lib/chat/publiek-systeem";

// 27 dec 2026 (eigenaar: "mag nu vanaf 13 jaar"): werken via ZekerFlex kan sinds 7 dec 2026 vanaf 13 jaar (vlag jongeren-werk).
// De pagina /nog-geen-18 was een wachtlijst voor 16- en 17-jarigen ("laat je e-mailadres achter, we sturen bericht zodra je kunt
// werken"); dat klopt niet meer. Nu legt ze uit hoe werken vanaf 13 werkt en nodigt ze uit zich aan te melden. Onder de 16 geeft
// een ouder of voogd toestemming; het bedrijf bepaalt per klus de minimumleeftijd.

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("jongeren onder de 18", () => {
  it("de pagina bestaat, staat in de sitemap en nodigt uit om je aan te melden (geen wachtlijst meer)", () => {
    expect(JONGEREN_PAD).toBe("/nog-geen-18");
    expect(APP_PAGES.map((p) => p.route)).toContain(JONGEREN_PAD);
    expect(lees("app/sitemap.ts")).toContain(`"${JONGEREN_PAD}"`);
    const bron = lees("app/(marketing)/nog-geen-18/page.tsx");
    expect(bron).toContain('href="/welkom"');
    expect(bron).toContain("Werken vanaf 13 jaar");
    expect(bron).toContain("Jonger dan 16?");
    // de oude wachtlijst (nieuwsbrief) is weg: jongeren kunnen nu gewoon aan de slag
    expect(bron).not.toContain("NewsletterSignup");
  });

  it("de assistent herkent een vraag over leeftijd en legt uit dat werken vanaf 13 kan", () => {
    for (const vraag of ["ik ben 16", "Ik ben 17 en zoek werk", "hoe oud moet je zijn?", "kan ik werken als ik minderjarig ben", "ik ben nog geen 18", "15 jaar oud"]) {
      expect(JONGEREN_VRAAG.test(vraag), vraag).toBe(true);
      expect(topicAnswer(vraag)?.reply, vraag).toBe(JONGEREN_ANTWOORD);
    }
    // ervaring is geen leeftijd
    for (const vraag of ["ik heb 15 jaar ervaring in de horeca", "ik ben 25"]) expect(JONGEREN_VRAAG.test(vraag), vraag).toBe(false);
    expect(JONGEREN_ANTWOORD).toContain("vanaf 13 jaar");
    expect(JONGEREN_ANTWOORD).toContain("zekerflex.com/nog-geen-18");
    expect(JONGEREN_ANTWOORD).not.toMatch(/vanaf 18 jaar/);
    expect(JONGEREN_ANTWOORD).not.toMatch(/veel succes/i);
  });

  it("de vaste instructie van het model zegt hetzelfde, en verwijst niet naar /uitzendbureau", () => {
    expect(PUBLIEK_SYSTEEM).toContain("zekerflex.com/nog-geen-18");
    expect(PUBLIEK_SYSTEEM).toContain("vanaf 13 jaar");
    expect(PUBLIEK_SYSTEEM).not.toContain("vanaf 18 jaar");
    expect(PUBLIEK_SYSTEEM).toContain("nog geen 16");
    expect(PUBLIEK_SYSTEEM).not.toContain("zekerflex.com/uitzendbureau");
  });
});
