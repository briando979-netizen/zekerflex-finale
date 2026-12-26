"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { useT } from "@/components/i18n/I18nProvider";
import { Portal } from "@/components/chat/Portal";
import { fmt } from "@/lib/i18n/dictionaries";
import { stuurNaarHuisAction } from "@/app/werkgever/diensten/[shiftId]/actions";
import type { NaarHuisReden } from "@/lib/timesheets/naar-huis";

// "Eerder naar huis sturen" bij een kracht die aan het werk is (lib/timesheets/naar-huis.ts, 26 dec 2026). Eerst kiest het
// bedrijf waarom: geen werk meer (de geplande uren, 100%) of een uitzondering uit artikel 7 lid 6 (alleen de gewerkte uren).
// De keuze is een eigen stap in een venster, zodat niemand per ongeluk iemand naar huis stuurt.

export function NaarHuisKnop({ shiftId, timesheetId, naam }: { shiftId: string; timesheetId: string; naam: string }) {
  const toast = useToast();
  const router = useRouter();
  const t = useT().naarHuis;
  const [open, setOpen] = useState(false);
  const [reden, setReden] = useState<NaarHuisReden>("geen-werk");
  const [pending, start] = useTransition();
  const voornaam = naam.split(" ")[0] ?? naam;

  function stuur() {
    start(async () => {
      const res = await stuurNaarHuisAction(shiftId, timesheetId, reden);
      if (res.ok) {
        toast.success(res.message);
        setOpen(false);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  const keuze = (id: NaarHuisReden, label: string, uitleg: string) => (
    <label
      className={`flex cursor-pointer gap-3 rounded-xl border px-4 py-3 text-left text-sm ${reden === id ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}
    >
      <input type="radio" name={`naar-huis-${timesheetId}`} checked={reden === id} onChange={() => setReden(id)} className="mt-0.5 accent-brand-500" />
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-xs text-neutralx-600">{uitleg}</span>
      </span>
    </label>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost min-h-11 text-sm">
        {t.knop}
      </button>
      {open && (
        <Portal>
          <div className="fixed inset-0 z-[70] grid place-items-center bg-black/40 p-4" onClick={() => !pending && setOpen(false)} role="presentation">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={`naar-huis-kop-${timesheetId}`}
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lift"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === "Escape" && !pending) setOpen(false);
              }}
            >
              <h2 id={`naar-huis-kop-${timesheetId}`} className="font-display text-lg font-bold text-ink">
                {fmt(t.vraag, { naam: voornaam })}
              </h2>
              <div className="mt-4 space-y-2">
                {keuze("geen-werk", t.geenWerk, fmt(t.geenWerkUitleg, { naam: voornaam }))}
                {keuze("uitzondering", fmt(t.uitzondering, { naam: voornaam }), fmt(t.uitzonderingUitleg, { naam: voornaam }))}
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setOpen(false)} disabled={pending} className="btn-ghost min-h-11 text-sm">
                  {t.annuleren}
                </button>
                <button type="button" onClick={stuur} disabled={pending} className="btn-primary min-h-11 text-sm">
                  {pending ? t.bezig : t.bevestig}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}
