"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Rapport {
  droog: boolean;
  gekeken: number;
  goedgekeurd: number;
  blijft: number;
  overgeslagen: number;
  perReden: Record<string, number>;
}

/**
 * "Opnieuw automatisch beoordelen" (lib/onboarding/id-opnieuw.ts): eerst een droge proef die laat zien hoeveel wachtende
 * ID-controles met de regels van nu vanzelf goed zouden gaan; pas daarna een tweede klik doet het echt. Met userId alleen
 * de controle van die ene gebruiker.
 */
export function IdOpnieuwBeoordelen({ userId, wachtend }: { userId?: string; wachtend?: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [proef, setProef] = useState<Rapport | null>(null);
  const [klaar, setKlaar] = useState<Rapport | null>(null);
  const [fout, setFout] = useState<string | null>(null);

  async function draai(droog: boolean) {
    setBusy(true);
    setFout(null);
    try {
      const res = await fetch("/api/admin/id-controles/opnieuw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ droog, ...(userId ? { userId } : {}) }),
      });
      const d = (await res.json().catch(() => ({}))) as Rapport & { error?: { message?: string }; message?: string };
      if (!res.ok) {
        setFout(d.error?.message ?? d.message ?? `Dat lukte niet (code ${res.status}). Probeer het opnieuw.`);
        return;
      }
      if (droog) {
        setProef(d);
        setKlaar(null);
      } else {
        setKlaar(d);
        setProef(null);
        router.refresh();
      }
    } catch {
      setFout("Geen verbinding. Probeer het opnieuw.");
    } finally {
      setBusy(false);
    }
  }

  const redenen = (r: Rapport) =>
    Object.entries(r.perReden)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([t, n]) => `${n}× ${t}`);

  return (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void draai(true)} disabled={busy} className="a-btn text-xs disabled:opacity-50">
          {busy && !proef ? "Bezig…" : "Opnieuw automatisch beoordelen (proef)"}
        </button>
        {typeof wachtend === "number" && (
          <span style={{ color: "var(--a-mute)" }}>
            {wachtend === 1 ? "1 ID-controle wacht" : `${wachtend} ID-controles wachten`}
          </span>
        )}
      </div>
      {proef && (
        <div role="status" className="space-y-1.5 rounded-lg px-3 py-2" style={{ background: "var(--a-panel-2)", color: "var(--a-dim)" }}>
          <p>
            Proef, er is niets veranderd: van {proef.gekeken} {proef.gekeken === 1 ? "controle" : "controles"} gaan er{" "}
            <strong style={{ color: "var(--a-text)" }}>{proef.goedgekeurd}</strong> nu vanzelf goed, {proef.blijft} blijven wachten
            {proef.overgeslagen ? ` en ${proef.overgeslagen} konden niet opnieuw beoordeeld worden (te weinig bewaard)` : ""}.
          </p>
          {redenen(proef).length > 0 && <p>Wat blijft wachten: {redenen(proef).join("; ")}.</p>}
          {proef.goedgekeurd > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`${proef.goedgekeurd} ID-${proef.goedgekeurd === 1 ? "controle" : "controles"} nu goedkeuren? De werkers krijgen bericht.`)) void draai(false);
              }}
              disabled={busy}
              className="a-btn a-btn-primary text-xs disabled:opacity-50"
            >
              {busy ? "Bezig…" : `Nu goedkeuren (${proef.goedgekeurd})`}
            </button>
          )}
        </div>
      )}
      {klaar && (
        <p role="status" style={{ color: "var(--a-ok, #4ade80)" }}>
          Klaar: {klaar.goedgekeurd} goedgekeurd, {klaar.blijft} blijven wachten.
        </p>
      )}
      {fout && (
        <p role="alert" style={{ color: "var(--a-crit, #f87171)" }}>
          {fout}
        </p>
      )}
    </div>
  );
}
