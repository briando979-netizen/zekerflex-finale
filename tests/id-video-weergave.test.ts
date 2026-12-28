import { describe, expect, it } from "vitest";
import { bewaarUitleg, duurTekst, videoSessieVan, videoWeergaven, type ControleVoorVideo } from "@/lib/kyc/video/weergave";
import type { VideoRecord } from "@/lib/kyc/video/opslag";

// ---------------------------------------------------------------------------
// Beheer: wat er bij een persoon te zien is van de video's van de ID-controle (lib/kyc/video/weergave.ts): per controle de
// delen in volgorde, de vlaggen in gewone taal en hoe lang de video nog bewaard wordt. Vaste klok.
// ---------------------------------------------------------------------------

const NU = new Date("2026-12-20T12:00:00Z");
const dagen = (d: number) => new Date(NU.getTime() + d * 86_400_000);
const S1 = "3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b10";
const S2 = "9a1c0e6f-7d8a-4b10-8f2b-8c1e5d4a4b7e";

const record = (sessie: string, over: Partial<VideoRecord> = {}): VideoRecord => ({
  v: 1,
  userId: "usr_1",
  sessie,
  start: dagen(-3).toISOString(),
  segmenten: [
    { n: 2, kant: "voor", uploadId: "up_2", mime: "video/webm", bytes: 1_500_000, ms: 20_000, geluid: true, op: dagen(-3).toISOString() },
    { n: 1, kant: "achter", uploadId: "up_1", mime: "video/webm", bytes: 2_500_000, ms: 65_000, geluid: false, op: dagen(-3).toISOString() },
  ],
  vlaggen: ["geen-geluid"],
  ...over,
});
const controle = (id: string, status: string, sessie: string | null, over: Partial<ControleVoorVideo> = {}): ControleVoorVideo => ({
  id,
  status,
  verifiedAt: null,
  updatedAt: dagen(-3),
  createdAt: dagen(-3),
  rawPayload: sessie ? { video: { sessie } } : {},
  ...over,
});

describe("hulpjes", () => {
  it("het opnamenummer komt uit de controle, en alleen als het een geldig nummer is", () => {
    expect(videoSessieVan({ video: { sessie: S1 } })).toBe(S1);
    expect(videoSessieVan({ video: { sessie: "nep" } })).toBeNull();
    expect(videoSessieVan({ opgeschoond: true })).toBeNull();
    expect(videoSessieVan(null)).toBeNull();
    expect(videoSessieVan("tekst")).toBeNull();
  });

  it("de duur als minuten en seconden", () => {
    expect(duurTekst(0)).toBe("0:00");
    expect(duurTekst(65_000)).toBe("1:05");
    expect(duurTekst(359_600)).toBe("6:00");
    expect(duurTekst(-5)).toBe("0:00");
  });

  it("de uitleg over de bewaartermijn noemt de juiste dagen per stand", () => {
    expect(bewaarUitleg({ status: "VERIFIED", besluitOp: NU, controleOp: NU })).toMatch(/Goedgekeurd.*30 dagen/);
    expect(bewaarUitleg({ status: "REJECTED", besluitOp: NU, controleOp: NU })).toMatch(/Afgewezen.*180 dagen/);
    expect(bewaarUitleg({ status: "PENDING", besluitOp: null, controleOp: NU })).toMatch(/Nog niet beoordeeld.*60 dagen/);
    expect(bewaarUitleg(null)).toMatch(/geen controle.*7 dagen/i);
  });
});

describe("de video's bij de controles van een persoon", () => {
  it("per controle de delen in volgorde met een adres naar de beheerroute, de vlaggen in gewone taal en de dagen die nog resten", () => {
    const uit = videoWeergaven({
      userId: "usr_1",
      records: [record(S1, { verificatieId: "iv_1" })],
      controles: [controle("iv_1", "VERIFIED", S1, { verifiedAt: dagen(-2), updatedAt: dagen(-2) })],
      nu: NU,
    });
    const w = uit.perControle.iv_1![0]!;
    expect(w.delen.map((d) => d.n)).toEqual([1, 2]);
    expect(w.delen[0]).toMatchObject({ kant: "achter", duur: "1:05", geluid: false, url: `/api/admin/gebruikers/usr_1/video/${S1}/1` });
    expect(w.delen[1]).toMatchObject({ kant: "voor", duur: "0:20", geluid: true, url: `/api/admin/gebruikers/usr_1/video/${S1}/2` });
    expect(w.vlaggen).toEqual(["Geen geluid: de microfoon is geweigerd of niet beschikbaar"]);
    expect(w.megabytes).toBe(4);
    // goedgekeurd 2 dagen geleden: 30 dagen na het besluit, dus nog 28
    expect(w.dagenOver).toBe(28);
    expect(w.bewaarUitleg).toMatch(/Goedgekeurd/);
    expect(uit.zonderControle).toEqual([]);
  });

  it("afgewezen: 180 dagen; nog niet beoordeeld: 60 dagen", () => {
    const a = videoWeergaven({ userId: "usr_1", records: [record(S1)], controles: [controle("iv_1", "REJECTED", S1, { updatedAt: dagen(-10) })], nu: NU });
    expect(a.perControle.iv_1![0]!.dagenOver).toBe(170);
    const b = videoWeergaven({ userId: "usr_1", records: [record(S1)], controles: [controle("iv_1", "PENDING", S1, { createdAt: dagen(-5) })], nu: NU });
    expect(b.perControle.iv_1![0]!.dagenOver).toBe(55);
  });

  it("de koppeling gaat ook via het opnamenummer in de controle, als het opnamenummer er nog niet aan hangt", () => {
    const uit = videoWeergaven({ userId: "usr_1", records: [record(S1)], controles: [controle("iv_1", "PENDING", S1)], nu: NU });
    expect(uit.perControle.iv_1).toHaveLength(1);
    expect(uit.perControle.iv_1![0]!.controleId).toBe("iv_1");
  });

  it("een controle met een opnamenummer maar zonder aangekomen video krijgt de vlag 'niet aangekomen'", () => {
    const uit = videoWeergaven({ userId: "usr_1", records: [], controles: [controle("iv_1", "PENDING", S1)], nu: NU });
    const w = uit.perControle.iv_1![0]!;
    expect(w.delen).toEqual([]);
    expect(w.vlaggen).toEqual(["Video niet aangekomen: er is geen opname ontvangen bij deze controle"]);
    expect(w.bewaardTot).toBeNull();
    expect(w.dagenOver).toBeNull();
  });

  it("een controle van voor de opname (geen opnamenummer, geen video) toont niets", () => {
    const uit = videoWeergaven({ userId: "usr_1", records: [], controles: [controle("iv_oud", "VERIFIED", null)], nu: NU });
    expect(uit.perControle).toEqual({});
    expect(uit.allesBijElkaar).toEqual([]);
  });

  it("een opname zonder controle (nooit ingediend) staat apart, met de termijn van 7 dagen", () => {
    const uit = videoWeergaven({ userId: "usr_1", records: [record(S2, { start: dagen(-2).toISOString() })], controles: [controle("iv_1", "VERIFIED", S1)], nu: NU });
    expect(uit.zonderControle).toHaveLength(1);
    expect(uit.zonderControle[0]).toMatchObject({ sessie: S2, controleId: null, dagenOver: 5 });
    expect(uit.zonderControle[0]!.bewaarUitleg).toMatch(/7 dagen/);
  });

  it("een opname van een oudere controle die niet in de lijst staat, noemt geen verkeerde termijn", () => {
    const uit = videoWeergaven({ userId: "usr_1", records: [record(S2, { verificatieId: "iv_oud" })], controles: [], nu: NU });
    expect(uit.zonderControle[0]).toMatchObject({ bewaardTot: null, dagenOver: null });
    expect(uit.zonderControle[0]!.bewaarUitleg).toMatch(/oudere controle/);
  });

  it("alles bij elkaar: nieuwste eerst; alleen vlaggen (geen video) heeft geen bewaartermijn", () => {
    const uit = videoWeergaven({
      userId: "usr_1",
      records: [record(S1, { start: dagen(-5).toISOString() }), record(S2, { start: dagen(-1).toISOString(), segmenten: [], vlaggen: ["geen-video"] })],
      controles: [controle("iv_1", "PENDING", S1)],
      nu: NU,
    });
    expect(uit.allesBijElkaar.map((w) => w.sessie)).toEqual([S2, S1]);
    const alleenVlag = uit.allesBijElkaar[0]!;
    expect(alleenVlag.delen).toEqual([]);
    expect(alleenVlag.bewaardTot).toBeNull();
    expect(alleenVlag.vlaggen[0]).toMatch(/Geen video/);
  });

  it("onbekende vlaggen uit het geheugen worden niet getoond", () => {
    const uit = videoWeergaven({ userId: "usr_1", records: [record(S1, { vlaggen: ["afgekapt", "iets-anders" as never] })], controles: [controle("iv_1", "PENDING", S1)], nu: NU });
    expect(uit.perControle.iv_1![0]!.vlaggen).toHaveLength(1);
    expect(uit.perControle.iv_1![0]!.vlaggen[0]).toMatch(/afgekapt/);
  });
});
