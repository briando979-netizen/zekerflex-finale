"use client";

import { useEffect, useState } from "react";
import { useInAndroidApp } from "@/components/app/useInAndroidApp";
import { useFT } from "@/components/i18n/useFT";

type Speed = "instant" | "threeDay" | "standard";

interface SpeedMeta {
  label: string;
  sub: string;
  feeRate: number;
  withinDays: number;
}
interface Data {
  prefs: { speed: Speed };
  speeds: Record<Speed, SpeedMeta>;
  pendingPayoutCents: number;
  exampleFees: Record<Speed, number>;
}

const euro = (c: number) => `€ ${(c / 100).toFixed(2).replace(".", ",")}`;

export function PayoutSpeedPanel() {
  const ft = useFT();
  const t = ft.pay;
  const [d, setD] = useState<Data | null>(null);
  const [saving, setSaving] = useState(false);
  const inApp = useInAndroidApp();

  const load = () =>
    fetch("/api/me/payout", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && setD(j))
      .catch(() => undefined);
  useEffect(() => {
    void load();
  }, []);

  const pick = async (speed: Speed) => {
    if (!d || saving) return;
    setSaving(true);
    setD({ ...d, prefs: { speed } });
    try {
      await fetch("/api/me/payout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ speed }),
      });
    } finally {
      setSaving(false);
    }
  };

  // Payout speed is a web-only financial feature (lib/app-mode.ts). Het voorschot is weg (30 dec 2026, eigenaar:
  // "alleen voorschotten"): het liep via ZekerFlex Bank, die uit staat, en er is er nooit een uitgegeven.
  if (!d || inApp !== false) return null;
  const order: Speed[] = ["instant", "threeDay", "standard"];

  return (
    <div className="space-y-6">
      <section className="surface p-6">
        <p className="eyebrow">{t.eyebrowPayout}</p>
        <h2 className="mt-1 font-display text-lg font-bold text-ink">{t.speedTitle}</h2>
        <p className="mt-1 text-sm text-neutralx-500">
          {t.speedBody}
        </p>
        <div className="mt-4 grid gap-3">
          {order.map((s) => {
            const meta = d.speeds[s];
            const active = d.prefs.speed === s;
            const fee = d.exampleFees[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => pick(s)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                  active ? "border-brand-500 bg-brand-50" : "border-hairstrong hover:bg-paper-soft"
                }`}
              >
                <span
                  className={`mt-0.5 grid h-5 w-5 flex-shrink-0 place-items-center rounded-full border-2 ${
                    active ? "border-brand-500 bg-brand-500 text-white" : "border-hairstrong"
                  }`}
                >
                  {active ? "✓" : ""}
                </span>
                <span className="flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">{ft.ts.speeds[s].title}</span>
                    <span className="text-sm font-semibold text-ink">
                      {meta.feeRate > 0 ? `${Math.round(meta.feeRate * 100)}%` : t.free}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-xs text-neutralx-500">{ft.ts.speeds[s].body}</span>
                  {d.pendingPayoutCents > 0 && meta.feeRate > 0 && (
                    <span className="mt-1 block text-xs text-neutralx-400">
                      {t.feeNow(euro(fee), euro(d.pendingPayoutCents))}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
