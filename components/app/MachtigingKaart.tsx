"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { vulIn } from "@/lib/i18n/vul-in";
import type { MachtigingStand } from "@/lib/machtiging/kern";
import type { MachtigingTeksten } from "@/lib/machtiging/teksten";

// De kaart op /dashboard/machtiging (16 dec 2026): de machtiging om te factureren (voorwaarden art. 4) met de stand, een knop om
// hem in te trekken (met bevestiging) en, als hij is ingetrokken, een knop om hem opnieuw te geven. Alle tekst komt als prop van
// de pagina (de taal van de werker); POST /api/me/machtiging doet het werk en schrijft het auditlog.

type Melding = { ok: boolean; tekst: string };

export function MachtigingKaart({ initieel, texts: t }: { initieel: MachtigingStand; texts: MachtigingTeksten }) {
  const router = useRouter();
  const [stand, setStand] = useState<MachtigingStand>(initieel);
  const [bevestig, setBevestig] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<Melding | null>(null);

  const datum = (iso: string) => new Date(iso).toLocaleDateString(t.locale, { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" });

  async function doe(actie: "intrekken" | "opnieuw") {
    if (bezig) return;
    setBezig(true);
    setMelding(null);
    try {
      const res = await fetch("/api/me/machtiging", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actie }) });
      const d = (await res.json().catch(() => null)) as (MachtigingStand & { error?: { message?: string } }) | null;
      if (!res.ok || !d || typeof d.actief !== "boolean") {
        setMelding({ ok: false, tekst: d?.error?.message ?? t.mislukt });
      } else {
        setStand({ actief: d.actief, actiefSinds: d.actiefSinds, ingetrokkenOp: d.ingetrokkenOp });
        setBevestig(false);
        setMelding({ ok: true, tekst: actie === "intrekken" ? t.ingetrokkenKlaar : t.opnieuwKlaar });
        router.refresh();
      }
    } catch {
      setMelding({ ok: false, tekst: t.offline });
    } finally {
      setBezig(false);
    }
  }

  const standTekst = stand.actief
    ? stand.actiefSinds
      ? vulIn(t.actiefSinds, { datum: datum(stand.actiefSinds) })
      : t.actiefSindsOnbekend
    : stand.ingetrokkenOp
      ? vulIn(t.ingetrokkenOp, { datum: datum(stand.ingetrokkenOp) })
      : t.ingetrokkenOpOnbekend;

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-hairstrong bg-white p-4" aria-labelledby="machtiging-uitleg">
        <h2 id="machtiging-uitleg" className="sr-only">
          {t.titel}
        </h2>
        <p className="text-sm text-neutralx-700">{t.uitleg}</p>
        <p className="mt-3 text-sm text-neutralx-700">{t.factuurInzien}</p>
        <Link href="/dashboard/uitbetalingen" className="mt-2 inline-block text-sm font-semibold text-brand-700 hover:underline">
          {t.facturenLink}
        </Link>
      </section>

      <section className="rounded-2xl border border-hairstrong bg-white p-4" aria-labelledby="machtiging-stand">
        <div className="flex items-center justify-between gap-3">
          <h2 id="machtiging-stand" className="font-semibold text-ink">
            {t.stand}
          </h2>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stand.actief ? "bg-brand-50 text-brand-700" : "bg-crit/10 text-crit"}`}>
            {stand.actief ? t.actief : t.ingetrokken}
          </span>
        </div>
        <p className="mt-2 text-sm font-medium text-ink">{standTekst}</p>
        <p className="mt-1 text-sm text-neutralx-600">{stand.actief ? t.gevolgActief : t.gevolgIngetrokken}</p>

        {melding && (
          <p role={melding.ok ? "status" : "alert"} className={`mt-3 rounded-lg px-3 py-2.5 text-sm ${melding.ok ? "bg-brand-50 text-brand-800" : "bg-crit/10 text-crit"}`}>
            {melding.tekst}
          </p>
        )}

        {stand.actief ? (
          bevestig ? (
            <div role="alertdialog" aria-labelledby="machtiging-bevestig-titel" className="mt-4 rounded-xl border border-crit/30 bg-crit/5 p-3">
              <p id="machtiging-bevestig-titel" className="font-semibold text-ink">
                {t.bevestigTitel}
              </p>
              <p className="mt-1 text-sm text-neutralx-700">{t.bevestigTekst}</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <button type="button" disabled={bezig} onClick={() => void doe("intrekken")} className="rounded-xl bg-crit px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  {bezig ? t.bezig : t.bevestigJa}
                </button>
                <button type="button" disabled={bezig} onClick={() => setBevestig(false)} className="rounded-xl border border-hairstrong px-4 py-2.5 text-sm font-semibold text-ink disabled:opacity-60">
                  {t.bevestigNee}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4">
              <p className="text-sm text-neutralx-600">{t.intrekUitleg}</p>
              <button type="button" onClick={() => setBevestig(true)} className="mt-3 w-full rounded-xl border border-crit/40 px-4 py-2.5 text-sm font-semibold text-crit">
                {t.intrekKnop}
              </button>
            </div>
          )
        ) : (
          <div className="mt-4">
            <p className="text-sm text-neutralx-600">{t.opnieuwUitleg}</p>
            <button type="button" disabled={bezig} onClick={() => void doe("opnieuw")} className="btn-primary mt-3 w-full disabled:opacity-60">
              {bezig ? t.bezig : t.opnieuwKnop}
            </button>
          </div>
        )}
      </section>

      <p className="text-xs text-neutralx-500">{t.mailUitleg}</p>
    </div>
  );
}
