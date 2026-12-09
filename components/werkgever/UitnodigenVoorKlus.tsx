"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { fmt, type Dict } from "@/lib/i18n/dictionaries";
import { Dialoog } from "@/components/werkgever/Dialoog";
import { amsterdamClock, amsterdamDagLabel, amsterdamDayKey } from "@/lib/time/amsterdam";
import type { KiezerKlus, KiezerStand } from "@/lib/uitnodigingen/kern";

// "Uitnodigen voor klus" bij een werker in Mijn werkers (9 dec 2026, lib/uitnodigingen): een kleine dialoog met de open, nog
// niet begonnen klussen van het bedrijf (titel, dag en tijd). Uitnodigen zet er "Uitgenodigd" bij; intrekken kan zolang de
// werker nog niet reageerde. Geen open klus: een korte uitleg. Onderaan altijd de link om een nieuwe klus te plaatsen.
// Wie mag wie uitnodigen, beslist de server (app/api/werkgever/uitnodigingen, lib/uitnodigingen/bedrijf.ts).

type U = Dict["uitnodigen"];

const API = "/api/werkgever/uitnodigingen";

/** De vaste code uit het foutantwoord (details.fout van lib/uitnodigingen/bedrijf.ts of store.ts), of null. */
function foutCode(body: unknown): string | null {
  const fout = (body as { error?: { details?: { fout?: unknown } | null } } | null)?.error?.details?.fout;
  return typeof fout === "string" ? fout : null;
}

function foutTekst(u: U, status: number, code: string | null): string {
  if (status === 429) return u.foutPlafond;
  switch (code) {
    case "onbekend":
      return u.foutOnbekend;
    case "geblokkeerd":
      return u.foutGeblokkeerd;
    case "klus":
      return u.foutKlus;
    case "groep":
      return u.foutGroep;
    case "al-gereageerd":
    case "gereageerd":
      return u.foutAlGereageerd;
    default:
      return u.fout;
  }
}

export function UitnodigenVoorKlus({ werkerUserId, naam, label }: { werkerUserId: string; naam: string; label: string }) {
  const { t: dict, locale } = useI18n();
  const u = dict.uitnodigen;
  const taal = locale === "nl" ? "nl-NL" : locale;
  const [open, setOpen] = useState(false);
  const [klussen, setKlussen] = useState<KiezerKlus[] | null>(null);
  const [laadFout, setLaadFout] = useState(false);
  const [bezig, setBezig] = useState<string | null>(null);
  const [fout, setFout] = useState<{ id: string; tekst: string } | null>(null);

  async function laad() {
    setKlussen(null);
    setLaadFout(false);
    setFout(null);
    try {
      const r = await fetch(`${API}?werkerUserId=${encodeURIComponent(werkerUserId)}`, { cache: "no-store" });
      const d = (await r.json().catch(() => null)) as { klussen?: unknown } | null;
      if (!r.ok || !d || !Array.isArray(d.klussen)) throw new Error(String(r.status));
      setKlussen(d.klussen as KiezerKlus[]);
    } catch {
      setLaadFout(true);
      setKlussen([]);
    }
  }

  function openen() {
    setOpen(true);
    void laad();
  }

  function zet(id: string, stand: KiezerStand) {
    setKlussen((vorige) => (vorige ? vorige.map((k) => (k.id === id ? { ...k, stand } : k)) : vorige));
  }

  async function nodigUit(id: string) {
    setBezig(id);
    setFout(null);
    try {
      const r = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shiftId: id, werkerUserId }),
      });
      if (r.ok) {
        zet(id, "open");
        return;
      }
      const code = foutCode(await r.json().catch(() => null));
      // de stand bij de server was al anders (een dubbele klik, een tweede tabblad): toon die in plaats van een fout
      if (code === "al-open") zet(id, "open");
      else if (code === "afgewezen") zet(id, "afgewezen");
      else setFout({ id, tekst: foutTekst(u, r.status, code) });
    } catch {
      setFout({ id, tekst: u.fout });
    } finally {
      setBezig(null);
    }
  }

  async function trekIn(id: string) {
    setBezig(id);
    setFout(null);
    try {
      const q = new URLSearchParams({ shiftId: id, werkerUserId });
      const r = await fetch(`${API}?${q.toString()}`, { method: "DELETE" });
      // 404: er stond al geen open uitnodiging meer (de werker reageerde intussen): opnieuw laden laat de echte stand zien
      if (r.ok) zet(id, "kan");
      else if (r.status === 404) void laad();
      else setFout({ id, tekst: u.fout });
    } catch {
      setFout({ id, tekst: u.fout });
    } finally {
      setBezig(null);
    }
  }

  const wanneer = (k: KiezerKlus) =>
    `${amsterdamDagLabel(amsterdamDayKey(k.startsAt), taal)} · ${amsterdamClock(k.startsAt)}–${amsterdamClock(k.endsAt)}`;

  return (
    <>
      <button type="button" onClick={openen} className="btn-ghost px-3 py-1.5 text-xs" aria-haspopup="dialog">
        {label}
      </button>
      <Dialoog
        open={open}
        id={`uitnodigen-${werkerUserId}`}
        titel={fmt(u.titel, { naam })}
        uitleg={fmt(u.uitleg, { naam })}
        onSluit={() => setOpen(false)}
        sluitLabel={u.sluiten}
        acties={
          <Link href="/werkgever/diensten/nieuw" className="btn-ghost">
            {u.nieuweKlus}
          </Link>
        }
      >
        {klussen === null ? (
          <p role="status" className="mt-4 text-sm text-neutralx-500">
            {u.laden}
          </p>
        ) : laadFout ? (
          <p role="alert" className="mt-4 text-sm font-semibold text-crit">
            {u.fout}
          </p>
        ) : klussen.length === 0 ? (
          <p className="mt-4 text-sm leading-relaxed text-neutralx-600">{fmt(u.geenKlussen, { naam })}</p>
        ) : (
          <ul className="mt-4 divide-y divide-hair rounded-xl border border-hair">
            {klussen.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-ink">{k.titel}</p>
                  <p className="mt-0.5 text-xs text-neutralx-500">{wanneer(k)}</p>
                  {fout?.id === k.id && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-crit">
                      {fout.tekst}
                    </p>
                  )}
                </div>
                <StandKnop
                  stand={k.stand}
                  u={u}
                  bezig={bezig === k.id}
                  onUitnodigen={() => void nodigUit(k.id)}
                  onIntrekken={() => void trekIn(k.id)}
                />
              </li>
            ))}
          </ul>
        )}
      </Dialoog>
    </>
  );
}

function StandKnop({
  stand,
  u,
  bezig,
  onUitnodigen,
  onIntrekken,
}: {
  stand: KiezerStand;
  u: U;
  bezig: boolean;
  onUitnodigen: () => void;
  onIntrekken: () => void;
}) {
  if (stand === "kan") {
    return (
      <button type="button" onClick={onUitnodigen} disabled={bezig} aria-busy={bezig} className="btn-primary px-3 py-1.5 text-xs">
        {u.uitnodigen}
      </button>
    );
  }
  if (stand === "open") {
    return (
      <div className="flex items-center gap-2">
        <span role="status" className="inline-flex items-center gap-1 rounded-full bg-ok/10 px-2.5 py-1 text-xs font-semibold text-ok">
          <span aria-hidden>✓</span>
          {u.uitgenodigd}
        </span>
        <button
          type="button"
          onClick={onIntrekken}
          disabled={bezig}
          aria-busy={bezig}
          className="text-xs font-medium text-neutralx-500 underline-offset-2 hover:text-ink hover:underline disabled:opacity-60"
        >
          {u.intrekken}
        </button>
      </div>
    );
  }
  const tekst = stand === "gereageerd" ? u.gereageerd : stand === "afgewezen" ? u.afgewezen : stand === "ingepland" ? u.ingepland : u.alleenGroep;
  return <span className="text-xs font-semibold text-neutralx-500">{tekst}</span>;
}
