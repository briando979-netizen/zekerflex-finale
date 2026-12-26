"use client";

import { useState } from "react";
import { API_PLANS, PLAN_KEYS, type PlanKey } from "@/lib/api-plans/catalog";
import { NietInIphone } from "@/components/app/NietInIphone";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";

const euro = (cents: number) => `€ ${(cents / 100).toFixed(0)}`;

export function PlanPicker({
  currentPlanKey,
  hasOrganization,
  free = false,
}: {
  currentPlanKey: PlanKey;
  hasOrganization: boolean;
  /** kosteloos account (lib/billing/comp): the top plan without a subscription, so nothing to choose or cancel */
  free?: boolean;
}) {
  const d0 = useT();
  const t = d0.planKiezer;
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function upgrade(planKey: PlanKey) {
    setBusy(planKey);
    setErr(null);
    try {
      const res = await fetch("/api/werkgever/subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message ?? t.startFout);
      window.location.href = data.url;
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  }

  async function manage() {
    setBusy("portal");
    setErr(null);
    try {
      const res = await fetch("/api/werkgever/subscription/portal", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message ?? t.beheerFout);
      window.location.href = data.url;
    } catch (e) {
      setErr((e as Error).message);
      setBusy(null);
    }
  }

  if (!hasOrganization) {
    return <p className="text-sm text-neutralx-500">{t.geenOrganisatie}</p>;
  }

  return (
    <div>
      {free && (
        <p className="mb-4 rounded-xl border border-hair bg-mintwash/50 px-4 py-2.5 text-sm text-brand-800">
          {t.gratisAccount}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PLAN_KEYS.map((key) => {
          const plan = API_PLANS[key];
          const isCurrent = key === currentPlanKey;
          return (
            <div
              key={key}
              className={`rounded-xl border p-4 ${isCurrent ? "border-brand-500 bg-brand-50" : "border-hairstrong bg-white"}`}
            >
              <p className="font-display text-base font-bold text-ink">{key === "free" ? t.gratis : plan.label}</p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {free && isCurrent ? t.gratis : plan.priceCentsPerMonth === null ? t.opAanvraag : plan.priceCentsPerMonth === 0 ? t.gratis : fmt(t.perMaandKort, { prijs: euro(plan.priceCentsPerMonth) })}
              </p>
              <ul className="mt-3 space-y-1 text-xs text-neutralx-600">
                <li>{plan.rateLimitPerMinute}/min</li>
                <li>{plan.monthlyRequestCap ? fmt(t.verzoekenPerMaand, { n: plan.monthlyRequestCap.toLocaleString(d0.opmaak.datum) }) : t.opMaat}</li>
                <li>{plan.scopes.length} scopes</li>
              </ul>
              {isCurrent ? (
                <span className="mt-4 block rounded-lg bg-brand-500 px-3 py-1.5 text-center text-xs font-semibold text-white">
                  {t.huidig}
                </span>
              ) : free ? null : plan.selfService ? (
                <NietInIphone>
                  <button
                    type="button"
                    onClick={() => upgrade(key)}
                    disabled={busy === key}
                    className="btn-primary mt-4 w-full text-xs disabled:opacity-50"
                  >
                    {busy === key ? t.bezig : t.kiezen}
                  </button>
                </NietInIphone>
              ) : (
                <a href="mailto:sales@zekerflex.com" className="btn-ghost mt-4 block w-full text-center text-xs">
                  {t.contact}
                </a>
              )}
            </div>
          );
        })}
      </div>
      {err && <p role="alert" className="mt-3 text-sm text-crit">{err}</p>}
      {currentPlanKey !== "free" && !free && (
        <NietInIphone>
          <button type="button" onClick={manage} disabled={busy === "portal"} className="btn-ghost mt-4 text-xs disabled:opacity-50">
            {busy === "portal" ? t.bezig : t.beheren}
          </button>
        </NietInIphone>
      )}
    </div>
  );
}
