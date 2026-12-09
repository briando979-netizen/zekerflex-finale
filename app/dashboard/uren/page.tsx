import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { getMyWork, type MyWorkItem } from "@/lib/dashboard/my-work";
import { EmptyState } from "@/components/app/ui";
import { KlusChip, ShiftCard } from "@/components/app/ShiftCard";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { RONDE4_TEKSTEN } from "@/lib/i18n/ronde4";
import type { FreelancerDict } from "@/lib/i18n/freelancer";

export const dynamic = "force-dynamic";

// "Uren invullen" (21 nov 2026, de opzet van YoungOnes): de kop staat in de balk bovenaan (FreelancerShell); leeg is
// één zin ("Zodra je een klus hebt uitgevoerd kun je hier jouw gewerkte uren invullen"). De afgelopen klussen staan
// als volledige kluskaart met de status van het urenbriefje als chip (concept / ingediend / betwist). Zodra je indient
// blijft de kaart hier staan; pas na goedkeuring verhuist de klus naar Mijn klussen → Gearchiveerd
// (lib/dashboard/my-work.ts).
// Zoeken (9 dec 2026, ronde 4): op titel, bedrijf of plaats, als gewoon formulier (?zoek=…), dus zonder extra code in de browser.
export default async function UrenInvullenPage(props: { searchParams: Promise<{ zoek?: string | string[] }> }) {
  const principal = await requirePrincipal();
  const ft = await getFreelancerDict();
  const H = ft.hoursPage;
  const [{ hours }, sp, locale] = await Promise.all([getMyWork(principal.userId), props.searchParams, getLocale()]);
  const zt = RONDE4_TEKSTEN[locale].zoeken;
  const zoek = (Array.isArray(sp.zoek) ? (sp.zoek[0] ?? "") : (sp.zoek ?? "")).trim().slice(0, 80);
  const term = zoek.toLowerCase();
  const gevonden = term ? hours.filter((i) => `${i.shift.title} ${i.shift.company} ${i.shift.city}`.toLowerCase().includes(term)) : hours;

  if (hours.length === 0) {
    return <EmptyState icon="⏱️" title={H.emptyTitle} body={H.emptyBody} cta={{ href: "/dashboard/klussen", label: ft.work.emptyCta }} />;
  }

  return (
    <div>
      <form method="get" role="search" className="mb-4">
        <input
          type="search"
          name="zoek"
          defaultValue={zoek}
          placeholder={zt.label}
          aria-label={zt.label}
          className="w-full rounded-full border border-hairstrong bg-white px-4 py-2 text-sm outline-none focus:border-brand-500"
        />
      </form>
      {gevonden.length === 0 ? (
        <p role="status" className="px-6 py-10 text-center text-sm text-neutralx-500">
          {zt.geenResultaat}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {gevonden.map((item) => (
            <ShiftCard
              key={item.workKey}
              shift={item.shift}
              t={ft}
              href={item.timesheetId ? `/dashboard/uren/${item.timesheetId}` : "/dashboard/uren"}
              footerOverride={<HoursFooter item={item} ft={ft} />}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// de status als chip links, de volgende stap rechts (concept en betwist: naar het urenbriefje)
function HoursFooter({ item, ft }: { item: MyWorkItem; ft: FreelancerDict }) {
  const w = ft.work;
  const H = ft.hoursPage;
  const href = item.timesheetId ? `/dashboard/uren/${item.timesheetId}` : "/dashboard/uren";

  if (item.timesheetStatus === "SUBMITTED") {
    return (
      <div className="flex items-center justify-between gap-3">
        <KlusChip tone="blue">{H.statusSubmitted}</KlusChip>
        <span className="text-xs font-semibold text-plan-ink">{w.submitted}</span>
      </div>
    );
  }
  if (item.timesheetStatus === "DISPUTED") {
    return (
      <div className="flex items-center justify-between gap-3">
        <KlusChip tone="red">{H.statusDisputed}</KlusChip>
        <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-warn">
          {w.disputed} <span aria-hidden>→</span>
        </Link>
      </div>
    );
  }
  // DRAFT → vul je uren in
  return (
    <div className="flex items-center justify-between gap-3">
      <KlusChip tone="amber">{H.statusDraft}</KlusChip>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold text-warn">
        {w.fillHours} <span aria-hidden>→</span>
      </Link>
    </div>
  );
}
