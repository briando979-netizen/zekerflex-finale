"use client";

import { useEffect, useState } from "react";
import { AreaChart } from "@/components/admin/charts";
import { money } from "@/components/app/ui";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt, type Dict } from "@/lib/i18n/dictionaries";

interface Stats {
  spentCents: number;
  spentChangePct: number;
  workedHours: number;
  activeWorkersToday: number;
  fillRate: number;
  shiftsFilled: number;
  shiftsTotal: number;
  hoursToApprove: number;
  series: { date: string; spentCents: number; hours: number }[];
  activity: { at: string; text: string }[];
}

function timeAgo(iso: string, t: Dict["startCijfers"]): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  if (m < 1) return t.zojuist;
  if (m < 60) return fmt(t.minGeleden, { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return fmt(t.uurGeleden, { n: h });
  return fmt(t.dagGeleden, { n: Math.floor(h / 24) });
}

function Kpi({ label, value, sub, tone = "neutral" }: { label: string; value: string; sub?: React.ReactNode; tone?: "up" | "down" | "neutral" }) {
  return (
    <div className="rounded-xl border border-hair bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
      <p className="text-xs font-medium text-neutralx-500">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink">{value}</p>
      {sub && <p className={`mt-1 text-xs ${tone === "up" ? "text-brand-700" : tone === "down" ? "text-crit" : "text-neutralx-500"}`}>{sub}</p>}
    </div>
  );
}

export function EmployerDashboardHero() {
  const t = useT().startCijfers;
  const [s, setS] = useState<Stats | null>(null);

  useEffect(() => {
    let on = true;
    const load = () =>
      fetch("/api/werkgever/dashboard", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => on && d && setS(d))
        .catch(() => undefined);
    load();
    const timer = setInterval(load, 60_000);
    return () => {
      on = false;
      clearInterval(timer);
    };
  }, []);

  if (!s) return <div className="mb-6 h-40 animate-pulse rounded-xl bg-paper-soft" />;

  return (
    <section className="mb-8 space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t.uitgegeven} value={money(s.spentCents)} tone={s.spentChangePct >= 0 ? "neutral" : "up"} sub={<>{s.spentChangePct >= 0 ? "▲" : "▼"} {fmt(t.tovVorige, { pct: Math.abs(s.spentChangePct) })}</>} />
        <Kpi label={t.gewerkteUren} value={fmt(t.uren, { n: s.workedHours })} sub={fmt(t.vandaagAanWerk, { n: s.activeWorkersToday })} />
        <Kpi label={t.bezetting} value={`${(s.fillRate * 100).toFixed(0)}%`} sub={fmt(t.klussenVol, { vol: s.shiftsFilled, totaal: s.shiftsTotal })} />
        <Kpi label={t.teKeuren} value={String(s.hoursToApprove)} tone={s.hoursToApprove === 0 ? "up" : "down"} sub={s.hoursToApprove === 0 ? t.bijgewerkt : t.wachten} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="min-w-0 rounded-xl border border-hair bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06)] lg:col-span-2">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <p className="min-w-0 text-sm font-semibold text-ink">{t.grafiek}</p>
            <p className="flex-shrink-0 text-xs text-neutralx-400">{t.dagelijks}</p>
          </div>
          <AreaChart data={s.series.map((d) => d.spentCents / 100)} height={150} labels={s.series.map((d) => d.date.slice(5))} />
        </div>

        <div className="rounded-xl border border-hair bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.06)]">
          <p className="mb-3 text-sm font-semibold text-ink">{t.activiteit}</p>
          {s.activity.length === 0 ? (
            <p className="text-xs text-neutralx-400">{t.geenActiviteit}</p>
          ) : (
            <ul className="space-y-2.5">
              {s.activity.map((a, i) => (
                <li key={i} className="flex gap-2 text-xs">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  <span className="min-w-0">
                    <span className="text-ink">{a.text}</span>
                    <span className="block text-neutralx-400">{timeAgo(a.at, t)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
