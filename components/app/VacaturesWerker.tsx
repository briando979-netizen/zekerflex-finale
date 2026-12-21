"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { StatusPill } from "@/components/app/ui";
import type { VacaturesTeksten } from "@/lib/i18n/vacatures";
import { vulIn } from "@/lib/i18n/vul-in";
import { MOTIVATIE_MAX, MOTIVATIE_MIN, isNietReageren, valideerMotivatie, type WerkerReactie, type WerkerVacature } from "@/lib/vacatures/regels";

// ---------------------------------------------------------------------------
// Vacatures in de werkersapp (lib/vacatures, vlag "vacatures"): de open vacatures, per vacature de omschrijving en een
// reactieformulier met een korte motivatie, en je eerdere reacties. De server beslist of je mag reageren en zegt waarom niet
// (de code in `reden`); dit scherm toont alleen. De teksten komen van de server in de taal van de werker (lib/i18n/vacatures.ts).
// ---------------------------------------------------------------------------

interface FoutBody {
  error?: { code?: string; details?: { reden?: unknown } };
}

export function VacaturesWerker({
  initieel,
  texts: t,
  datumTaal,
}: {
  initieel: { vacatures: WerkerVacature[]; reacties: WerkerReactie[] };
  texts: VacaturesTeksten;
  /** taalcode voor de datum, bijvoorbeeld "nl-NL" */
  datumTaal: string;
}) {
  const id = useId();
  const [vacatures, setVacatures] = useState<WerkerVacature[]>(initieel.vacatures);
  const [reacties, setReacties] = useState<WerkerReactie[]>(initieel.reacties);
  const [open, setOpen] = useState<string | null>(null);
  const [motivatie, setMotivatie] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [gelukt, setGelukt] = useState<string | null>(null);

  const datum = (iso: string) => new Date(iso).toLocaleDateString(datumTaal, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });

  function wissel(vacatureId: string) {
    setOpen((huidig) => (huidig === vacatureId ? null : vacatureId));
    setMotivatie("");
    setFout(null);
    setGelukt(null);
  }

  async function verstuur(e: FormEvent<HTMLFormElement>, v: WerkerVacature) {
    e.preventDefault();
    if (bezig) return;
    setGelukt(null);
    // dezelfde regel als op de server, zodat de melding in de taal van de werker staat
    const controle = valideerMotivatie(motivatie);
    if (!controle.ok) {
      setFout(controle.reden === "kort" ? vulIn(t.teKort, { min: MOTIVATIE_MIN }) : vulIn(t.teLang, { max: MOTIVATIE_MAX }));
      return;
    }
    setFout(null);
    setBezig(true);
    try {
      const r = await fetch("/api/me/vacatures", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vacatureId: v.id, motivatie }) });
      const d = (await r.json().catch(() => ({}))) as FoutBody & { vacature?: WerkerVacature };
      if (!r.ok || !d.vacature) {
        const reden = d.error?.details?.reden;
        setFout(isNietReageren(reden) ? t.redenen[reden] : t.mislukt);
        return;
      }
      // de stand van de server overnemen, niet zelf één veld aanpassen
      const nieuw = d.vacature;
      setVacatures((huidig) => huidig.map((x) => (x.id === nieuw.id ? nieuw : x)));
      // ook in "Jouw reacties" bovenaan; was dit de laatste plek, dan staat de vacature nu dicht
      setReacties((huidig) => [{ vacatureId: nieuw.id, titel: nieuw.titel, bedrijf: nieuw.bedrijf, at: new Date().toISOString(), open: nieuw.reden !== "dicht" }, ...huidig.filter((x) => x.vacatureId !== nieuw.id)]);
      setMotivatie("");
      setGelukt(t.gelukt);
    } catch {
      setFout(t.mislukt);
    } finally {
      setBezig(false);
    }
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby={`${id}-open`}>
        <h2 id={`${id}-open`} className="font-display text-lg font-bold text-ink">
          {t.openKop}
        </h2>
        {vacatures.length === 0 ? (
          <p className="mt-3 text-sm text-neutralx-600">{t.leeg}</p>
        ) : (
          <ul className="mt-3 space-y-4">
            {vacatures.map((v) => {
              const uitgeklapt = open === v.id;
              const kanReageren = v.reden === null;
              return (
                <li key={v.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-ink">{v.titel}</h3>
                      <p className="mt-0.5 text-sm text-neutralx-600">
                        {v.bedrijf ? `${v.bedrijf} · ` : ""}
                        {v.plaats}
                      </p>
                    </div>
                    {v.gereageerd && <StatusPill tone="ok">{t.gereageerd}</StatusPill>}
                  </div>
                  <p className="mt-2 flex flex-wrap gap-2 text-xs">
                    <StatusPill tone="neutral">{t.soort[v.soort]}</StatusPill>
                    {v.urenPerWeek !== undefined && <StatusPill tone="neutral">{vulIn(t.uren, { uren: v.urenPerWeek })}</StatusPill>}
                    {v.loonTekst && <StatusPill tone="neutral">{vulIn(t.loon, { loon: v.loonTekst })}</StatusPill>}
                  </p>

                  <button
                    type="button"
                    onClick={() => wissel(v.id)}
                    aria-expanded={uitgeklapt}
                    aria-controls={`${id}-${v.id}`}
                    className="mt-3 text-sm font-semibold text-brand-600 hover:underline"
                  >
                    {uitgeklapt ? t.sluit : t.lees}
                  </button>

                  {uitgeklapt && (
                    <div id={`${id}-${v.id}`} className="mt-3 space-y-4">
                      <p className="whitespace-pre-line text-sm text-neutralx-700">{v.omschrijving}</p>

                      {!v.gereageerd && v.reden !== null && (
                        <p role="status" className="rounded-xl border border-hair bg-paper-soft p-3 text-sm text-neutralx-700">
                          {t.redenen[v.reden]}{" "}
                          {v.reden === "profiel" && (
                            <Link href="/dashboard/klussen" className="font-semibold text-brand-600 hover:underline">
                              {t.linkProfiel}
                            </Link>
                          )}
                          {v.reden === "id" && (
                            <Link href="/dashboard/verificatie" className="font-semibold text-brand-600 hover:underline">
                              {t.linkId}
                            </Link>
                          )}
                        </p>
                      )}

                      {kanReageren && (
                        <form onSubmit={(e) => void verstuur(e, v)} className="space-y-2" noValidate>
                          <label htmlFor={`${id}-m-${v.id}`} className="field-label">
                            {t.motivatieLabel}
                          </label>
                          <textarea
                            id={`${id}-m-${v.id}`}
                            value={motivatie}
                            onChange={(e) => setMotivatie(e.target.value)}
                            rows={5}
                            className="field-input"
                            aria-describedby={`${id}-h-${v.id}`}
                          />
                          <p id={`${id}-h-${v.id}`} className="text-xs text-neutralx-500">
                            {vulIn(t.motivatieHint, { min: MOTIVATIE_MIN, max: MOTIVATIE_MAX })} {vulIn(t.teller, { n: motivatie.trim().length, max: MOTIVATIE_MAX })}
                          </p>
                          <p className="text-xs text-neutralx-500">{t.delenHint}</p>
                          <div className="flex flex-wrap items-center gap-3">
                            <button type="submit" disabled={bezig} className="btn-primary disabled:opacity-50">
                              {bezig ? t.bezig : t.reageer}
                            </button>
                            {fout && (
                              <p role="alert" className="text-sm font-medium text-crit">
                                {fout}
                              </p>
                            )}
                          </div>
                        </form>
                      )}
                      {v.gereageerd && gelukt && (
                        <p role="status" className="text-sm font-medium text-ok">
                          {gelukt}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {reacties.length > 0 && (
        <section aria-labelledby={`${id}-eerder`}>
          <h2 id={`${id}-eerder`} className="font-display text-lg font-bold text-ink">
            {t.eerdereKop}
          </h2>
          <ul className="mt-3 divide-y divide-hair rounded-2xl border border-hair bg-white">
            {reacties.map((r) => (
              <li key={r.vacatureId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-medium text-ink">{r.titel}</span>
                  {r.bedrijf ? <span className="text-neutralx-500"> · {r.bedrijf}</span> : null}
                  <span className="block text-xs text-neutralx-500">{datum(r.at)}</span>
                </span>
                <StatusPill tone={r.open ? "ok" : "neutral"}>{r.open ? t.open : t.gesloten}</StatusPill>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
