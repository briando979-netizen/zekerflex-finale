"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { Kaart } from "@/components/werkgever/Kaart";
import { fmt } from "@/lib/i18n/dictionaries";
import { zetJongerenKlusAction } from "@/app/werkgever/diensten/[shiftId]/jongeren-actions";

// Het paneel "Geschikt voor jongeren" op de kluspagina van het bedrijf (7 dec 2026, lib/jongeren/klus.ts). Standaard is een
// klus alleen voor 18 jaar en ouder. Het bedrijf kiest een lagere leeftijd en verklaart met een vinkje dat het werk daarbij
// past; pas na "Opslaan" geldt het. De server controleert zelf of de tijden van de klus voor die leeftijd kunnen.

type Keuze = "18" | "16" | "15" | "13";

export function JongerenKlusPaneel({ shiftId, begin, loondienst, opZondag }: { shiftId: string; begin: 13 | 15 | 16 | null; loondienst: boolean; opZondag: boolean }) {
  const { t } = useI18n();
  const j = t.jongeren;
  const naarKeuze = (v: 13 | 15 | 16 | null): Keuze => (v === null ? "18" : (String(v) as Keuze));
  const [bewaard, setBewaard] = useState<Keuze>(naarKeuze(begin));
  const [keuze, setKeuze] = useState<Keuze>(naarKeuze(begin));
  const [verklaard, setVerklaard] = useState(false);
  const [melding, setMelding] = useState<{ fout: boolean; tekst: string } | null>(null);
  const [bezig, start] = useTransition();

  const titels: Record<Keuze, string> = { "18": j.keuze18, "16": j.keuze16, "15": j.keuze15, "13": j.keuze13 };
  // een klus op zondag: voor 16 en 17 jaar met drie extra punten; onder de 16 kan zondag niet (de server weigert dat)
  const zondagErbij = opZondag && keuze === "16";
  const punten = keuze === "16" ? (zondagErbij ? [...j.verklaar16, ...j.verklaarZondag] : j.verklaar16) : keuze === "18" ? [] : j.verklaarKind;

  function opslaan() {
    if (keuze !== "18" && !verklaard) {
      setMelding({ fout: true, tekst: j.vinkEerst });
      return;
    }
    start(async () => {
      const r = await zetJongerenKlusAction(shiftId, keuze, verklaard, zondagErbij).catch(() => ({ ok: false, message: j.mislukt }));
      setMelding({ fout: !r.ok, tekst: r.message || j.mislukt });
      if (r.ok) {
        setBewaard(keuze);
        setVerklaard(false);
      }
    });
  }

  if (!loondienst) {
    return (
      <Kaart titel={j.titel}>
        <p className="text-sm text-neutralx-700">{j.alleenLoondienst}</p>
      </Kaart>
    );
  }

  return (
    <Kaart titel={j.titel} uitleg={j.uitleg}>
      <p className="text-sm font-medium text-ink">{fmt(j.nu, { keuze: titels[bewaard] })}</p>
      <fieldset className="mt-3 space-y-2">
        <legend className="sr-only">{j.titel}</legend>
        {(["18", "16", "15", "13"] as const).map((k) => (
          <label key={k} className="flex items-center gap-3 text-sm text-ink">
            <input
              type="radio"
              name={`jongeren-${shiftId}`}
              checked={keuze === k}
              onChange={() => {
                setKeuze(k);
                setVerklaard(false);
                setMelding(null);
              }}
              className="h-4 w-4"
            />
            {titels[k]}
          </label>
        ))}
      </fieldset>
      {punten.length > 0 && (
        <div className="mt-4 rounded-xl border border-hair bg-white p-3">
          <p className="text-sm font-medium text-ink">{j.verklaarKop}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutralx-700">
            {punten.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <label className="mt-3 flex items-start gap-3 text-sm font-medium text-ink">
            <input type="checkbox" checked={verklaard} onChange={(e) => setVerklaard(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
            {j.bevestig}
          </label>
        </div>
      )}
      {melding && (
        <p role={melding.fout ? "alert" : "status"} className={`mt-3 text-sm font-medium ${melding.fout ? "text-crit" : "text-ink"}`}>
          {melding.tekst}
        </p>
      )}
      <button type="button" onClick={opslaan} disabled={bezig} className="mt-4 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
        {bezig ? j.bezig : j.opslaan}
      </button>
    </Kaart>
  );
}
