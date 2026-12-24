import { describe, expect, it } from "vitest";
import { leesBereik, opnameAntwoord } from "@/lib/telephony/opname-bereik";
import { readFileSync } from "node:fs";
import path from "node:path";

// De opname-speler in Beheer → Beller (24 dec 2026): Safari op de iPhone speelt alleen af met Range-ondersteuning.
describe("opname afspelen met Range", () => {
  const opname = new Uint8Array(1000).map((_, i) => i % 256);

  it("zonder Range: de hele opname met lengte, en Accept-Ranges", async () => {
    const r = opnameAntwoord(opname, null);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-length")).toBe("1000");
    expect(r.headers.get("accept-ranges")).toBe("bytes");
    expect(r.headers.get("content-type")).toBe("audio/mpeg");
    expect((await r.arrayBuffer()).byteLength).toBe(1000);
  });

  it("Safari vraagt eerst bytes=0-1: 206 met precies twee bytes en Content-Range", async () => {
    const r = opnameAntwoord(opname, "bytes=0-1");
    expect(r.status).toBe(206);
    expect(r.headers.get("content-range")).toBe("bytes 0-1/1000");
    expect(r.headers.get("content-length")).toBe("2");
    expect(Array.from(new Uint8Array(await r.arrayBuffer()))).toEqual([0, 1]);
  });

  it("open einde en staart", () => {
    expect(leesBereik("bytes=900-", 1000)).toEqual({ start: 900, end: 999 });
    expect(leesBereik("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
    expect(leesBereik("bytes=0-5000", 1000)).toEqual({ start: 0, end: 999 });
  });

  it("buiten de opname: 416 met de totale lengte", () => {
    expect(leesBereik("bytes=1000-", 1000)).toBe("ongeldig");
    expect(leesBereik("bytes=5-2", 1000)).toBe("ongeldig");
    const r = opnameAntwoord(opname, "bytes=2000-3000");
    expect(r.status).toBe(416);
    expect(r.headers.get("content-range")).toBe("bytes */1000");
  });

  it("een onbegrijpelijke kop telt als geen Range", () => {
    expect(leesBereik("items=0-1", 1000)).toBeNull();
    expect(leesBereik("", 1000)).toBeNull();
    expect(opnameAntwoord(opname, "onzin").status).toBe(200);
  });

  it("de beheerroute gebruikt de helper en streamt niet meer zonder lengte", () => {
    const route = readFileSync(path.join(process.cwd(), "app/api/admin/telephony/recording/[callId]/route.ts"), "utf8");
    expect(route).toContain("opnameAntwoord(");
    expect(route).toContain('req.headers.get("range")');
    expect(route).not.toContain("upstream.body");
  });
});
