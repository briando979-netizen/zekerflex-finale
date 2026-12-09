"use client";

import { useState } from "react";
import { OnderSheet } from "@/components/app/OnderSheet";
import type { KlusExtraR4Teksten } from "@/lib/i18n/ronde4";
import { vulIn } from "@/lib/i18n/vul-in";

/**
 * Het rondje met de i naast het tarief van een freelance klus (9 dec 2026, ronde 4), in de opzet van UurloonInfo bij een
 * uitzendklus: een onderste sheet met wat de klus ongeveer oplevert (het bedrag dat de kaart ook toont) en dat de werker zelf
 * zijn belasting regelt. Geen eigen belastingberekening: die hangt af van het hele inkomen van de werker.
 */
export function TariefInfoFreelance({ totaal, teksten: t }: { totaal: string; teksten: KlusExtraR4Teksten["tarief"] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t.info}
        className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full border border-hairstrong text-xs font-semibold text-ink hover:bg-paper-soft"
      >
        <span aria-hidden>i</span>
      </button>
      <OnderSheet open={open} titelId="tarief-freelance-titel" titel={t.titel} onSluit={() => setOpen(false)}>
        <div className="overflow-y-auto px-6 pb-2">
          <p className="text-sm leading-relaxed text-neutralx-700">{vulIn(t.intro, { totaal })}</p>
          <ul className="mt-4 space-y-3 rounded-xl bg-paper-soft p-4 text-sm leading-relaxed text-neutralx-700">
            {t.regels.map((r) => (
              <li key={r} className="flex gap-2">
                <span aria-hidden>•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="px-6 pb-6 pt-3">
          <button type="button" onClick={() => setOpen(false)} className="btn-primary block w-full py-3.5 text-center text-base">
            {t.sluiten}
          </button>
        </div>
      </OnderSheet>
    </>
  );
}
