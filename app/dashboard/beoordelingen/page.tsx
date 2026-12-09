import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listReviews, reviewSummary } from "@/lib/reviews/store";
import { PageHeader, EmptyState } from "@/components/app/ui";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { ACCOUNT_EXTRA_TEKSTEN } from "@/lib/i18n/account-extra";

export const dynamic = "force-dynamic";

function Stars({ n, label, className = "" }: { n: number; label: string; className?: string }) {
  const full = Math.round(n);
  return (
    <span className={`inline-flex ${className}`} aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="16" height="16" viewBox="0 0 24 24" className={i <= full ? "text-amber-400" : "text-neutralx-300"}>
          <path fill="currentColor" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.8 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      ))}
    </span>
  );
}

// Mijn beoordelingen: bovenaan het gemiddelde groot ("4,5/5") met de verdeling en het uitklapblok "Hoe werken
// beoordelingen?" (9 dec 2026), daaronder elke beoordeling met sterren, datum met jaar, het bedrijf, de klus en de tekst.
// Het bedrijf en de klus komen van de klus achter de beoordeling (shiftId → klus → vestiging → bedrijf), in één vraag voor
// alle beoordelingen; bestaat de klus niet meer, dan staat er wat er in de beoordeling zelf bewaard is. De uitleg volgt de
// werkelijkheid: lib/reviews/store.ts (gemiddelde over alle beoordelingen, één decimaal, nieuwste eerst) en
// app/api/reviews/route.ts (beoordelen kan na een klus waarvoor je was ingepland; één beoordeling per beoordelaar per klus).
export default async function MyReviewsPage() {
  const ft = await getFreelancerDict();
  const rv = ft.rev;
  const ex = ACCOUNT_EXTRA_TEKSTEN[await getLocale()];
  // de datum mét jaar, in Amsterdamse tijd en de taal van de werker
  const dateFmt = (d: Date | string) =>
    new Date(d).toLocaleDateString(ft.intl, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
  const principal = await requirePrincipal();

  const [summary, all] = await Promise.all([
    reviewSummary("freelancer", principal.userId),
    listReviews("freelancer", principal.userId),
  ]);

  // de klus achter elke beoordeling: titel en bedrijfsnaam, één gebundelde vraag
  const klusIds = [...new Set(all.flatMap((r) => (r.shiftId ? [r.shiftId] : [])))].slice(0, 400);
  const klussen = klusIds.length
    ? await prisma.shift
        .findMany({
          where: { id: { in: klusIds } },
          select: { id: true, title: true, branch: { select: { tenant: { select: { name: true } } } } },
        })
        .catch(() => [])
    : [];
  const klusMap = new Map(klussen.map((k) => [k.id, { title: k.title, bedrijf: k.branch.tenant.name }] as const));

  const maxBar = Math.max(1, ...([5, 4, 3, 2, 1] as const).map((s) => summary.distribution[s]));
  // het gemiddelde met een komma of punt naar de taal van de werker, altijd één decimaal ("4,5")
  const gemiddelde = summary.average.toLocaleString(ft.intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const hoeWerkt = (
    <details className="group mb-6 rounded-2xl border border-hair bg-white shadow-card">
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-base font-medium text-ink [&::-webkit-details-marker]:hidden">
        {ex.hoeTitel}
        <span className="text-neutralx-400 transition group-open:rotate-90" aria-hidden>
          ›
        </span>
      </summary>
      <ul className="list-disc space-y-2 border-t border-hair py-4 pl-9 pr-5 text-sm leading-relaxed text-neutralx-600">
        {ex.hoeRegels.map((regel) => (
          <li key={regel}>{regel}</li>
        ))}
      </ul>
    </details>
  );

  return (
    <>
      <div className="mb-6">
        <Link href="/dashboard/account" className="text-sm font-medium text-neutralx-500 hover:text-brand-600">
          ← {rv.back}
        </Link>
      </div>

      <PageHeader title={rv.title} subtitle={rv.subtitle} />

      {summary.count === 0 ? (
        <>
          <EmptyState icon="⭐" title={rv.emptyTitle} body={rv.emptyBody} />
          {hoeWerkt}
        </>
      ) : (
        <>
          <div className="mb-4 grid gap-6 rounded-2xl border border-hair bg-white p-6 shadow-card sm:grid-cols-[auto_1fr]">
            <div className="text-center sm:pr-6">
              <p className="num font-display text-5xl font-bold text-ink">
                {gemiddelde}
                <span className="text-2xl font-semibold text-neutralx-500">/5</span>
              </p>
              <Stars n={summary.average} label={rv.stars(summary.average)} className="mt-2 justify-center" />
              <p className="mt-1 text-xs text-neutralx-500">
                {rv.count(summary.count)}
              </p>
            </div>
            <div className="space-y-1.5 sm:border-l sm:border-hair sm:pl-6">
              {([5, 4, 3, 2, 1] as const).map((s) => (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-neutralx-500">{s}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" className="text-amber-400">
                    <path fill="currentColor" d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.8 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" />
                  </svg>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-soft">
                    <span
                      className="block h-full rounded-full bg-amber-400"
                      style={{ width: `${(summary.distribution[s] / maxBar) * 100}%` }}
                    />
                  </span>
                  <span className="num w-6 text-right text-neutralx-400">{summary.distribution[s]}</span>
                </div>
              ))}
            </div>
          </div>

          {hoeWerkt}

          <ul className="space-y-3">
            {all.map((r) => {
              // het bedrijf van de klus als die er nog is; anders de naam van de beoordelaar en de klustitel zoals bewaard
              const klus = r.shiftId ? klusMap.get(r.shiftId) : undefined;
              const naam = klus?.bedrijf.trim() || r.authorName;
              const titel = r.shiftTitle || klus?.title;
              return (
                <li key={r.id} className="rounded-2xl border border-hair bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-semibold text-white">
                        {naam.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("")}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{naam}</p>
                        <p className="text-[11px] text-neutralx-400">{dateFmt(r.at)}</p>
                      </div>
                    </div>
                    <Stars n={r.rating} label={rv.stars(r.rating)} />
                  </div>
                  {titel && (
                    <p className="mt-3 inline-block rounded-full bg-paper-soft px-2 py-0.5 text-[11px] text-neutralx-500">
                      {titel}
                    </p>
                  )}
                  {r.text && <p className="mt-3 text-sm leading-relaxed text-neutralx-700">{r.text}</p>}
                  {klus && r.shiftId && (
                    <Link href={`/dashboard/klussen/${r.shiftId}`} className="btn-ghost mt-3 inline-flex min-h-[44px] items-center text-sm">
                      {ex.bekijkKlus}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
