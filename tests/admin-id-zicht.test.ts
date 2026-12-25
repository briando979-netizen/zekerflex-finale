import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AI_TOELICHTING, fotoUploadId, idControleWeergave, stripeSessieUrl } from "@/lib/admin/kyc-weergave";

// Admin → Gebruikers (eigenaar 11 nov): profielfoto, de foto's van de ID-controle (voor, achter,
// selfie), de uitslag van alle controles en de plek in beeld. Nooit een documentnummer of BSN.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8");

const eigen = {
  outcome: "in_review",
  uploadIds: { front: "up_front", back: "up_back", selfie: "up_selfie" },
  checks: [
    { label: "Naam komt overeen", ok: true, detail: "Jan de Vries" },
    { label: "Document al gebruikt", ok: false, detail: "bij een ander account", intern: true },
  ],
  ai: { verdict: "needs_review", confidence: 0.4, reasons: ["Foto onscherp"] },
  vision: { available: true, model: "gemini", document: { plausible: true, confidence: 0.9, documentNumber: null, expiryDate: null, concerns: [] }, face: { samePerson: false, faceMatchConfidence: 0.3, looksLive: true, livenessConfidence: 0.8, concerns: ["ander kapsel"] } },
  mrz: { geldig: true, volledig: true, soort: "TD1", verlopen: false, vervaldatum: "2031-05-01", nummerKlopt: true, naamKlopt: true },
  werkrecht: "vrij",
  leeftijd: "volwassen",
  dubbelDocument: true,
  viaTweedeToestel: true,
};

describe("weergave van een identiteitscontrole", () => {
  it("de eigen controle: drie foto's, de controles, het oordeel en de uitslagen", () => {
    const w = idControleWeergave("AI_LOCAL", eigen);
    expect(w.fotos).toEqual(["front", "back", "selfie"]);
    expect(w.regels).toEqual([
      { label: "Naam komt overeen", ok: true, detail: "Jan de Vries", intern: false },
      { label: "Document al gebruikt", ok: false, detail: "bij een ander account", intern: true },
    ]);
    expect(w.ai).toEqual({ oordeel: "laat een mens kijken", zekerheid: 0.4, redenen: ["Foto onscherp"] });
    expect(w.beeld.aan).toBe(true);
    expect(w.beeld.samenvatting.join(" | ")).toMatch(/Document ziet er echt uit \(90%\).*Selfie lijkt een ander persoon \(30%\).*ander kapsel/);
    expect(w.mrz).toContain("geldig tot 2031-05-01");
    expect(w.overig).toEqual(expect.arrayContaining(["Werkrecht: mag vrij werken (EU/EER/CH)", "Dit document is al bij een ander account gebruikt", "Ingestuurd via een tweede toestel (verder op je telefoon)"]));
    expect(w.stripe).toBeNull();
  });

  it("Stripe: de foto's staan bij Stripe, met een link naar de sessie", () => {
    const w = idControleWeergave("STRIPE_IDENTITY", { sessionId: "vs_123", nameOnDocument: "Jan de Vries", nameOk: false, provider: "STRIPE_IDENTITY" });
    expect(w.fotos).toEqual([]);
    expect(w.stripe).toEqual({ sessieId: "vs_123", naamOpDocument: "Jan de Vries", naamKlopt: false, reden: null });
    expect(stripeSessieUrl("vs_123")).toBe("https://dashboard.stripe.com/identity/verification-sessions/vs_123");
  });

  it("verdraagt een leeg of opgeruimd payload, en geeft nooit een documentnummer door", () => {
    for (const leeg of [null, {}, "x", [], { checks: "geen lijst" }]) {
      const w = idControleWeergave("AI_LOCAL", leeg);
      expect(w.fotos).toEqual([]);
      expect(w.regels).toEqual([]);
    }
    const metNummer = { ...eigen, vision: { ...eigen.vision, document: { ...eigen.vision.document, documentNumber: "NX1234567" } } };
    expect(JSON.stringify(idControleWeergave("AI_LOCAL", metNummer))).not.toMatch(/NX1234567/);
    expect(fotoUploadId(eigen, "back")).toBe("up_back");
    expect(fotoUploadId({}, "back")).toBeNull();
  });
});

describe("de routes en het scherm", () => {
  it("de foto-route is alleen voor platformbeheerders, alleen voor afbeeldingen, en logt elke inzage", () => {
    const route = lees("app/api/admin/gebruikers/[id]/identiteit/[checkId]/beeld/route.ts");
    expect(route).toMatch(/withAdminAccess<[^>]+>\(\["PLATFORM_ADMIN"\]/);
    expect(route).toMatch(/where: \{ id: params\.checkId, userId: params\.id \}/);
    expect(route).toMatch(/startsWith\("image\/"\)/);
    expect(route).toMatch(/action: "kyc\.beeld_bekeken"/);
  });

  it("de gebruikerspagina toont profielfoto, ID-foto's, plek en check-ins, en meer dan 3 controles", () => {
    const pagina = lees("app/admin/gebruikers/[id]/page.tsx");
    expect(pagina).toMatch(/avatarUrlFor\(user\.id/);
    expect(pagina).toMatch(/identiteit\/\$\{c\.id\}\/beeld\?welk=/);
    expect(pagina).toMatch(/title="In- en uitchecks"/);
    expect(pagina).toMatch(/label: "Thuisbasis"/);
    expect(pagina).toMatch(/take: 10 \}/);
    expect(lees("app/admin/gebruikers/page.tsx")).toMatch(/fotoUrl=\{avatarUrlFor\(u\.id/);
  });

  it("handmatig goedkeuren sluit de openstaande eigen controle en het ID-document mee af", () => {
    const route = lees("app/api/admin/gebruikers/[id]/kyc/route.ts");
    expect(route).toMatch(/provider: "AI_LOCAL", status: KycStatus\.PENDING/);
    expect(route).toMatch(/kind: ComplianceDocKind\.ID, status: ComplianceDocStatus\.UPLOADED/);
  });

  it("de knoppen laten een fout zien in plaats van stil niets te doen", () => {
    expect(lees("components/admin/IdentityCheckActions.tsx")).toMatch(/role="alert"/);
  });
});

describe("de gezichtscontrole in beeld", () => {
  it("oordeel en percentage uit rawPayload.gezicht, anders uit de kolom faceMatchScore", () => {
    const w = idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", score: 0.6234, technisch: false, automatisch: true, ms: 420 } });
    expect(w.gezicht).toEqual({ oordeel: "zelfde persoon", procent: 62, technisch: false, automatisch: true, beweging: null, reeks: null });
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "onbruikbaar", score: null, technisch: true, automatisch: false } }).gezicht).toEqual({
      oordeel: "niet te meten (foto onbruikbaar)",
      procent: null,
      technisch: true,
      automatisch: false,
      beweging: null,
      reeks: null,
    });
    expect(idControleWeergave("AI_LOCAL", {}, null, 0.41).gezicht?.procent).toBe(41);
    expect(idControleWeergave("AI_LOCAL", {}).gezicht).toBeNull();
  });

  it("de bewegingscontrole (tweede selfie met gedraaid hoofd): oordeel, draai en de foto zelf", () => {
    const w = idControleWeergave("AI_LOCAL", {
      uploadIds: { front: "a", back: "b", selfie: "c", selfie2: "d" },
      gezicht: { oordeel: "zelfde", score: 0.7, technisch: false, automatisch: true, beweging: { oordeel: "ok", verschil: 0.27 } },
    });
    expect(w.fotos).toEqual(["front", "back", "selfie", "selfie2"]);
    expect(w.gezicht?.beweging).toBe("hoofd echt gedraaid (draai 27%)");
    expect(fotoUploadId({ uploadIds: { selfie2: "d" } }, "selfie2")).toBe("d");
    const nep = idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", score: 0.8, beweging: { oordeel: "niet-gedraaid", verschil: 0.03 } } });
    expect(nep.gezicht?.beweging).toBe("hoofd niet gedraaid (mogelijk een foto of scherm) (draai 3%)");
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", beweging: { oordeel: "niet-aangeleverd", verschil: null } } }).gezicht?.beweging).toBe("geen tweede selfie meegestuurd");
    // de live reeks (alleen ter informatie): tussenstanden, een sprong, of niets gezien
    const met = (reeks: unknown) => idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", score: 0.6, reeks } }).gezicht?.reeks;
    expect(met({ beelden: 14, tussenstanden: 2, ms: 1250, draai: 0.28 })).toBe("2 tussenstanden in 1,3 s (14 beelden): het hoofd draaide geleidelijk");
    expect(met({ beelden: 9, tussenstanden: 1, ms: 800, draai: -0.3 })).toBe("1 tussenstand in 0,8 s (9 beelden): het hoofd draaide geleidelijk");
    expect(met({ beelden: 12, tussenstanden: 0, ms: 410, draai: 0.32 })).toMatch(/^draai in één sprong, zonder tussenstand \(0,4 s, 12 beelden\): mogelijk twee losse foto's/);
    expect(met({ beelden: 1, tussenstanden: 0, ms: null, draai: null })).toBe("geen draai live gezien (1 beeld)");
    expect(met(undefined)).toBeNull();
    expect(met("rommel")).toBeNull();
    expect(lees("app/admin/gebruikers/[id]/page.tsx")).toContain("w.gezicht.reeks");
  });

  it("de uitkomst (waarom niet automatisch) en de gegevens van het document", () => {
    const w = idControleWeergave("AI_LOCAL", {
      nietAutomatisch: ["het gezicht lijkt 41% op de pasfoto (zeker vanaf 42%)", 7, ""],
      document: { naam: "JAN JANSEN", uitDeCode: true, nummerEind: "014" },
    });
    expect(w.nietAutomatisch).toEqual(["het gezicht lijkt 41% op de pasfoto (zeker vanaf 42%)"]);
    expect(w.document).toEqual({ naam: "JAN JANSEN", uitDeCode: true, nummerEind: "014" });
    // zelf goedgekeurd: een lege lijst; een oudere controle: niets
    expect(idControleWeergave("AI_LOCAL", { nietAutomatisch: [] }).nietAutomatisch).toEqual([]);
    expect(idControleWeergave("AI_LOCAL", {}).nietAutomatisch).toBeNull();
    expect(idControleWeergave("AI_LOCAL", {}).document).toBeNull();
    const pagina = lees("app/admin/gebruikers/[id]/page.tsx");
    expect(pagina).toContain("Wacht op jou, omdat:");
    expect(pagina).toContain("automatisch goedgekeurd, alle controles klopten");
    expect(lees("app/api/admin/gebruikers/[id]/identiteit/[checkId]/beeld/route.ts")).toMatch(/z\.enum\(\["front", "back", "selfie", "selfie2"\]\)/);
  });
});

// 16 dec 2026: duidelijk waarom iets wel of niet automatisch ging (eigenaar: "ik moet heel vaak zelf handmatig verifiëren")
describe("uitleg bij de ID-controle: waarom wel of niet automatisch (16 dec 2026)", () => {
  it("de beeldcontrole: 'staat uit' is geen storing en beslist niet mee; 'niet bereikbaar' zegt dat er een fout was", () => {
    const uit = idControleWeergave("AI_LOCAL", { vision: { available: false, document: null, face: null, model: null } });
    expect(uit.beeld.samenvatting).toHaveLength(1);
    expect(uit.beeld.samenvatting[0]).toMatch(/staat uit \(bewust.*eigen gezichtscontrole.*beslist/);
    expect(uit.beeld.samenvatting[0]).not.toMatch(/niet bereikbaar/);
    const stuk = idControleWeergave("AI_LOCAL", { vision: { available: false, document: null, face: null, model: "moondream", error: "timeout" } });
    expect(stuk.beeld.samenvatting[0]).toMatch(/was niet bereikbaar/);
    expect(stuk.beeld.samenvatting[0]).toMatch(/eigen gezichtscontrole beslist/);
    expect(stuk.beeld.samenvatting.join(" ")).toContain("timeout");
    expect(stuk.beeld.aan).toBe(false);
  });

  it("de tekst-AI heeft een toelichting: hij beslist niet mee en de KVK telt niet voor de identiteit", () => {
    const w = idControleWeergave("AI_LOCAL", { ai: { verdict: "needs_review", confidence: 0.7, reasons: ["KVK-status is onbekend"] } });
    expect(w.aiToelichting).toBe(AI_TOELICHTING);
    expect(AI_TOELICHTING).toMatch(/beslist niet mee/);
    expect(AI_TOELICHTING).toMatch(/KVK telt niet mee voor de identiteit/);
    expect(idControleWeergave("AI_LOCAL", {}).aiToelichting).toBeNull();
  });

  it("zelf goedgekeurd op een gezicht in de twijfelband, met een kleine leesfout in de naam, of opnieuw beoordeeld: de uitleg staat erbij", () => {
    const w = idControleWeergave("AI_LOCAL", {
      nietAutomatisch: [],
      gezicht: { oordeel: "twijfel", score: 0.391, technisch: false, automatisch: true, inTwijfelband: true, beweging: { oordeel: "ok", verschil: 0.3 } },
      mrz: { geldig: true, volledig: true, soort: "TD1", verlopen: false, vervaldatum: "2031-05-01", nummerKlopt: true, naamKlopt: true, naamLeesmarge: true },
      herbeoordeeld: { op: "2026-12-17T09:30:00.000Z", via: ["gezicht in de twijfelband"] },
    });
    expect(w.automatischVia).toHaveLength(3);
    expect(w.automatischVia[0]).toMatch(/39% op de pasfoto: in de twijfelband \(36,3% tot 42%\).*al het andere klopte/);
    expect(w.automatischVia[0]).toContain("id-gezicht-twijfelband");
    expect(w.automatischVia[1]).toMatch(/leesfout.*geen controlecijfer/);
    expect(w.automatischVia[2]).toBe("Opnieuw automatisch beoordeeld op 2026-12-17, met de regels van dat moment.");
    expect(w.mrz).toContain("naam klopt, op een kleine leesfout na");
    // een gewone goedkeuring en een oudere controle hebben geen extra uitleg
    expect(idControleWeergave("AI_LOCAL", { nietAutomatisch: [], gezicht: { oordeel: "zelfde", score: 0.6, automatisch: true } }).automatischVia).toEqual([]);
    expect(idControleWeergave("AI_LOCAL", {}).automatischVia).toEqual([]);
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "twijfel", score: 0.4, inTwijfelband: false } }).automatischVia).toEqual([]);
  });

  it("zelf goedgekeurd via de echte chip van hetzelfde document (25 dec 2026): de uitleg staat erbij", () => {
    const w = idControleWeergave("AI_LOCAL", {
      nietAutomatisch: [],
      gezicht: { oordeel: "zelfde", score: 0.6, automatisch: true },
      mrz: { geldig: true, volledig: true, soort: "TD1", verlopen: false, nummerKlopt: true, naamKlopt: true, naamViaChip: true },
    });
    expect(w.mrz).toContain("naam klopt volgens de echte chip (de code op de foto had een leesfout)");
    expect(w.automatischVia).toHaveLength(1);
    expect(w.automatischVia[0]).toMatch(/chip van hetzelfde document.*ging voor/);
  });

  it("de uitleg bij het gezicht (17 dec 2026): een storing of een foto zonder gezicht is geen \"lijkt niet\", en de verbetering staat erbij", () => {
    // een storing van de gezichtscontrole: niets over de persoon, en dat de taak het straks opnieuw meet
    const storing = idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "onbruikbaar", score: null, technisch: true }, gezichtLater: { pogingen: 2 } });
    expect(storing.gezichtToelichting[0]).toMatch(/kon niet draaien.*zegt niets over de persoon.*opnieuw/);
    expect(storing.gezichtToelichting[1]).toBe("Opnieuw gemeten: 2 van de 3 pogingen gebruikt.");
    expect(storing.gezichtToelichting.join(" ")).not.toMatch(/lijkt niet/);
    // geen bruikbaar gezicht op de pasfoto of de selfie
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "onbruikbaar", score: null, technisch: false, probleem: "pasfoto" } }).gezichtToelichting[0]).toMatch(/Op de pasfoto op het document was geen bruikbaar gezicht/);
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "onbruikbaar", score: null, technisch: false, probleem: "selfie" } }).gezichtToelichting[0]).toMatch(/Op de selfie was geen bruikbaar gezicht/);
    // de verbeterde vergelijking met de oude score ernaast, de tweede selfie en de nieuwe selfies van de werker
    const verbeterd = idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", score: 0.43, technisch: false, verbeterd: true, scoreBasis: 0.391, scoreTweedeSelfie: 0.47, selfieOpnieuw: 2 }, gezichtLater: { pogingen: 1, opgelost: true } });
    expect(verbeterd.gezichtToelichting).toHaveLength(4);
    expect(verbeterd.gezichtToelichting[0]).toMatch(/verbeterde methode.*oude methode was de score 39%/);
    expect(verbeterd.gezichtToelichting[1]).toMatch(/tweede selfie.*47%.*telt niet mee in de score/);
    expect(verbeterd.gezichtToelichting[2]).toMatch(/2 keer op verzoek zelf een nieuwe selfie/);
    expect(verbeterd.gezichtToelichting[3]).toMatch(/draaide de eerste keer niet en is daarna vanzelf opnieuw gemeten/);
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", score: 0.6, selfieOpnieuw: 1 } }).gezichtToelichting[0]).toMatch(/één keer op verzoek/);
    // een gewone controle en een oudere controle: niets extra's
    expect(idControleWeergave("AI_LOCAL", { gezicht: { oordeel: "zelfde", score: 0.6, technisch: false } }).gezichtToelichting).toEqual([]);
    expect(idControleWeergave("AI_LOCAL", {}).gezichtToelichting).toEqual([]);
    expect(lees("app/admin/gebruikers/[id]/page.tsx")).toContain("w.gezichtToelichting.map");
  });

  it("de gebruikerspagina toont de uitleg en de knop 'Opnieuw automatisch beoordelen' alleen bij een wachtende eigen controle", () => {
    const pagina = lees("app/admin/gebruikers/[id]/page.tsx");
    expect(pagina).toContain("w.automatischVia.map");
    expect(pagina).toContain("w.aiToelichting");
    expect(pagina).toMatch(/c\.provider === "AI_LOCAL" && c\.decisionStatus === "in_review" && <IdOpnieuwBeoordelen userId=\{user\.id\} \/>/);
    expect(lees("app/admin/gebruikers/page.tsx")).toMatch(/wachtend > 0/);
    expect(lees("components/admin/IdOpnieuwBeoordelen.tsx")).toMatch(/role="alert"/);
  });
});
