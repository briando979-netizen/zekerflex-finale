import { describe, expect, it, vi } from "vitest";

// sinds 21 nov staat het recht om te werken uit in de code (lib/werkrecht/aan.ts); deze test bewaakt het gedrag als het weer aan gaat
// (het gedrag met de schakelaar uit staat in tests/uitzender-werkrecht-uit.test.ts)
vi.mock("@/lib/werkrecht/aan", () => ({ WERKRECHT_AAN: true }));

import { gezichtBeslist, gezichtInTwijfelband, idHardeAfwijzing, redenenNietAutomatisch, twijfelbandMagAutomatisch, type AutoFeiten } from "@/lib/onboarding/auto-redenen";

// Mag de eigen ID-controle zelf goedkeuren, en zo niet: waarom (12 nov 2026, eigenaar: "niet meer handmatig
// beoordelen tenzij het echt niet anders is")? Leeg = zelf goedkeuren.

const ALLES_GOED: AutoFeiten = {
  kvkOk: true,
  naamOk: true,
  nummerFormaatOk: true,
  geldigOk: true,
  rijbewijs: false,
  mrzGeldig: true,
  mrzNummerOk: true,
  mrzNaamOk: true,
  chipFotoVerschil: false,
  werkrecht: "vrij",
  leeftijd: "volwassen",
  viaTweedeToestel: false,
  telefoonGeweigerd: false,
  dubbelDocument: false,
  zegelElders: false,
  gezichtAutomatischAan: true,
  gezichtOordeel: "zelfde",
  gezichtScore: 0.48,
  bewegingOordeel: "ok",
  beeldmodelOk: false,
  aiVerdict: "needs_review",
  aiZeker: false,
  liveBeelden: 14,
};
const met = (over: Partial<AutoFeiten>) => redenenNietAutomatisch({ ...ALLES_GOED, ...over });

describe("redenenNietAutomatisch", () => {
  it("paspoort of ID-kaart met kloppende code, gezicht zeker en een echte hoofddraai: zelf goedkeuren, ook als de tekst-AI twijfelt of niet bereikbaar is", () => {
    expect(met({})).toEqual([]);
    expect(gezichtBeslist(ALLES_GOED)).toBe(true);
    expect(met({ aiVerdict: "approved", aiZeker: true })).toEqual([]);
  });

  it("alleen een uitdrukkelijke afkeuring van de tekst-AI houdt het dan tegen", () => {
    expect(met({ aiVerdict: "rejected" })).toEqual(["de automatische beoordeling zag een tegenstrijdigheid in de gegevens"]);
  });

  it("het gezicht en de hoofddraai: met het percentage en de drempel, en de vlag", () => {
    expect(met({ gezichtOordeel: "twijfel", gezichtScore: 0.41 })).toEqual(["het gezicht lijkt 41% op de pasfoto (zeker vanaf 42%)"]);
    expect(met({ gezichtOordeel: "onbruikbaar", gezichtScore: null })).toEqual(["het gezicht was niet te vergelijken met de pasfoto"]);
    expect(met({ bewegingOordeel: "niet-aangeleverd" })).toEqual(["hoofd draaien: er is geen tweede selfie met een gedraaid hoofd"]);
    expect(met({ bewegingOordeel: "onnatuurlijk" })[0]).toMatch(/platgedrukt/);
    expect(met({ gezichtAutomatischAan: false })).toEqual(["automatisch goedkeuren op het gezicht staat uit (Admin → Vlaggen, id-gezicht-automatisch)"]);
  });

  it("het oude beeldmodel kan het gezichtspad vervangen, maar dan moet de tekst-AI zeker goedkeuren", () => {
    expect(met({ gezichtOordeel: "twijfel", beeldmodelOk: true, aiVerdict: "approved", aiZeker: true })).toEqual([]);
    expect(met({ gezichtOordeel: "twijfel", beeldmodelOk: true })).toEqual(["de automatische beoordeling keurde niet zeker goed"]);
  });

  it("zonder live camerabeelden (zelf gekozen foto's) kijkt altijd een mens, ook als al het andere klopt (review 73)", () => {
    expect(met({ liveBeelden: 0 })).toEqual(["geen live camerabeelden (foto's zelf gekozen, of de live camera viel weg): dan kijkt een medewerker mee"]);
    expect(met({ liveBeelden: 4 })).toHaveLength(1);
    expect(met({ liveBeelden: 5 })).toEqual([]);
  });

  it("wat altijd een mens blijft, elk met een eigen reden", () => {
    expect(met({ mrzGeldig: false, werkrecht: null, leeftijd: null })).toEqual(["de code onderop het document (MRZ) is niet zeker gelezen"]);
    expect(met({ rijbewijs: true, werkrecht: null, leeftijd: null })).toEqual(["een rijbewijs heeft geen code (MRZ) en telt niet als ID voor betaald werk"]);
    expect(met({ werkrecht: "controle" })[0]).toMatch(/geen EU\/EER\/CH-nationaliteit/);
    expect(met({ leeftijd: "minderjarig" })).toEqual(["de werker is jonger dan 18"]);
    expect(met({ viaTweedeToestel: true })[0]).toMatch(/verder op je telefoon/);
    expect(met({ dubbelDocument: true })).toEqual(["dit document is al bij een ander account gebruikt"]);
    expect(met({ zegelElders: true })).toEqual(["deze chip is al bij een ander account gebruikt"]);
    expect(met({ telefoonGeweigerd: true })[0]).toMatch(/niet mijn account/);
    expect(met({ chipFotoVerschil: true })).toEqual(["de chip hoort bij een ander document dan de foto's"]);
    expect(met({ mrzNummerOk: false })[0]).toMatch(/documentnummer wijkt af/);
    expect(met({ mrzNaamOk: false })[0]).toMatch(/naam op het document wijkt af/);
    expect(met({ naamOk: false })[0]).toMatch(/getypte naam/);
    expect(met({ nummerFormaatOk: false })[0]).toMatch(/formaat/);
    expect(met({ geldigOk: false })[0]).toMatch(/verlopen/);
  });

  it("zonder kloppende code geeft het gezicht geen dubbele reden, en meerdere problemen staan er allemaal", () => {
    // gezichtBeslist is dan onwaar, maar de reden is de code, niet het gezicht
    expect(gezichtBeslist({ ...ALLES_GOED, mrzGeldig: false })).toBe(false);
    expect(met({ mrzGeldig: false, werkrecht: null, leeftijd: null })).toHaveLength(1);
    expect(met({ viaTweedeToestel: true, bewegingOordeel: "niet-aangeleverd", gezichtOordeel: "twijfel", gezichtScore: 0.3 })).toHaveLength(3);
  });

  it("elke reden is gewoon Nederlands, zonder Engelse codes", () => {
    const alle = [
      ...met({ mrzGeldig: false, werkrecht: null, leeftijd: null, kvkOk: false, viaTweedeToestel: true }),
      ...met({ gezichtOordeel: "twijfel", gezichtScore: 0.3, bewegingOordeel: "te-onzeker", gezichtAutomatischAan: false }),
    ];
    for (const r of alle) expect(r).not.toMatch(/needs_review|rejected|approved|undefined|null/);
  });
});

describe("de KVK hoort niet bij de ID-controle (13 nov 2026, 86)", () => {
  it("zzp'er, KVK niet te controleren (tegoed op), verder alles goed: automatisch goedgekeurd", () => {
    expect(redenenNietAutomatisch({ ...ALLES_GOED, kvkOk: false })).toEqual([]);
  });

  it("een opgeheven bedrijf (DISSOLVED) blijft een harde afwijzing; de rest van de harde afwijzingen ook", () => {
    const goed = { geldigOk: true, chipVals: false, bedrijfStatus: "ACTIVE", gezichtZekerAnders: false };
    expect(idHardeAfwijzing(goed)).toBe(false);
    expect(idHardeAfwijzing({ ...goed, bedrijfStatus: "ONBEKEND" })).toBe(false);
    expect(idHardeAfwijzing({ ...goed, bedrijfStatus: "DISSOLVED" })).toBe(true);
    expect(idHardeAfwijzing({ ...goed, geldigOk: false })).toBe(true);
    expect(idHardeAfwijzing({ ...goed, chipVals: true })).toBe(true);
    expect(idHardeAfwijzing({ ...goed, gezichtZekerAnders: true })).toBe(true);
  });
});

// 16 dec 2026: een gezicht in de twijfelband (36,3% tot 42%) keurt zelf goed als ALLES anders klopt, met de vlag
// id-gezicht-twijfelband. Gemeten over 21 dagen: 15 van de 15 zulke gevallen keurde de beheerder goed. Onder 36,3% altijd een mens.
describe("een gezicht in de twijfelband (16 dec 2026)", () => {
  const BAND: Partial<AutoFeiten> = { gezichtOordeel: "twijfel", gezichtScore: 0.39, gezichtTwijfelbandAan: true };
  const band = (over: Partial<AutoFeiten> = {}) => redenenNietAutomatisch({ ...ALLES_GOED, ...BAND, ...over });

  it("alles klopt en de vlag staat aan: zelf goedkeuren, ook op de grenzen van de band", () => {
    expect(band()).toEqual([]);
    expect(gezichtBeslist({ ...ALLES_GOED, ...BAND })).toBe(true);
    expect(band({ gezichtScore: 0.363 })).toEqual([]);
    expect(band({ gezichtScore: 0.4199 })).toEqual([]);
    // een tekst-AI die twijfelt of niet bereikbaar is telt niet, alleen een uitdrukkelijke afkeuring
    expect(band({ aiVerdict: "needs_review", aiZeker: false })).toEqual([]);
  });

  it("onder 36,3% blijft het altijd een mens, ook met de vlag aan en alles in orde", () => {
    expect(band({ gezichtOordeel: "anders", gezichtScore: 0.35 })).toEqual(["het gezicht lijkt 35% op de pasfoto (zeker vanaf 42%)"]);
    expect(band({ gezichtOordeel: "anders", gezichtScore: 0.362 })).toHaveLength(1);
    // een oordeel 'twijfel' met een score onder de band (kan niet voorkomen, maar de grens staat hier vast)
    expect(band({ gezichtScore: 0.362 })).toEqual(["het gezicht lijkt 36% op de pasfoto (zeker vanaf 42%)"]);
    expect(gezichtInTwijfelband({ gezichtOordeel: "twijfel", gezichtScore: 0.362 })).toBe(false);
    expect(band({ gezichtOordeel: "onbruikbaar", gezichtScore: null })).toEqual(["het gezicht was niet te vergelijken met de pasfoto"]);
  });

  it("boven de band is het gewoon 'zeker', met of zonder vlag", () => {
    expect(band({ gezichtOordeel: "zelfde", gezichtScore: 0.5 })).toEqual([]);
    expect(band({ gezichtOordeel: "zelfde", gezichtScore: 0.5, gezichtTwijfelbandAan: false })).toEqual([]);
  });

  it("met de vlag uit (of weggelaten) gaat de band naar een mens; uit zegt het ook", () => {
    expect(band({ gezichtTwijfelbandAan: false })).toEqual([
      "het gezicht lijkt 39% op de pasfoto (zeker vanaf 42%; tussen 36,3% en 42% keurt ZekerFlex alleen zelf goed met de vlag id-gezicht-twijfelband aan)",
    ]);
    const zonder: AutoFeiten = { ...ALLES_GOED, ...BAND };
    delete zonder.gezichtTwijfelbandAan;
    expect(redenenNietAutomatisch(zonder)).toEqual(["het gezicht lijkt 39% op de pasfoto (zeker vanaf 42%)"]);
    expect(twijfelbandMagAutomatisch({ ...ALLES_GOED, ...BAND, gezichtTwijfelbandAan: false })).toBe(false);
  });

  it("zonder de vlag voor automatisch goedkeuren op het gezicht gebeurt er nooit iets", () => {
    expect(band({ gezichtAutomatischAan: false })).toEqual(["automatisch goedkeuren op het gezicht staat uit (Admin → Vlaggen, id-gezicht-automatisch)"]);
  });

  it("elk ander probleem houdt de band tegen, met alleen die reden (het gezicht zelf is niet de reden)", () => {
    expect(band({ liveBeelden: 4 })).toEqual(["geen live camerabeelden (foto's zelf gekozen, of de live camera viel weg): dan kijkt een medewerker mee"]);
    expect(band({ bewegingOordeel: "niet-gedraaid" })).toEqual(["hoofd draaien: het hoofd draaide niet (genoeg) op de tweede selfie"]);
    expect(band({ geldigOk: false })).toEqual(["het document is verlopen of de datum is ongeldig"]);
    expect(band({ mrzGeldig: false, werkrecht: null, leeftijd: null })).toEqual(["de code onderop het document (MRZ) is niet zeker gelezen"]);
    expect(band({ mrzNummerOk: false })).toEqual(["het getypte documentnummer wijkt af van het nummer op het document"]);
    expect(band({ mrzNaamOk: false })).toEqual(["de naam op het document wijkt af van de accountnaam"]);
    expect(band({ geboortedatumAnders: true })).toEqual(["de ingevulde geboortedatum wijkt af van de geboortedatum op het document"]);
    expect(band({ leeftijd: "minderjarig" })).toEqual(["de werker is jonger dan 18"]);
    expect(band({ dubbelDocument: true })).toEqual(["dit document is al bij een ander account gebruikt"]);
    expect(band({ zegelElders: true })).toEqual(["deze chip is al bij een ander account gebruikt"]);
    expect(band({ chipFotoVerschil: true })).toEqual(["de chip hoort bij een ander document dan de foto's"]);
    expect(band({ telefoonGeweigerd: true })[0]).toMatch(/niet mijn account/);
    expect(band({ viaTweedeToestel: true })[0]).toMatch(/verder op je telefoon/);
    expect(band({ nummerFormaatOk: false })).toEqual(["het documentnummer heeft niet het verwachte formaat"]);
    expect(band({ rijbewijs: true, werkrecht: null, leeftijd: null })).toEqual(["een rijbewijs heeft geen code (MRZ) en telt niet als ID voor betaald werk"]);
  });

  it("de beeldcontrole: uit of zonder bevindingen telt niet, een bevinding of onbereikbaar houdt de band tegen", () => {
    expect(band({ beeldcontrole: "uit" })).toEqual([]);
    expect(band({ beeldcontrole: "ok" })).toEqual([]);
    expect(band({ beeldcontrole: "bevinding" })).toEqual(["de beeldcontrole zag iets bijzonders aan het document of de selfie"]);
    expect(band({ beeldcontrole: "onbereikbaar" })[0]).toMatch(/beeldcontrole was niet bereikbaar/);
    // bij een gezicht dat 'zeker' is telt de beeldcontrole niet mee (zoals altijd)
    expect(band({ gezichtOordeel: "zelfde", gezichtScore: 0.6, beeldcontrole: "onbereikbaar" })).toEqual([]);
  });

  it("een uitdrukkelijke afkeuring van de tekst-AI houdt de band tegen, één keer genoemd", () => {
    expect(band({ aiVerdict: "rejected" })).toEqual(["de automatische beoordeling zag een tegenstrijdigheid in de gegevens"]);
  });

  it("meerdere problemen staan er allemaal, zonder het gezicht erbij", () => {
    const r = band({ mrzNaamOk: false, liveBeelden: 0 });
    expect(r).toHaveLength(2);
    expect(r.join(" ")).not.toMatch(/het gezicht lijkt/);
  });

  it("een tweede selfie zonder echte draai blijft een reden, ook in de band", () => {
    expect(band({ bewegingOordeel: "onnatuurlijk" })[0]).toMatch(/platgedrukt/);
    expect(gezichtBeslist({ ...ALLES_GOED, ...BAND, bewegingOordeel: "niet-aangeleverd" })).toBe(false);
  });

  it("het oude beeldmodel dat zeker goedkeurt, laat het gezicht buiten beschouwing (zoals voorheen)", () => {
    expect(band({ beeldmodelOk: true, aiVerdict: "approved", aiZeker: true, mrzNaamOk: false })).toEqual(["de naam op het document wijkt af van de accountnaam"]);
  });

  it("elke reden is gewoon Nederlands", () => {
    for (const r of [...band({ gezichtTwijfelbandAan: false }), ...band({ beeldcontrole: "bevinding", liveBeelden: 0 })]) expect(r).not.toMatch(/needs_review|rejected|approved|undefined|null/);
  });
});
