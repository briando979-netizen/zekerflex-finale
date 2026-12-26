"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useInAndroidApp } from "@/components/app/useInAndroidApp";
import { useFT } from "@/components/i18n/useFT";
import { BANK_AAN } from "@/lib/app-mode";
import { ZEKERFLEX_UITZENDER } from "@/lib/uitzend/model";
import { stappenVolgorde, volgendeStap, vorigeStap, type IndienStap } from "@/lib/timesheets/indien-stappen";
import { betaaldeMinuten, eerderKlaar, eerderWegVoorIndienen, type EerderWeg, type NaarHuisMarkering } from "@/lib/timesheets/naar-huis";
import { isAangepast, redenProbleem } from "@/lib/timesheets/aanpassing";
import { UrenAanpassen } from "@/components/app/UrenAanpassen";

// ---------------------------------------------------------------------------
// "Uren invullen" as a short guided flow instead of one long form:
//   1. Heb je deze klus gewerkt?  ja → verder · nee → reden doorgeven
//   2. Kloppen deze uren?        ja → verder · nee → aanpassen
//   3. Extra kosten declareren?  (optioneel, alleen als vooraf afgesproken)
//   4. Beoordeel de opdrachtgever: sterren verplicht (geen Overslaan, wens eigenaar 12 nov), tekst optioneel
//   5. Hoe en hoe snel uitbetalen (niet voor payroll)
//   6. Overzicht → indienen (de beoordeling gaat mee; de server weigert indienen zonder, 422)
// Terug staat bovenaan elke stap na stap 1 en gaat één voor één terug (lib/timesheets/indien-stappen.ts).
// ---------------------------------------------------------------------------

type Speed = "instant" | "threeDay" | "standard";
type Step = IndienStap;

function localValue(date: Date | string) {
  const d = new Date(date);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
const SPEED_ORDER: Speed[] = ["instant", "threeDay", "standard"];
const NOT_WORKED_IDS = ["client_cancelled", "no_show_client", "sick", "other"] as const;

export function TimesheetSubmitForm({
  timesheetId,
  scheduledStart,
  scheduledEnd,
  breakMinutes,
  status,
  clientName,
  payoutSpeed = "standard",
  payroll = false,
  hourlyRateCents = 0,
  gpsBacked = false,
  earningsToBank = false,
  fastPay = false,
  termsAccepted = false,
  gepland,
  naarHuis = null,
}: {
  timesheetId: string;
  scheduledStart: Date;
  scheduledEnd: Date;
  breakMinutes: number;
  status: string;
  clientName: string;
  payoutSpeed?: Speed;
  payroll?: boolean;
  hourlyRateCents?: number;
  /** start/end come from GPS check-in/out */
  gpsBacked?: boolean;
  earningsToBank?: boolean;
  /** this client offers 1-minute / 3-day payout (credit-checked) */
  fastPay?: boolean;
  /** the worker already accepted the overdrachtsvoorwaarden */
  termsAccepted?: boolean;
  /** de geplande tijden en pauze van de klus, voor "eerder naar huis gestuurd" (lib/timesheets/naar-huis.ts) */
  gepland?: { start: Date; end: Date; breakMinutes: number };
  /** wat het bedrijf vastlegde met "Eerder naar huis sturen" */
  naarHuis?: NaarHuisMarkering | null;
}) {
  const ft = useFT();
  const T = ft.ts;
  const euro = (c: number) => new Intl.NumberFormat(ft.intl, { style: "currency", currency: "EUR" }).format(c / 100);
  const hhmm = (v: string) => new Date(v).toLocaleString(ft.intl, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  // Android app: only the standard payout — fast payout and ZekerFlex Bank are
  // web-only financial features (lib/app-mode.ts).
  const inApp = useInAndroidApp() === true;
  // ZekerFlex Bank staat uit (lib/app-mode.ts, BANK_AAN): geen keuze "op de bank", altijd de eigen IBAN
  const geenBank = inApp || !BANK_AAN;
  const SPEEDS = SPEED_ORDER.filter((s) => !inApp || s === "standard").map((speed) => ({ speed, ...T.speeds[speed] }));
  const NOT_WORKED = NOT_WORKED_IDS.map((id) => ({ id, label: T.notWorked[id] ?? id }));
  const [step, setStep] = useState<Step>("worked");
  const [start, setStart] = useState(localValue(scheduledStart));
  const [end, setEnd] = useState(localValue(scheduledEnd));
  const [breaks, setBreaks] = useState(String(breakMinutes));
  const [editHours, setEditHours] = useState(false);
  const [note, setNote] = useState("");
  const [extraOn, setExtraOn] = useState(false);
  const [extraAmount, setExtraAmount] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [speed, setSpeed] = useState<Speed>(fastPay ? payoutSpeed : "standard");
  const [terms, setTerms] = useState(termsAccepted);
  const [toBank, setToBank] = useState(earningsToBank);
  useEffect(() => {
    if (inApp) setSpeed("standard");
  }, [inApp]);
  const [notWorkedReason, setNotWorkedReason] = useState("");
  const [notWorkedNote, setNotWorkedNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | "submitted" | "notWorked">(status !== "DRAFT" ? "submitted" : null);
  const [error, setError] = useState("");

  const minutes = Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000) - (Number(breaks) || 0));
  // Eerder klaar dan gepland: stuurde het bedrijf je naar huis, dan de geplande uren (100%). Koos het bedrijf dat met de knop,
  // dan staat de keuze vast; anders kiest de werker (lib/timesheets/naar-huis.ts, dezelfde regel als de server).
  const [eerderWeg, setEerderWeg] = useState<EerderWeg | null>(null);
  const eerderGestopt = gepland ? eerderKlaar({ scheduledEnd: gepland.end, end }) : false;
  const bedrijfKoos = naarHuis?.door === "bedrijf";
  const keuze = eerderGestopt ? eerderWegVoorIndienen(naarHuis, eerderWeg ?? undefined) : undefined;
  const betaald = gepland
    ? betaaldeMinuten({
        start,
        end,
        breakMinutes: Number(breaks) || 0,
        scheduledStart: gepland.start,
        scheduledEnd: gepland.end,
        geplandePauze: gepland.breakMinutes,
        eerderWeg: keuze,
      })
    : minutes;
  const extraCents = extraOn ? Math.round(Number(extraAmount.replace(",", ".")) * 100) || 0 : 0;
  const grossCents = Math.round((betaald / 60) * hourlyRateCents);
  // Andere uren dan ingecheckt of gepland: de reden is dan verplicht, want de opdrachtgever ziet hem (lib/timesheets/aanpassing.ts)
  const gewijzigd = isAangepast({ voor: { start: scheduledStart, end: scheduledEnd, pauze: breakMinutes }, na: { start, end, pauze: Number(breaks) || 0 } });
  const order = stappenVolgorde(payroll);
  const idx = order.indexOf(step);
  const next = () => setStep(volgendeStap(order, step));
  const vorige = vorigeStap(order, step);
  // alles wat al is ingevuld blijft staan (het zit in de staat van dit formulier); alleen de foutmelding gaat weg
  const back = () => {
    if (!vorige) return;
    setError("");
    setStep(vorige);
  };

  function validHours(): string | null {
    if (new Date(end) <= new Date(start)) return T.errEndBeforeStart;
    if (eerderGestopt && !keuze) return T.naarHuisKies;
    if (gewijzigd && redenProbleem(note)) return T.redenVerplicht;
    if (betaald <= 0) return T.errNoTime;
    if (minutes > 16 * 60) return T.errTooLong;
    return null;
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      if (!payroll) {
        const pr = await fetch("/api/me/payout", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ speed, ...(speed !== "standard" && terms && !termsAccepted ? { acceptTerms: true } : {}) }) });
        if (!pr.ok) {
          const d = await pr.json().catch(() => ({}));
          throw new Error(d?.error?.message ?? T.errSavePayout);
        }
        if (toBank !== earningsToBank) {
          await fetch("/api/me/bank/payout-destination", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ destination: toBank ? "bank" : "iban" }) }).catch(() => undefined);
        }
      }
      const response = await fetch(`/api/timesheets/${timesheetId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actualStart: new Date(start).toISOString(),
          actualEnd: new Date(end).toISOString(),
          breakMinutes: Number(breaks) || 0,
          ...(note ? { note } : {}),
          ...(keuze ? { eerderWeg: keuze } : {}),
          ...(extraCents > 0 ? { extraCostsCents: extraCents, extraCostsNote: extraNote.trim() } : {}),
          review: { rating, text: reviewText },
        }),
      });
      const d = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(d?.error?.message ?? T.errSubmit);
      setDone("submitted");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function reportNotWorked() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/timesheets/${timesheetId}/not-worked`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: notWorkedReason, note: notWorkedNote }) }).catch(() => null);
    const d = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setError(d?.error?.message ?? T.errReport);
    setDone("notWorked");
  }

  if (done === "notWorked") {
    return (
      <section className="surface p-5">
        <p className="eyebrow">{T.reportedEyebrow}</p>
        <h2 className="mt-2 font-display text-xl font-bold">{T.reportedTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutralx-600">{T.reportedBody(clientName)}</p>
        <Link href="/dashboard/diensten" className="btn-primary mt-5 w-full">
          {T.toMyJobs}
        </Link>
      </section>
    );
  }

  if (done === "submitted") {
    return (
      <section className="surface p-5">
        <p className="eyebrow">{T.submittedEyebrow}</p>
        <h2 className="mt-2 font-display text-xl font-bold">{T.submittedTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-neutralx-600">
          {payroll
            ? T.submittedPayroll(clientName)
            : T.submittedFreelance(clientName, speed === "instant" ? T.whenInstant : speed === "threeDay" ? T.whenThreeDay : T.whenClient, toBank ? T.whereBank : T.whereIban)}
        </p>
        <div className="mt-6 space-y-2">
          {/* loonstroken bij ZekerFlex alleen als ZekerFlex zelf verloont (lib/uitzend/model.ts); anders geeft het uitzendbureau ze */}
          {(!payroll || ZEKERFLEX_UITZENDER) && (
            <Link href={payroll ? "/dashboard/verloning" : "/dashboard/uitbetalingen"} className="btn-ghost w-full">
              {payroll ? T.viewPayslips : T.payoutsAndAdvance}
            </Link>
          )}
          <Link href="/dashboard/diensten" className="btn-primary w-full">
            {T.toMyJobs}
          </Link>
        </div>
        {/* nog niet goedgekeurd: aanpassen mag, met een reden (de server beslist of het nog kan) */}
        {(status === "SUBMITTED" || status === "DRAFT") && (
          <UrenAanpassen timesheetId={timesheetId} start={start} end={end} breakMinutes={Number(breaks) || 0} gepland={gepland} naarHuis={naarHuis} />
        )}
      </section>
    );
  }

  const field = "field-input";
  const yesNo = (yes: () => void, no: () => void, yesLabel = T.yes, noLabel = T.no) => (
    <div className="mt-5 grid grid-cols-2 gap-3">
      <button type="button" onClick={no} className="rounded-xl border border-hairstrong py-3 text-base font-semibold text-ink hover:bg-paper-soft">
        {noLabel}
      </button>
      <button type="button" onClick={yes} className="rounded-xl bg-brand-500 py-3 text-base font-semibold text-white">
        {yesLabel}
      </button>
    </div>
  );

  return (
    <section className="surface p-5">
      {/* progress */}
      {step !== "notWorked" && (
        <div className="mb-4 flex gap-1" aria-hidden>
          {order.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-brand-500" : "bg-paper-soft"}`} />
          ))}
        </div>
      )}
      {vorige && (
        <button type="button" onClick={back} className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-neutralx-500 hover:text-brand-600">
          <span aria-hidden>←</span> {T.back}
        </button>
      )}

      {step === "worked" && (
        <>
          <p className="eyebrow">{T.step(1)}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.workedQ}</h2>
          <p className="mt-2 text-sm text-neutralx-600">{T.at(clientName)}</p>
          {yesNo(next, () => setStep("notWorked"), T.yesWorked, T.no)}
        </>
      )}

      {step === "notWorked" && (
        <>
          <p className="eyebrow">{T.notWorkedEyebrow}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.whatHappened}</h2>
          <div className="mt-4 space-y-2">
            {NOT_WORKED.map((r) => (
              <label key={r.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm ${notWorkedReason === r.id ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}>
                <input type="radio" name="nw" checked={notWorkedReason === r.id} onChange={() => setNotWorkedReason(r.id)} className="accent-brand-500" />
                {r.label}
              </label>
            ))}
          </div>
          <textarea className={`${field} mt-3`} rows={3} maxLength={500} value={notWorkedNote} onChange={(e) => setNotWorkedNote(e.target.value)} placeholder={T.notePlaceholder} />
          {error && <p role="alert" className="mt-2 text-sm text-crit">{error}</p>}
          <button type="button" disabled={!notWorkedReason || busy} onClick={reportNotWorked} className="btn-primary mt-4 w-full disabled:opacity-50">
            {busy ? T.sending : T.report}
          </button>
        </>
      )}

      {step === "hours" && (
        <>
          <p className="eyebrow">{T.step(2)}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.hoursQ}</h2>
          <div className="mt-4 rounded-xl bg-paper-soft p-4 text-sm">
            <p className="flex justify-between gap-3">
              <span className="text-neutralx-500">{T.start}</span>
              <span className="font-semibold">{hhmm(start)}</span>
            </p>
            <p className="mt-1 flex justify-between gap-3">
              <span className="text-neutralx-500">{T.end}</span>
              <span className="font-semibold">{hhmm(end)}</span>
            </p>
            <p className="mt-1 flex justify-between gap-3">
              <span className="text-neutralx-500">{T.pause}</span>
              <span className="font-semibold">{breaks || 0} {T.min}</span>
            </p>
            <p className="mt-2 flex justify-between gap-3 border-t border-hair pt-2">
              <span className="text-neutralx-500">{T.worked}</span>
              <span className="font-semibold">
                {T.hm(Math.floor(minutes / 60), minutes % 60)}{hourlyRateCents ? ` · ${euro(grossCents)} ${T.gross}` : ""}
              </span>
            </p>
            {betaald > minutes && (
              <p className="mt-1 flex justify-between gap-3">
                <span className="text-neutralx-500">{T.naarHuisBetaald}</span>
                <span className="font-semibold text-ok">{T.hm(Math.floor(betaald / 60), betaald % 60)}</span>
              </p>
            )}
            {gpsBacked && <p className="mt-2 text-xs text-ok">{T.gpsBacked}</p>}
          </div>
          {eerderGestopt && bedrijfKoos && (
            <p className={`mt-3 rounded-xl px-4 py-3 text-sm ${naarHuis?.reden === "geen-werk" ? "bg-ok/10 text-ink" : "bg-warn/10 text-ink"}`}>
              {naarHuis?.reden === "geen-werk" ? T.naarHuisDoorBedrijf : T.naarHuisUitzondering}
            </p>
          )}
          {eerderGestopt && !bedrijfKoos && (
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold text-ink">{T.naarHuisVraag}</legend>
              <div className="mt-2 space-y-2">
                {(
                  [
                    ["bedrijf", T.naarHuisBedrijf, T.naarHuisBedrijfUitleg],
                    ["zelf", T.naarHuisZelf, T.naarHuisZelfUitleg],
                  ] as const
                ).map(([id, label, uitleg]) => (
                  <label
                    key={id}
                    className={`flex cursor-pointer gap-3 rounded-xl border px-4 py-3 text-sm ${eerderWeg === id ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}
                  >
                    <input
                      type="radio"
                      name="eerder-weg"
                      checked={eerderWeg === id}
                      onChange={() => {
                        setEerderWeg(id);
                        setError("");
                      }}
                      className="mt-0.5 accent-brand-500"
                    />
                    <span>
                      <span className="block font-medium text-ink">{label}</span>
                      <span className="mt-0.5 block text-xs text-neutralx-600">{uitleg}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {!editHours ? (
            yesNo(
              () => {
                const e = validHours();
                if (e) return setError(e);
                setError("");
                next();
              },
              () => setEditHours(true),
              T.yesCorrect,
              T.noAdjust,
            )
          ) : (
            <div className="mt-4 space-y-3">
              <label className="field-label">
                {T.startTime}
                <input type="datetime-local" className={field} value={start} onChange={(e) => setStart(e.target.value)} />
              </label>
              <label className="field-label">
                {T.endTime}
                <input type="datetime-local" className={field} value={end} onChange={(e) => setEnd(e.target.value)} />
              </label>
              <label className="field-label">
                {T.breakMinutes}
                <input type="number" min="0" max="240" className={field} value={breaks} onChange={(e) => setBreaks(e.target.value)} />
              </label>
              <label className="field-label">
                {T.whyDifferent} <span className="font-normal text-neutralx-400">{gewijzigd ? T.verplichtVoorClient : T.forClient}</span>
                <textarea className={field} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={T.whyPlaceholder} />
              </label>
              {error && <p role="alert" className="text-sm text-crit">{error}</p>}
              <button
                type="button"
                onClick={() => {
                  const e = validHours();
                  if (e) return setError(e);
                  setError("");
                  next();
                }}
                className="btn-primary w-full"
              >
                {T.next}
              </button>
            </div>
          )}
          {error && !editHours && <p role="alert" className="mt-2 text-sm text-crit">{error}</p>}
        </>
      )}

      {step === "extra" && (
        <>
          <p className="eyebrow">{T.step(3)}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.extraQ}</h2>
          <p className="mt-2 text-sm text-neutralx-600">{T.extraBody(clientName)}</p>
          {!extraOn ? (
            yesNo(() => setExtraOn(true), next, T.yesDeclare, T.no)
          ) : (
            <div className="mt-4 space-y-3">
              <label className="field-label">
                {T.amountInclVat}
                <input inputMode="decimal" className={field} value={extraAmount} onChange={(e) => setExtraAmount(e.target.value)} placeholder="0,00" />
              </label>
              <label className="field-label">
                {T.whatFor}
                <textarea className={field} rows={2} maxLength={300} value={extraNote} onChange={(e) => setExtraNote(e.target.value)} placeholder={T.whatForPlaceholder} />
              </label>
              {error && <p role="alert" className="text-sm text-crit">{error}</p>}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setExtraOn(false);
                    setError("");
                    next();
                  }}
                  className="rounded-xl border border-hairstrong py-3 font-semibold"
                >
                  {T.notAfterAll}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (extraCents <= 0) return setError(T.errAmount);
                    if (!extraNote.trim()) return setError(T.errDescribe);
                    setError("");
                    next();
                  }}
                  className="btn-primary"
                >
                  {T.next}
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {step === "review" && (
        <>
          <p className="eyebrow">{T.step(4)}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.reviewQ(clientName)}</h2>
          <div className="mt-4 flex justify-center gap-2 text-4xl">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} className={n <= rating ? "text-amber-500" : "text-neutralx-300"} aria-label={T.stars(n)}>
                ★
              </button>
            ))}
          </div>
          {rating > 0 && <textarea className={`${field} mt-3`} rows={2} maxLength={500} value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder={T.reviewPlaceholder} />}
          {rating === 0 && <p className="mt-2 text-center text-sm font-medium text-warn">{T.reviewRequired}</p>}
          <p className="mt-2 text-center text-xs text-neutralx-500">{T.reviewHint}</p>
          <button type="button" disabled={rating === 0} onClick={next} className="btn-primary mt-4 w-full disabled:opacity-50">
            {T.next}
          </button>
        </>
      )}

      {step === "payout" && (
        <>
          <p className="eyebrow">{T.step(5)}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.payoutQ}</h2>
          {!fastPay && !inApp && (
            <p className="mt-3 rounded-xl bg-paper-soft px-3 py-2 text-xs text-neutralx-600">
              {T.noFastPay(clientName)}
            </p>
          )}
          <div className="mt-4 space-y-2">
            {SPEEDS.map((o) => {
              const locked = o.speed !== "standard" && !fastPay;
              return (
                <label key={o.speed} className={`flex gap-3 rounded-xl border px-4 py-3 ${locked ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${speed === o.speed ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}>
                  <input type="radio" name="speed" disabled={locked} checked={speed === o.speed} onChange={() => setSpeed(o.speed)} className="mt-1 accent-brand-500" />
                  <span>
                    <span className="block text-sm font-semibold text-ink">
                      {o.title}
                      {locked && <span className="ml-1 text-xs font-normal text-neutralx-400">{T.notThisClient}</span>}
                    </span>
                    <span className="block text-xs leading-relaxed text-neutralx-500">{o.body}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {speed !== "standard" && !termsAccepted && (
            <label className="mt-3 flex items-start gap-2 rounded-xl border border-hair bg-paper-soft/60 p-3 text-xs text-neutralx-700">
              <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 accent-brand-500" />
              <span>
                {T.termsBefore} <a href="/voorwaarden/snelle-uitbetaling" target="_blank" className="font-semibold underline">{T.termsLink}</a>{T.termsAfter}
              </span>
            </label>
          )}
          {!geenBank && <p className="mt-4 text-sm font-semibold text-ink">{T.whereTo}</p>}
          <div className={`mt-2 grid grid-cols-2 gap-2 ${geenBank ? "hidden" : ""}`}>
            <button type="button" onClick={() => setToBank(true)} className={`rounded-xl border px-3 py-3 text-left text-sm ${toBank ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}>
              <span className="block font-semibold">{T.bankTitle}</span>
              <span className="block text-xs text-neutralx-500">{T.bankBody}</span>
            </button>
            <button type="button" onClick={() => setToBank(false)} className={`rounded-xl border px-3 py-3 text-left text-sm ${!toBank ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}>
              <span className="block font-semibold">{T.ibanTitle}</span>
              <span className="block text-xs text-neutralx-500">{T.ibanBody}</span>
            </button>
          </div>
          <button type="button" disabled={speed !== "standard" && !termsAccepted && !terms} onClick={next} className="btn-primary mt-4 w-full disabled:opacity-50">
            {T.next}
          </button>
        </>
      )}

      {step === "confirm" && (
        <>
          <p className="eyebrow">{T.lastStep}</p>
          <h2 className="mt-2 font-display text-xl font-bold">{T.checkSubmit}</h2>
          <dl className="mt-4 divide-y divide-hair rounded-xl border border-hair text-sm">
            <Row label={T.worked} value={T.workedValue(hhmm(start), new Date(end).toLocaleTimeString(ft.intl, { hour: "2-digit", minute: "2-digit" }), String(breaks || 0))} />
            <Row label={T.rowHours} value={`${T.hm(Math.floor(betaald / 60), betaald % 60)}${hourlyRateCents ? ` · ${euro(grossCents)} ${T.gross}` : ""}`} />
            {extraCents > 0 && <Row label={T.rowExtra} value={`${euro(extraCents)} — ${extraNote}`} />}
            <Row label={T.rowReview} value={"★".repeat(rating)} />
            {!payroll && <Row label={T.rowPayout} value={inApp ? SPEEDS[0]!.title : `${SPEEDS.find((s) => s.speed === speed)!.title} · ${toBank ? "ZekerFlex Bank" : T.ownIban}`} />}
          </dl>
          {payroll && <p className="mt-3 text-xs text-neutralx-500">{T.payrollPayLine}</p>}
          {error && <p role="alert" className="mt-3 text-sm text-crit">{error}</p>}
          <button type="button" disabled={busy} onClick={submit} className="btn-primary mt-4 w-full disabled:opacity-60">
            {busy ? T.submitting : T.submit}
          </button>
        </>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2.5">
      <dt className="text-neutralx-500">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
