"use client";

import { useEffect, useState } from "react";
import { ANNULEER_TERMIJNEN, annuleerTermijnLabel, STANDAARD_ANNULEER_UREN } from "@/lib/shifts/annuleertermijn";
import { platteTekst } from "@/lib/tekst/klus-opmaak";
import { useI18n } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";
import { startTariefCents, UURTARIEF_VLOER_CENTS } from "@/lib/shifts/uurtarief";

interface Template {
  id: string;
  label: string;
  hourlyRateCents: number;
  breakMinutes: number;
  description: string | null;
  dresscode: string | null;
  annuleerUren?: number;
}

export function TemplatesBoard({ minRateCents = UURTARIEF_VLOER_CENTS }: { minRateCents?: number }) {
  const { locale, t: dict } = useI18n();
  const t9 = dict.templatesPagina;
  const termijnTaal = locale === "nl" ? "nl" : "en";
  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [rateEuro, setRateEuro] = useState((startTariefCents(minRateCents) / 100).toFixed(2));
  const [breakMin, setBreakMin] = useState("30");
  const [annuleerUren, setAnnuleerUren] = useState(String(STANDAARD_ANNULEER_UREN));
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/werkgever/templates", { cache: "no-store" });
    if (res.ok) setTemplates((await res.json()).templates);
  }

  useEffect(() => {
    void refresh();
  }, []);

  function resetForm() {
    setLabel("");
    setRateEuro((startTariefCents(minRateCents) / 100).toFixed(2));
    setBreakMin("30");
    setDescription("");
    setAdding(false);
    setErr(null);
  }

  async function create() {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/werkgever/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          hourlyRateCents: Math.round(parseFloat(rateEuro || "0") * 100),
          breakMinutes: Number(breakMin) || 0,
          annuleerUren: Number(annuleerUren) || STANDAARD_ANNULEER_UREN,
          description: description || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message ?? t9.opslaanFout);
      resetForm();
      await refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm(t9.verwijderVraag)) return;
    const res = await fetch(`/api/werkgever/templates/${id}`, { method: "DELETE" });
    if (res.ok) await refresh();
  }

  return (
    <div className="space-y-4">
      {!templates ? (
        <p className="text-sm text-neutralx-500">{t9.laden}</p>
      ) : templates.length === 0 ? (
        <p className="text-sm text-neutralx-500">{t9.geen}</p>
      ) : (
        <div className="divide-y divide-hair rounded-xl border border-hair">
          {templates.map((t) => (
            <div key={t.id} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">{t.label}</p>
                <p className="mt-0.5 text-xs text-neutralx-500">
                  € {(t.hourlyRateCents / 100).toFixed(2).replace(".", ",")}/{dict.opmaak.uur} ·{fmt(t9.pauzeKort, { n: t.breakMinutes })}
                  {t.annuleerUren ? ` · ${annuleerTermijnLabel(t.annuleerUren, termijnTaal)}` : ""}
                </p>
                {t.description && <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs text-neutralx-400">{platteTekst(t.description)}</p>}
              </div>
              <button type="button" onClick={() => remove(t.id)} className="text-[11px] font-medium text-neutralx-500 hover:text-crit">
                {t9.verwijderen}
              </button>
            </div>
          ))}
        </div>
      )}

      {!adding ? (
        <button type="button" onClick={() => setAdding(true)} className="btn-ghost text-sm">
          {t9.toevoegen}
        </button>
      ) : (
        <div className="rounded-xl border border-hair p-4">
          <div className="space-y-3">
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t9.naamVoorbeeld} className="field-input w-full" />
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="field-label">{t9.uurtarief}</span>
                <input type="number" step="0.10" min={minRateCents / 100} value={rateEuro} onChange={(e) => setRateEuro(e.target.value)} className="field-input" />
              </label>
              <label className="block">
                <span className="field-label">{t9.pauze}</span>
                <input type="number" min={0} max={240} value={breakMin} onChange={(e) => setBreakMin(e.target.value)} className="field-input" />
              </label>
              <label className="block col-span-2">
                <span className="field-label">{t9.annuleertermijn}</span>
                <select value={annuleerUren} onChange={(e) => setAnnuleerUren(e.target.value)} className="field-input">
                  {ANNULEER_TERMIJNEN.map((u) => (
                    <option key={u} value={u}>{annuleerTermijnLabel(u, termijnTaal)}</option>
                  ))}
                </select>
              </label>
            </div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t9.omschrijving} rows={2} className="field-input w-full" />
            {err && <p role="alert" className="text-sm text-crit">{err}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={create} disabled={busy || !label} className="btn-primary text-sm disabled:opacity-50">
                {busy ? t9.bezig : t9.opslaan}
              </button>
              <button type="button" onClick={resetForm} className="btn-ghost text-sm">
                {t9.annuleren}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
