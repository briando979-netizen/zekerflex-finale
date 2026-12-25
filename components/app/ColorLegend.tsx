"use client";

import { useI18n } from "@/components/i18n/I18nProvider";
import { KLEUR_TEKSTEN, type KleurSleutel } from "@/components/app/color-legend-texts";

// ---------------------------------------------------------------------------
// One colour = one meaning, everywhere in the app. Shown as a small, foldable
// legend under lists and calendars, so people learn it once and then read the
// screen at a glance.
// ---------------------------------------------------------------------------

type Key = KleurSleutel;
const SWATCH: Record<Key, string> = {
  do: "bg-brand-500",
  plan: "bg-plan",
  wait: "bg-warn",
  trust: "bg-trust",
  money: "bg-money",
  problem: "bg-crit",
};

export function ColorLegend({ only, className = "" }: { only?: Key[]; className?: string }) {
  const { locale } = useI18n();
  const c = KLEUR_TEKSTEN[locale] ?? KLEUR_TEKSTEN[locale === "nl" ? "nl" : "en"]!;
  const keys = only ?? (Object.keys(SWATCH) as Key[]);
  return (
    <details className={`group rounded-2xl border border-hair bg-white/70 px-4 py-3 text-sm ${className}`}>
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold text-ink">
        <span className="flex -space-x-1" aria-hidden>
          {keys.slice(0, 5).map((k) => (
            <span key={k} className={`h-3 w-3 rounded-full ring-2 ring-white ${SWATCH[k]}`} />
          ))}
        </span>
        {c.title}
        <span className="ml-auto text-neutralx-400 transition-transform group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {keys.map((k) => (
          <li key={k} className="flex gap-2.5">
            <span className={`mt-1 h-3 w-3 flex-shrink-0 rounded-full ${SWATCH[k]}`} aria-hidden />
            <span>
              <span className="block font-semibold text-ink">{c.items[k][0]}</span>
              <span className="block text-xs text-neutralx-500">{c.items[k][1]}</span>
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
