"use client";

import { useState, useTransition } from "react";
import { approveTimesheetAction, requestManualReviewAction, herinnerWerkerAction } from "@/app/werkgever/uren/actions";
import { useToast } from "@/components/ui/Toast";
import { useT } from "@/components/i18n/I18nProvider";

interface Props {
  timesheetId: string;
  /** Any non-critical signal present (e.g. missing GPS check-in) — approvable with an explicit confirm. */
  hasFlags?: boolean;
  /** A critical signal (mock GPS, severe geofence miss, impossible hours, overlap) — cannot self-approve. */
  hasCriticalFlag?: boolean;
  flagSummary?: string;
}

export function ApproveButton({ timesheetId, hasFlags = false, hasCriticalFlag = false, flagSummary = "" }: Props) {
  const dict = useT();
  const c = dict.controls;
  const kn = dict.urenKnoppen;
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [reviewRequested, setReviewRequested] = useState(false);
  // de werker mist nog zijn bedrijfsgegevens (KVK/btw): dan kan de werkgever met de hand nog een herinnering sturen
  const [missBedrijf, setMissBedrijf] = useState(false);
  const [reminding, startRemind] = useTransition();
  const [reminded, setReminded] = useState(false);

  // On success the toast carries the confirmation — it survives this row
  // leaving the list when the server action revalidates it (Next 15).
  if (ok) return <span className="pill-ok">{c.approved}</span>;
  if (reviewRequested) return <span className="pill-warn">{c.reviewRequested}</span>;

  if (hasCriticalFlag) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              const r = await requestManualReviewAction(timesheetId);
              if (r.ok) {
                setReviewRequested(true);
                toast.success(r.message);
              } else {
                setError(r.message);
                toast.error(r.message);
              }
            })
          }
          className="btn-ghost px-3 py-1.5 text-xs text-crit"
        >
          {pending ? c.approving : c.requestReview}
        </button>
        {error && <span role="alert" className="text-xs text-crit">{error}</span>}
      </div>
    );
  }

  const approve = (overrideGpsCheck?: boolean) =>
    start(async () => {
      setError(null);
      const r = await approveTimesheetAction(timesheetId, overrideGpsCheck);
      if (r.ok) {
        setOk(true);
        toast.success(r.message);
      } else {
        setError(r.message);
        const wachtOpWerker = r.code === "werker-gegevens";
        setMissBedrijf(wachtOpWerker);
        // wacht op de werker is geen fout van het bedrijf: dan alleen het rustige kaartje hieronder, geen rode melding erbij
        if (!wachtOpWerker) toast.error(r.message);
      }
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (hasFlags) {
            if (window.confirm(`${flagSummary || kn.signaalStandaard}\n\n${kn.tochGoedkeuren}`)) {
              approve(true);
            }
            return;
          }
          approve();
        }}
        className="btn-primary px-3 py-1.5 text-xs"
      >
        {pending ? c.approving : hasFlags ? c.approveWithFlags : c.approve}
      </button>
      {error && !missBedrijf && <span role="alert" className="text-xs text-crit">{error}</span>}
      {missBedrijf && (
        // 30 dec 2026 (eigenaar: "moet netter"): de werker mist nog zijn KVK/btw. Geen lange rode zin in de rij, maar een klein
        // kaartje in de kleur van "wacht": wie er aan zet is, één zin uitleg en de herinnerknop erin.
        <div role="alert" className="w-72 max-w-full rounded-xl border border-warn/30 bg-amber-50 p-3 text-left">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />
            {kn.wachtOpWerker}
          </p>
          <p className="mt-1 text-xs text-neutralx-700">{error}</p>
          {reminded ? (
            <p className="mt-2 text-xs font-medium text-ok">✓ {kn.herinnerdKlaar}</p>
          ) : (
            <button
              type="button"
              disabled={reminding}
              onClick={() =>
                startRemind(async () => {
                  const r = await herinnerWerkerAction(timesheetId);
                  // gelukt: het kaartje zelf toont "✓ Herinnering verstuurd", geen losse melding erbij
                  if (r.ok) setReminded(true);
                  else toast.error(r.message);
                })
              }
              className="btn-ghost mt-2 px-3 py-1.5 text-xs text-brand-700"
            >
              {reminding ? kn.bezig : kn.herinnering}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
