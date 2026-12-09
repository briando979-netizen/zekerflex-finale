"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { dismissWorkItemAction } from "@/app/dashboard/diensten/actions";
import type { NietGekozenTeksten } from "@/lib/i18n/ronde2";

// Op de klus-pagina (9 dec 2026, ronde 2): het bedrijf koos iemand anders, of de klus begon zonder keuze. Een duidelijke
// regel bovenaan, met "Verberg deze klus" (dezelfde actie als op de kaart bij Mijn klussen: workKey "o:<reactie>") en de
// weg naar andere klussen. De teksten komen van de server (lib/i18n/ronde2.ts).

export function NietGekozenBlok({
  workKey,
  teksten: t,
  zoekLabel,
}: {
  workKey: string;
  teksten: NietGekozenTeksten;
  /** "Zoek een andere klus" uit de woordenlijst van de werker */
  zoekLabel: string;
}) {
  const [verborgen, setVerborgen] = useState(false);
  const [fout, setFout] = useState(false);
  const [bezig, start] = useTransition();

  function verberg() {
    setFout(false);
    start(async () => {
      const r = await dismissWorkItemAction(workKey).catch(() => ({ ok: false }));
      if (r.ok) setVerborgen(true);
      else setFout(true);
    });
  }

  return (
    <section className="rounded-2xl border border-hair bg-paper-soft p-4" aria-labelledby="niet-gekozen-klus">
      <h2 id="niet-gekozen-klus" className="font-display text-lg font-bold text-ink">
        {t.kop}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-neutralx-600">{t.tekst}</p>
      {verborgen ? (
        <p role="status" className="mt-3 text-sm font-semibold text-neutralx-600">
          {t.verborgen}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Link href="/dashboard/klussen" className="btn-primary px-4 py-2 text-sm">
            {zoekLabel}
          </Link>
          <button
            type="button"
            onClick={verberg}
            disabled={bezig}
            aria-busy={bezig}
            className="rounded-xl border border-hairstrong px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
          >
            {t.verberg}
          </button>
        </div>
      )}
      {fout && (
        <p role="alert" className="mt-2 text-xs text-crit">
          {t.fout}
        </p>
      )}
    </section>
  );
}
