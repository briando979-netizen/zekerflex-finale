"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFT } from "@/components/i18n/useFT";
import { REDEN_MAX, isAangepast, redenProbleem } from "@/lib/timesheets/aanpassing";
import { betaaldeMinuten, eerderKlaar, eerderWegVoorIndienen, type EerderWeg, type NaarHuisMarkering } from "@/lib/timesheets/naar-huis";

// Ingediende uren nog aanpassen (26 dec 2026, eigenaar): zolang het bedrijf ze niet goedkeurde, altijd met een reden die het
// bedrijf ziet (lib/timesheets/aanpassing.ts, POST /api/timesheets/<id>/aanpassen). De server beslist of het nog mag.

export function UrenAanpassen({
  timesheetId,
  start: startIn,
  end: endIn,
  breakMinutes,
  gepland,
  naarHuis = null,
}: {
  timesheetId: string;
  /** de ingediende tijden, als datetime-local ("2026-12-28T09:00") */
  start: string;
  end: string;
  breakMinutes: number;
  gepland?: { start: Date; end: Date; breakMinutes: number } | undefined;
  naarHuis?: NaarHuisMarkering | null;
}) {
  const ft = useFT();
  const T = ft.ts;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(startIn);
  const [end, setEnd] = useState(endIn);
  const [breaks, setBreaks] = useState(String(breakMinutes));
  const [reden, setReden] = useState("");
  const [eerderWeg, setEerderWeg] = useState<EerderWeg | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [klaar, setKlaar] = useState(false);

  const pauze = Number(breaks) || 0;
  const eerderGestopt = gepland ? eerderKlaar({ scheduledEnd: gepland.end, end }) : false;
  const bedrijfKoos = naarHuis?.door === "bedrijf";
  const keuze = eerderGestopt ? eerderWegVoorIndienen(naarHuis, eerderWeg ?? undefined) : undefined;
  const betaald = gepland
    ? betaaldeMinuten({ start, end, breakMinutes: pauze, scheduledStart: gepland.start, scheduledEnd: gepland.end, geplandePauze: gepland.breakMinutes, eerderWeg: keuze })
    : Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60_000) - pauze);

  async function verstuur() {
    if (new Date(end) <= new Date(start)) return setError(T.errEndBeforeStart);
    if (!isAangepast({ voor: { start: startIn, end: endIn, pauze: breakMinutes }, na: { start, end, pauze } }) && !keuze) return setError(T.aanpassenNiets);
    if (eerderGestopt && !keuze) return setError(T.naarHuisKies);
    if (betaald <= 0) return setError(T.errNoTime);
    if (redenProbleem(reden)) return setError(T.redenVerplicht);
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/timesheets/${timesheetId}/aanpassen`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actualStart: new Date(start).toISOString(),
          actualEnd: new Date(end).toISOString(),
          breakMinutes: pauze,
          reden: reden.trim(),
          ...(keuze ? { eerderWeg: keuze } : {}),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d?.error?.message ?? T.aanpassenMislukt);
      setKlaar(true);
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (klaar) return <p className="mt-4 rounded-xl bg-ok/10 px-4 py-3 text-sm text-ink">{T.aanpassenGelukt}</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost mt-4 w-full">
        {T.aanpassenKnop}
      </button>
    );
  }
  const field = "field-input";
  return (
    <div className="mt-4 space-y-3 rounded-xl border border-hairstrong p-4">
      <p className="font-semibold text-ink">{T.aanpassenTitel}</p>
      <p className="text-xs text-neutralx-600">{T.aanpassenUitleg}</p>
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
      {eerderGestopt && bedrijfKoos && (
        <p className={`rounded-xl px-4 py-3 text-sm ${naarHuis?.reden === "geen-werk" ? "bg-ok/10 text-ink" : "bg-warn/10 text-ink"}`}>
          {naarHuis?.reden === "geen-werk" ? T.naarHuisDoorBedrijf : T.naarHuisUitzondering}
        </p>
      )}
      {eerderGestopt && !bedrijfKoos && (
        <fieldset>
          <legend className="text-sm font-semibold text-ink">{T.naarHuisVraag}</legend>
          <div className="mt-2 space-y-2">
            {(
              [
                ["bedrijf", T.naarHuisBedrijf],
                ["zelf", T.naarHuisZelf],
              ] as const
            ).map(([id, label]) => (
              <label key={id} className={`flex cursor-pointer gap-3 rounded-xl border px-4 py-3 text-sm ${eerderWeg === id ? "border-brand-500 bg-brand-50" : "border-hairstrong"}`}>
                <input type="radio" name={`aanpassen-eerder-${timesheetId}`} checked={eerderWeg === id} onChange={() => setEerderWeg(id)} className="mt-0.5 accent-brand-500" />
                <span className="font-medium text-ink">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <p className="flex justify-between gap-3 text-sm">
        <span className="text-neutralx-500">{T.worked}</span>
        <span className="font-semibold">{T.hm(Math.floor(betaald / 60), betaald % 60)}</span>
      </p>
      <label className="field-label">
        {T.aanpassenReden} <span className="font-normal text-neutralx-400">{T.verplichtVoorClient}</span>
        <textarea className={field} rows={3} maxLength={REDEN_MAX} value={reden} onChange={(e) => setReden(e.target.value)} placeholder={T.whyPlaceholder} />
      </label>
      {error && (
        <p role="alert" className="text-sm text-crit">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError("");
            setStart(startIn);
            setEnd(endIn);
            setBreaks(String(breakMinutes));
          }}
          disabled={busy}
          className="rounded-xl border border-hairstrong py-3 font-semibold"
        >
          {T.notAfterAll}
        </button>
        <button type="button" onClick={verstuur} disabled={busy} className="btn-primary">
          {busy ? T.sending : T.aanpassenVersturen}
        </button>
      </div>
    </div>
  );
}
