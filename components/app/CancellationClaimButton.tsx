"use client";

import { useEffect, useState } from "react";
import { Portal } from "@/components/chat/Portal";
import { useFT } from "@/components/i18n/useFT";
import { vulIn } from "@/lib/i18n/vul-in";

const euro = (c: number) => `€ ${(c / 100).toFixed(2).replace(".", ",")}`;

export function CancellationClaimButton({ shiftId, shiftTitle }: { shiftId: string; shiftTitle: string }) {
  const t = useFT().los.claim;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ status: string; claimedCents?: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/me/claims", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        // een ingetrokken claim telt niet: dan kan de werker opnieuw claimen (existingClaimFor slaat hem ook over)
        const mine = (d.claims ?? []).find((c: { shiftId: string; status: string }) => c.shiftId === shiftId && c.status !== "withdrawn");
        if (mine) setState({ status: mine.status, claimedCents: mine.claimedCents });
      })
      .catch(() => undefined);
  }, [shiftId]);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/me/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shiftId, reason }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error?.message ?? t.mislukt);
      setState({ status: j.claim.status, claimedCents: j.claim.claimedCents });
      setOpen(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (state) {
    // "paid" is ook goedgekeurd: het bedrijf heeft betaald en het geld komt eraan
    const label =
      state.status === "approved" || state.status === "paid"
        ? vulIn(t.goedgekeurd, { bedrag: state.claimedCents ? euro(state.claimedCents) : "" })
        : state.status === "rejected"
          ? t.afgewezen
          : t.ingediend;
    return <span className="text-xs font-medium text-neutralx-500">{label}</span>;
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="rounded-lg bg-ink px-2.5 py-1.5 text-xs font-semibold text-white">
        {t.knop}
      </button>
      {open && (
        <Portal>
          <div className="fixed inset-0 z-[75] flex items-center justify-center bg-ink/40 p-4" onClick={() => setOpen(false)}>
            <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-lift" onClick={(e) => e.stopPropagation()}>
              <h2 className="font-display text-lg font-bold text-ink">{t.titel}</h2>
              <p className="mt-1 text-sm text-neutralx-600">
                {vulIn(t.uitleg, { titel: shiftTitle })}
              </p>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="field-input mt-3"
                placeholder={t.toelichting}
              />
              {err && <p role="alert" className="mt-1 text-xs text-crit">{err}</p>}
              <div className="mt-4 flex gap-2">
                <button type="button" onClick={submit} disabled={busy} className="btn-primary flex-1">
                  {busy ? t.bezig : t.indienen}
                </button>
                <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
                  {t.annuleer}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </>
  );
}
