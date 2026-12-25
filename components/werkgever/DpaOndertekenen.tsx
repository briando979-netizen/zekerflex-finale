"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";

interface Props {
  initieel: { ondertekend: boolean; ondertekendOp?: string; naam?: string; versies?: { versie: string; ondertekendOp: string; naam: string }[] };
}

export function DpaOndertekenen({ initieel }: Props) {
  const d0 = useT();
  const t = d0.dpa;
  const [stand, setStand] = useState(initieel);
  const [modalOpen, setModalOpen] = useState(false);
  const [naam, setNaam] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [akkoord, setAkkoord] = useState(false);

  async function onderteken() {
    if (!naam.trim() || !akkoord) return;
    setBezig(true);
    setFout(null);
    try {
      const res = await fetch("/api/werkgever/dpa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ naam: naam.trim() }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setStand(data);
      setModalOpen(false);
      setNaam("");
      setAkkoord(false);
    } catch {
      setFout(t.fout);
    } finally {
      setBezig(false);
    }
  }

  return (
    <>
      {/* statuskaart */}
      <div className="surface mb-6 flex items-center justify-between gap-4 p-4 sm:p-5">
        <div>
          <p className="text-sm font-semibold text-ink">
            {stand.ondertekend ? t.ondertekend : t.nietOndertekend}
          </p>
          {stand.ondertekend && stand.ondertekendOp && (
            <p className="mt-0.5 text-xs text-neutralx-500">
              {stand.naam && <>{stand.naam} · </>}
              {new Date(stand.ondertekendOp).toLocaleDateString(d0.opmaak.datum, { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" })}
            </p>
          )}
        </div>
        {stand.ondertekend ? (
          <span className="rounded-full bg-go/10 px-3 py-1 text-xs font-semibold text-go">{t.akkoordLabel}</span>
        ) : (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn-primary min-h-[40px] text-sm"
          >
            {t.ondertekenen}
          </button>
        )}
      </div>

      {/* modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}
        >
          <div className="surface w-full max-w-lg p-6">
            <h2 className="font-display text-lg font-bold text-ink">{t.modalTitel}</h2>
            <p className="mt-2 text-sm text-neutralx-600">
              {t.modalTekst}{" "}
              <a href="/verwerkersovereenkomst" target="_blank" rel="noopener" className="text-brand-600 hover:underline">
                zekerflex.com/verwerkersovereenkomst
              </a>
              .
            </p>

            <label className="mt-5 block">
              <span className="field-label">{t.naamLabel}</span>
              <input
                type="text"
                value={naam}
                onChange={(e) => setNaam(e.target.value)}
                placeholder={t.naamVoorbeeld}
                className="field-input mt-1"
                autoFocus
              />
            </label>

            <label className="mt-4 flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={akkoord}
                onChange={(e) => setAkkoord(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-hair accent-brand-600"
              />
              <span className="text-neutralx-700">
                {t.vinkje}
              </span>
            </label>

            {fout && <p role="alert" className="mt-3 text-xs text-danger">{fout}</p>}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-ghost flex-1 min-h-[40px]"
              >
                {t.annuleren}
              </button>
              <button
                type="button"
                onClick={() => { void onderteken(); }}
                disabled={bezig || !naam.trim() || !akkoord}
                className="btn-primary flex-1 min-h-[40px] disabled:opacity-50"
              >
                {bezig ? t.bezig : t.ondertekenen}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
