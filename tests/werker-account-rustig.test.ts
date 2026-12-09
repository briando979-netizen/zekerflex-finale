import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { netteHandleidingenUrl } from "@/lib/kennisbank/nette-url";

// Het scherm Account van de werker (/dashboard/account), sinds 21 nov 2026 in de opzet van de app van YoungOnes
// (eigenaar: "alles weg en in de stijl van YoungOnes"): geen "Ziek melden" zonder geplande of eerder aangenomen klus,
// de kaart met foto, naam, vijf sterren en de drie tellers staat er altijd (ook op nul, zoals in die app), en de oude
// kaarten zonder functie (betrouwbaarheidsring, level, uitnodigen, beveiligingskaart) zijn weg. De oproep om het profiel
// af te maken staat niet meer hier: Ontdekken toont daarvoor de turquoise kaart "Ga door met je profiel".
const bron = readFileSync(join(__dirname, "..", "app/dashboard/account/page.tsx"), "utf8");

describe("werker — scherm Account", () => {
  it("toont Ziek melden met een geplande of eerder aangenomen klus (ook tijdens een lopende klus), zonder extra vraag aan de database", () => {
    expect(bron).toContain("const heeftGeplandeKlus = overview.kpis.upcoming > 0;");
    // sinds ZEKERFLEX_UITZENDER = false (21 nov 2026) meldt een uitzendkracht zich ziek bij zijn uitzendbureau, niet bij ZekerFlex
    expect(bron).toContain("{isUitzend && ZEKERFLEX_UITZENDER && (heeftGeplandeKlus || matched > 0) && (");
    expect(bron).not.toContain("{isUitzend && heeftGeplandeKlus && (");
    expect(bron).not.toMatch(/\{isUitzend && \(\s*<div className="mb-4">\s*<ZiekMelden/);
  });

  it("toont foto, naam, de vijf sterren, het aantal beoordelingen en de drie tellers altijd (ook op nul, zoals YoungOnes)", () => {
    // 20 nov verborgen we sterren en tellers zolang alles nul was; die app toont ze altijd, dus die voorwaarde is weg
    expect(bron).not.toContain("nogNietsGedaan");
    const kaart = bron.indexOf("{/* Profile header");
    expect(kaart).toBeGreaterThan(-1);
    for (const stuk of ["card?.avatarUrl", "{card?.name ?? principal.email}", '"★★★★★".slice(0, stars)', "t.reviews(reviews.count)", "t.statsTitle", "<Stat value={matched}", "<Stat value={notCompleted}", "<Stat value={replacementsArranged}"]) {
      expect(bron.indexOf(stuk), stuk).toBeGreaterThan(kaart);
    }
    // de volgorde van die app: naam, sterren, beoordelingen, dan de tellers
    expect(bron.indexOf("{card?.name ?? principal.email}")).toBeLessThan(bron.indexOf('"★★★★★".slice(0, stars)'));
    expect(bron.indexOf('"★★★★★".slice(0, stars)')).toBeLessThan(bron.indexOf("t.reviews(reviews.count)"));
    expect(bron.indexOf("t.reviews(reviews.count)")).toBeLessThan(bron.indexOf("t.statsTitle"));
  });

  it("de oude kaarten zonder functie en de eigen kop zijn weg; de kop staat in de balk bovenaan", () => {
    for (const weg of ["ReliabilityRing", "LevelCard", "ReferralCard", "trust-card", "secureTitle", "finishProfile", "<PageHeader", "ZekerFlex · {principal.email}"]) {
      expect(bron, weg).not.toContain(weg);
    }
  });

  // 9 dec 2026: de rijen staan in groepen met een kopje boven hun kaart (eigenaar, naar de opzet van een concurrent-app)
  it("de groepen volgen de volgorde van het scherm: profiel, financiën, opdrachtgevers, support, voorkeuren, meer, account", () => {
    const plek = (s: string) => {
      const i = bron.indexOf(s);
      expect(i, s).toBeGreaterThan(-1);
      return i;
    };
    // de lijsten met rijen staan in de volgorde van het scherm
    const lijsten = ["const PROFIEL: Item[]", "const FINANCIEN: Item[]", "const OPDRACHTGEVERS: Item[]", "const SUPPORT: Item[]", "const MEER: Item[]", "const ACCOUNT: Item[]"].map(plek);
    expect([...lijsten].sort((a, b) => a - b)).toEqual(lijsten);
    // en de kopjes in de JSX ook
    const kopjes = ["kopProfiel", "kopFinancien", "kopOpdrachtgevers", "kopSupport", "kopVoorkeuren", "kopMeer", "kopAccount"].map((k) => plek(`<Groep kop={ex.${k}}>`));
    expect([...kopjes].sort((a, b) => a - b)).toEqual(kopjes);
    // binnen Jouw profiel, Support en Account: dezelfde volgorde als voorheen
    const rijen = [
      "{ label: t.personal,",
      '{ label: t.business, href: "/dashboard/fiscaal" }',
      "{ label: t.favorites,",
      "{ label: t.hidden,",
      "{ label: t.question, href: SUPPORT_CHAT }",
      "{ label: t.kb,",
      "{ label: t.community,",
      "label: t.feedback",
      "{ label: t.password,",
      // AVG: gegevens opvragen en het account wissen staan onderaan dit scherm, zoals ook bij YoungOnes (27 nov 2026)
      "{ label: t.delete,",
    ].map(plek);
    expect([...rijen].sort((a, b) => a - b)).toEqual(rijen);
    // Voorkeuren: de pushkaart, dan het thema, de taal en (alleen in de winter) het feestdagenthema
    const voorkeuren = [
      "<PushToggle cardTexts={ft.accountDelen.push} />",
      "<SpoedKanaalToggle />",
      "<ThemeToggleRow",
      "<AccountLanguageRow />",
      "{winterActief() && (",
      "<FeestThemaRij",
    ].map(plek);
    expect([...voorkeuren].sort((a, b) => a - b)).toEqual(voorkeuren);
    expect(voorkeuren[0]).toBeGreaterThan(plek("<Groep kop={ex.kopVoorkeuren}>"));
    expect(voorkeuren[0]).toBeLessThan(plek("<Groep kop={ex.kopMeer}>"));
  });

  it("de nieuwe onderdelen: twee extra cijfers, de pil onder de naam, het gemiddelde bij de sterren en de rijen Vorige opdrachtgevers en Rekeningnummer", () => {
    const kaart = bron.indexOf("{/* Profile header");
    // de tweede rij met cijfers staat onder de drie van de laatste 6 maanden
    expect(bron.indexOf("<Stat value={pct(stats?.attendancePct ?? null)} label={ex.opkomst} />")).toBeGreaterThan(bron.indexOf("<Stat value={replacementsArranged}"));
    expect(bron).toContain("<Stat value={pct(zelfPct)} label={ex.zelfGewerkt} />");
    // de pil: dezelfde stand als de poort voor reageren, tussen de naam en de sterren
    expect(bron).toContain("werkerPoortStand(principal.userId)");
    expect(bron.indexOf("{ex.zichtbaar}")).toBeGreaterThan(bron.indexOf("{card?.name ?? principal.email}"));
    expect(bron.indexOf("{ex.zichtbaar}")).toBeLessThan(bron.indexOf('"★★★★★".slice(0, stars)'));
    expect(bron.indexOf("{ex.zichtbaar}")).toBeGreaterThan(kaart);
    // het gemiddelde als getal staat bij het aantal beoordelingen; bij nul beoordelingen niets extra
    expect(bron).toContain("{reviews.count > 0 ? `${gemiddelde} · ` : \"\"}");
    // de plek voor de jaarkaart staat direct onder de profielkaart
    expect(bron).toMatch(/<\/section>\s*\{\/\* JAARKAART \*\/\}/);
    // de nieuwe rijen
    expect(bron).toContain('href: "/dashboard/account/opdrachtgevers"');
    expect(bron).toContain('href: "/dashboard/fiscaal#rekeningnummer"');
  });

  // 22 nov 2026 (gebruikersonderzoek): vier rijen naar dezelfde profielpagina werden er één, en de handleidingen staan er
  // niet op het kale serveradres (sslip.io)
  it("één rij naar Mijn gegevens, en de handleidingen alleen met een nette naam", () => {
    expect(bron.match(/href: "\/dashboard\/profiel"/g)).toHaveLength(1);
    for (const weg of ["{ label: t.address,", "{ label: t.experience,", "{ label: t.email,"]) expect(bron, weg).not.toContain(weg);
    expect(bron).toContain("netteHandleidingenUrl(`${outlinePubliekeUrl()}/`)");
    expect(netteHandleidingenUrl("https://kennis.37-97-226-24.sslip.io/")).toBeNull();
    expect(netteHandleidingenUrl("http://37.97.226.24/")).toBeNull();
    expect(netteHandleidingenUrl("")).toBeNull();
    expect(netteHandleidingenUrl("https://kennis.zekerflex.com/")).toBe("https://kennis.zekerflex.com/");
    expect(readFileSync(join(__dirname, "..", "app/dashboard/layout.tsx"), "utf8")).toContain("netteHandleidingenUrl(");
  });

  it("heeft geen regel ZekerFlex OS meer in de lijst van de werker", () => {
    expect(bron).not.toContain('label: "ZekerFlex OS"');
    expect(bron).not.toMatch(/href: "\/os"/);
  });
});
