"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editOfferAction, withdrawOfferAction } from "@/app/dashboard/klussen/actions";

// Eigen reactie op een klus, zolang die openstaat (19 nov → 1 dec 2026): intrekken met "Ja, intrekken" of "Nee", en
// aanpassen met het potlood (uurtarief en beschikbaarheid). De teksten komen van de server (lib/i18n/freelancer.ts), zodat
// dit bestand geen woordenboek meeneemt.

export interface MijnReactieTeksten {
  kop: string;
  wacht: string;
  intrekVraag: string;
  ja: string;
  nee: string;
  trek: string;
  bewerk: string;
  tarief: string;
  beschikbaar: string;
  opslaan: string;
  annuleren: string;
  bewerkt: string;
  ingetrokken: string;
  fout: string;
}

interface Props {
  shiftId: string;
  rateCents: number;
  note: string;
  bewerkt: boolean;
  teksten: MijnReactieTeksten;
}

export function MijnReactieKaart({ shiftId, rateCents, note, bewerkt, teksten: t }: Props) {
  const router = useRouter();
  const [modus, setModus] = useState<"bekijk" | "intrekken" | "bewerk">("bekijk");
  const [tarief, setTarief] = useState((rateCents / 100).toFixed(2).replace(".", ","));
  const [toelichting, setToelichting] = useState(note);
  const [fout, setFout] = useState<string | null>(null);
  const [klaar, setKlaar] = useState<string | null>(null);
  const [bezig, start] = useTransition();

  function trek() {
    setFout(null);
    start(async () => {
      const r = await withdrawOfferAction(shiftId);
      if (!r.ok) {
        setFout(t.fout);
        return;
      }
      setKlaar(t.ingetrokken);
      router.refresh();
    });
  }

  function sla() {
    setFout(null);
    start(async () => {
      const r = await editOfferAction(shiftId, tarief, toelichting);
      if (!r.ok) {
        setFout(r.message);
        return;
      }
      setModus("bekijk");
      router.refresh();
    });
  }

  if (klaar) {
    return (
      <section className="mb-4 rounded-2xl border border-hair bg-white p-4 text-sm text-neutralx-600" role="status">
        {klaar}
      </section>
    );
  }

  return (
    <section className="mb-4 rounded-2xl border border-hair bg-white p-4 shadow-card">
      <h2 className="font-display text-base font-bold text-ink">{bewerkt ? t.bewerkt : t.kop}</h2>
      <p className="mt-1 text-sm text-neutralx-600">{t.wacht}</p>

      {fout && (
        <p role="alert" className="mt-2 text-xs text-crit">
          {fout}
        </p>
      )}

      {modus === "bekijk" && (
        <>
          <div className="mt-4 space-y-3 rounded-xl bg-paper-soft p-3 text-sm">
            <div>
              <p className="text-xs font-semibold text-neutralx-500">{t.tarief}</p>
              <p className="num font-semibold text-ink">€ {tarief}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-neutralx-500">{t.beschikbaar}</p>
              <p className="whitespace-pre-line text-neutralx-700">{toelichting || "—"}</p>
            </div>
            <button type="button" onClick={() => setModus("bewerk")} className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline">
              <span aria-hidden="true">✎</span> {t.bewerk}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModus("intrekken")}
            className="mt-4 block w-full text-center text-sm font-medium text-neutralx-500 underline hover:text-ink"
          >
            {t.trek}
          </button>
        </>
      )}

      {modus === "intrekken" && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-ink">{t.intrekVraag}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={trek} disabled={bezig} className="btn-primary flex-1 py-2.5 text-sm disabled:opacity-50">
              {t.ja}
            </button>
            <button type="button" onClick={() => setModus("bekijk")} disabled={bezig} className="flex-1 rounded-xl border border-hair py-2.5 text-sm font-semibold text-ink">
              {t.nee}
            </button>
          </div>
        </div>
      )}

      {modus === "bewerk" && (
        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="text-xs font-semibold text-neutralx-500">{t.tarief}</span>
            <input
              type="text"
              inputMode="decimal"
              value={tarief}
              onChange={(e) => setTarief(e.target.value)}
              className="mt-1 w-full rounded-xl border border-hair px-3 py-2 text-ink"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs font-semibold text-neutralx-500">{t.beschikbaar}</span>
            <textarea
              value={toelichting}
              onChange={(e) => setToelichting(e.target.value)}
              rows={4}
              className="mt-1 w-full rounded-xl border border-hair px-3 py-2 text-ink"
            />
          </label>
          <button type="button" onClick={sla} disabled={bezig} className="btn-primary w-full py-2.5 text-sm disabled:opacity-50">
            {t.opslaan}
          </button>
          <button
            type="button"
            onClick={() => setModus("bekijk")}
            disabled={bezig}
            className="block w-full text-center text-sm font-medium text-neutralx-500 underline hover:text-ink"
          >
            {t.annuleren}
          </button>
        </div>
      )}
    </section>
  );
}
