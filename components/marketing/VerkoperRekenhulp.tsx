"use client";

import { useId, useState } from "react";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { REKEN_TEKSTEN as T } from "@/lib/marketing/verkopers-werving";

const MIN = 1;
const MAX = 30;
const START = 10; // het rekenvoorbeeld uit het belpakket: 10 bedrijven = € 300

// hele euro's en hoogstens 30 × € 30: geen duizendtal, dus geen toLocaleString (server en browser schrijven het dan gelijk)
const euro = (n: number) => `€ ${Math.round(n)}`;

// Het rekenvoorbeeld op /werken-bij (27 dec 2026): hoeveel bedrijven per maand × het bedrag per bedrijf. Het bedrag komt van
// de server (lib/sales-partner.ts, MODEL_C), zodat de pagina nooit iets anders zegt dan het salesdashboard uitbetaalt.
export function VerkoperRekenhulp({ perBedrijfEur, uren }: { perBedrijfEur: number; uren: number }) {
  const tx = useSiteT();
  const id = useId();
  const [aantal, setAantal] = useState(START);
  const bedrag = euro(perBedrijfEur);

  return (
    <div className="rounded-3xl border border-hair bg-white p-6 shadow-inner-hair md:p-8">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {tx(T.label, { uren })}
      </label>
      <div className="mt-4 flex items-center gap-4">
        <input
          id={id}
          type="range"
          min={MIN}
          max={MAX}
          step={1}
          value={aantal}
          onChange={(e) => setAantal(Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-brand-600"
        />
        <output htmlFor={id} className="num w-10 text-right font-display text-2xl font-bold text-ink">
          {aantal}
        </output>
      </div>
      <p className="mt-6 text-sm text-neutralx-500">
        {aantal} × {bedrag}
      </p>
      <p className="num font-display text-5xl font-bold text-money-ink md:text-6xl">{euro(aantal * perBedrijfEur)}</p>
      <p className="mt-1 text-sm text-neutralx-600">{tx(T.perMaand)}</p>
      <p className="mt-6 border-t border-hair pt-4 text-xs leading-relaxed text-neutralx-500">
        {tx(T.geenBelofte, { uren, bedrag })}
      </p>
    </div>
  );
}
