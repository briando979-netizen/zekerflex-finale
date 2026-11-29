"use client";

import { useMemo, useState } from "react";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { PLATFORMKOSTEN_TEKSTEN } from "@/lib/marketing/platformkosten-teksten";
import { monthlyPlatformFeeCents } from "@/lib/pricing/tiers";

const euro = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
});

export function PlatformFeeEstimate() {
  const tx = useSiteT();
  const [hours, setHours] = useState(100);
  const estimate = useMemo(() => {
    const subtotalCents = monthlyPlatformFeeCents(hours);
    return { subtotalCents, vatCents: Math.round(subtotalCents * 0.21) };
  }, [hours]);

  return (
    <div className="mt-10 rounded-3xl border border-hair bg-white p-6 shadow-sm md:p-8">
      <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <label htmlFor="fee-estimate-hours" className="block font-display text-xl font-semibold text-ink">
            {tx(PLATFORMKOSTEN_TEKSTEN.kop)}
          </label>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutralx-600">
            {tx(PLATFORMKOSTEN_TEKSTEN.uitleg)}
          </p>
          <div className="mt-5 flex max-w-xs items-center gap-3">
            <input
              id="fee-estimate-hours"
              type="number"
              min={0}
              max={100_000}
              step={1}
              value={hours}
              onChange={(event) => {
                const value = Number(event.target.value);
                setHours(Number.isFinite(value) ? Math.min(100_000, Math.max(0, Math.floor(value))) : 0);
              }}
              className="w-32 rounded-xl border border-hair bg-paper px-4 py-3 text-lg font-semibold text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500"
              aria-describedby="fee-estimate-note"
            />
            <span className="text-sm text-neutralx-600">{tx(PLATFORMKOSTEN_TEKSTEN.uurPerMaand)}</span>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 rounded-2xl bg-paper-soft p-5 md:min-w-72">
          <dt className="text-sm text-neutralx-600">{tx(PLATFORMKOSTEN_TEKSTEN.exclBtw)}</dt>
          <dd className="text-right font-semibold text-ink">{euro.format(estimate.subtotalCents / 100)}</dd>
          <dt className="text-sm text-neutralx-600">{tx(PLATFORMKOSTEN_TEKSTEN.btw)}</dt>
          <dd className="text-right font-semibold text-ink">{euro.format(estimate.vatCents / 100)}</dd>
          <dt className="border-t border-hair pt-3 font-semibold text-ink">{tx(PLATFORMKOSTEN_TEKSTEN.inclBtw)}</dt>
          <dd className="border-t border-hair pt-3 text-right font-display text-xl font-bold text-ink">
            {euro.format((estimate.subtotalCents + estimate.vatCents) / 100)}
          </dd>
        </dl>
      </div>
      <p id="fee-estimate-note" className="mt-5 text-xs leading-relaxed text-neutralx-500">
        {tx(PLATFORMKOSTEN_TEKSTEN.indicatie)}
      </p>
    </div>
  );
}
