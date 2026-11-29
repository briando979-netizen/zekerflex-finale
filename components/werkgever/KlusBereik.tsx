"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";

/**
 * "Deze klus bereikt N werkers" vóór het plaatsen (naar YoungOnes' "Deze klus bereikt 7.444 freelancers", 29 nov 2026,
 * eigenaar). Het grote getal zijn alle echte werkers op ZekerFlex (de werkersapp is open, iedereen ziet de klussen);
 * daaronder hoeveel er binnen 40 km van de gekozen vestiging wonen. Komt van /api/werkgever/bereik; bij 0 of als het
 * ophalen mislukt staat er niets.
 */
export function KlusBereik({ branchId, className = "" }: { branchId: string; className?: string }) {
  const n = useT().newShiftForm;
  const [bereik, setBereik] = useState<{ platform: number; dichtbij: number } | null>(null);

  useEffect(() => {
    setBereik(null);
    if (!branchId) return;
    const ctrl = new AbortController();
    fetch(`/api/werkgever/bereik?branchId=${encodeURIComponent(branchId)}`, { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: unknown) => {
        const v = d as { platform?: unknown; totaal?: unknown } | null;
        if (v && typeof v.platform === "number" && typeof v.totaal === "number") setBereik({ platform: v.platform, dichtbij: v.totaal });
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [branchId]);

  if (!bereik || bereik.platform <= 0) return null;
  return (
    <div className={`rounded-xl border border-hairstrong bg-paper-soft px-4 py-3 ${className}`} role="status">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutralx-500">{n.bereikKop}</p>
      <p className="mt-0.5 font-display text-2xl font-bold leading-tight text-ink">
        <span className="num">{bereik.platform === 1 ? n.bereikWerker : fmt(n.bereikWerkers, { n: bereik.platform })}</span>{" "}
        <span className="text-sm font-semibold text-neutralx-600">{n.bereikWaar}</span>
      </p>
      {bereik.dichtbij > 0 && (
        <p className="mt-1 text-xs text-neutralx-600">{bereik.dichtbij === 1 ? n.bereikDichtbijEen : fmt(n.bereikDichtbij, { n: bereik.dichtbij })}</p>
      )}
      <p className="mt-1 text-xs text-neutralx-400">{n.bereikUitleg}</p>
    </div>
  );
}
