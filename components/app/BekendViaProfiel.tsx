"use client";

import { useState } from "react";
import { BEKEND_VIA, isBekendVia, type BekendVia, type BekendViaTaal } from "@/lib/profile/bekend-via";

// "Hoe ken je ZekerFlex?" op het profiel (/dashboard/profiel). Optioneel, geen eis; de teksten komen van de server in de
// taal van de werker. Na het bewaren telt de stand van de server.

export function BekendViaProfiel({
  begin,
  bewaar,
  tekst,
}: {
  begin: BekendVia | null;
  bewaar: (v: BekendVia | null) => Promise<{ ok: boolean; waarde: BekendVia | null }>;
  tekst: { vraag: string; kiesIets: string; fout: string; opties: Record<BekendVia, string>; taal: BekendViaTaal };
}) {
  const [waarde, setWaarde] = useState<BekendVia | null>(begin);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function kies(e: React.ChangeEvent<HTMLSelectElement>) {
    const v = e.target.value;
    const nieuw = isBekendVia(v) ? v : null;
    const vorige = waarde;
    setWaarde(nieuw);
    setFout(null);
    setBezig(true);
    try {
      const r = await bewaar(nieuw);
      if (r.ok) setWaarde(r.waarde);
      else {
        setWaarde(vorige);
        setFout(tekst.fout);
      }
    } catch {
      setWaarde(vorige);
      setFout(tekst.fout);
    } finally {
      setBezig(false);
    }
  }

  return (
    <div className="px-5 py-4">
      <label htmlFor="bekend-via" className="block text-sm font-medium">
        {tekst.vraag}
      </label>
      <select
        id="bekend-via"
        value={waarde ?? ""}
        onChange={kies}
        disabled={bezig}
        className="mt-2 w-full rounded-lg border border-neutralx-200 bg-white px-3 py-2 text-sm"
      >
        <option value="">{tekst.kiesIets}</option>
        {BEKEND_VIA.map((v) => (
          <option key={v} value={v}>
            {tekst.opties[v]}
          </option>
        ))}
      </select>
      {fout && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {fout}
        </p>
      )}
    </div>
  );
}
