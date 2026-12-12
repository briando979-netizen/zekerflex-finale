import { describe, expect, it } from "vitest";
import { bijlagenVoorLog, grootteTekst, leesBijlagenUitLog } from "@/lib/mail/bijlagen-log";

// Het logboek van verzonden mail toont welke bijlagen meegingen: naam, soort en grootte, nooit de inhoud.

describe("bijlagen in het logboek van verzonden mail", () => {
  it("bewaart naam, soort en grootte, niet de inhoud", () => {
    const uit = bijlagenVoorLog([
      { filename: "factuur-2026-001.pdf", contentType: "application/pdf", content: Buffer.from("x".repeat(66291)) },
      { filename: "factuur.xml", content: "<a>é</a>" },
    ]);
    expect(uit).toEqual([
      { naam: "factuur-2026-001.pdf", soort: "application/pdf", bytes: 66291 },
      { naam: "factuur.xml", soort: "application/octet-stream", bytes: 9 },
    ]);
    expect(JSON.stringify(uit)).not.toContain("xxxx");
  });

  it("geen bijlagen is een lege lijst, en een rare naam wordt schoon", () => {
    expect(bijlagenVoorLog(undefined)).toEqual([]);
    expect(bijlagenVoorLog([{ filename: 'a"b\r\nc.pdf', content: "" }])[0]).toEqual({ naam: "abc.pdf", soort: "application/octet-stream", bytes: 0 });
    expect(bijlagenVoorLog([{ filename: "", content: "x" }])[0]?.naam).toBe("bijlage");
  });

  it("schrijft een grootte zoals een mens hem leest", () => {
    expect(grootteTekst(512)).toBe("512 bytes");
    expect(grootteTekst(66291)).toBe("66 kB");
    expect(grootteTekst(1_240_000)).toBe("1,2 MB");
    expect(grootteTekst(-4)).toBe("0 bytes");
  });

  it("leest uit een bewaard bericht alleen regels die kloppen", () => {
    expect(leesBijlagenUitLog(undefined)).toEqual([]);
    expect(leesBijlagenUitLog("x")).toEqual([]);
    expect(leesBijlagenUitLog([{ naam: "a.pdf", soort: "application/pdf", bytes: 10 }, { naam: 4 }, null, { naam: "b.txt", bytes: 3 }])).toEqual([
      { naam: "a.pdf", soort: "application/pdf", bytes: 10 },
      { naam: "b.txt", soort: "application/octet-stream", bytes: 3 },
    ]);
  });
});
