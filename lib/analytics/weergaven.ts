import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { safe, type Period } from "@/lib/admin/period";
import { isTestAccount } from "@/lib/admin/onboarding-model";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestAccount } from "@/lib/admin/eigen-test-kern";
import { isTestklus } from "@/lib/shifts/testklus";
import { bekekenAantallen } from "@/lib/shifts/bekeken";
import { leesMeta, perBedrijf, perHerkomst, perKnop, perLink, perPagina, teltMee, totaal, type WeergaveRij } from "@/lib/analytics/weergaven-kern";

// ---------------------------------------------------------------------------
// De cijfers achter Admin → Weergaven & kliks (serverkant, leest prisma). Bron: AnalyticsEvent van de eigen beacon
// (components/analytics/AnalyticsBeacon.tsx), alleen paginaweergaven en kliks. Het rekenwerk staat in
// lib/analytics/weergaven-kern.ts. Alles blijft op onze eigen server, zonder cookies en zonder partijen van buiten.
// ---------------------------------------------------------------------------

const MAX_RIJEN = 150_000;
const WERKER_ROL = "FREELANCER";

/** Onze eigen accounts (beheer, sales, @zekerflex, testadressen, "eigen test"): hun gebruik telt niet mee. */
export function eigenAccountIds(
  users: readonly { id: string; email: string; memberships: readonly { role: string; tenantId: string }[] }[],
  eigenTest: Awaited<ReturnType<typeof leesEigenTest>>,
): Set<string> {
  const eigen = new Set<string>();
  for (const u of users) {
    const rollen = u.memberships.map((m) => m.role as string);
    const tenantIds = u.memberships.map((m) => m.tenantId);
    if (isTestAccount({ email: u.email, rollen, disabledAt: null, tenantNamen: [], eigenTest: isEigenTestAccount(eigenTest, { userId: u.id, tenantIds }) })) eigen.add(u.id);
  }
  return eigen;
}

export async function weergavenData(period: Period) {
  const [ruw, users, tenants, eigenTest] = await Promise.all([
    safe(
      () =>
        prisma.analyticsEvent.findMany({
          where: { type: { in: ["PAGEVIEW", "CLICK"] }, createdAt: { gte: period.from } },
          select: { type: true, path: true, sessionId: true, userId: true, label: true, meta: true, referrerHost: true, createdAt: true },
          orderBy: { createdAt: "desc" },
          take: MAX_RIJEN,
        }),
      [] as { type: string; path: string; sessionId: string; userId: string | null; label: string | null; meta: unknown; referrerHost: string | null; createdAt: Date }[],
    ),
    safe(
      () =>
        prisma.user.findMany({
          select: { id: true, email: true, memberships: { select: { role: true, tenantId: true } } },
          take: 20_000,
        }),
      [] as { id: string; email: string; memberships: { role: string; tenantId: string }[] }[],
    ),
    safe(
      () =>
        prisma.tenant.findMany({
          where: { type: { not: "PLATFORM" } },
          select: { id: true, name: true, createdAt: true, branches: { select: { shifts: { select: { id: true } } } } },
          take: 5000,
        }),
      [] as { id: string; name: string; createdAt: Date; branches: { shifts: { id: string }[] }[] }[],
    ),
    leesEigenTest(),
  ]);

  const eigen = eigenAccountIds(users, eigenTest);
  // bij welk bedrijf een account hoort (alleen rollen aan de kant van het bedrijf, niet de werker)
  const leden = new Map<string, string[]>();
  const bedrijfIds = new Set(tenants.map((t) => t.id));
  for (const u of users) {
    const bij = [...new Set(u.memberships.filter((m) => (m.role as string) !== WERKER_ROL && bedrijfIds.has(m.tenantId)).map((m) => m.tenantId))];
    if (bij.length > 0) leden.set(u.id, bij);
  }

  const alle: WeergaveRij[] = ruw.map((r) => ({ type: r.type as string, path: r.path, sessionId: r.sessionId, userId: r.userId, label: r.label, referrerHost: r.referrerHost, at: r.createdAt, ...leesMeta(r.meta) }));
  const rijen = alle.filter((r) => teltMee(r, eigen));

  // per bedrijf telt het eigen gebruik van dat bedrijf wél mee, ook als het een testbedrijf is: dat staat erbij als label
  const zonderScripts = alle.filter((r) => !r.bot && r.sessionId !== "server");
  const activiteit = perBedrijf(zonderScripts, leden);
  const klusIds = tenants.flatMap((t) => t.branches.flatMap((b) => b.shifts.map((s) => s.id)));
  const bekeken = await safe(() => bekekenAantallen(klusIds), new Map<string, number>());
  const ledenPerBedrijf = new Map<string, number>();
  for (const bij of leden.values()) for (const t of bij) ledenPerBedrijf.set(t, (ledenPerBedrijf.get(t) ?? 0) + 1);

  const bedrijven = tenants.map((t) => {
    const klussen = t.branches.flatMap((b) => b.shifts.map((s) => s.id));
    const a = activiteit.get(t.id);
    return {
      id: t.id,
      naam: t.name,
      sinds: t.createdAt,
      test: isTestklus({ title: "", bedrijf: t.name, eigenTest: isEigenTestAccount(eigenTest, { tenantIds: [t.id] }) }),
      accounts: ledenPerBedrijf.get(t.id) ?? 0,
      accountsActief: a?.accounts ?? 0,
      weergaven: a?.weergaven ?? 0,
      kliks: a?.kliks ?? 0,
      bezoeken: a?.bezoeken ?? 0,
      laatst: a?.laatst ?? null,
      klussen: klussen.length,
      /** hoe vaak werkers de klussen van dit bedrijf openden (elke werker één keer per klus, sinds 29 nov 2026, alle tijd) */
      klussenBekeken: klussen.reduce((s, id) => s + (bekeken.get(id) ?? 0), 0),
    };
  });

  let eigenSite = "";
  try {
    eigenSite = new URL(env.APP_BASE_URL).hostname;
  } catch {
    /* geen eigen site bekend: dan telt elke verwijzer */
  }

  return {
    afgekapt: ruw.length >= MAX_RIJEN,
    overgeslagen: alle.length - rijen.length,
    scripts: alle.filter((r) => r.bot).length,
    totaal: totaal(rijen),
    paginas: perPagina(rijen),
    links: perLink(rijen),
    knoppen: perKnop(rijen),
    herkomst: perHerkomst(rijen, [eigenSite, "zekerflex.com", "zekerflex.nl"].filter(Boolean)),
    bedrijven,
  };
}

export type WeergavenData = Awaited<ReturnType<typeof weergavenData>>;
