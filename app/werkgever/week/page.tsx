import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { getEmployerCalendarWeek, weekMaandag } from "@/lib/dashboard/employer-calendar";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { PlanningTabs } from "@/components/werkgever/PlanningTabs";
import { KalenderFilterBalk } from "@/components/werkgever/KalenderFilterBalk";
import { WeekKlusVenster } from "@/components/werkgever/WeekKlusVenster";
import { getDict, getLocale } from "@/lib/i18n/server";
import { amsterdamClock, amsterdamDagLabel, amsterdamDayKey } from "@/lib/time/amsterdam";
import { filterKlussen, kalenderHref, leesKalenderFilter } from "@/lib/werkgever/kalender-filter";

export const dynamic = "force-dynamic";

type Param = string | string[] | undefined;

function parseMaandag(w: Param): string {
  const v = Array.isArray(w) ? w[0] : w;
  // een datum die niet bestaat (2026-13-45) gaf eerst een 500 (toISOString op een ongeldige datum)
  if (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`))) return weekMaandag(v);
  return weekMaandag(amsterdamDayKey(new Date()));
}

// Het weekrooster (9 dec 2026): elk kaartje toont de bezetting "x/y" en de status in woorden, en opent bij een klik een klein
// venster met de klus (components/werkgever/WeekKlusVenster.tsx). Zoeken en het statusfilter staan in de URL (?q=&status=,
// naast ?w=; lib/werkgever/kalender-filter.ts) en vorige/volgende houden ze vast.
export default async function WeekPage(props: { searchParams: Promise<{ w?: Param; q?: Param; status?: Param }> }) {
  const searchParams = await props.searchParams;
  const principal = await requirePrincipal();
  const t = await getDict();
  const c = t.calendar;
  // de dag van een klus in de taal van de app, altijd in Nederlandse tijd (lib/time/amsterdam.ts)
  const datumTaal = (await getLocale()) !== "nl" ? "en-GB" : "nl-NL";
  const maandagKey = parseMaandag(searchParams.w);
  const filter = leesKalenderFilter(searchParams);
  const week = await getEmployerCalendarWeek(principal, maandagKey);
  const dagen = week.days.map((d) => ({ ...d, shifts: filterKlussen(d.shifts, filter) }));
  const gevonden = dagen.reduce((n, d) => n + d.shifts.length, 0);

  return (
    <>
      <PaginaKop
        title={c.weekTitle}
        action={
          <Link href="/werkgever/diensten/nieuw" className="btn-primary">
            {c.placeShift}
          </Link>
        }
      />
      <PlanningTabs actief="week" />

      <KalenderFilterBalk pad="/werkgever/week" vast={{ w: week.mondayKey }} filter={filter} gevonden={gevonden} c={c} />

      <div className="mb-4 flex items-center justify-between">
        <Link href={kalenderHref("/werkgever/week", { w: week.prev }, filter)} className="btn-ghost min-h-11 px-3 py-1.5 text-sm sm:min-h-0">
          ← {c.prev}
        </Link>
        <p className="font-display text-lg font-bold text-ink">
          {week.days[0]?.dayNum} – {week.days[6]?.dayNum}{" "}
          {c.months[new Date(week.days[6]?.dayKey ?? maandagKey + "T12:00:00Z").getUTCMonth()] ?? ""}
        </p>
        <Link href={kalenderHref("/werkgever/week", { w: week.next }, filter)} className="btn-ghost min-h-11 px-3 py-1.5 text-sm sm:min-h-0">
          {c.next} →
        </Link>
      </div>

      {/* Op een brede scherm 7 kolommen, op een smalle scrollbaar opzij */}
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={c.weekTitle}>
        <div className="min-w-[480px]">
          {/* Kolomhoofden */}
          <div className="grid grid-cols-7 gap-px rounded-t-xl border border-hair bg-hair text-center text-xs font-semibold text-neutralx-500">
            {dagen.map((d) => (
              <div
                key={d.dayKey}
                className={`py-2 ${d.isToday ? "bg-brand-50 text-brand-700" : "bg-paper-soft"}`}
              >
                {d.dayLabel}
              </div>
            ))}
          </div>
          {/* Dag-kolommen: per klus een kaartje met tijd, titel, bezetting en status in woorden; een klik opent het venster */}
          <div className="grid grid-cols-7 gap-px rounded-b-xl border-x border-b border-hair bg-hair">
            {dagen.map((d) => (
              <div
                key={d.dayKey}
                className={`min-h-[160px] min-w-0 p-1.5 sm:min-h-[200px] sm:p-2 ${d.isToday ? "bg-brand-50/30" : "bg-white"}`}
              >
                {d.shifts.length === 0 ? (
                  <p className="mt-2 text-center text-[10px] text-neutralx-400">–</p>
                ) : (
                  <div className="space-y-1">
                    {d.shifts.map((s) => (
                      <WeekKlusVenster
                        key={s.id}
                        klus={{
                          id: s.id,
                          titel: s.title,
                          begin: amsterdamClock(s.startsAt),
                          tijden: `${amsterdamClock(s.startsAt)} - ${amsterdamClock(s.endsAt)}`,
                          datum: amsterdamDagLabel(d.dayKey, datumTaal),
                          vestiging: s.branch,
                          plaats: s.city ?? "",
                          gevuld: s.filled,
                          plekken: s.positions,
                          status: s.status,
                          reacties: s.reacties,
                          contact: s.contact ?? null,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
