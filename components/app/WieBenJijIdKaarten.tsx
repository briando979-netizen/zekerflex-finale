"use client";

import type { WieTeksten } from "@/lib/i18n/wie-ben-jij";
import type { ScanRoute, ScanWijze } from "@/components/app/IdScan";
import type { ReactNode } from "react";

// Stap "ID-check": het tipkader en één keuze: automatisch met de live camera; de foto gaat vanzelf zodra alles goed is.
// "Zelf de foto maken" (handmatig) is weg sinds 15 dec 2026 (eigenaar), net als de bestandskeuze (13 nov).
// Met een Nederlands of buitenlands document (elk een eigen route) en dezelfde controle
// (lib/onboarding/auto-redenen.ts). Stripe staat als klein linkje onder de keuzes zolang het werkt (`stripe`).
// Alleen weergave.

const KNOP_OMRAND =
  "w-full rounded-xl border-2 border-brand-600 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60";

export function IdKeuzeKaarten({
  w,
  busy,
  onStart,
  stripe = null,
}: {
  w: WieTeksten["id"];
  busy: boolean;
  onStart: (route: ScanRoute, wijze: ScanWijze) => void;
  /** een klein linkje naar Stripe Identity, alleen als dat werkt */
  stripe?: ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div role="note" className="rounded-2xl border border-ok/30 bg-ok/5 px-4 py-3">
        <p className="text-sm font-semibold text-ink">{w.tipKop}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">
          <li>{w.tip1}</li>
          <li>{w.tip2}</li>
          <li>{w.tip3}</li>
        </ul>
      </div>

      {/* de enige keuze: automatisch met de camera (geen etiket "aanbevolen": er is niets anders te kiezen) */}
      <div className="rounded-2xl border-2 border-brand-600 bg-white p-4">
        <h3 id="id-keuze-auto" className="font-display text-base font-bold text-ink">{w.autoTitel}</h3>
        <p className="mt-1 text-sm leading-relaxed text-neutralx-600">{w.autoUitleg}</p>
        <p className="mt-2 flex items-center gap-2 text-sm text-ink">
          <span aria-hidden className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-500" />
          {w.nlPunt}
        </p>
        <div className="mt-4 grid gap-2" role="group" aria-labelledby="id-keuze-auto">
          <button type="button" data-track="id-start-nl-auto" onClick={() => onStart("nl", "auto")} disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {w.nlKnop}
          </button>
          <button type="button" data-track="id-start-eu-auto" onClick={() => onStart("eu", "auto")} disabled={busy} className={KNOP_OMRAND}>
            {w.euKnop}
          </button>
        </div>
      </div>

      {stripe && <p className="text-center">{stripe}</p>}
      <p className="text-center text-sm">
        <a href="mailto:support@zekerflex.com" className="font-semibold text-brand-600 underline underline-offset-4">
          {w.hulp}
        </a>
      </p>
    </div>
  );
}
