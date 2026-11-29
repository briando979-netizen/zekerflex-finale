"use client";

import { useEffect, useState } from "react";
import { Notice, Panel, type Tone } from "@/components/admin/kit";
import { PROEF_LABEL, PROEF_SOORTEN, proefEmail, type ProefSoort } from "@/lib/demo/proef-soorten";

// Beheer → Kosteloze accounts: één proefaccount per dashboard voor de eigenaar zelf (lib/demo/proef-accounts.ts, 29 nov 2026).

interface ProefInfo {
  status: Record<ProefSoort, boolean>;
  wachtwoord: string | null;
}

export function ProefAccountsPanel() {
  const [info, setInfo] = useState<ProefInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [melding, setMelding] = useState<{ tone: Tone; text: string } | null>(null);

  useEffect(() => {
    void fetch("/api/admin/proef-accounts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ProefInfo | null) => {
        if (d) setInfo(d);
      })
      .catch(() => undefined);
  }, []);

  async function doe(action: "klaarzetten" | "nieuw-wachtwoord") {
    if (action === "nieuw-wachtwoord" && !window.confirm("Een nieuw wachtwoord maken? Het oude werkt daarna niet meer.")) return;
    setBusy(true);
    const r = await fetch("/api/admin/proef-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setMelding({ tone: "crit", text: d?.error?.message ?? "Dat lukte niet." });
    setInfo({ status: d.status, wachtwoord: d.wachtwoord ?? null });
    setMelding({ tone: "ok", text: action === "klaarzetten" ? "De proefaccounts staan klaar." : "Er staat een nieuw wachtwoord klaar." });
  }

  const klaar = Boolean(info && PROEF_SOORTEN.every((s) => info.status[s]));

  return (
    <Panel
      title="Proefaccounts voor jezelf"
      subtitle="Eén account per dashboard waarmee je alles zelf kunt doen. Volledig geverifieerd, kosteloos en eigen test: hun klussen bereiken geen echte werkers en ze tellen nergens mee."
    >
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => void doe("klaarzetten")} className="a-button disabled:opacity-50">
          {klaar ? "Proefaccounts bijwerken" : "Proefaccounts klaarzetten"}
        </button>
        {klaar && (
          <button type="button" disabled={busy} onClick={() => void doe("nieuw-wachtwoord")} className="a-button text-xs">
            Nieuw wachtwoord
          </button>
        )}
      </div>
      {melding && (
        <div className="mt-3">
          <Notice tone={melding.tone} role={melding.tone === "crit" ? "alert" : "status"}>
            {melding.text}
          </Notice>
        </div>
      )}
      {klaar && info && (
        <div className="mt-3 space-y-1.5 text-[0.8125rem]" style={{ color: "var(--a-dim)" }}>
          <p>
            Log in op{" "}
            <a className="underline" href="/login" target="_blank" rel="noreferrer">
              /login
            </a>{" "}
            (het liefst in een privévenster, dan blijf je hier ingelogd). Wachtwoord voor allemaal: {info.wachtwoord ? <code>{info.wachtwoord}</code> : <span>(klik eerst op &quot;Proefaccounts klaarzetten&quot;)</span>}
          </p>
          <ul className="space-y-1">
            {PROEF_SOORTEN.map((s) => (
              <li key={s}>
                {PROEF_LABEL[s]}: <code>{proefEmail(s)}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
