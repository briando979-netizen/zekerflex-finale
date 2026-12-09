"use client";

import { useEffect, useState } from "react";
import type { PushVoorkeurTeksten } from "@/lib/i18n/ronde2";
import { PUSH_SOORTEN, type PushSoort } from "@/lib/notifications/push-soort";

// Account van de werker (9 dec 2026): per soort pushbericht aan of uit (lib/notifications/push-soort.ts).
// Alles staat standaard aan; berichten over je veiligheid en je account komen altijd door en staan hier dus niet.
// De teksten komen als prop van de pagina (lib/i18n/ronde2.ts is server-only).
export function PushVoorkeuren({ teksten: t }: { teksten: PushVoorkeurTeksten }) {
  const [voorkeuren, setVoorkeuren] = useState<Record<PushSoort, boolean> | null>(null);
  const [bezig, setBezig] = useState<PushSoort | null>(null);
  const [fout, setFout] = useState(false);

  useEffect(() => {
    const allesAan = Object.fromEntries(PUSH_SOORTEN.map((s) => [s, true])) as Record<PushSoort, boolean>;
    fetch("/api/me/push-voorkeuren", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { voorkeuren?: Partial<Record<PushSoort, boolean>> } | null) => setVoorkeuren({ ...allesAan, ...(d?.voorkeuren ?? {}) }))
      .catch(() => setVoorkeuren(allesAan));
  }, []);

  async function wissel(soort: PushSoort) {
    if (!voorkeuren) return;
    const nieuw = !voorkeuren[soort];
    setBezig(soort);
    setFout(false);
    try {
      const r = await fetch("/api/me/push-voorkeuren", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [soort]: nieuw }),
      });
      if (!r.ok) throw new Error();
      const d = (await r.json().catch(() => null)) as { voorkeuren?: Record<PushSoort, boolean> } | null;
      setVoorkeuren(d?.voorkeuren ?? { ...voorkeuren, [soort]: nieuw });
    } catch {
      setFout(true);
    } finally {
      setBezig(null);
    }
  }

  return (
    <div>
      <div className="px-5 pb-1 pt-4">
        <p className="text-base font-medium text-ink">{t.kop}</p>
        <p className="mt-0.5 text-xs text-neutralx-500">{t.uitleg}</p>
        {fout && (
          <p role="alert" className="mt-1 text-xs text-crit">
            {t.fout}
          </p>
        )}
      </div>
      <ul className="divide-y divide-hair">
        {PUSH_SOORTEN.map((soort) => {
          const aan = voorkeuren?.[soort] ?? null;
          const id = `push-soort-${soort}`;
          return (
            <li key={soort} className="flex min-h-[56px] items-start justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p id={id} className="text-sm font-medium text-ink">
                  {t.soorten[soort].titel}
                </p>
                <p className="mt-0.5 text-xs text-neutralx-500">{t.soorten[soort].uitleg}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={aan === true}
                aria-labelledby={id}
                disabled={bezig !== null || aan === null}
                onClick={() => void wissel(soort)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${aan ? "bg-ok/10 text-ok" : "bg-paper-soft text-neutralx-600"}`}
              >
                {bezig === soort ? t.bezig : aan ? t.aan : t.uit}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
