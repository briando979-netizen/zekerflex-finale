"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/i18n/I18nProvider";
import { useToast } from "@/components/ui/Toast";
import { fmt } from "@/lib/i18n/dictionaries";
import { bewaardPastBijZoek } from "@/lib/werkgever/bewaard";
import { BewaarKnop } from "@/components/werkgever/BewaarKnop";
import { UitnodigenVoorKlus } from "@/components/werkgever/UitnodigenVoorKlus";
import { WerkerMeldenKnop } from "@/components/werkgever/WerkerMeldenKnop";

// De lijst op /werkgever/bewaard (9 dec 2026): per bewaarde werker de naam (zoals het bedrijf hem mag zien), sinds wanneer,
// de beoordeling en de eigen notitie, met Uitnodigen voor een klus, de notitie aanpassen, Uit bewaard halen en Melden.
// Zoeken op naam en notitie gebeurt in de browser (lib/werkgever/bewaard.ts).

export interface BewaardeWerker {
  userId: string;
  naam: string;
  /** "Bewaard op 9 dec", al opgemaakt door de server */
  sinds: string;
  /** "★ 4,8 (12)" of "nog geen beoordelingen" */
  beoordeling: string;
  shiftsCompleted: number;
  attendancePct: number;
  notitie: string;
}

export function BewaardLijst({ werkers }: { werkers: BewaardeWerker[] }) {
  const t = useT();
  const b = t.bewaard;
  const f = t.favorites;
  const toast = useToast();
  const router = useRouter();
  const [zoek, setZoek] = useState("");
  const [weg, setWeg] = useState<ReadonlySet<string>>(new Set());
  const [bezig, setBezig] = useState<string | null>(null);
  const [fout, setFout] = useState<{ userId: string; tekst: string } | null>(null);

  const zichtbaar = werkers.filter((w) => !weg.has(w.userId) && bewaardPastBijZoek(w, zoek));

  async function haalWeg(w: BewaardeWerker) {
    setBezig(w.userId);
    setFout(null);
    try {
      const res = await fetch("/api/werkgever/relations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unsave", userId: w.userId, name: w.naam }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setWeg((v) => new Set([...v, w.userId]));
      toast.success(fmt(b.weg, { naam: w.naam }));
      router.refresh();
    } catch {
      setFout({ userId: w.userId, tekst: b.fout });
    } finally {
      setBezig(null);
    }
  }

  return (
    <div>
      {werkers.length > 2 && (
        <div className="mb-4">
          <label htmlFor="bewaard-zoek" className="sr-only">
            {b.zoekPlaceholder}
          </label>
          <input
            id="bewaard-zoek"
            type="search"
            value={zoek}
            onChange={(e) => setZoek(e.target.value)}
            placeholder={b.zoekPlaceholder}
            className="w-full max-w-sm rounded-xl border border-hair bg-white px-4 py-2.5 text-sm text-ink placeholder:text-neutralx-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
      )}

      {zichtbaar.length === 0 ? (
        <p className="text-sm text-neutralx-500">{b.zoekLeeg}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {zichtbaar.map((w) => (
            <li key={w.userId} className="surface flex flex-col p-4">
              <p className="break-words font-display text-base font-bold text-ink">{w.naam}</p>
              <p className="mt-0.5 text-xs text-neutralx-500">
                {w.sinds} · {w.beoordeling}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
                <div className="flex flex-col-reverse rounded-lg border border-hair bg-white px-2 py-2">
                  <dt className="text-[10px] uppercase tracking-wide text-neutralx-400">{f.statShifts}</dt>
                  <dd className="num font-display text-lg font-bold text-ink">{w.shiftsCompleted}</dd>
                </div>
                <div className="flex flex-col-reverse rounded-lg border border-hair bg-white px-2 py-2">
                  <dt className="text-[10px] uppercase tracking-wide text-neutralx-400">{f.statAttendance}</dt>
                  <dd className="num font-display text-lg font-bold text-ink">{w.attendancePct}%</dd>
                </div>
              </dl>
              {w.notitie ? <p className="mt-3 break-words text-xs italic text-neutralx-600">&ldquo;{w.notitie}&rdquo;</p> : null}
              {fout?.userId === w.userId ? (
                <p role="alert" className="mt-2 text-xs font-semibold text-crit">
                  {fout.tekst}
                </p>
              ) : null}
              <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-hair pt-3">
                <UitnodigenVoorKlus werkerUserId={w.userId} naam={w.naam} label={b.uitnodigen} />
                <BewaarKnop userId={w.userId} naam={w.naam} bewaard notitie={w.notitie} idVoorvoegsel="lijst-bewaar" />
                <button
                  type="button"
                  onClick={() => void haalWeg(w)}
                  disabled={bezig === w.userId}
                  aria-busy={bezig === w.userId}
                  aria-label={fmt(b.weghalenLabel, { naam: w.naam })}
                  className="inline-flex min-h-9 items-center text-xs font-medium text-neutralx-500 underline-offset-2 hover:text-ink hover:underline disabled:opacity-60"
                >
                  {b.weghalen}
                </button>
                <WerkerMeldenKnop werkerUserId={w.userId} naam={w.naam} idVoorvoegsel="lijst-melden" klein />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
