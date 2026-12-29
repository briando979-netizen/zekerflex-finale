import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { moetVideoVragen, VIDEO_SIGNALEN, VIDEO_VERZOEK_MS } from "@/lib/chat/video-verzoek";
import { BEL_NL } from "@/lib/chat/teksten-bel";
import { BEL_EN, BEL_PL, BEL_RO, BEL_UK } from "@/lib/chat/teksten-bel-talen";

// Overschakelen naar video tijdens een spraakgesprek (29 dec 2026, eigenaar: "gevraagd accepteren, zoals WhatsApp").
// De camera gaat pas aan als de ander ja zegt; zonder antwoord blijft het na 30 s een spraakgesprek.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

describe("video-verzoek", () => {
  it("vraagt alleen in een spraakgesprek waarin de ander geen beeld stuurt en er geen scherm gedeeld wordt", () => {
    expect(moetVideoVragen("audio", false, false)).toBe(true);
    expect(moetVideoVragen("audio", true, false)).toBe(false);
    expect(moetVideoVragen("audio", false, true)).toBe(false);
    expect(moetVideoVragen("video", false, false)).toBe(false);
    expect(moetVideoVragen("screen", false, false)).toBe(false);
  });

  it("wacht 30 seconden op een antwoord", () => {
    expect(VIDEO_VERZOEK_MS).toBe(30_000);
  });

  it("de belroute laat de nieuwe signalen door", () => {
    const route = lees("app/api/inbox/[threadId]/call/route.ts");
    expect(route).toContain("...VIDEO_SIGNALEN");
    expect([...VIDEO_SIGNALEN]).toEqual(["video-verzoek", "video-antwoord", "video-verzoek-stop"]);
  });

  it("het belscherm stuurt een verzoek in plaats van meteen de camera aan te zetten, en toont ja/nee", () => {
    const overlay = lees("components/chat/CallOverlay.tsx");
    expect(overlay).toContain("moetVideoVragen(");
    expect(overlay).toContain('"video-verzoek"');
    expect(overlay).toContain('"video-antwoord"');
    expect(overlay).toContain('"video-verzoek-stop"');
    expect(overlay).toContain('role="alertdialog"');
  });

  it("alle teksten staan in de vijf talen", () => {
    const sleutels = [
      "videoVerzoekVraag",
      "videoOverschakelen",
      "videoWeigeren",
      "videoVerzoekWacht",
      "videoVerzoekAnnuleren",
      "videoGeweigerd",
      "videoGeenAntwoord",
    ] as const;
    for (const [taal, t] of Object.entries({ nl: BEL_NL, en: BEL_EN, pl: BEL_PL, ro: BEL_RO, uk: BEL_UK })) {
      for (const k of sleutels) {
        const v = (t as Record<string, unknown>)[k];
        expect(typeof v === "string" && v.length > 0, `${taal}.${k}`).toBe(true);
      }
      for (const k of ["videoVerzoekVraag", "videoVerzoekWacht", "videoGeweigerd", "videoGeenAntwoord"] as const) {
        expect(String((t as Record<string, unknown>)[k]), `${taal}.${k}`).toContain("{naam}");
      }
    }
  });
});
