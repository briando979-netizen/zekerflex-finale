"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { intrekTegenbodAction, wijzigTegenbodAction } from "@/app/werkgever/diensten/[shiftId]/tegenbod-actions";
import { MAX_TEGENBOD_CENTS, tegenbodTariefGeldig } from "@/lib/offers/bedrijf-tegenbod";

// Het tegenbod van een werker op een klus (30 nov 2026): het bedrijf past het uurtarief aan of trekt het in. Gratis.
// Ondergrens: die van klussen (tegen typfouten; bij een uitzendklus het wettelijk minimumloon), meegegeven door de pagina.

export interface OpenTegenbod {
  id: string;
  userId: string;
  freelancerName: string;
  proposedRateCents: number;
}

export function TegenbodPaneel({ shiftId, minCents, tegenboden }: { shiftId: string; minCents: number; tegenboden: OpenTegenbod[] }) {
  const t = useT().tegenbod;
  if (tegenboden.length === 0) return null;
  return (
    <div className="space-y-3 rounded-xl border border-neutralx-200 p-4">
      <div>
        <p className="font-medium">{t.titel}</p>
        <p className="text-sm text-neutralx-600">{t.uitleg}</p>
      </div>
      {tegenboden.map((o) => (
        <TegenbodRij key={o.id} shiftId={shiftId} minCents={minCents} o={o} />
      ))}
    </div>
  );
}

function TegenbodRij({ shiftId, minCents, o }: { shiftId: string; minCents: number; o: OpenTegenbod }) {
  const t = useT().tegenbod;
  const [euro, setEuro] = useState((o.proposedRateCents / 100).toFixed(2).replace(".", ","));
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<{ tekst: string; ok: boolean } | null>(null);

  async function aanpassen() {
    const cents = Math.round(Number(euro.replace(",", ".")) * 100);
    if (!tegenbodTariefGeldig(cents, minCents)) {
      setMelding({ tekst: t.grenzen, ok: false });
      return;
    }
    setBezig(true);
    setMelding(null);
    try {
      const r = await wijzigTegenbodAction(shiftId, o.id, o.userId, cents);
      setMelding({ tekst: r.ok ? t.aangepast : r.message || t.fout, ok: r.ok });
    } catch {
      setMelding({ tekst: t.fout, ok: false });
    } finally {
      setBezig(false);
    }
  }

  async function intrekken() {
    setBezig(true);
    setMelding(null);
    try {
      const r = await intrekTegenbodAction(shiftId, o.id, o.userId);
      setMelding({ tekst: r.ok ? t.ingetrokken : r.message || t.fout, ok: r.ok });
    } catch {
      setMelding({ tekst: t.fout, ok: false });
    } finally {
      setBezig(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3 border-t border-neutralx-100 pt-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{o.freelancerName}</p>
        <label className="mt-1 block text-xs text-neutralx-600" htmlFor={`tegenbod-${o.id}`}>
          {t.tarief}
        </label>
        <input
          id={`tegenbod-${o.id}`}
          inputMode="decimal"
          value={euro}
          onChange={(e) => setEuro(e.target.value)}
          className="mt-1 w-28 rounded-lg border border-neutralx-200 px-3 py-2 text-sm"
        />
      </div>
      <button type="button" onClick={aanpassen} disabled={bezig} className="btn-ghost min-h-11 rounded-lg text-sm">
        {t.aanpassen}
      </button>
      <button type="button" onClick={intrekken} disabled={bezig} className="btn-ghost min-h-11 rounded-lg text-sm">
        {t.intrekken}
      </button>
      {melding && (
        <p role={melding.ok ? "status" : "alert"} className={`w-full text-sm ${melding.ok ? "text-neutralx-600" : "text-crit"}`}>
          {melding.tekst}
        </p>
      )}
      {/* maximum staat alleen in de regel; de invoer houdt zich eraan via tegenbodTariefGeldig */}
      <span className="sr-only">{MAX_TEGENBOD_CENTS}</span>
    </div>
  );
}
