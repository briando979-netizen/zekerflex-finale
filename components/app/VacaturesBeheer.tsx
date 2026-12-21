"use client";

import { useId, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { StatusPill } from "@/components/app/ui";
import { fmt } from "@/lib/i18n/dictionaries";
import {
  LOON_MAX,
  MAX_REACTIES_MAX,
  MAX_REACTIES_MIN,
  MAX_REACTIES_STANDAARD,
  OMSCHRIJVING_MAX,
  OMSCHRIJVING_MIN,
  SOORTEN,
  TITEL_MAX,
  TITEL_MIN,
  UREN_MAX,
  UREN_MIN,
  VACATURE_PRIJS_CENTS,
  euroTekst,
  maxKostenCents,
  valideerVacature,
  type BedrijfVacature,
  type VacatureSoort,
  type VacatureVeld,
} from "@/lib/vacatures/regels";

// ---------------------------------------------------------------------------
// Vacatures van het bedrijf (lib/vacatures, vlag "vacatures"): een formulier om er een te plaatsen, de eigen vacatures met hun
// teller en reacties, en wat er te factureren is. De regels staan in lib/vacatures/regels.ts (ook voor dit formulier); de server
// controleert alles nog eens. Teksten uit het werkgever-woordenboek (vacatures). Nergens staat dat een factuur "vanzelf" komt.
// ---------------------------------------------------------------------------

type Blokkade = "beheerder" | "gecontroleerd" | null;

interface FoutBody {
  error?: { code?: string; message?: string; details?: { veld?: string } };
}

const SOORT_SLEUTEL: Record<VacatureSoort, "soortVast" | "soortParttime" | "soortBijbaan"> = {
  vast: "soortVast",
  parttime: "soortParttime",
  bijbaan: "soortBijbaan",
};

export function VacaturesBeheer({ initieel, blokkade }: { initieel: BedrijfVacature[]; blokkade: Blokkade }) {
  const { t: dict, locale } = useI18n();
  const t = dict.vacatures;
  const id = useId();
  const [lijst, setLijst] = useState<BedrijfVacature[]>(initieel);
  const [titel, setTitel] = useState("");
  const [soort, setSoort] = useState<VacatureSoort>("vast");
  const [plaats, setPlaats] = useState("");
  const [uren, setUren] = useState("");
  const [loon, setLoon] = useState("");
  const [omschrijving, setOmschrijving] = useState("");
  const [max, setMax] = useState(String(MAX_REACTIES_STANDAARD));
  const [akkoord, setAkkoord] = useState(false);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<{ veld?: VacatureVeld; tekst: string } | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [sluitBezig, setSluitBezig] = useState<string | null>(null);
  const [sluitFout, setSluitFout] = useState<string | null>(null);

  const datum = (iso: string) => new Date(iso).toLocaleDateString(locale === "nl" ? "nl-NL" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
  const prijs = euroTekst(VACATURE_PRIJS_CENTS);

  const veldTekst = (veld: VacatureVeld): string => {
    switch (veld) {
      case "titel":
        return fmt(t.errTitel, { min: TITEL_MIN, max: TITEL_MAX });
      case "omschrijving":
        return fmt(t.errOmschrijving, { min: OMSCHRIJVING_MIN, max: OMSCHRIJVING_MAX });
      case "plaats":
        return t.errPlaats;
      case "soort":
        return t.errSoort;
      case "urenPerWeek":
        return fmt(t.errUren, { min: UREN_MIN, max: UREN_MAX });
      case "loonTekst":
        return fmt(t.errLoon, { max: LOON_MAX });
      case "maxReacties":
        return fmt(t.errMax, { min: MAX_REACTIES_MIN, max: MAX_REACTIES_MAX });
      case "akkoordPrijs":
        return t.errAkkoord;
      case "gezienPrijs":
        return t.errPrijs;
    }
  };

  /** Wat de server zei, in de taal van de app: de codes die we kennen, anders de algemene melding. */
  const serverFout = (d: FoutBody, algemeen: string): { veld?: VacatureVeld; tekst: string } => {
    const code = d.error?.code;
    if (code === "ALLEEN_BEHEERDER") return { tekst: t.needAdmin };
    if (code === "BEDRIJF_NOG_NIET_GECONTROLEERD") return { tekst: t.needChecked };
    if (code === "RATE_LIMITED") return { tekst: t.tooMany };
    const veld = d.error?.details?.veld as VacatureVeld | undefined;
    if (code === "VALIDATION_FAILED" && veld) return { veld, tekst: veldTekst(veld) };
    return { tekst: algemeen };
  };

  const maxGetal = Number(max);
  const maxGeldig = Number.isInteger(maxGetal) && maxGetal >= MAX_REACTIES_MIN && maxGetal <= MAX_REACTIES_MAX;
  const kostenMax = maxKostenCents({ prijsCents: VACATURE_PRIJS_CENTS, maxReacties: maxGeldig ? maxGetal : MAX_REACTIES_STANDAARD });

  async function plaatsen(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bezig) return;
    setMelding(null);
    const invoer = {
      titel,
      omschrijving,
      plaats,
      soort,
      urenPerWeek: uren.trim() === "" ? null : Number(uren),
      loonTekst: loon,
      maxReacties: Number(max),
      akkoordPrijs: akkoord,
      gezienPrijsCents: VACATURE_PRIJS_CENTS,
    };
    // dezelfde regels als op de server, zodat de fout in de taal van de app staat en bij het veld hoort
    const controle = valideerVacature(invoer);
    if (!controle.ok) {
      setFout({ veld: controle.veld, tekst: veldTekst(controle.veld) });
      return;
    }
    setFout(null);
    setBezig(true);
    try {
      const r = await fetch("/api/werkgever/vacatures", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(invoer) });
      const d = (await r.json().catch(() => ({}))) as FoutBody & { vacature?: BedrijfVacature };
      if (!r.ok || !d.vacature) {
        setFout(serverFout(d, t.failed));
        return;
      }
      // de stand van de server in de lijst, bovenaan
      setLijst((huidig) => [d.vacature as BedrijfVacature, ...huidig]);
      setTitel("");
      setPlaats("");
      setUren("");
      setLoon("");
      setOmschrijving("");
      setMax(String(MAX_REACTIES_STANDAARD));
      setAkkoord(false);
      setMelding(t.placed);
    } catch {
      setFout({ tekst: t.failed });
    } finally {
      setBezig(false);
    }
  }

  async function sluiten(vacatureId: string) {
    setSluitBezig(vacatureId);
    setSluitFout(null);
    try {
      const r = await fetch("/api/werkgever/vacatures", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: vacatureId }) });
      const d = (await r.json().catch(() => ({}))) as FoutBody & { vacature?: BedrijfVacature };
      if (!r.ok || !d.vacature) {
        setSluitFout(t.closeFailed);
        return;
      }
      // de teruggegeven versie van de server overnemen, niet zelf één veld aanpassen
      const nieuw = d.vacature;
      setLijst((huidig) => huidig.map((x) => (x.vacature.id === nieuw.vacature.id ? nieuw : x)));
    } catch {
      setSluitFout(t.closeFailed);
    } finally {
      setSluitBezig(null);
    }
  }

  function wissel(vacatureId: string) {
    setOpen((huidig) => {
      const nieuw = new Set(huidig);
      if (nieuw.has(vacatureId)) nieuw.delete(vacatureId);
      else nieuw.add(vacatureId);
      return nieuw;
    });
  }

  const ongeldig = (veld: VacatureVeld) => fout?.veld === veld;

  return (
    <div className="space-y-8">
      {blokkade ? (
        <p role="status" className="rounded-xl border border-hair bg-white p-4 text-sm text-neutralx-700">
          {blokkade === "beheerder" ? t.needAdmin : t.needChecked}
        </p>
      ) : (
        <section aria-labelledby={`${id}-nieuw`} className="rounded-2xl border border-hair bg-white p-5">
          <h2 id={`${id}-nieuw`} className="font-display text-lg font-bold text-ink">
            {t.newTitle}
          </h2>
          <form onSubmit={(e) => void plaatsen(e)} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-titel`} className="field-label">
                {t.fTitel}
              </label>
              <input id={`${id}-titel`} value={titel} onChange={(e) => setTitel(e.target.value)} className="field-input" aria-invalid={ongeldig("titel")} autoComplete="off" />
            </div>
            <div>
              <label htmlFor={`${id}-soort`} className="field-label">
                {t.fSoort}
              </label>
              <select id={`${id}-soort`} value={soort} onChange={(e) => setSoort(e.target.value as VacatureSoort)} className="field-input" aria-invalid={ongeldig("soort")}>
                {SOORTEN.map((s) => (
                  <option key={s} value={s}>
                    {t[SOORT_SLEUTEL[s]]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-plaats`} className="field-label">
                {t.fPlaats}
              </label>
              <input id={`${id}-plaats`} value={plaats} onChange={(e) => setPlaats(e.target.value)} className="field-input" aria-invalid={ongeldig("plaats")} autoComplete="off" />
            </div>
            <div>
              <label htmlFor={`${id}-uren`} className="field-label">
                {t.fUren}
              </label>
              <input
                id={`${id}-uren`}
                type="number"
                inputMode="numeric"
                min={UREN_MIN}
                max={UREN_MAX}
                value={uren}
                onChange={(e) => setUren(e.target.value)}
                className="field-input"
                aria-invalid={ongeldig("urenPerWeek")}
              />
            </div>
            <div>
              <label htmlFor={`${id}-loon`} className="field-label">
                {t.fLoon}
              </label>
              <input id={`${id}-loon`} value={loon} onChange={(e) => setLoon(e.target.value)} className="field-input" aria-invalid={ongeldig("loonTekst")} aria-describedby={`${id}-loon-hint`} autoComplete="off" />
              <p id={`${id}-loon-hint`} className="mt-1 text-xs text-neutralx-500">
                {t.fLoonHint}
              </p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-omschrijving`} className="field-label">
                {t.fOmschrijving}
              </label>
              <textarea
                id={`${id}-omschrijving`}
                value={omschrijving}
                onChange={(e) => setOmschrijving(e.target.value)}
                rows={6}
                className="field-input"
                aria-invalid={ongeldig("omschrijving")}
                aria-describedby={`${id}-omschrijving-hint`}
              />
              <p id={`${id}-omschrijving-hint`} className="mt-1 text-xs text-neutralx-500">
                {fmt(t.fOmschrijvingHint, { min: OMSCHRIJVING_MIN })}
              </p>
            </div>
            <div>
              <label htmlFor={`${id}-max`} className="field-label">
                {t.fMax}
              </label>
              <input
                id={`${id}-max`}
                type="number"
                inputMode="numeric"
                min={MAX_REACTIES_MIN}
                max={MAX_REACTIES_MAX}
                value={max}
                onChange={(e) => setMax(e.target.value)}
                className="field-input"
                aria-invalid={ongeldig("maxReacties")}
                aria-describedby={`${id}-max-hint`}
              />
              <p id={`${id}-max-hint`} className="mt-1 text-xs text-neutralx-500">
                {fmt(t.fMaxHint, { min: MAX_REACTIES_MIN, max: MAX_REACTIES_MAX })}
              </p>
            </div>
            <div className="rounded-xl border border-hair bg-paper-soft p-3 text-sm text-neutralx-700 sm:col-span-2">
              <p>{fmt(t.priceNote, { bedrag: prijs })}</p>
              <p className="mt-1">{fmt(t.priceMax, { n: maxGeldig ? maxGetal : MAX_REACTIES_STANDAARD, totaal: euroTekst(kostenMax) })}</p>
              <label className="mt-2 flex items-start gap-2 font-medium text-ink">
                <input type="checkbox" checked={akkoord} onChange={(e) => setAkkoord(e.target.checked)} className="mt-0.5 h-4 w-4" aria-invalid={ongeldig("akkoordPrijs")} />
                <span>{fmt(t.agree, { bedrag: prijs })}</span>
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <button type="submit" disabled={bezig} className="btn-primary disabled:opacity-50">
                {bezig ? t.submitting : t.submit}
              </button>
              {fout && (
                <p role="alert" className="text-sm font-medium text-crit">
                  {fout.tekst}
                </p>
              )}
              {melding && (
                <p role="status" className="text-sm font-medium text-ok">
                  {melding}
                </p>
              )}
            </div>
          </form>
        </section>
      )}

      <section aria-labelledby={`${id}-lijst`}>
        <h2 id={`${id}-lijst`} className="font-display text-lg font-bold text-ink">
          {t.listTitle}
        </h2>
        {sluitFout && (
          <p role="alert" className="mt-2 text-sm font-medium text-crit">
            {sluitFout}
          </p>
        )}
        {lijst.length === 0 ? (
          <p className="mt-3 text-sm text-neutralx-600">{t.empty}</p>
        ) : (
          <ul className="mt-3 space-y-4">
            {lijst.map(({ vacature: v, reacties, teFactureren: tf }) => {
              const uitgeklapt = open.has(v.id);
              return (
                <li key={v.id} className="rounded-2xl border border-hair bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-ink">{v.titel}</h3>
                      <p className="mt-0.5 text-sm text-neutralx-600">
                        {t[SOORT_SLEUTEL[v.soort]]} · {v.plaats}
                        {v.urenPerWeek !== undefined ? ` · ${fmt(t.hoursPerWeek, { uren: v.urenPerWeek })}` : ""}
                        {v.loonTekst ? ` · ${fmt(t.pay, { loon: v.loonTekst })}` : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-neutralx-500">{fmt(t.placedOn, { datum: datum(v.at) })}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill tone={v.status === "open" ? "ok" : "neutral"}>{v.status === "open" ? t.statusOpen : t.statusClosed}</StatusPill>
                      <span className="text-sm font-semibold text-ink">{fmt(t.counter, { n: v.aantalReacties, max: v.maxReacties })}</span>
                    </div>
                  </div>

                  {tf.aantal > 0 && (
                    <div className="mt-3 rounded-xl bg-paper-soft px-3 py-2 text-sm text-ink">
                      <p className="font-medium">{fmt(t.invoice, { n: tf.aantal, bedrag: euroTekst(v.prijsCents), totaal: euroTekst(tf.totaalCents) })}</p>
                      <p className="text-xs text-neutralx-500">{t.invoiceNote}</p>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => wissel(v.id)} aria-expanded={uitgeklapt} className="text-sm font-semibold text-brand-600 hover:underline">
                      {uitgeklapt ? t.hideReactions : fmt(t.showReactions, { n: reacties.length })}
                    </button>
                    {v.status === "open" && (
                      <button type="button" onClick={() => void sluiten(v.id)} disabled={sluitBezig === v.id} className="btn-ghost text-sm disabled:opacity-50">
                        {sluitBezig === v.id ? t.closing : t.close}
                      </button>
                    )}
                  </div>

                  {uitgeklapt &&
                    (reacties.length === 0 ? (
                      <p className="mt-3 text-sm text-neutralx-600">{t.noReactions}</p>
                    ) : (
                      <ul className="mt-3 divide-y divide-hair rounded-xl border border-hair text-sm">
                        {reacties.map((r) => (
                          <li key={`${r.at}-${r.naam}`} className="px-3 py-3">
                            <p className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="font-medium text-ink">
                                {r.naam}
                                {r.plaats ? <span className="font-normal text-neutralx-500"> · {r.plaats}</span> : null}
                              </span>
                              <span className="text-xs text-neutralx-500">{datum(r.at)}</span>
                            </p>
                            <p className="mt-1 whitespace-pre-line text-neutralx-700">{r.motivatie}</p>
                            {(r.telefoon || r.email) && (
                              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                                {r.telefoon ? (
                                  <a href={`tel:${r.telefoon.replace(/\s+/g, "")}`} className="text-brand-600 hover:underline">
                                    📞 {r.telefoon}
                                  </a>
                                ) : null}
                                {r.email ? (
                                  <a href={`mailto:${r.email}`} className="text-brand-600 hover:underline">
                                    ✉️ {r.email}
                                  </a>
                                ) : null}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    ))}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
