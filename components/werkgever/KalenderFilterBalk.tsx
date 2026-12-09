import Link from "next/link";
import { fmt, type Dict } from "@/lib/i18n/dictionaries";
import { filterActief, GEEN_FILTER, KALENDER_GROEPEN, kalenderHref, ZOEK_MAX, type KalenderFilter } from "@/lib/werkgever/kalender-filter";

// Zoeken en filteren boven de week (app/werkgever/week) en de maand (app/werkgever/kalender), 9 dec 2026: een gewoon
// GET-formulier zoals het zoekveld van Klussen (app/werkgever/diensten/page.tsx), dus de pagina's blijven servercomponenten.
// De vaste parameters (?w= of ?m=) gaan als verborgen velden mee; "Wissen" houdt alleen die. Met een actief filter zegt een
// regel hoeveel klussen er gevonden zijn. De regels staan in lib/werkgever/kalender-filter.ts.

export function KalenderFilterBalk({
  pad,
  vast,
  filter,
  gevonden,
  c,
}: {
  /** "/werkgever/week" of "/werkgever/kalender" */
  pad: string;
  /** de parameters die bij een zoekopdracht blijven staan ({ w } of { m }) */
  vast: Record<string, string>;
  filter: KalenderFilter;
  /** hoeveel klussen bij het filter passen (in deze week of maand) */
  gevonden: number;
  c: Dict["calendar"];
}) {
  const actief = filterActief(filter);
  return (
    <div className="mb-4">
      <form action={pad} method="get" role="search" className="flex flex-wrap items-center gap-2">
        {Object.entries(vast).map(([naam, waarde]) => (
          <input key={naam} type="hidden" name={naam} value={waarde} />
        ))}
        <label className="sr-only" htmlFor="kalender-zoek">
          {c.zoekPh}
        </label>
        <input
          id="kalender-zoek"
          name="q"
          defaultValue={filter.q}
          placeholder={c.zoekPh}
          maxLength={ZOEK_MAX}
          className="field-input !mt-0 min-w-0 flex-1 basis-48 sm:max-w-sm"
        />
        <label className="sr-only" htmlFor="kalender-status">
          {c.statusLabel}
        </label>
        <select id="kalender-status" name="status" defaultValue={filter.status ?? ""} className="field-input !mt-0 w-auto">
          <option value="">{c.statusAlle}</option>
          {KALENDER_GROEPEN.map((g) => (
            <option key={g} value={g}>
              {c.groep[g]}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-ghost min-h-11 text-sm">
          {c.zoekKnop}
        </button>
        {actief && (
          <Link href={kalenderHref(pad, vast, GEEN_FILTER)} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-neutralx-500 hover:text-ink">
            {c.wissen}
          </Link>
        )}
      </form>
      {actief && (
        <p role="status" className="mt-2 text-sm text-neutralx-600">
          {gevonden === 0 ? c.filterGeen : gevonden === 1 ? c.filterGevondenEen : fmt(c.filterGevonden, { n: gevonden })}
        </p>
      )}
    </div>
  );
}
