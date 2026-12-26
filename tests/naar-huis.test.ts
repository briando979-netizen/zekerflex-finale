import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  betaaldeMinuten,
  eerderKlaar,
  eerderWegVoorIndienen,
  geplandeMinuten,
  isNaarHuisMarkering,
  naarHuisSleutel,
  type NaarHuisMarkering,
} from "@/lib/timesheets/naar-huis";

// Eerder naar huis gestuurd (26 dec 2026, eigenaar): geen werk = de geplande uren, 100% (overeenkomst artikel 7 lid 5).

const ROOT = path.resolve(__dirname, "..");
const bron = (f: string) => readFileSync(path.join(ROOT, f), "utf8").split("\r\n").join("\n");

// een dienst van 09:00 tot 17:00 (Amsterdam, winter) met 30 minuten pauze: gepland 7,5 uur
const KLUS = {
  scheduledStart: "2026-12-28T09:00:00+01:00",
  scheduledEnd: "2026-12-28T17:00:00+01:00",
  geplandePauze: 30,
};
const om = (hhmm: string) => `2026-12-28T${hhmm}:00+01:00`;

describe("de rekenregel", () => {
  it("geplande minuten: van begin tot eind, min de geplande pauze", () => {
    expect(geplandeMinuten({ scheduledStart: KLUS.scheduledStart, scheduledEnd: KLUS.scheduledEnd, breakMinutes: 30 })).toBe(450);
    expect(geplandeMinuten({ scheduledStart: KLUS.scheduledStart, scheduledEnd: KLUS.scheduledStart, breakMinutes: 30 })).toBe(0);
  });

  it("eerder klaar telt pas vanaf meer dan een kwartier vóór het geplande einde", () => {
    expect(eerderKlaar({ scheduledEnd: KLUS.scheduledEnd, end: om("12:00") })).toBe(true);
    expect(eerderKlaar({ scheduledEnd: KLUS.scheduledEnd, end: om("16:44") })).toBe(true);
    expect(eerderKlaar({ scheduledEnd: KLUS.scheduledEnd, end: om("16:45") })).toBe(false);
    expect(eerderKlaar({ scheduledEnd: KLUS.scheduledEnd, end: om("17:30") })).toBe(false);
  });

  it("om 12:00 naar huis gestuurd omdat het rustig is: de geplande 7,5 uur", () => {
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("12:00"), breakMinutes: 0, eerderWeg: "bedrijf" })).toBe(450);
  });

  it("om 12:00 zelf weggegaan: alleen de gewerkte uren", () => {
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("12:00"), breakMinutes: 0, eerderWeg: "zelf" })).toBe(180);
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("12:00"), breakMinutes: 0 })).toBe(180);
  });

  it("vlak voor het einde (binnen een kwartier) gestopt: de gewerkte uren, ook als het bedrijf het zei", () => {
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("16:50"), breakMinutes: 30, eerderWeg: "bedrijf" })).toBe(440);
  });

  it("langer gewerkt dan gepland: nooit minder dan gewerkt", () => {
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("17:30"), breakMinutes: 30, eerderWeg: "bedrijf" })).toBe(480);
  });

  it("naar huis gestuurd vlak na aankomst: nog steeds de geplande uren, ook als het gewerkte op nul uitkomt", () => {
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("09:20"), breakMinutes: 30, eerderWeg: "bedrijf" })).toBe(450);
  });

  it("de geplande pauze telt, niet wat de kracht invulde", () => {
    expect(betaaldeMinuten({ ...KLUS, start: om("09:00"), end: om("12:00"), breakMinutes: 0, eerderWeg: "bedrijf", geplandePauze: 0 })).toBe(480);
  });
});

describe("wie beslist", () => {
  const knop = (reden: NaarHuisMarkering["reden"]): NaarHuisMarkering => ({ door: "bedrijf", reden, op: "2026-12-28T11:00:00.000Z" });

  it("de knop 'geen werk' van het bedrijf is altijd 100%, ook als de kracht iets anders kiest", () => {
    expect(eerderWegVoorIndienen(knop("geen-werk"), "zelf")).toBe("bedrijf");
    expect(eerderWegVoorIndienen(knop("geen-werk"), undefined)).toBe("bedrijf");
  });

  it("een uitzondering van het bedrijf (legitimatie, vereiste) betekent de gewerkte uren", () => {
    expect(eerderWegVoorIndienen(knop("uitzondering"), "bedrijf")).toBe("zelf");
  });

  it("zonder knop telt de keuze van de kracht", () => {
    expect(eerderWegVoorIndienen(null, "bedrijf")).toBe("bedrijf");
    expect(eerderWegVoorIndienen(null, undefined)).toBeUndefined();
    expect(eerderWegVoorIndienen({ door: "werker", reden: "geen-werk", op: "x" }, "zelf")).toBe("zelf");
  });

  it("alleen een geldige markering telt; de sleutel hoort bij het urenbriefje", () => {
    expect(isNaarHuisMarkering(knop("geen-werk"))).toBe(true);
    expect(isNaarHuisMarkering({ door: "bedrijf", reden: "ruzie", op: "x" })).toBe(false);
    expect(isNaarHuisMarkering(null)).toBe(false);
    expect(naarHuisSleutel("ts1")).toBe("timesheet-naar-huis:ts1");
  });
});

describe("de regel staat overal hetzelfde", () => {
  it("de overeenkomst belooft 100% bij eerder beëindigen door het bedrijf", () => {
    const s = bron("lib/pdf/documents.ts");
    expect(s).toContain("heeft Opdrachtnemer recht op 100% betaling van de overeengekomen uren");
  });

  it("de hulp voor bedrijven zegt geen 50% meer bij eerder naar huis", () => {
    const s = bron("lib/kennis/werkgevers-help.ts");
    expect(s).not.toMatch(/naar huis sturen kan, maar de kracht heeft dan recht op 50%/i);
    expect(s).toContain("100%, min de geplande pauze");
  });

  it("indienen, uitchecken en de knop rekenen met dezelfde regel", () => {
    expect(bron("app/api/timesheets/[timesheetId]/submit/route.ts")).toContain("betaaldeMinuten(");
    expect(bron("app/api/timesheets/[timesheetId]/submit/route.ts")).toContain("eerderWegVoorIndienen(");
    expect(bron("lib/timesheets/checkin.ts")).toContain("betaaldeMinuten(");
    expect(bron("app/werkgever/diensten/[shiftId]/actions.ts")).toContain("export async function stuurNaarHuisAction(");
    expect(bron("components/app/TimesheetSubmitForm.tsx")).toContain("betaaldeMinuten(");
  });

  it("annuleren na aanvang met iemand ingecheckt kan niet: dan is het naar huis sturen", () => {
    const s = bron("app/werkgever/diensten/[shiftId]/actions.ts");
    expect(s).toContain("naarHuis.alBegonnen");
  });
});
