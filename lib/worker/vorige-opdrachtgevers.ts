import { prisma } from "@/lib/prisma";
import { zelfGewerkt } from "@/lib/employer/prestaties-kern";

// ---------------------------------------------------------------------------
// "Vorige opdrachtgevers" van een werker (9 dec 2026, Account → Jouw profiel): de bedrijven waar hij via ZekerFlex heeft
// gewerkt, elk één keer, de meest recente eerst. Dezelfde regel als "gewerkt bij" op de profielkaart voor bedrijven
// (lib/employer/kaart-kern.ts, candidate-card.ts): een afgelopen klus die niet geannuleerd is en waarvoor de werker zelf is
// ingecheckt of uren heeft ingediend (zelfGewerkt, lib/employer/prestaties-kern.ts). Inplanning → klus → vestiging → bedrijf.
// ---------------------------------------------------------------------------

export interface VorigeOpdrachtgever {
  tenantId: string;
  naam: string;
  /** hoeveel klussen de werker hier zelf werkte */
  aantal: number;
  /** het einde van de laatste klus die hij hier werkte */
  laatst: Date;
}

/** De rij die het groeperen nodig heeft: een inplanning met zijn urenstaat en het bedrijf van de klus. */
export interface VorigeKlusRij {
  cancelledAt: Date | null;
  timesheet: { status: string; actualStart: Date | null; billableMinutes: number } | null;
  shift: { endsAt: Date; branch: { tenantId: string; tenant: { name: string } } };
}

/** Puur: per bedrijf het aantal klussen en de laatste, nieuwste eerst. Alleen afgelopen klussen die de werker zelf werkte. */
export function groepeerVorigeOpdrachtgevers(rijen: readonly VorigeKlusRij[], now: Date): VorigeOpdrachtgever[] {
  const nu = now.getTime();
  const perBedrijf = new Map<string, VorigeOpdrachtgever>();
  for (const r of rijen) {
    if (r.shift.endsAt.getTime() >= nu || !zelfGewerkt(r)) continue;
    const naam = r.shift.branch.tenant.name.trim();
    if (!naam) continue;
    const tenantId = r.shift.branch.tenantId;
    const al = perBedrijf.get(tenantId);
    if (al) {
      al.aantal += 1;
      if (r.shift.endsAt.getTime() > al.laatst.getTime()) al.laatst = r.shift.endsAt;
    } else {
      perBedrijf.set(tenantId, { tenantId, naam, aantal: 1, laatst: r.shift.endsAt });
    }
  }
  return [...perBedrijf.values()].sort((a, b) => b.laatst.getTime() - a.laatst.getTime() || a.naam.localeCompare(b.naam, "nl"));
}

/** De bedrijven waar deze werker via ZekerFlex heeft gewerkt (Account en de pagina Vorige opdrachtgevers). */
export async function vorigeOpdrachtgevers(userId: string, now = new Date()): Promise<VorigeOpdrachtgever[]> {
  const rijen = await prisma.shiftAssignment.findMany({
    where: { freelancer: { userId }, cancelledAt: null, shift: { endsAt: { lt: now } } },
    select: {
      cancelledAt: true,
      timesheet: { select: { status: true, actualStart: true, billableMinutes: true } },
      shift: { select: { endsAt: true, branch: { select: { tenantId: true, tenant: { select: { name: true } } } } } },
    },
    orderBy: { shift: { endsAt: "desc" } },
    take: 1000,
  });
  return groepeerVorigeOpdrachtgevers(rijen, now);
}
