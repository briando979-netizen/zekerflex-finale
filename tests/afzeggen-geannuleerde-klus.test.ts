import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { opnieuwGeaccepteerd } from "@/lib/matching/heal";
import { FACTUUR_INTREKKEN, factuurIntrekkenTekst } from "@/lib/claims/factuur-intrekken-teksten";
import { factuurIngetrokkenEmail } from "@/lib/mail/werker/factuur-ingetrokken";

// 16 dec 2026: een werker kreeg een factuur van 50% voor een klus die het bedrijf zelf al had geannuleerd. Het herstel in
// "Mijn werk" (lib/matching/heal.ts) zette elke afgezegde toewijzing terug zolang de reactie op "geaccepteerd" stond: afzeggen
// lukte zo niet, een geannuleerde klus stond weer ingepland, de afzegging heropende de geannuleerde klus en gaf een claim, en
// na de geannuleerde klus kon nog een beoordeling worden gegeven.

const ROOT = path.resolve(__dirname, "..");
const lees = (p: string) => readFileSync(path.join(ROOT, p), "utf8");

describe("herstel zet een afgezegde toewijzing niet terug", () => {
  const afgezegd = new Date("2026-12-15T08:30:00Z");
  it("alleen als het bedrijf de reactie ná de afzegging opnieuw accepteerde", () => {
    expect(opnieuwGeaccepteerd("2026-12-16T10:00:00Z", afgezegd)).toBe(true);
    expect(opnieuwGeaccepteerd("2026-12-09T15:50:00Z", afgezegd)).toBe(false);
    expect(opnieuwGeaccepteerd(afgezegd.toISOString(), afgezegd)).toBe(false);
    expect(opnieuwGeaccepteerd(null, afgezegd)).toBe(false);
    expect(opnieuwGeaccepteerd(undefined, afgezegd)).toBe(false);
    expect(opnieuwGeaccepteerd("geen datum", afgezegd)).toBe(false);
  });

  it("heal kijkt naar de afzegging én slaat geannuleerde, afgeronde of begonnen klussen over", () => {
    const heal = lees("lib/matching/heal.ts");
    expect(heal).toContain("if (existing?.cancelledAt && !opnieuwGeaccepteerd(offer?.respondedAt, existing.cancelledAt)) return null;");
    expect(heal).toMatch(/shift\.status === "CANCELLED" \|\| shift\.status === "COMPLETED" \|\| shift\.startsAt\.getTime\(\) <= Date\.now\(\)\) return null;/);
    expect(heal).toContain("status: true,");
  });
});

describe("afzeggen van een klus die het bedrijf al annuleerde", () => {
  const route = lees("app/api/me/assignments/[assignmentId]/cancel/route.ts");
  it("geeft geen claim, geen lagere betrouwbaarheid en zet niets weer open", () => {
    expect(route).toContain('const klusGeannuleerd = assignment.shift.status === "CANCELLED";');
    expect(route).toContain("const late = !klusGeannuleerd && hoursUntilStart < noticeHours;");
    expect(route).toContain("const blijftVol = klusGeannuleerd || blijftVolNaAfzegging(");
    expect(route).toContain("if (klusGeannuleerd) return;");
  });
});

describe("Mijn werk toont een geannuleerde klus niet als uitgekozen", () => {
  const mijn = lees("lib/dashboard/my-work.ts");
  it("een reactie bij een afgezegde toewijzing komt niet nog eens in de lijst", () => {
    expect(mijn).toContain("const afgezegdShiftIds = new Set(assignments.filter((a) => a.cancelledAt).map((a) => a.shift.id));");
    expect(mijn).toContain("|| afgezegdShiftIds.has(o.shiftId)) continue;");
  });
  it("een geaccepteerde reactie op een geannuleerde klus heet geannuleerd, niet gedaan", () => {
    expect(mijn).toContain('row.status === "CANCELLED" ? "cancelled" : over ? "done" : "active"');
  });
});

describe("beoordelen alleen na een klus die echt plaatsvond", () => {
  it("de API eist een niet-afgezegde toewijzing op een niet-geannuleerde, begonnen klus", () => {
    const r = lees("app/api/reviews/route.ts");
    expect(r).toContain("const GEWERKT = () => ({ cancelledAt: null });");
    expect(r).toContain('status: { not: "CANCELLED" as const }, startsAt: { lte: new Date() }');
    expect(r.match(/\.\.\.GEWERKT\(\),/g)?.length).toBe(2);
    expect(r.match(/\.\.\.GEWERKT_KLUS\(\) \}/g)?.length).toBe(2);
  });
  it("het bedrijf ziet geen beoordeelknop bij een geannuleerde klus", () => {
    expect(lees("app/werkgever/diensten/[shiftId]/page.tsx")).toContain('{shiftEnded && s.status !== "CANCELLED" && (');
  });
});

describe("mail: je factuur is ingetrokken", () => {
  it("bestaat in de vijf talen met dezelfde velden en invulplekken", () => {
    for (const taal of ["nl", "en", "pl", "ro", "uk"] as const) {
      const t = FACTUUR_INTREKKEN[taal];
      expect(t.subject, taal).toContain("{nummer}");
      expect(t.hoi, taal).toContain("{naam}");
      expect(t.alinea1, taal).toContain("{bedrag}");
      expect(t.alinea1, taal).toContain("{klus}");
      expect(t.alinea2.length, taal).toBeGreaterThan(20);
    }
  });
  it("een machinetaal krijgt Engels", () => {
    expect(factuurIntrekkenTekst("de" as never)).toBe(FACTUUR_INTREKKEN.en);
  });
  it("vult nummer, bedrag, klus en voornaam in en ontsnapt html", () => {
    const m = factuurIngetrokkenEmail("Sam <b>Jansen</b>", "en", { nummer: "ZF-CP-2026-000009", bedrag: "€ 10,00", klus: "Promo <x>" });
    expect(m.subject).toBe("Your invoice ZF-CP-2026-000009 has been cancelled");
    expect(m.kind).toBe("annuleringsclaim-factuur");
    expect(m.text).toContain("Hi Sam,");
    expect(m.text).toContain("€ 10,00");
    expect(m.html).not.toContain("<x>");
    expect(m.html).toContain("Promo &lt;x&gt;");
  });
});

describe("interne route om onterechte annuleringsfacturen in te trekken", () => {
  const r = lees("app/api/internal/claims/factuur-intrekken/route.ts");
  it("vraagt het interne geheim, is standaard droog en accepteert alleen ZF-CP-nummers", () => {
    expect(r).toContain("checkInternalToken(request)");
    expect(r).toContain('searchParams.get("verstuur") === "1"');
    expect(r).toContain("/^ZF-CP-\\d{4}-\\d{6}$/");
  });
  it("laat een betaalde factuur staan en sluit eerst de betaallink", () => {
    const l = lees("lib/claims/factuur-intrekken.ts");
    expect(l).toContain('if (inv.status === InvoiceStatus.PAID || inv.paidAt) { facturen.push({ nummer, uitkomst: "betaald" }); continue; }');
    expect(l).toContain('if (r === "betaald") { facturen.push({ nummer, uitkomst: "betaald" }); continue; }');
    expect(l.indexOf("sluitBetaallink(inv.stripeCheckoutSessionId)")).toBeLessThan(l.indexOf("status: InvoiceStatus.CANCELLED"));
  });
});
