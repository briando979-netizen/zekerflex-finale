import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requirePrincipal, hasRole } from "@/lib/auth";
import { getEmployerShift } from "@/lib/dashboard/employer-shift";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { SHIFT_TEMPLATES, MIN_SHIFT_RATE_CENTS } from "@/lib/shifts/create";
import { getOrgProfileExtra, klusBeeldVan, type OrgProfileExtra } from "@/lib/profile/store";
import { listPools, type PoolWithMembers } from "@/lib/pools/store";
import { klusAutoAcceptInstelling } from "@/lib/shifts/auto-accept";
import { leesKostenplaatsen } from "@/lib/werkgever/kostenplaatsen-kern";
import { amsterdamLocalInput } from "@/lib/time/amsterdam";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { NewShiftForm } from "@/components/app/NewShiftForm";
import { isBelgischeKlus } from "@/lib/belgie/klus-kern";
import { leesBelgieKlusVoor } from "@/lib/belgie/klus";
import { belgischMinimumCents } from "@/lib/belgie/lonen";

export const dynamic = "force-dynamic";

// Klus bewerken: hetzelfde formulier en voorbeeld als Nieuwe dienst, met de
// gegevens van de klus ingevuld. Opslaan gaat via updateShiftAction (overlap met
// ingeplande krachten, bericht + push aan hen). Alleen zolang de klus nog open is.
const BEWERKBAAR = ["DRAFT", "OPEN", "MATCHING", "PARTIALLY_FILLED"];

export default async function KlusBewerkenPage(props: { params: Promise<{ shiftId: string }> }) {
  const { shiftId } = await props.params;
  const principal = await requirePrincipal();
  const s = await getEmployerShift(principal, shiftId);
  if (!s) notFound();
  if (!BEWERKBAAR.includes(s.status)) redirect(`/werkgever/diensten/${s.id}`);

  const tenantId = (await resolveEmployerScope(principal)).tenantIds[0];
  // de groepen (automatisch accepteren voor één groep) en de instelling van deze klus (lib/shifts/auto-accept.ts)
  const [extra, pools, autoAccept] = await Promise.all([
    tenantId ? getOrgProfileExtra(tenantId).catch((): OrgProfileExtra => ({})) : Promise.resolve<OrgProfileExtra>({}),
    tenantId ? listPools(tenantId).catch((): PoolWithMembers[] => []) : Promise.resolve<PoolWithMembers[]>([]),
    klusAutoAcceptInstelling(s.id).catch(() => ({ aan: false, poolId: null })),
  ]);
  const beeld = tenantId ? klusBeeldVan(tenantId, extra) : { logoUrl: null, useLogo: false };
  // kostenplaatsen/PO-nummers van het bedrijf (Instellingen → Kostenplaatsen); een nieuwe toevoegen mag alleen een beheerder
  const kostenplaatsen = leesKostenplaatsen(extra.costCentres);
  // open reacties: het formulier zegt wat er met hun reactie gebeurt als je de klus aanpast
  const openReacties = s.offers.filter((o) => o.status === "pending").length;
  // een klus in België (lib/belgie/klus-kern.ts): het Belgische minimum van zijn soort contract, niet het Nederlandse
  const belgie = isBelgischeKlus(s.postalCode) ? await leesBelgieKlusVoor(s.id) : null;
  const minRateCents = belgie ? belgischMinimumCents(belgie.soort, belgie.horeca) : MIN_SHIFT_RATE_CENTS;

  return (
    <div className="mx-auto max-w-5xl">
      <PaginaKop
        title="Klus bewerken"
        eyebrow="Klussen"
        subtitle="Pas je klus aan in hetzelfde formulier als waarmee je hem plaatste. Rechts zie je meteen hoe de kracht hem ziet."
        action={
          <Link href={`/werkgever/diensten/${s.id}`} className="btn-ghost">
            Terug naar de klus
          </Link>
        }
      />
      <div className="surface p-6">
        <NewShiftForm
          branches={[]}
          templates={SHIFT_TEMPLATES}
          minRateCents={minRateCents}
          beeld={{ ...beeld, canChange: hasRole(principal, "HQ_ADMIN", "PLATFORM_ADMIN") }}
          pools={pools.map((p) => ({ id: p.id, name: p.name, memberCount: p.members.length }))}
          kostenplaatsen={kostenplaatsen}
          edit={{
            shiftId: s.id,
            locatie: `${s.branch} — ${s.city}`,
            assignedCount: s.assigned.length,
            reactieCount: openReacties,
            kanKostenplaatsToevoegen: hasRole(principal, "HQ_ADMIN", "PLATFORM_ADMIN"),
            initial: {
              title: s.title,
              description: s.description ?? "",
              dresscode: s.dresscode ?? "",
              extraInfo: s.extraInfo ?? "",
              startsAt: amsterdamLocalInput(s.startsAt),
              endsAt: amsterdamLocalInput(s.endsAt),
              breakMinutes: s.breakMinutes,
              hourlyRateCents: s.hourlyRateCents,
              positions: s.positions,
              kostenplaats: s.kostenplaats ?? "",
              autoAccept,
            },
          }}
        />
      </div>
    </div>
  );
}
