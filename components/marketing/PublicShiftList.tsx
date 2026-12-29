import Link from "next/link";
import type { PublicShift } from "@/lib/public-shifts";

const TZ = "Europe/Amsterdam";
const rate = (c: number) => `€ ${(c / 100).toFixed(2).replace(".", ",")}`;

// De woorden in de kaart per taal (29 dec 2026): de stadspagina's in het Duits en Engels (lib/seo-buitenland-stad.ts) tonen
// dezelfde lijst, maar niet met "/uur" en "plekken". Standaard Nederlands, zoals altijd.
type LijstTaal = "nl" | "de" | "en";
const WOORDEN: Record<LijstTaal, { locale: string; perUur: string; plekken: string; viaUitzend: string }> = {
  nl: { locale: "nl-NL", perUur: "/uur", plekken: "plekken", viaUitzend: "via uitzendbureau, geen KVK nodig" },
  de: { locale: "de-DE", perUur: "/Std.", plekken: "Plätze", viaUitzend: "über Zeitarbeitsfirma, keine KVK nötig" },
  en: { locale: "en-GB", perUur: "/hour", plekken: "places", viaUitzend: "via an agency, no KVK needed" },
};
const day = (d: Date, locale: string) => d.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
const time = (d: Date, locale: string) => d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** Open klussen as a plain, crawlable list (server-rendered links, no JS needed). */
export function PublicShiftList({ shifts, empty, taal = "nl" }: { shifts: PublicShift[]; empty: string; taal?: LijstTaal }) {
  const w = WOORDEN[taal];
  if (shifts.length === 0) {
    return <p className="rounded-2xl border border-hair bg-white p-6 text-sm text-neutralx-600">{empty}</p>;
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {shifts.map((s) => (
        <li key={s.id}>
          <Link
            href={`/klussen/${s.id}`}
            className="block h-full rounded-2xl border border-hair bg-white p-5 transition hover:border-brand-500 hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-base font-bold leading-snug text-ink">{s.title}</h3>
              <span className="whitespace-nowrap rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                {rate(s.hourlyRateCents)}
                {w.perUur}
              </span>
            </div>
            <p className="mt-1 text-sm text-neutralx-600">
              {s.company} · {s.city}
            </p>
            <p className="mt-3 text-xs text-neutralx-500">
              {day(s.startsAt, w.locale)} · {time(s.startsAt, w.locale)}–{time(s.endsAt, w.locale)}
              {s.positions > 1 ? ` · ${s.positions} ${w.plekken}` : ""}
              {s.viaUitzendbureau ? ` · ${w.viaUitzend}` : ""}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
