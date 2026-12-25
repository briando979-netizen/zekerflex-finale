import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { listCounterOffers } from "@/lib/offers/store";
import { EmptyState, Panel, money } from "@/components/app/ui";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { amsterdamClock } from "@/lib/time/amsterdam";
import { naamVoorMatch } from "@/lib/werkgever/naam";
import { getDict } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/dictionaries";
import { geldigeTijden } from "@/lib/offers/tijden";

// datum in de taal van de lezer, Amsterdamse tijd (de server rekent in UTC)
const dag = (iso: Date | string, taal: string) =>
  new Date(iso).toLocaleDateString(taal, { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" });

export const dynamic = "force-dynamic";

// Werkgever → Reacties: alle openstaande reacties van flexwerkers op uw klussen
// op één plek, per klus gegroepeerd. Beslissen (aannemen, tegenbod) gebeurt op
// de klus zelf, met dezelfde knoppen als altijd.
export default async function WerkgeverReactiesPage() {
  const principal = await requirePrincipal();
  const scope = await resolveEmployerScope(principal);
  const d = await getDict();
  const k = d.klusPagina;
  const t = d.reactiesPagina;
  const taal = d.opmaak.datum;
  const branchFilter = scope.branchIds ? { id: { in: scope.branchIds } } : { tenantId: { in: scope.tenantIds } };

  // eerst de openstaande reacties, dan alleen die klussen van dit bedrijf (zo valt geen nieuwe klus weg)
  const openstaand = (await listCounterOffers(1000)).filter((o) => o.status === "pending");
  const shifts = await prisma.shift.findMany({
    where: { id: { in: [...new Set(openstaand.map((o) => o.shiftId))] }, branch: branchFilter },
    select: { id: true, title: true, startsAt: true, branch: { select: { name: true } } },
    orderBy: { startsAt: "asc" },
  });
  const shiftIds = new Set(shifts.map((s) => s.id));
  const offers = openstaand.filter((o) => shiftIds.has(o.shiftId));

  // per klus: de reacties, de oudste eerst
  const perKlus = new Map<string, typeof offers>();
  for (const o of offers) {
    const lijst = perKlus.get(o.shiftId) ?? [];
    lijst.push(o);
    perKlus.set(o.shiftId, lijst);
  }
  const groepen = shifts
    .filter((s) => perKlus.has(s.id))
    .map((s) => ({ shift: s, reacties: (perKlus.get(s.id) ?? []).sort((a, b) => (a.at < b.at ? -1 : 1)) }))
    .sort((a, b) => b.reacties.length - a.reacties.length);

  return (
    <>
      <PaginaKop
        title={t.titel}
        subtitle={t.uitleg}
        action={
          <Link href="/werkgever/diensten" className="btn-ghost">
            {t.terug}
          </Link>
        }
      />

      {groepen.length === 0 ? (
        <EmptyState title={t.leegTitel} body={t.leegTekst} />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-neutralx-600">
            <strong className="text-ink">{offers.length}</strong> {offers.length === 1 ? t.reactie : t.reacties} {t.op} {groepen.length} {groepen.length === 1 ? t.klus : t.klussen}.
          </p>
          {groepen.map(({ shift, reacties }) => (
            <Panel
              key={shift.id}
              title={`${shift.title}`}
              subtitle={`${shift.branch.name} · ${dag(shift.startsAt, taal)} ${amsterdamClock(shift.startsAt)}`}
              action={
                <Link href={`/werkgever/diensten/${shift.id}`} className="btn-primary text-sm">
                  {t.beslissen}
                </Link>
              }
            >
              <ul className="divide-y divide-hair">
                {reacties.map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{naamVoorMatch(o.freelancerName)}</p>
                      <p className="text-xs text-neutralx-500">
                        {fmt(t.gereageerd, { datum: dag(o.at, taal), tijd: amsterdamClock(o.at) })}
                        {o.note ? ` · “${o.note}”` : ""}
                      </p>
                      {/* andere werktijden voorgesteld (lib/offers/tijden.ts) */}
                      {(() => {
                        const tijden = geldigeTijden(o.voorgesteld);
                        return tijden ? <p className="text-xs font-semibold text-ink">{fmt(k.voorgesteldLabel, { tijden: `${tijden.van} - ${tijden.tot}` })}</p> : null;
                      })()}
                    </div>
                    <div className="text-right text-sm">
                      <p className="text-neutralx-500">{fmt(t.vraagprijs, { bedrag: money(o.listedRateCents) })}</p>
                      <p className="font-semibold text-ink">{fmt(t.voorstel, { bedrag: money(o.proposedRateCents) })}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
