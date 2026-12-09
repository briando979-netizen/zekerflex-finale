import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { getEmployerCalendarMonth } from "@/lib/dashboard/employer-calendar";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { ColorLegend } from "@/components/app/ColorLegend";
import { PlanningTabs } from "@/components/werkgever/PlanningTabs";
import { KalenderFilterBalk } from "@/components/werkgever/KalenderFilterBalk";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/dictionaries";
import { samenTitel } from "@/lib/werkgever/samen-titel";
import { amsterdamParts } from "@/lib/time/amsterdam";
import { filterKlussen, groepVanStatus, kalenderHref, leesKalenderFilter, toonVanStatus } from "@/lib/werkgever/kalender-filter";

export const dynamic = "force-dynamic";

type Param = string | string[] | undefined;

function parseMonth(mRuw: Param): { y: number; mo: number } {
  const m = Array.isArray(mRuw) ? mRuw[0] : mRuw;
  if (m && /^\d{4}-\d{2}$/.test(m)) {
    const [y, mo] = m.split("-").map(Number) as [number, number];
    if (y >= 2000 && y <= 2100 && mo >= 1 && mo <= 12) return { y, mo: mo - 1 };
  }
  const now = amsterdamParts(new Date()); // this month in Dutch time (server runs in UTC)
  return { y: now.year, mo: now.month - 1 };
}

const key = (y: number, m: number) => `${y}-${String(m + 1).padStart(2, "0")}`;

// Zoeken en het statusfilter (9 dec 2026) staan in de URL (?q=&status=, naast ?m=; lib/werkgever/kalender-filter.ts) en
// vorige/volgende houden ze vast. Vanaf sm toont elk kaartje ook de bezetting "x/y" en de status in woorden.
export default async function KalenderPage(
  props: {
    searchParams: Promise<{ m?: Param; q?: Param; status?: Param }>;
  }
) {
  const searchParams = await props.searchParams;
  const principal = await requirePrincipal();
  const t = await getDict();
  const localeTag = (await getLocale()) !== "nl" ? "en-GB" : "nl-NL";
  // met de vlag heet de ingang in het menu "Planning" (Kalender is dan een tabblad eronder): de titel zegt hetzelfde
  const titel = await samenTitel("planning", t.calendar.title);
  const { y, mo } = parseMonth(searchParams.m);
  const filter = leesKalenderFilter(searchParams);
  const cal = await getEmployerCalendarMonth(principal, y, mo);
  const cellen = cal.weeks.flat().map((cell) => ({ ...cell, shifts: filterKlussen(cell.shifts, filter) }));
  // alleen de klussen van deze maand tellen (het rooster toont ook dagen van de vorige en volgende maand), zoals cal.total
  const gevonden = cellen.reduce((n, cell) => n + (cell.inMonth ? cell.shifts.length : 0), 0);
  const statusKort = (status: string): string => {
    const groep = groepVanStatus(status);
    return groep ? t.calendar.groep[groep] : ((t.shiftStatus as Record<string, string>)[status] ?? status);
  };

  return (
    <>
      <PaginaKop
        title={titel}
        eyebrow={t.calendar.eyebrow}
        subtitle={fmt(cal.total === 1 ? t.calendar.subtitleOne : t.calendar.subtitle, {
          n: cal.total,
          month: cal.label.toLowerCase(),
        })}
        action={
          <Link href="/werkgever/diensten/nieuw" className="btn-primary">
            {t.calendar.placeShift}
          </Link>
        }
      />
      <PlanningTabs actief="kalender" />

      <KalenderFilterBalk pad="/werkgever/kalender" vast={{ m: key(cal.year, cal.month) }} filter={filter} gevonden={gevonden} c={t.calendar} />

      <div className="mb-4 flex items-center justify-between">
        <Link
          href={kalenderHref("/werkgever/kalender", { m: key(cal.prev.y, cal.prev.m) }, filter)}
          className="btn-ghost min-h-11 px-3 py-1.5 text-sm sm:min-h-0"
        >
          ← {t.calendar.prev}
        </Link>
        <p className="font-display text-lg font-bold text-ink">{cal.label}</p>
        <Link
          href={kalenderHref("/werkgever/kalender", { m: key(cal.next.y, cal.next.m) }, filter)}
          className="btn-ghost min-h-11 px-3 py-1.5 text-sm sm:min-h-0"
        >
          {t.calendar.next} →
        </Link>
      </div>

      {/* Op een telefoon past de hele maand: smallere cellen, per klus alleen de begintijd (de naam, bezetting en status staan
          voor schermlezers in de link). Tussen sm en 720 px schuift de maand opzij, met het toetsenbord bereikbaar. */}
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={t.calendar.maandRegio}>
        <div className="sm:min-w-[720px]">
          <div className="grid grid-cols-7 gap-px rounded-t-xl border border-hair bg-hair text-center text-xs font-semibold uppercase tracking-wide text-neutralx-500">
            {t.calendar.weekdays.map((d) => (
              <div key={d} className="bg-paper-soft py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px rounded-b-xl border-x border-b border-hair bg-hair">
            {cellen.map((cell, i) => (
              <div
                key={i}
                className={`min-h-[72px] min-w-0 bg-white p-1 sm:min-h-[104px] sm:p-1.5 ${cell.inMonth ? "" : "bg-paper-soft/60"}`}
              >
                <div
                  className={`mb-1 text-right text-xs ${
                    cell.isToday
                      ? "mx-auto grid h-5 w-5 place-items-center rounded-full bg-brand-500 font-bold text-white"
                      : cell.inMonth
                        ? "font-semibold text-neutralx-700"
                        : // de dagen van de vorige en volgende maand: lichter dan de eigen maand maar goed leesbaar (was 1,9:1)
                          "text-neutralx-500"
                  }`}
                >
                  {cell.day}
                </div>
                <div className="space-y-1">
                  {cell.shifts.slice(0, 3).map((s) => (
                    <Link
                      key={s.id}
                      href={`/werkgever/diensten/${s.id}`}
                      className={`relative block rounded px-1 py-1 text-[11px] font-medium sm:px-1.5 ${toonVanStatus(s.status)}`}
                      title={`${s.title} · ${s.branch} · ${s.filled}/${s.positions} · ${statusKort(s.status)}`}
                    >
                      <span className="block truncate">
                        {s.startsAt.toLocaleTimeString(localeTag, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" })}{" "}
                        <span className="sr-only sm:not-sr-only">{s.title}</span>
                      </span>
                      {/* vanaf sm een tweede regel (naar YoungOnes): bezetting, de status in woorden en open reacties, "0/1 · Open · 3 reacties".
                          Op een telefoon is er alleen ruimte voor de begintijd; de regel staat er dan voor schermlezers. */}
                      <span className="sr-only sm:not-sr-only sm:mt-0.5 sm:flex sm:flex-wrap sm:items-center sm:gap-x-1 sm:text-[10px]">
                        <span className="num font-semibold">{s.filled}/{s.positions}</span>
                        <span aria-hidden>·</span>
                        <span>{statusKort(s.status)}</span>
                        {s.reacties > 0 && (
                          <span className="num rounded-full bg-white/80 px-1 font-bold text-ink">
                            {s.reacties === 1 ? t.calendar.reactiesEen : fmt(t.calendar.reacties, { n: s.reacties })}
                          </span>
                        )}
                      </span>
                    </Link>
                  ))}
                  {cell.shifts.length > 3 && (
                    <p className="truncate px-1 text-[10px] text-neutralx-400 sm:px-1.5">{fmt(t.calendar.more, { n: cell.shifts.length - 3 })}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-xs text-neutralx-500">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-warn/40" /> {t.calendar.legendOpen}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-plan/50" /> {t.calendar.legendFilled}</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-hairstrong" /> {t.calendar.legendDone}</span>
      </div>
      <ColorLegend only={["plan", "wait", "do", "money", "trust", "problem"]} className="mt-4" />
    </>
  );
}
