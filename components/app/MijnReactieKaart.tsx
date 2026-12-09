"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Portal } from "@/components/chat/Portal";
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
  /** "Automatisch intrekken staat aan: … op {moment}" (lib/shifts/auto-intrekken.ts), al ingevuld door de server; anders niets */
  intrekRegel?: string | null;
  /**
   * andere werktijden bij deze reactie (lib/offers/tijden.ts): "Voorgestelde tijden: …" en "De klus zelf blijft …", al
   * ingevuld door de server in de taal van de werker; anders niets. Bij aanpassen met het potlood blijft het voorstel staan.
   */
  tijdenRegels?: readonly [string, string] | null;
}

export function MijnReactieKaart({ shiftId, rateCents, note, bewerkt, teksten: t, intrekRegel = null, tijdenRegels = null }: Props) {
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
      {intrekRegel && <p className="mt-2 rounded-lg bg-paper-soft px-3 py-2 text-xs leading-relaxed text-neutralx-600">⏱️ {intrekRegel}</p>}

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
              {tijdenRegels && (
                <>
                  <p className="font-semibold text-ink">{tijdenRegels[0]}</p>
                  <p className="mb-1 text-xs text-neutralx-500">{tijdenRegels[1]}</p>
                </>
              )}
              <p className="whitespace-pre-line text-neutralx-700">{toelichting || (tijdenRegels ? "" : "—")}</p>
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
        <Portal>
          <div className="fixed inset-0 z-[75] flex items-end justify-center bg-ink/50" onClick={() => setModus("bekijk")}>
            <div
              className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-lift"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Annuleren helemaal bovenaan, zoals bij de eerste reactie: de titel staat in het midden */}
              <div className="flex items-center justify-between border-b border-hair px-5 py-4">
                <button
                  type="button"
                  onClick={() => setModus("bekijk")}
                  disabled={bezig}
                  className="text-sm font-medium text-neutralx-500 underline hover:text-ink"
                >
                  {t.annuleren}
                </button>
                <h2 className="font-display text-lg font-bold uppercase tracking-tight text-ink">{t.bewerk}</h2>
                <span className="w-16" aria-hidden="true" />
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {/* Uurtarief: zelfde veld als bij de eerste reactie */}
                <div>
                  <label className="flex items-center justify-between text-sm font-semibold text-ink">{t.tarief}</label>
                  <div className="mt-1.5 flex items-center rounded-lg border border-hairstrong bg-paper-soft px-3 py-2.5 text-sm">
                    <span className="mr-1 text-neutralx-500">€</span>
                    <input
                      value={tarief}
                      inputMode="decimal"
                      onChange={(e) => setTarief(e.target.value)}
                      className="w-full bg-transparent outline-none"
                    />
                  </div>
                </div>

                {/* Beschikbaarheid en toelichting: zelfde veld als bij de eerste reactie */}
                <div>
                  <label className="text-sm font-semibold text-ink">{t.beschikbaar}</label>
                  <textarea
                    value={toelichting}
                    onChange={(e) => setToelichting(e.target.value)}
                    rows={3}
                    maxLength={500}
                    className="mt-1.5 w-full rounded-lg border border-hairstrong bg-paper-soft px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>

                {fout && (
                  <p role="alert" className="text-xs text-crit">
                    {fout}
                  </p>
                )}
              </div>

              <div className="border-t border-hair p-4">
                <button type="button" onClick={sla} disabled={bezig} className="btn-primary w-full py-3 text-sm disabled:opacity-50">
                  {t.opslaan}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </section>
  );
}
