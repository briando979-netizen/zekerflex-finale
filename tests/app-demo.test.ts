import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ALLE_KLUSSEN,
  beginState,
  bedragCent,
  demoStap,
  euro,
  gesprekken,
  klok,
  mijnKlussen,
  totaalOngelezen,
  urenMinuten,
  type DemoActie,
  type DemoState,
} from "@/lib/marketing/app-demo";
import { APP_DEMO_ZINNEN, DEMO_GEKOZEN, DEMO_OPEN, DEMO_TEKSTEN, DEMO_UREN_KLUS } from "@/lib/marketing/app-demo-teksten";

// De voorbeeld-app in de telefoon bij "Download de app" (27 dec, eigenaar): een echt werkersdashboard om op te klikken,
// met voorbeeldklussen, chat, uren en account, zonder dat er iets echt gebeurt.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

function speel(...acties: DemoActie[]): DemoState {
  return acties.reduce(demoStap, beginState());
}

const kade = DEMO_OPEN[0]!;

describe("voorbeeld-app: reageren en gekozen worden", () => {
  it("reageren zet de klus in afwachting en toont Mijn klussen", () => {
    const s = speel({ type: "openKlus", id: kade.id }, { type: "openReageer" }, { type: "reageer", id: kade.id, tariefCent: 1800 });
    expect(s.status[kade.id]).toBe("gereageerd");
    expect(s.bod[kade.id]).toBe(1800);
    expect(s.tab).toBe("mijn");
    expect(s.mijnTab).toBe("afwachting");
    expect(s.klus).toBeNull();
    expect(s.melding?.tekst).toBe("verstuurd");
    expect(mijnKlussen(s, "afwachting").map((k) => k.id)).toEqual([kade.id]);
  });

  it("twee keer reageren op dezelfde klus doet niets", () => {
    const een = speel({ type: "reageer", id: kade.id, tariefCent: 1750 });
    expect(demoStap(een, { type: "reageer", id: kade.id, tariefCent: 1900 })).toBe(een);
  });

  it("het reageerblad gaat alleen open bij een open klus", () => {
    expect(speel({ type: "openReageer" }).reageer).toBe(false);
    expect(speel({ type: "openKlus", id: DEMO_GEKOZEN.id }, { type: "openReageer" }).reageer).toBe(false);
    expect(speel({ type: "openKlus", id: kade.id }, { type: "openReageer" }).reageer).toBe(true);
  });

  it("gekozen worden zet een welkomstbericht in de chat, met een ongelezen-teller", () => {
    const voor = speel({ type: "reageer", id: kade.id, tariefCent: 1750 });
    const s = demoStap(voor, { type: "gekozen", id: kade.id });
    expect(s.status[kade.id]).toBe("gekozen");
    expect(s.mijnTab).toBe("gekozen");
    expect(s.berichten[kade.chat]?.at(-1)).toMatchObject({ van: "zij", tekst: kade.welkom });
    expect(s.ongelezen[kade.chat]).toBe(1);
    expect(totaalOngelezen(s)).toBe(totaalOngelezen(voor) + 1);
    expect(s.melding).toEqual({ tekst: "gekozen", waarden: { bedrijf: kade.bedrijf } });
    expect(gesprekken(s)[0]?.id).toBe(kade.chat);
  });

  it("gekozen worden zonder te reageren kan niet", () => {
    const s = beginState();
    expect(demoStap(s, { type: "gekozen", id: kade.id })).toBe(s);
  });
});

describe("voorbeeld-app: chat", () => {
  it("een eigen bericht krijgt eigen: true (het scherm vertaalt het dan niet)", () => {
    const s = speel({ type: "openChat", id: "c-brasserie" }, { type: "stuur", id: "c-brasserie", tekst: "  Hoi!  ", tijd: "12:40" });
    expect(s.ongelezen["c-brasserie"]).toBe(0);
    expect(s.berichten["c-brasserie"]?.at(-1)).toEqual({ van: "ik", tekst: "Hoi!", tijd: "12:40", eigen: true });
  });

  it("een leeg bericht wordt niet verstuurd", () => {
    const s = beginState();
    expect(demoStap(s, { type: "stuur", id: "c-brasserie", tekst: "   ", tijd: "12:40" })).toBe(s);
  });

  it("de ander typt en antwoordt om de beurt; een open gesprek telt niet als ongelezen", () => {
    const s1 = speel({ type: "openChat", id: "c-brasserie" }, { type: "typt", id: "c-brasserie" });
    expect(s1.typt).toBe("c-brasserie");
    const s2 = demoStap(s1, { type: "antwoord", id: "c-brasserie", tijd: "12:41" });
    const s3 = demoStap(s2, { type: "antwoord", id: "c-brasserie", tijd: "12:42" });
    expect(s2.typt).toBeNull();
    const zij = s3.berichten["c-brasserie"]!.slice(-2).map((b) => b.tekst);
    expect(zij[0]).not.toBe(zij[1]);
    expect(s3.ongelezen["c-brasserie"]).toBe(0);
  });

  it("antwoord in een gesloten gesprek telt wel als ongelezen", () => {
    const s = speel({ type: "antwoord", id: "c-festival", tijd: "12:41" });
    expect(s.ongelezen["c-festival"]).toBe(1);
  });
});

describe("voorbeeld-app: uren", () => {
  it("de voorgestelde uren komen van de GPS-tijden, afgerond op een kwartier", () => {
    const { uren } = beginState();
    expect(klok(uren.begin)).toBe("07:00");
    expect(klok(uren.eind)).toBe("15:45");
    expect(uren.pauze).toBe(DEMO_UREN_KLUS.pauze);
    expect(urenMinuten(uren)).toBe(8 * 60 + 15);
  });

  it("indienen en daarna goedkeuren", () => {
    const s = speel({ type: "openUren" }, { type: "dienUrenIn" });
    expect(s.status[DEMO_UREN_KLUS.id]).toBe("ingediend");
    expect(s.urenOpen).toBe(false);
    expect(s.melding?.tekst).toBe("ingediend");
    const k = demoStap(s, { type: "goedgekeurd" });
    expect(k.status[DEMO_UREN_KLUS.id]).toBe("goedgekeurd");
    expect(k.melding?.tekst).toBe("goedgekeurd");
    // na goedkeuren gaat het formulier niet meer open
    expect(demoStap(k, { type: "openUren" }).urenOpen).toBe(false);
  });

  it("goedkeuren vóór indienen doet niets", () => {
    const s = beginState();
    expect(demoStap(s, { type: "goedgekeurd" })).toBe(s);
  });

  it("de tijden blijven binnen de grenzen en het einde nooit vóór het begin", () => {
    let s = beginState();
    for (let i = 0; i < 40; i++) s = demoStap(s, { type: "zetUren", veld: "pauze", stap: 15 });
    expect(s.uren.pauze).toBe(60);
    for (let i = 0; i < 40; i++) s = demoStap(s, { type: "zetUren", veld: "begin", stap: -15 });
    expect(s.uren.begin).toBe(4 * 60);
    for (let i = 0; i < 80; i++) s = demoStap(s, { type: "zetUren", veld: "eind", stap: -15 });
    expect(s.uren.eind).toBeGreaterThan(s.uren.begin);
  });

  it("bedragen staan overal als € 17,50", () => {
    expect(euro(1750)).toBe("€ 17,50");
    expect(euro(14000)).toBe("€ 140,00");
    expect(bedragCent(495, 1675)).toBe(13819);
  });
});

describe("voorbeeld-app: overig", () => {
  it("een melding verdwijnt alleen met haar eigen volgnummer", () => {
    const s = speel({ type: "melding", melding: { tekst: "alleenVoorbeeld" } });
    expect(demoStap(s, { type: "meldingWeg", nr: s.meldingNr - 1 }).melding).not.toBeNull();
    expect(demoStap(s, { type: "meldingWeg", nr: s.meldingNr }).melding).toBeNull();
  });

  it("opnieuw beginnen zet alles terug, met een nieuw meldingnummer", () => {
    const s = speel({ type: "reageer", id: kade.id, tariefCent: 1750 }, { type: "push" });
    const terug = demoStap(s, { type: "opnieuw" });
    expect(terug.status[kade.id]).toBe("open");
    expect(terug.push).toBe(true);
    expect(terug.melding).toBeNull();
    expect(terug.meldingNr).toBeGreaterThan(s.meldingNr);
  });

  it("een dienst van meer dan 5,5 uur heeft minstens een halfuur pauze (Arbeidstijdenwet)", () => {
    for (const k of ALLE_KLUSSEN) if (k.minuten > 330) expect(k.pauze, k.id).toBeGreaterThanOrEqual(30);
  });

  it("elke klus heeft een eigen id en een eigen gesprek", () => {
    expect(new Set(ALLE_KLUSSEN.map((k) => k.id)).size).toBe(ALLE_KLUSSEN.length);
    expect(new Set(ALLE_KLUSSEN.map((k) => k.chat)).size).toBe(ALLE_KLUSSEN.length);
  });

  it("alle zichtbare zinnen gaan mee naar de vertaling", () => {
    for (const t of Object.values(DEMO_TEKSTEN)) expect(APP_DEMO_ZINNEN).toContain(t);
    for (const k of ALLE_KLUSSEN) {
      expect(APP_DEMO_ZINNEN).toContain(k.functie);
      if (k.welkom) expect(APP_DEMO_ZINNEN).toContain(k.welkom);
    }
  });
});

describe("voorbeeld-app: bron", () => {
  const demo = lees("components/marketing/AppDemo.tsx");
  const download = lees("components/marketing/AppDownload.tsx");

  it("praat met geen enkele server en laadt geen werkersapp-woordenboek", () => {
    expect(demo).not.toMatch(/\bfetch\(/);
    expect(demo).not.toMatch(/FREELANCER_DICTS|dictionary-en|lib\/i18n\/server/);
    expect(demo.startsWith('"use client"')).toBe(true);
  });

  it("staat in de telefoon bij Download de app, met de zinnen voor de vertaling", () => {
    expect(download).toContain("<AppDemo />");
    expect(download).toContain("APP_DEMO_ZINNEN");
    expect(download).not.toContain("TelefoonDemo");
  });
});
