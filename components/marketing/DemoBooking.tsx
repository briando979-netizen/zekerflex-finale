"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DEMO_TIME_SLOTS, isSelectableDemoDate } from "@/lib/demo/slots";
import { ontbrekendVeldInDemo } from "@/lib/demo/validatie";
import { meldOntbreekt, meldVerstuurd } from "@/components/analytics/formulier";
import { amsterdamParts } from "@/lib/time/amsterdam";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { vulInMet } from "@/lib/i18n/site";
import { DEMO_TEKSTEN, demoDagKort, demoDatum, demoMaand, ontbrekendInDemoVertaald } from "@/lib/marketing/demo-teksten";

type Step = "date" | "time" | "info" | "done";

// de dagen van de week in de kalenderkop, maandag eerst (0 = zondag)
const KALENDER_DAGEN = [1, 2, 3, 4, 5, 6, 0] as const;

function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function DemoBooking() {
  const tx = useSiteT();
  // De dag van vandaag in Nederlandse tijd, als lokale datum op server én client:
  // de server draait in UTC en zou rond middernacht anders nog de vorige maand tonen (hydratiefout #418).
  const now = useMemo(() => {
    const p = amsterdamParts(new Date());
    return new Date(p.year, p.month - 1, p.day);
  }, []);
  const minMonth = useMemo(() => startOfMonth(now), [now]);
  const maxMonth = useMemo(() => {
    const m = startOfMonth(now);
    m.setMonth(m.getMonth() + 2);
    return m;
  }, [now]);

  const [view, setView] = useState<Date>(minMonth);
  const [step, setStep] = useState<Step>("date");
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", company: "", phone: "", note: "" });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<{ id: string; when: string } | null>(null);

  const cells = useMemo(() => {
    const first = startOfMonth(view);
    const lead = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const out: (string | null)[] = [];
    for (let i = 0; i < lead; i++) out.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      out.push(iso(new Date(view.getFullYear(), view.getMonth(), day)));
    }
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [view]);

  const canPrev = startOfMonth(view) > minMonth;
  const canNext = startOfMonth(view) < maxMonth;

  function pickDate(d: string) {
    setDate(d);
    setTime(null);
    setStep("time");
  }

  async function submit() {
    // De knop staat altijd aan: wie drukt, hoort precies wat er nog ontbreekt (gemeten 14 nov:
    // bezoekers haakten af op dit formulier zonder dat er ooit een melding verscheen).
    const ontbreekt = ontbrekendInDemoVertaald(form, consent, tx);
    if (ontbreekt) {
      setErr(ontbreekt);
      // anoniem meten welk veld de melding veroorzaakte (alleen een code, nooit wat er is ingetypt)
      meldOntbreekt("demo", ontbrekendVeldInDemo(form, consent) ?? "onbekend");
      return;
    }
    if (!date || !time) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, date, time, consent: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data?.error?.message ?? tx(DEMO_TEKSTEN.mislukt));
        return;
      }
      setResult({ id: data.id, when: data.when });
      setStep("done");
      meldVerstuurd("demo");
    } catch {
      setErr(tx(DEMO_TEKSTEN.geenVerbinding));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-hair bg-white shadow-e2">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-hair bg-paper-soft px-6 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-xs font-bold text-white">ZF</span>
        <div>
          <p className="text-sm font-semibold text-ink">{tx(DEMO_TEKSTEN.kop)}</p>
          <p className="text-xs text-neutralx-500">{tx(DEMO_TEKSTEN.sub)}</p>
        </div>
      </div>

      <div className="p-6">
        {step === "date" && (
          <>
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => canPrev && setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
                disabled={!canPrev}
                aria-label={tx(DEMO_TEKSTEN.vorigeMaand)}
                className="grid h-8 w-8 place-items-center rounded-full text-neutralx-500 hover:bg-paper-soft disabled:opacity-30"
              >
                ‹
              </button>
              <p className="font-semibold text-ink">
                {demoMaand(view.getMonth(), tx)} {view.getFullYear()}
              </p>
              <button
                type="button"
                onClick={() => canNext && setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
                disabled={!canNext}
                aria-label={tx(DEMO_TEKSTEN.volgendeMaand)}
                className="grid h-8 w-8 place-items-center rounded-full text-neutralx-500 hover:bg-paper-soft disabled:opacity-30"
              >
                ›
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase tracking-wide text-neutralx-400">
              {KALENDER_DAGEN.map((w) => (
                <div key={w} className="py-1">
                  {demoDagKort(w, tx)}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((c, i) => {
                if (!c) return <div key={i} />;
                const day = Number(c.slice(-2));
                const ok = isSelectableDemoDate(c);
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={!ok}
                    onClick={() => pickDate(c)}
                    className={`aspect-square rounded-lg text-sm transition-colors ${
                      ok
                        ? "font-medium text-ink hover:bg-brand-500 hover:text-white"
                        : "cursor-default text-neutralx-300"
                    } ${date === c ? "bg-brand-500 text-white" : ""}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-neutralx-500">{tx(DEMO_TEKSTEN.kiesWerkdag)}</p>
          </>
        )}

        {step === "time" && date && (
          <>
            <button
              type="button"
              onClick={() => setStep("date")}
              className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
            >
              ‹ {demoDatum(date, tx)}
            </button>
            <p className="text-sm font-semibold text-ink">{tx(DEMO_TEKSTEN.kiesTijd)}</p>
            <p className="text-xs text-neutralx-500">{tx(DEMO_TEKSTEN.tijdzone)}</p>
            <div className="mt-3 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {DEMO_TIME_SLOTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTime(t);
                    setStep("info");
                  }}
                  className={`rounded-lg border py-2 text-sm font-medium transition-colors ${
                    time === t
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-hairstrong text-ink hover:border-brand-500 hover:text-brand-600"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </>
        )}

        {step === "info" && date && time && (
          <>
            <button
              type="button"
              onClick={() => setStep("time")}
              className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"
            >
              ‹ {tx(DEMO_TEKSTEN.datumOmTijd, { datum: demoDatum(date, tx), tijd: time })}
            </button>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-ink">{tx(DEMO_TEKSTEN.voornaam)} *</span>
                <input
                  name="firstName"
                  autoComplete="given-name"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-ink">{tx(DEMO_TEKSTEN.achternaam)} *</span>
                <input
                  name="lastName"
                  autoComplete="family-name"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="text-xs font-semibold text-ink">{tx(DEMO_TEKSTEN.zakelijkEmail)} *</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
              />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold text-ink">{tx(DEMO_TEKSTEN.bedrijfsnaam)} *</span>
                <input
                  name="company"
                  autoComplete="organization"
                  required
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-ink">{tx(DEMO_TEKSTEN.telefoon)}</span>
                <input
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="text-xs font-semibold text-ink">{tx(DEMO_TEKSTEN.onderwerp)}</span>
              <textarea
                rows={3}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="mt-1 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="mt-4 flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-brand-500"
              />
              <span className="text-xs leading-relaxed text-neutralx-600">
                {vulInMet(tx(DEMO_TEKSTEN.akkoord), {
                  privacy: (
                    <Link href="/privacy" className="underline hover:text-ink">
                      {tx(DEMO_TEKSTEN.privacyPolicy)}
                    </Link>
                  ),
                })}
              </span>
            </label>
            {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="btn-primary mt-4 w-full disabled:opacity-60"
            >
              {busy ? tx(DEMO_TEKSTEN.versturen) : tx(DEMO_TEKSTEN.aanvragen)}
            </button>
          </>
        )}

        {step === "done" && result && (
          <div className="py-4 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mintwash">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M5 13l4 4L19 7" stroke="#0A4B3C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-ink">{tx(DEMO_TEKSTEN.ontvangen)}</h3>
            <p className="mt-1.5 text-sm text-neutralx-600">
              {tx(DEMO_TEKSTEN.voorkeur)}
              <br />
              <strong className="text-ink">{date && time ? tx(DEMO_TEKSTEN.datumOmTijd, { datum: demoDatum(date, tx), tijd: time }) : result.when}</strong>.
            </p>
            <p className="mt-2 text-sm text-neutralx-600">
              {tx(DEMO_TEKSTEN.bevestiging)}
            </p>
            <a
              href={`/api/demo/${result.id}/ics`}
              className="btn-ghost mt-5 inline-block text-sm"
            >
              {tx(DEMO_TEKSTEN.agenda)}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
