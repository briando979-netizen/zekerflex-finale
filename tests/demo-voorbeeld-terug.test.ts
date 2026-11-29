import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

// 29 nov 2026 (eigenaar): "die demo accounts als demo weergeven, dat werknemers of bedrijven kunnen zien hoe de omgeving eruit
// ziet". /voorbeeld is terug (op 21 nov gewist); de open demo-klussen schuiven elke nacht mee, zonder demo gaat /voorbeeld naar /app.

const bijgewerkt: { id: string; startsAt: Date; endsAt: Date; status: string }[] = [];
vi.mock("@/lib/prisma", () => ({
  prisma: {
    shift: {
      updateMany: async ({ where, data }: { where: { id: string }; data: { startsAt: Date; endsAt: Date; status: string } }) => {
        bijgewerkt.push({ id: where.id, ...data });
        return { count: 1 };
      },
    },
  },
}));
vi.mock("@/lib/auth/register", () => ({ registerAccount: async () => ({}) }));
vi.mock("@/lib/billing/comp", () => ({ setComp: async () => [] }));
vi.mock("@/lib/auth/sessie-intrekken", () => ({ trekSessiesIn: async () => undefined }));
vi.mock("@/lib/admin/eigen-test", () => ({ zetEigenTest: async () => ({}) }));
vi.mock("@/lib/messaging/store", () => ({}));
vi.mock("@/lib/storage/kv", () => ({ kvGet: async () => null, kvSet: async () => undefined, kvDelete: async () => undefined }));

const { verversDemoDatums } = await import("@/lib/demo/seed-account");
const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

describe("de demo schuift elke nacht mee", () => {
  afterEach(() => {
    bijgewerkt.length = 0;
    vi.useRealTimers();
  });

  it("alle open demo-klussen liggen daarna in de komende dagen en staan open", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-10T03:20:00Z"));
    expect(await verversDemoDatums()).toBe(6);
    expect(bijgewerkt).toHaveLength(6);
    const nu = Date.now();
    for (const s of bijgewerkt) {
      expect(s.id.startsWith("demo_shift_demo_")).toBe(true);
      expect(s.status).toBe("OPEN");
      expect(s.startsAt.getTime()).toBeGreaterThan(nu);
      expect(s.startsAt.getTime() - nu).toBeLessThan(5 * 86_400_000);
      expect(s.endsAt.getTime()).toBeGreaterThan(s.startsAt.getTime());
    }
  });

  it("de nachtelijke klussentaak roept het aan, en een fout daarin laat de taak niet mislukken", () => {
    const r = lees("app/api/internal/klussen/verlopen/route.ts");
    expect(r).toContain("await verversDemoDatums().catch(() => -1)");
  });
});

describe("/voorbeeld is weer te vinden", () => {
  it("geen omleiding meer naar /app in next.config; zonder demo stuurt de pagina zelf door", () => {
    expect(lees("next.config.mjs")).not.toContain('["/voorbeeld", "/app"]');
    const p = lees("app/voorbeeld/page.tsx");
    expect(p).toContain('if (!status.werkgever || !status.werker) redirect("/app");');
    expect(p).not.toContain("worden nog klaargezet");
  });

  it("de voorpagina (werkers) en /bedrijven linken naar de demo", () => {
    expect(lees("app/(marketing)/page.tsx")).toContain('<Link href="/voorbeeld" className="btn-mint text-base">{tx("Bekijk de app")}</Link>');
    expect(lees("app/(marketing)/bedrijven/page.tsx")).toContain('<Link href="/voorbeeld" className="btn-ghost-invert text-base">');
  });
});
