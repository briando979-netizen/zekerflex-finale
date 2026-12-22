import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { KLUSSEN_IN_LIJST, kiesKlusIds, type KlusPunt } from "@/lib/dashboard/klus-keuze";

// 21 dec 2026, na het nakijken van het hele platform (eigenaar: "fiks dit").

const lees = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8").split("\r\n").join("\n");
const dag = (n: number) => new Date(Date.UTC(2027, 0, 1 + n, 8));
const GRONINGEN = { lat: 53.2194, lng: 6.5665 };

describe("de klussenlijst kiest bij een volle lijst de klussen in de buurt", () => {
  it("past alles, dan komt alles terug (in de volgorde waarin het binnenkwam)", () => {
    const punten: KlusPunt[] = [
      { id: "a", startsAt: dag(1), lat: 52.37, lng: 4.9 },
      { id: "b", startsAt: dag(2), lat: 53.22, lng: 6.57 },
    ];
    expect(kiesKlusIds(punten, GRONINGEN, 5)).toEqual(["a", "b"]);
  });

  it("zijn er meer dan passen, dan wint dichtbij van vroeg: de klus om de hoek valt niet meer weg", () => {
    // 5 klussen in Maastricht die eerder beginnen, en 1 in Groningen die later begint
    const ver: KlusPunt[] = Array.from({ length: 5 }, (_, i) => ({ id: `maastricht-${i}`, startsAt: dag(i), lat: 50.85, lng: 5.69 }));
    const dichtbij: KlusPunt = { id: "groningen", startsAt: dag(30), lat: 53.22, lng: 6.57 };
    const ids = kiesKlusIds([...ver, dichtbij], GRONINGEN, 3);
    expect(ids).toHaveLength(3);
    expect(ids[0]).toBe("groningen");
  });

  it("zonder thuisbasis blijft het de lijst die het eerst begint, en een vestiging zonder plaats staat achteraan", () => {
    const punten: KlusPunt[] = [
      { id: "laat", startsAt: dag(9), lat: 52, lng: 5 },
      { id: "vroeg", startsAt: dag(1), lat: 52, lng: 5 },
      { id: "midden", startsAt: dag(4), lat: 52, lng: 5 },
    ];
    expect(kiesKlusIds(punten, null, 2)).toEqual(["vroeg", "midden"]);
    const metLeeg: KlusPunt[] = [{ id: "leeg", startsAt: dag(0), lat: 0, lng: 0 }, ...punten];
    expect(kiesKlusIds(metLeeg, GRONINGEN, 3)).not.toContain("leeg");
  });

  it("de lijst laadt er 120 en kijkt pas verder als hij vol zit", () => {
    expect(KLUSSEN_IN_LIJST).toBe(120);
    const markt = lees("lib/dashboard/marketplace.ts");
    expect(markt).toContain("take: KLUSSEN_IN_LIJST,");
    expect(markt).toContain("if (home && eersteRows.length >= KLUSSEN_IN_LIJST)");
    expect(markt).not.toContain("take: 60,");
  });
});

describe("een urenbriefje kan niet twee keer worden goedgekeurd", () => {
  const bron = lees("lib/timesheets/approve.ts");

  it("elke goedkeur-transactie begint met de claim in de database", () => {
    const transacties = bron.split("await prisma.$transaction(async (tx) => {").slice(1);
    expect(transacties).toHaveLength(3);
    for (const t of transacties) expect(t.trimStart().startsWith("await claimGoedkeuring(tx, ts.id);")).toBe(true);
  });

  it("de claim zet alleen een ingediend of betwist briefje om, en stopt als dat niet precies één rij is", () => {
    const claim = bron.slice(bron.indexOf("async function claimGoedkeuring("), bron.indexOf("async function approveTimesheetInner("));
    expect(claim).toContain("tx.timesheet.updateMany(");
    expect(claim).toContain("status: { in: [TimesheetStatus.SUBMITTED, TimesheetStatus.DISPUTED] }");
    expect(claim).toContain("if (r.count !== 1) throw AppError.conflict(");
  });
});

describe("de e-mailcode is niet te raden", () => {
  it("per account hooguit 10 pogingen per uur, geteld vóór de code wordt vergeleken", () => {
    const bron = lees("lib/auth/email-verify.ts");
    expect(bron).toContain("export const CODE_POGINGEN_PER_UUR = 10;");
    const functie = bron.slice(bron.indexOf("export async function confirmVerificationCode("));
    const teller = functie.indexOf("fixedWindow(`email-verification:code:");
    const vergelijk = functie.indexOf("consumeCode(");
    expect(teller).toBeGreaterThan(-1);
    expect(vergelijk).toBeGreaterThan(teller);
    expect(functie.slice(teller, vergelijk)).toContain("if (!gate.ok)");
  });
});

describe("de filters bij de klussen: één plek per soort", () => {
  const feed = lees("components/app/MarketplaceView.tsx");

  it("Snel heeft drie knoppen; Morgen en Weekend staan bij Dagen", () => {
    const snel = feed.slice(feed.indexOf("const QUICK:"), feed.indexOf("const DAG_SNEL:"));
    expect(snel.match(/\{ k: "/g)).toHaveLength(3);
    for (const k of ["favorites", "replacement", "free"]) expect(snel).toContain(`{ k: "${k}"`);
    const dagen = feed.slice(feed.indexOf("const DAG_SNEL:"), feed.indexOf("const dagSnelAan"));
    for (const k of ["tomorrow", "weekend"]) expect(dagen).toContain(`{ k: "${k}"`);
    // in allebei de Dagen-vakken (met kalender en zonder)
    expect(feed.split("{dagSnel}").length - 1).toBe(2);
    expect(feed).not.toContain('"favoriteHere"');
  });
});

describe("voorpagina: vier branchekaarten in plaats van vijftien dezelfde (22 dec)", () => {
  const src = readFileSync(path.join(process.cwd(), "components/marketing/BranchShowcase.tsx"), "utf8");
  const home = readFileSync(path.join(process.cwd(), "app/(marketing)/page.tsx"), "utf8");
  it("de voorpagina licht er vier uit; het tarief staat één keer en de rest blijft bereikbaar als link", () => {
    expect(home).toContain("uitgelicht={4}");
    expect(src).toContain("prijs={!uitgelicht}");
    expect(src).toContain('tx("Elke klus betaalt minimaal {bedrag} per uur."');
    expect(src).toContain("overige.map((b) =>");
    expect(src).toContain("BRANCHES.slice(uitgelicht)");
  });
});
