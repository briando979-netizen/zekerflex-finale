import { describe, expect, it } from "vitest";
import { metabaseStaatUit } from "@/lib/bi/staat-uit";

// Metabase bewust gestopt = geen storing (27 dec 2026): anders elk uur een "kritiek"-melding met mail en push.

const fout = (code: string) => async () => {
  throw Object.assign(new Error(code), { code });
};

describe("metabaseStaatUit", () => {
  it("is uit als de container geen naam meer heeft op het netwerk", async () => {
    expect(await metabaseStaatUit("http://metabase:3000", fout("ENOTFOUND"))).toBe(true);
    expect(await metabaseStaatUit("http://metabase:3000", fout("EAI_AGAIN"))).toBe(true);
  });

  it("is niet uit als de naam bestaat (dan is een fout van Metabase een echte fout)", async () => {
    expect(await metabaseStaatUit("http://metabase:3000", async () => ({ address: "172.20.0.9" }))).toBe(false);
  });

  it("telt een andere netwerkfout niet als uit", async () => {
    expect(await metabaseStaatUit("http://metabase:3000", fout("ECONNREFUSED"))).toBe(false);
  });

  it("doet niets zonder of met een onleesbaar adres", async () => {
    expect(await metabaseStaatUit(undefined, fout("ENOTFOUND"))).toBe(false);
    expect(await metabaseStaatUit("geen adres", fout("ENOTFOUND"))).toBe(false);
  });
});
