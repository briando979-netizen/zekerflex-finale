"use client";

import { copyText } from "@/lib/clipboard";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { labelVoor } from "@/lib/i18n/label-voor";
import { fmt } from "@/lib/i18n/dictionaries";

interface ChatEvent {
  key: string;
  label: string;
}
interface Data {
  calendarUrl: string;
  chatHook: { kind: "slack" | "teams" | "other"; events: string[]; url: string } | null;
  chatEvents: ChatEvent[];
}

async function post(body: Record<string, unknown>, mislukt: string) {
  const res = await fetch("/api/werkgever/integraties", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d?.error?.message ?? mislukt);
  return d;
}

function Card({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col p-5">
      <p className="flex items-center gap-2 font-display text-base font-bold text-ink">
        <span className="text-xl">{icon}</span>
        {title}
      </p>
      <div className="mt-2 flex-1 space-y-3 text-sm text-neutralx-600">{children}</div>
    </div>
  );
}

/** Werkgever → Integraties: koppelingen zonder programmeur. */
export function IntegrationsHub() {
  const t = useT().koppelingen;
  const [d, setD] = useState<Data | null>(null);
  const [copied, setCopied] = useState(false);
  const [hookUrl, setHookUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["shift.matched", "freelancer.checked_in", "timesheet.approved"]);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const month = new Date().toISOString().slice(0, 7);
  const [period, setPeriod] = useState(month);

  const load = () =>
    fetch("/api/werkgever/integraties", { cache: "no-store" })
      .then((r) => r.json())
      .then((x: Data) => {
        setD(x);
        if (x.chatHook) setEvents(x.chatHook.events);
      })
      .catch(() => undefined);
  useEffect(() => {
    void load();
  }, []);

  if (!d?.calendarUrl) return null;
  const [y, m] = period.split("-").map(Number) as [number, number];
  const from = `${period}-01`;
  const to = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const webcal = d.calendarUrl.replace(/^https?:/, "webcal:");

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    setNote(null);
    try {
      await fn();
      setNote(ok);
      await load();
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card icon="📅" title={t.agendaKop}>
        <p>{t.agendaUitleg}</p>
        <div className="flex gap-2">
          <input readOnly value={d.calendarUrl} aria-label={t.agendaLink} className="field-input min-w-0 flex-1 text-xs" onFocus={(e) => e.currentTarget.select()} />
          <button
            type="button"
            className="btn-ghost text-xs"
            onClick={async () => {
              await copyText(d.calendarUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? t.gekopieerd : t.kopieer}
          </button>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs">
          <li>
            <strong>{t.googleNaam}</strong> {t.googleVoor} <em>{t.googleStap}</em> {t.plakLink}
          </li>
          <li>
            <strong>Outlook:</strong> {t.outlookVoor} <em>{t.outlookStap}</em> {t.plakLink}
          </li>
          <li>
            <strong>Apple / iPhone:</strong>{" "}
            <a href={webcal} className="font-semibold text-brand-600 underline">
              {t.openDirect}
            </a>
            .
          </li>
        </ul>
        <button
          type="button"
          disabled={busy}
          className="text-xs text-neutralx-400 underline hover:text-crit"
          onClick={() => {
            if (window.confirm(t.nieuweLinkVraag)) void run(() => post({ action: "calendar-rotate" }, t.mislukt), t.nieuweLinkGemaakt);
          }}
        >
          {t.linkVernieuwen}
        </button>
      </Card>

      <Card icon="📊" title={t.exportKop}>
        <p>{t.exportUitleg}</p>
        <label className="flex items-center gap-2 text-xs">
          {t.maand}
          <input type="month" value={period} max={month} onChange={(e) => setPeriod(e.target.value || month)} className="field-input w-auto py-1 text-xs" />
        </label>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/werkgever/export/uren?from=${from}&to=${to}`} className="btn-ghost text-xs">
            {t.urenCsv}
          </a>
          <a href={`/api/werkgever/export/facturen?from=${from}&to=${to}`} className="btn-ghost text-xs">
            {t.facturenCsv}
          </a>
        </div>
      </Card>

      <Card icon="💬" title={t.chatKop}>
        <p>{t.chatUitleg}</p>
        {d.chatHook ? (
          <p className="rounded-lg bg-ok/10 px-3 py-2 text-xs text-neutralx-700">
            {fmt(t.gekoppeldMet, { dienst: d.chatHook.kind === "slack" ? "Slack" : d.chatHook.kind === "teams" ? "Teams" : t.chatkanaal, url: d.chatHook.url })}
          </p>
        ) : (
          <>
            <input
              value={hookUrl}
              onChange={(e) => setHookUrl(e.target.value)}
              placeholder={t.hookVoorbeeld}
              className="field-input text-xs"
            />
            <p className="text-[11px] text-neutralx-400">
              {t.slackVoor} <em>Incoming Webhooks</em> {t.slackNa} <em>Workflows</em> → &ldquo;{t.teamsStap}&rdquo; {t.teamsNa}
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {d.chatEvents.map((e) => (
            <label key={e.key} className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={events.includes(e.key)}
                onChange={(ev) => setEvents((cur) => (ev.target.checked ? [...cur, e.key] : cur.filter((k) => k !== e.key)))}
                className="accent-brand-500"
              />
              {labelVoor(t.chatGebeurtenissen, e.key, e.label)}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {d.chatHook ? (
            <>
              <button type="button" disabled={busy} className="btn-ghost text-xs" onClick={() => void run(() => post({ action: "chat-test" }, t.mislukt), t.testVerstuurd)}>
                {t.stuurTest}
              </button>
              <button type="button" disabled={busy} className="btn-ghost text-xs text-crit" onClick={() => void run(() => post({ action: "chat-remove" }, t.mislukt), t.verwijderd)}>
                {t.ontkoppelen}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy || !hookUrl || events.length === 0}
              className="btn-primary text-xs disabled:opacity-50"
              onClick={() => void run(() => post({ action: "chat-set", url: hookUrl, events }, t.mislukt), t.gekoppeld)}
            >
              {t.koppelen}
            </button>
          )}
        </div>
      </Card>

      <Card icon="⚡" title={t.zapierKop}>
        <p>{t.zapierUitleg}</p>
        <ol className="list-decimal space-y-1 pl-5 text-xs">
          <li>
            {t.stap1Voor} <em>Webhooks → Catch Hook</em> {t.stap1Na}
          </li>
          <li>
            {t.stap2Voor} <strong>Webhooks</strong> {t.stap2Na}
          </li>
          <li>
            {t.stap3Voor} <strong>{t.apiSleutel}</strong> {t.stap3Na} <code>{t.sleutelPlek}</code>.
          </li>
        </ol>
        <p className="text-xs">{t.voorbeelden}</p>
      </Card>

      {note && <p className="text-sm text-neutralx-700 lg:col-span-2">{note}</p>}
    </div>
  );
}
