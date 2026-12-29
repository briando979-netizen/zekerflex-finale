import { prisma } from "@/lib/prisma";
import { zetKlantenservice, leesKlantenserviceVers } from "@/lib/klantenservice/store";
import { klantenserviceUitnodiger } from "@/lib/klantenservice/uitnodiging-server";
import { leesSalesPartnersVers, zetSalesPartner } from "@/lib/sales-partners/store";
import { leesVerkoperUitnodigingen, nodigVerkoperUit, trekVerkoperUitnodigingIn } from "@/lib/sales-partners/verkoper-uitnodiging-server";
import type { Uitnodiger } from "@/lib/medewerkers/uitnodiging-server";
import { DASHBOARD_IDS, type DashboardId, type MedewerkersOverzicht, type OpenUitnodiging } from "@/lib/medewerkers/rechten";

// ---------------------------------------------------------------------------
// Server: welke bestaande functies bij welk dashboard horen, en één overzicht van alle medewerkers. Niets nieuws in de
// database: de rechten staan waar ze al stonden (lib/klantenservice, lib/sales-partners), steeds zonder cache gelezen.
// ---------------------------------------------------------------------------

interface Koppeling {
  lees: () => Promise<Record<string, string>>;
  zet: (userId: string, aan: boolean, door: { userId: string }) => Promise<unknown>;
  leesWachtlijst: Uitnodiger["leesWachtlijst"];
  nodigUit: Uitnodiger["nodigUit"];
  trekIn: Uitnodiger["trekIn"];
}

export const KOPPELING: Record<DashboardId, Koppeling> = {
  klantenservice: {
    lees: leesKlantenserviceVers,
    zet: (userId, aan, door) => zetKlantenservice(userId, aan, door),
    leesWachtlijst: () => klantenserviceUitnodiger.leesWachtlijst(),
    nodigUit: (invoer, door) => klantenserviceUitnodiger.nodigUit(invoer, door),
    trekIn: (email, door) => klantenserviceUitnodiger.trekIn(email, door),
  },
  verkoper: {
    lees: leesSalesPartnersVers,
    zet: (userId, aan, door) => zetSalesPartner(userId, aan, door),
    leesWachtlijst: () => leesVerkoperUitnodigingen(),
    nodigUit: (invoer, door) => nodigVerkoperUit(invoer, door),
    trekIn: (email, door) => trekVerkoperUitnodigingIn(email, door),
  },
};

/** Iedereen met minstens één recht, plus de uitnodigingen die nog op een account wachten. */
export async function medewerkersOverzicht(): Promise<MedewerkersOverzicht> {
  const per = await Promise.all(
    DASHBOARD_IDS.map(async (id) => {
      const [set, wachtlijst] = await Promise.all([KOPPELING[id].lees(), KOPPELING[id].leesWachtlijst()]);
      return { id, set, wachtlijst };
    }),
  );
  const ids = [...new Set(per.flatMap((p) => Object.keys(p.set)))];
  const users = ids.length
    ? await prisma.user.findMany({
        where: { id: { in: ids } },
        select: { id: true, fullName: true, email: true, lastLoginAt: true, memberships: { where: { role: "PLATFORM_ADMIN" }, select: { id: true } } },
      })
    : [];
  const medewerkers = users
    .map((u) => ({
      userId: u.id,
      naam: u.fullName,
      email: u.email,
      laatsteInlog: u.lastLoginAt?.toISOString() ?? null,
      beheerder: u.memberships.length > 0,
      rechten: Object.fromEntries(per.filter((p) => Object.hasOwn(p.set, u.id)).map((p) => [p.id, p.set[u.id] ?? ""])),
    }))
    .sort((a, b) => a.naam.localeCompare(b.naam));

  // wie het recht al heeft, hoort niet nog eens bij de openstaande uitnodigingen
  const uitnodigingen: OpenUitnodiging[] = per
    .flatMap((p) =>
      Object.entries(p.wachtlijst)
        .filter(([email]) => !medewerkers.some((m) => m.email.toLowerCase() === email && Object.hasOwn(m.rechten, p.id)))
        .map(([email, u]) => ({ email, naam: u.naam, dashboard: p.id, op: u.op, gemaildOp: u.gemaildOp })),
    )
    .sort((a, b) => Date.parse(b.gemaildOp) - Date.parse(a.gemaildOp));

  return { medewerkers, uitnodigingen };
}
