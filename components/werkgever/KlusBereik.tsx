"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";

/**
 * "Deze klus bereikt ±N werkers" vóór het plaatsen (naar YoungOnes' "Deze klus bereikt 7.444 freelancers", 29 nov 2026,
 * eigenaar). Het getal komt van /api/werkgever/bereik: echte werkers binnen 40 km van de gekozen vestiging, en hoeveel
 * daarvan een gecontroleerd ID hebben. Bij 0, zonder vestiging of als het ophalen mislukt staat er niets.
 */
export function KlusBereik({ branchId, className = "" }: { branchId: string; className?: string }) {
  const n = useT().newShiftForm;
  const [bereik, setBereik] = useState<{ totaal: number; metId: number } | null>(null);

  useEffect(() => {
    setBereik(null);
    if (!branchId) return;
    const ctrl = new AbortController();
    fetch(`/api/werkgever/bereik?branchId=${encodeURIComponent(branchId)}`, { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        const v = d as { totaal?: unknown; bereik?: unknown } | null;
        if (v && typeof v.totaal === "number" && typeof v.bereik === "number") setBereik({ totaal: v.totaal, metId: v.bereik });
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [branchId]);

  if (!bereik || bereik.totaal <= 0) return null;
  const id = bereik.metId >= bereik.totaal ? n.bereikAllemaalId : bereik.metId <= 0 ? n.bereikGeenId : fmt(n.bereikDeelsId, { n: bereik.metId });
  return (
    <div className={`rounded-xl border border-hairstrong bg-paper-soft px-4 py-3 ${className}`} role="status">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutralx-500">{n.bereikKop}</p>
      <p className="mt-0.5 font-display text-2xl font-bold leading-tight text-ink">
        <span className="num">{bereik.totaal === 1 ? n.bereikWerker : fmt(n.bereikWerkers, { n: bereik.totaal })}</span>{" "}
        <span className="text-sm font-semibold text-neutralx-600">{n.bereikWaar}</span>
      </p>
      <p className="mt-1 text-xs text-neutralx-600">{id}</p>
      <p className="mt-1 text-xs text-neutralx-400">{n.bereikUitleg}</p>
    </div>
  );
}
