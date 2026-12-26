import { describe, expect, it, vi } from "vitest";

// Digital Asset Links voor de ZekerFlex-app uit Google Play (26 dec 2026). De app die mensen uit Play
// installeren draagt de ondertekensleutel van Google, niet onze uploadsleutel. Ontbreekt die vingerafdruk,
// dan weigert Android 12+ de koppeling met zekerflex.com en meldt de Play Console "deeplink kan mislukken".

vi.mock("@/lib/prisma", () => ({ prisma: { rijschoolApp: { findMany: async () => [] } } }));
vi.mock("@/lib/logger", () => ({ logger: { warn: () => {} } }));

import { GET } from "@/app/.well-known/assetlinks.json/route";

type Link = { relation: string[]; target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] } };

async function koppelingen(): Promise<Link[]> {
  const res = await GET();
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toBe("application/json");
  return (await res.json()) as Link[];
}

describe("/.well-known/assetlinks.json: de app uit Google Play", () => {
  it("com.zekerflex.app kent de ondertekensleutels van Google én onze uploadsleutel", async () => {
    const app = (await koppelingen()).find((l) => l.target.package_name === "com.zekerflex.app");
    expect(app?.relation).toEqual(["delegate_permission/common.handle_all_urls"]);
    const afdrukken = app?.target.sha256_cert_fingerprints ?? [];
    // De eerdere sleutel van Google (staat in zijn eigen fragment) en de huidige klassieke sleutel.
    expect(afdrukken).toContain("AD:0F:FD:54:E2:F5:C4:C2:8C:DF:BF:AC:BC:76:17:1F:1F:5B:01:51:61:37:12:5F:B2:26:47:3D:F3:E4:A8:BE");
    expect(afdrukken).toContain("04:41:67:8B:79:9A:61:E8:52:60:FB:67:77:B8:39:11:79:1C:73:61:F9:95:A7:4B:A1:EE:F2:4D:1D:F0:E7:DC");
    // Onze uploadsleutel (eigen builds, buiten Play om).
    expect(afdrukken).toContain("D4:87:2E:B3:FC:86:FE:F3:26:66:C6:78:F6:E5:18:2F:97:8E:92:D5:AE:F6:EB:EC:1D:7E:12:90:76:AC:BA:2D");
  });

  it("elke vingerafdruk is een SHA-256 in hoofdletters met dubbele punten, zonder dubbele", async () => {
    for (const l of await koppelingen()) {
      const afdrukken = l.target.sha256_cert_fingerprints;
      expect(new Set(afdrukken).size).toBe(afdrukken.length);
      for (const a of afdrukken) expect(a).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
    }
  });
});
