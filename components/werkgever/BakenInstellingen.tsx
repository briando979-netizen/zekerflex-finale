"use client";

import { useEffect, useState } from "react";
import { INCHECK_KASTJES_AAN } from "@/lib/incheck/aan";
import { useT } from "@/components/i18n/I18nProvider";

// Werkgever → Locaties → Locatiebaken: QR-code aan/uit (met nieuwe code),
// Bluetooth-baken en automatisch inchecken per vestiging (lib/checkin/baken.ts).

interface View {
  qr: boolean;
  qrVersie: number;
  bleNaam: string | null;
  automatisch: boolean;
  qrUrl: string | null;
}

export function BakenInstellingen({ branchId, canManage }: { branchId: string; canManage: boolean }) {
  const t = useT().baken;
  const [v, setV] = useState<View | null>(null);
  const [ble, setBle] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    void fetch(`/api/werkgever/branches/${branchId}/baken`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: View | null) => {
        if (!d) return;
        setV(d);
        setBle(d.bleNaam ?? "");
      });
  }, [branchId]);

  async function save(patch: Record<string, unknown>, tekst = t.opgeslagen) {
    setBusy(true);
    setMsg(null);
    const r = await fetch(`/api/werkgever/branches/${branchId}/baken`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setMsg({ ok: false, text: d?.error?.message ?? t.opslaanFout });
    setV(d as View);
    setMsg({ ok: true, text: tekst });
    if (patch.nieuweQr) window.location.reload();
  }

  if (!v) return null;

  return (
    <div className="space-y-4">
      <label className="flex items-center justify-between gap-3 rounded-xl border border-hair bg-paper-soft/60 px-4 py-3 text-sm">
        <span>
          <span className="font-medium text-ink">{t.automatisch}</span>
          <span className="mt-0.5 block text-xs text-neutralx-500">{t.automatischUitleg}</span>
        </span>
        <input type="checkbox" checked={v.automatisch} disabled={busy || !canManage} onChange={(e) => void save({ automatisch: e.target.checked })} />
      </label>

      <label className="flex items-center justify-between gap-3 rounded-xl border border-hair bg-paper-soft/60 px-4 py-3 text-sm">
        <span>
          <span className="font-medium text-ink">{t.qr}</span>
          <span className="mt-0.5 block text-xs text-neutralx-500">{t.qrUitleg}</span>
        </span>
        <input type="checkbox" checked={v.qr} disabled={busy || !canManage} onChange={(e) => void save({ qr: e.target.checked })} />
      </label>

      {v.qr && canManage && (
        <button
          type="button"
          className="btn-ghost text-sm"
          disabled={busy}
          onClick={() => {
            if (window.confirm(t.nieuweQrVraag)) void save({ nieuweQr: true }, t.nieuweQrGemaakt);
          }}
        >
          {t.nieuweQr}
        </button>
      )}

      {/* het Bluetooth-baken staat uit met de kastjes (lib/incheck/aan.ts); de QR-code hierboven blijft */}
      {INCHECK_KASTJES_AAN && (
      <form
        className="rounded-xl border border-hair bg-paper-soft/60 px-4 py-3 text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          void save({ bleNaam: ble || null });
        }}
      >
        <label className="block">
          <span className="font-medium text-ink">{t.bluetooth}</span>
          <span className="mt-0.5 block text-xs text-neutralx-500">{t.bluetoothUitleg}</span>
          <span className="mt-2 flex gap-2">
            <input value={ble} onChange={(e) => setBle(e.target.value)} placeholder="ZF-BAKEN-1" disabled={!canManage} className="min-w-0 flex-1 rounded-lg border border-hairstrong px-3 py-2 text-sm" />
            <button type="submit" disabled={busy || !canManage} className="btn-primary text-sm">
              {t.opslaan}
            </button>
          </span>
        </label>
      </form>
      )}

      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`text-xs ${msg.ok ? "text-ok" : "text-crit"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
