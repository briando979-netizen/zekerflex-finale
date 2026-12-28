import { describe, expect, it, vi } from "vitest";
import { ookNogEens, stuurOpname } from "@/lib/kyc/video/upload";
import type { OpnameEind, OpnameSegment } from "@/lib/kyc/video/opnemer";
import { VIDEO } from "@/lib/kyc/video/regels";

// ---------------------------------------------------------------------------
// De opname versturen vanuit de browser (lib/kyc/video/upload.ts, 17 dec 2026). Het indienen van de controle wacht hier
// nooit op en mislukt hier nooit door: de functie gooit nooit een fout, probeert een paar keer en meldt anders een vlag.
// ---------------------------------------------------------------------------

const SESSIE = "3f2b8c1e-5d4a-4b7e-9a1c-0e6f7d8a9b10";
const seg = (n: number, over: Partial<OpnameSegment> = {}): OpnameSegment => ({
  n,
  kant: n === 1 ? "achter" : "voor",
  bestand: new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, n])], { type: "video/webm" }),
  mime: "video/webm;codecs=vp8,opus",
  ms: 12_345,
  geluid: true,
  ...over,
});
const eind = (segmenten: OpnameSegment[], vlaggen: OpnameEind["vlaggen"] = []): OpnameEind => ({ segmenten, vlaggen });
const antwoord = (status: number) => new Response(status === 204 ? null : "{}", { status });
const zonderWacht = async () => undefined;

describe("welke fouten het zin heeft opnieuw te proberen", () => {
  it("netwerkfouten, te vaak (429) en storingen (5xx): ja; al het andere (403, 404, 422): nee", () => {
    expect(ookNogEens(null)).toBe(true);
    expect(ookNogEens(429)).toBe(true);
    expect(ookNogEens(500)).toBe(true);
    expect(ookNogEens(503)).toBe(true);
    for (const s of [400, 401, 403, 404, 413, 422]) expect(ookNogEens(s)).toBe(false);
  });
});

describe("een opname versturen", () => {
  it("elk deel gaat apart en in volgorde, met de gegevens die de server nodig heeft", async () => {
    const post = vi.fn(async (_f: FormData) => antwoord(200));
    const uit = await stuurOpname(eind([seg(1), seg(2)]), { sessie: SESSIE, post, wacht: zonderWacht });
    expect(uit).toEqual({ gelukt: true, vlaggen: [], verstuurd: 2 });
    expect(post).toHaveBeenCalledTimes(2);
    const eerste = post.mock.calls[0]![0];
    expect(eerste.get("sessie")).toBe(SESSIE);
    expect(eerste.get("n")).toBe("1");
    expect(eerste.get("kant")).toBe("achter");
    expect(eerste.get("ms")).toBe("12345");
    expect(eerste.get("geluid")).toBe("1");
    expect(eerste.get("afgekapt")).toBe("0");
    expect(eerste.get("bestand")).toBeInstanceOf(Blob);
    expect((eerste.get("bestand") as File).name).toBe("opname-1.webm");
    expect(post.mock.calls[1]![0].get("n")).toBe("2");
    expect(post.mock.calls[1]![0].get("kant")).toBe("voor");
  });

  it("mp4 van een iPhone krijgt een mp4-naam", async () => {
    const post = vi.fn(async (_f: FormData) => antwoord(200));
    await stuurOpname(eind([seg(1, { mime: "video/mp4;codecs=avc1.42E01E,mp4a.40.2" })]), { sessie: SESSIE, post, wacht: zonderWacht });
    expect((post.mock.calls[0]![0].get("bestand") as File).name).toBe("opname-1.mp4");
  });

  it("zonder geluid en afgekapt gaat mee als vlag bij het deel", async () => {
    const post = vi.fn(async (_f: FormData) => antwoord(200));
    await stuurOpname(eind([seg(1, { geluid: false })], ["geen-geluid", "afgekapt"]), { sessie: SESSIE, post, wacht: zonderWacht });
    const f = post.mock.calls[0]![0];
    expect(f.get("geluid")).toBe("0");
    expect(f.get("afgekapt")).toBe("1");
    expect(f.get("vlaggen")).toBe("geen-geluid,afgekapt");
  });

  it("een storing van de server: opnieuw proberen met pauzes, en dan lukt het", async () => {
    const wacht = vi.fn(async (_ms: number) => undefined);
    const post = vi.fn().mockResolvedValueOnce(antwoord(503)).mockResolvedValueOnce(antwoord(500)).mockResolvedValue(antwoord(200));
    const uit = await stuurOpname(eind([seg(1)]), { sessie: SESSIE, post, wacht });
    expect(uit.gelukt).toBe(true);
    expect(post).toHaveBeenCalledTimes(3);
    expect(wacht).toHaveBeenCalledTimes(2);
    // de pauzes worden langer
    expect(wacht.mock.calls[1]![0]).toBeGreaterThan(wacht.mock.calls[0]![0]);
  });

  it("geen verbinding: hooguit het vastgestelde aantal pogingen, dan de vlag 'upload mislukt' (zonder gooien)", async () => {
    const post = vi.fn(async (f: FormData) => {
      if (f.get("bestand")) throw new TypeError("Failed to fetch");
      return antwoord(200);
    });
    const uit = await stuurOpname(eind([seg(1)]), { sessie: SESSIE, post, wacht: zonderWacht });
    expect(uit.gelukt).toBe(false);
    expect(uit.verstuurd).toBe(0);
    expect(uit.vlaggen).toContain("upload-mislukt");
    const metBestand = post.mock.calls.filter((c) => c[0].get("bestand"));
    expect(metBestand).toHaveLength(VIDEO.uploadPogingen);
    // daarna één bericht zonder bestand met de vlaggen, zodat het dossier weet dat er een video had moeten zijn
    const alleenVlaggen = post.mock.calls.filter((c) => !c[0].get("bestand"));
    expect(alleenVlaggen).toHaveLength(1);
    expect(alleenVlaggen[0]![0].get("vlaggen")).toContain("upload-mislukt");
    expect(alleenVlaggen[0]![0].get("sessie")).toBe(SESSIE);
  });

  it("een antwoord als 403 of 422 wordt niet nog eens geprobeerd (het zal nooit lukken)", async () => {
    for (const status of [403, 404, 422]) {
      const post = vi.fn(async (f: FormData) => (f.get("bestand") ? antwoord(status) : antwoord(200)));
      const uit = await stuurOpname(eind([seg(1)]), { sessie: SESSIE, post, wacht: zonderWacht });
      expect(uit.gelukt).toBe(false);
      expect(post.mock.calls.filter((c) => c[0].get("bestand"))).toHaveLength(1);
    }
  });

  it("mislukt één deel, dan gaan de andere delen toch door", async () => {
    const post = vi.fn(async (f: FormData) => (f.get("n") === "1" ? antwoord(422) : antwoord(200)));
    const uit = await stuurOpname(eind([seg(1), seg(2)]), { sessie: SESSIE, post, wacht: zonderWacht });
    expect(uit).toMatchObject({ gelukt: false, verstuurd: 1 });
    expect(post.mock.calls.filter((c) => c[0].get("n") === "2")).toHaveLength(1);
  });

  it("zonder delen maar met vlaggen (toestel kan niet opnemen): alleen de vlaggen gaan", async () => {
    const post = vi.fn(async (_f: FormData) => antwoord(200));
    const uit = await stuurOpname(eind([], ["geen-video"]), { sessie: SESSIE, post, wacht: zonderWacht });
    expect(uit).toEqual({ gelukt: true, vlaggen: ["geen-video"], verstuurd: 0 });
    expect(post).toHaveBeenCalledTimes(1);
    const f = post.mock.calls[0]![0];
    expect(f.get("vlaggen")).toBe("geen-video");
    expect(f.get("bestand")).toBeNull();
  });

  it("zonder delen en zonder vlaggen wordt er niets verstuurd", async () => {
    const post = vi.fn(async (_f: FormData) => antwoord(200));
    expect(await stuurOpname(eind([]), { sessie: SESSIE, post, wacht: zonderWacht })).toEqual({ gelukt: true, vlaggen: [], verstuurd: 0 });
    expect(post).not.toHaveBeenCalled();
  });

  it("gooit nooit een fout, wat er ook misgaat (ook niet als post zelf direct gooit of de pauze faalt)", async () => {
    const kapot = vi.fn(() => {
      throw new Error("kapot");
    });
    await expect(stuurOpname(eind([seg(1), seg(2)], ["geen-geluid"]), { sessie: SESSIE, post: kapot, wacht: zonderWacht })).resolves.toMatchObject({ gelukt: false });
    const wachtKapot = async () => {
      throw new Error("geen timer");
    };
    const post = vi.fn(async () => antwoord(503));
    await expect(stuurOpname(eind([seg(1)]), { sessie: SESSIE, post, wacht: wachtKapot })).resolves.toMatchObject({ gelukt: false });
  });
});
