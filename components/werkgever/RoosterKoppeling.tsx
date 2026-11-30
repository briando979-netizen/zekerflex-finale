"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useI18n } from "@/components/i18n/I18nProvider";
import { fmt, type Dict } from "@/lib/i18n/dictionaries";
import { Kaart } from "@/components/werkgever/Kaart";
import { Schakelaar } from "@/components/werkgever/Schakelaar";
import { Dialoog } from "@/components/werkgever/Dialoog";
import { amsterdamClock, amsterdamDagLabel, amsterdamDayKey } from "@/lib/time/amsterdam";
import { centenUitInvoer, invoerUitCenten } from "@/lib/rooster/invoer";
import type { DienstStatus, PubliekeKoppeling, RoosterOverzicht } from "@/lib/rooster/model";
import type { RoosterProvider } from "@/lib/rooster/types";

// ---------------------------------------------------------------------------
// Werkgever → Rooster (bouwopdracht roosterkoppeling §7, 30 nov 2026): roostersoftware koppelen, de open diensten uit het
// rooster met één klik of in één keer doorzetten ("Vul met ZekerFlex"), de koppeltabel (afdeling → vestiging, functie → klus en
// tarief) en de instellingen (zelf kiezen of automatisch, ontkoppelen). Alle tekst uit het woordenboek (rooster); de API is
// /api/werkgever/rooster. Na elke wijziging neemt het scherm de versie van de server over.
// ---------------------------------------------------------------------------

type T = Dict["rooster"];
type Tab = "diensten" | "koppeltabel" | "instellingen";
type Dienst = RoosterOverzicht["diensten"][number];

async function post<R>(body: Record<string, unknown>): Promise<R> {
  const res = await fetch("/api/werkgever/rooster", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  if (!res.ok) throw new Error(d.error?.message ?? "");
  return d as R;
}

const foutTekst = (e: unknown, t: T) => (e instanceof Error && e.message ? e.message : t.fout);

const STATUS_KLASSE: Record<DienstStatus, string> = {
  open: "pill-neutral",
  doorgezet: "rounded-full bg-plan-soft px-2 py-0.5 text-xs font-semibold text-plan",
  gevuld: "pill-ok",
  gewerkt: "pill-ok",
  geannuleerd: "pill-crit",
  conflict: "pill-warn",
};

export function RoosterKoppeling({ beheerder }: { beheerder: boolean }) {
  const { t: dict, locale } = useI18n();
  const t = dict.rooster;
  const [d, setD] = useState<RoosterOverzicht | null>(null);
  const [laadFout, setLaadFout] = useState(false);
  const [tab, setTab] = useState<Tab>("diensten");
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  const laad = async () => {
    try {
      const res = await fetch("/api/werkgever/rooster", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setD((await res.json()) as RoosterOverzicht);
      setLaadFout(false);
    } catch {
      setLaadFout(true);
    }
  };
  useEffect(() => {
    void laad();
  }, []);

  if (laadFout && !d) return <p role="alert" className="text-sm text-crit">{t.fout}</p>;
  if (!d) return <p className="text-sm text-neutralx-500">{t.laden}</p>;
  if (!d.aan) {
    return (
      <Kaart titel={t.kaartTitel}>
        <p className="text-sm leading-relaxed text-neutralx-600">{t.nogUit}</p>
      </Kaart>
    );
  }

  const k = d.koppelingen[0] ?? null;
  // de server-versie van de koppeling overnemen (na instellingen, koppeltabel, verversen)
  const zetKoppeling = (nieuw: PubliekeKoppeling) =>
    setD((oud) => (oud ? { ...oud, koppelingen: [nieuw, ...oud.koppelingen.filter((x) => x.provider !== nieuw.provider)] } : oud));

  if (!k) return <KoppelFormulier t={t} systemen={d.systemen} beheerder={beheerder} onGekoppeld={() => void laad()} />;

  const systeem = d.systemen.find((s) => s.provider === k.provider)?.naam ?? k.provider;
  const taal = locale === "nl" ? "nl-NL" : locale;

  const nuOphalen = async () => {
    setBezig(true);
    setMelding(null);
    try {
      const r = await post<{ uitslag: { opgehaald: number; nieuw: number; fout: string | null } }>({ action: "synchroniseer", provider: k.provider });
      setMelding(r.uitslag.fout ?? fmt(t.opgehaald, { n: r.uitslag.opgehaald, nieuw: r.uitslag.nieuw }));
      await laad();
    } catch (e) {
      setMelding(foutTekst(e, t));
    } finally {
      setBezig(false);
    }
  };

  return (
    <div className="space-y-6">
      <Kaart
        titel={fmt(t.gekoppeldMet, { systeem })}
        uitleg={k.account ? fmt(t.account, { naam: k.account.naam }) : undefined}
        actie={
          beheerder ? (
            <button type="button" onClick={() => void nuOphalen()} disabled={bezig} className="btn-ghost min-h-11 text-sm">
              {bezig ? t.ophalenBezig : t.nuOphalen}
            </button>
          ) : null
        }
      >
        <ul className="space-y-1 text-sm text-neutralx-600">
          <li>{fmt(t.laatsteRonde, { wanneer: k.laatstGesynchroniseerd ? tijdstip(k.laatstGesynchroniseerd, taal) : t.nogNooit })}</li>
          {!k.actief && <li className="font-semibold text-warn">{t.gepauzeerd}</li>}
          {k.laatsteFout && <li className="text-crit">{fmt(t.laatsteFout, { melding: k.laatsteFout })}</li>}
          {d.urenViaKoppeling > 0 && <li className="num">{fmt(t.urenVia, { n: d.urenViaKoppeling.toLocaleString(taal) })}</li>}
        </ul>
        {melding && (
          <p role="status" className="mt-3 text-sm text-ink">
            {melding}
          </p>
        )}
        {!beheerder && <p className="mt-3 text-sm text-neutralx-500">{t.alleenBeheerder}</p>}
      </Kaart>

      <nav aria-label={t.titel} className="flex flex-wrap items-center gap-1 border-b border-hairstrong">
        {(
          [
            ["diensten", t.tabDiensten],
            ["koppeltabel", t.tabKoppeltabel],
            ["instellingen", t.tabInstellingen],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-semibold ${tab === id ? "border-brand-500 text-ink" : "border-transparent text-neutralx-500 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "diensten" && <DienstenLijst t={t} k={k} diensten={d.diensten} taal={taal} beheerder={beheerder} naarKoppeltabel={() => setTab("koppeltabel")} onKlaar={() => void laad()} />}
      {tab === "koppeltabel" && <Koppeltabel t={t} k={k} vestigingen={d.vestigingen} minCents={d.minUurtariefCents} taal={taal} beheerder={beheerder} onBewaard={(nieuw) => { zetKoppeling(nieuw); void laad(); }} />}
      {tab === "instellingen" && <Instellingen t={t} k={k} log={d.log} taal={taal} beheerder={beheerder} onBewaard={zetKoppeling} onOntkoppeld={() => void laad()} />}
    </div>
  );
}

function tijdstip(iso: string, taal: string): string {
  return `${amsterdamDagLabel(amsterdamDayKey(iso), taal)} ${amsterdamClock(iso)}`;
}

// --- koppelen ------------------------------------------------------------------------------------------------------

function KoppelFormulier({ t, systemen, beheerder, onGekoppeld }: { t: T; systemen: RoosterOverzicht["systemen"]; beheerder: boolean; onGekoppeld: () => void }) {
  const [provider, setProvider] = useState<RoosterProvider>("shiftbase");
  const [token, setToken] = useState("");
  const [fout, setFout] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const naam = systemen.find((s) => s.provider === provider)?.naam ?? provider;

  const koppel = async (e: FormEvent) => {
    e.preventDefault();
    if (token.trim().length < 8) {
      setFout(t.sleutelLeeg);
      return;
    }
    setBezig(true);
    setFout(null);
    try {
      await post({ action: "koppel", provider, token: token.trim() });
      setToken("");
      onGekoppeld();
    } catch (err) {
      setFout(foutTekst(err, t));
    } finally {
      setBezig(false);
    }
  };

  return (
    <Kaart titel={t.kaartTitel} uitleg={t.kaartTekst}>
      {!beheerder ? (
        <p className="text-sm text-neutralx-600">{t.alleenBeheerder}</p>
      ) : (
        <form onSubmit={(e) => void koppel(e)} className="space-y-5">
          <fieldset>
            <legend className="field-label">{t.kiesSysteem}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {systemen.map((s) => (
                <label
                  key={s.provider}
                  className={`flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${provider === s.provider ? "border-brand-500 text-ink" : "border-hair text-neutralx-600"} ${s.beschikbaar ? "cursor-pointer" : "opacity-60"}`}
                >
                  <input type="radio" name="rooster-systeem" value={s.provider} checked={provider === s.provider} disabled={!s.beschikbaar} onChange={() => setProvider(s.provider)} />
                  {s.naam}
                  {!s.beschikbaar && <span className="text-xs font-normal text-neutralx-500">({t.binnenkort})</span>}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="rooster-sleutel" className="field-label">
              {fmt(t.sleutelLabel, { systeem: naam })}
            </label>
            <input
              id="rooster-sleutel"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              maxLength={500}
              aria-invalid={fout ? true : undefined}
              aria-describedby={`rooster-sleutel-hulp${fout ? " rooster-sleutel-fout" : ""}`}
              className="field-input max-w-xl"
            />
            <p id="rooster-sleutel-hulp" className="mt-2 max-w-xl text-sm leading-relaxed text-neutralx-500">
              {t.sleutelHulp}
            </p>
            {fout && (
              <p id="rooster-sleutel-fout" role="alert" className="mt-2 text-sm text-crit">
                {fout}
              </p>
            )}
          </div>
          <button type="submit" disabled={bezig} className="btn-primary min-h-11">
            {bezig ? t.koppelBezig : t.koppelKnop}
          </button>
        </form>
      )}
    </Kaart>
  );
}

// --- open diensten -------------------------------------------------------------------------------------------------

function DienstenLijst({
  t,
  k,
  diensten,
  taal,
  beheerder,
  naarKoppeltabel,
  onKlaar,
}: {
  t: T;
  k: PubliekeKoppeling;
  diensten: Dienst[];
  taal: string;
  beheerder: boolean;
  naarKoppeltabel: () => void;
  onKlaar: () => void;
}) {
  const [gekozen, setGekozen] = useState<Set<string>>(new Set());
  const [bezig, setBezig] = useState<string | null>(null);
  const [melding, setMelding] = useState<{ tekst: string; fout: boolean } | null>(null);
  const eigen = diensten.filter((x) => x.provider === k.provider);
  const kiesbaar = eigen.filter((x) => x.status === "open" && !x.reden).map((x) => x.externId);
  const vestigingNaam = (id: string) => k.externeVestigingen.find((v) => v.id === id)?.naam ?? "";
  const functieNaam = (x: Dienst) => x.dienst.functieNaam ?? k.externeFuncties.find((f) => f.id === x.dienst.functieId)?.naam ?? "";

  const zetDoor = async (ids: string[], sleutel: string) => {
    if (ids.length === 0) {
      setMelding({ tekst: t.niksGekozen, fout: true });
      return;
    }
    setBezig(sleutel);
    setMelding(null);
    try {
      const r = await post<{ resultaten: { ok: boolean; melding?: string }[] }>({ action: "doorzetten", provider: k.provider, externIds: ids });
      const goed = r.resultaten.filter((x) => x.ok).length;
      const fout = r.resultaten.filter((x) => !x.ok);
      setMelding(
        fout.length === 0
          ? { tekst: fmt(t.vulGelukt, { n: goed }), fout: false }
          : { tekst: fmt(t.vulDeels, { goed, fout: fout.length, melding: fout[0]?.melding ?? t.fout }), fout: true },
      );
      setGekozen(new Set());
      onKlaar();
    } catch (e) {
      setMelding({ tekst: foutTekst(e, t), fout: true });
    } finally {
      setBezig(null);
    }
  };

  const wissel = (id: string) =>
    setGekozen((oud) => {
      const nieuw = new Set(oud);
      if (nieuw.has(id)) nieuw.delete(id);
      else nieuw.add(id);
      return nieuw;
    });
  const alles = kiesbaar.length > 0 && kiesbaar.every((id) => gekozen.has(id));

  return (
    <Kaart titel={t.dienstenKop} uitleg={t.dienstenUitleg} vulling={false}>
      {beheerder && kiesbaar.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair px-5 py-4">
          <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-ink">
            <input type="checkbox" checked={alles} onChange={() => setGekozen(alles ? new Set() : new Set(kiesbaar))} />
            {t.kiesAlles}
          </label>
          <button type="button" onClick={() => void zetDoor([...gekozen], "bulk")} disabled={bezig !== null} className="btn-primary min-h-11 text-sm">
            {bezig === "bulk" ? t.vulBezig : fmt(t.vulGekozen, { n: gekozen.size })}
          </button>
        </div>
      )}
      {melding && (
        <p role={melding.fout ? "alert" : "status"} className={`border-b border-hair px-5 py-3 text-sm ${melding.fout ? "text-crit" : "text-ink"}`}>
          {melding.tekst}
        </p>
      )}
      {eigen.length === 0 ? (
        <p className="px-5 py-6 text-sm text-neutralx-600">{t.dienstenLeeg}</p>
      ) : (
        <ul className="divide-y divide-hair">
          {eigen.map((x) => {
            const dag = amsterdamDagLabel(amsterdamDayKey(x.dienst.start), taal);
            const tijd = `${amsterdamClock(x.dienst.start)} - ${amsterdamClock(x.dienst.eind)}`;
            const kanKiezen = beheerder && x.status === "open" && !x.reden;
            return (
              <li key={x.externId} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 py-4">
                <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
                  {kanKiezen && (
                    <input
                      type="checkbox"
                      className="mt-1.5"
                      checked={gekozen.has(x.externId)}
                      onChange={() => wissel(x.externId)}
                      aria-label={fmt(t.kiesDienst, { dag, tijd })}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="break-words font-display text-base font-bold leading-snug text-ink">{functieNaam(x) || k.functies[x.dienst.functieId ?? ""]?.titel || "—"}</p>
                    <p className="mt-1 text-sm text-neutralx-500">
                      {dag} <span aria-hidden>|</span> {tijd} <span aria-hidden>|</span> {vestigingNaam(x.dienst.vestigingId)}{" "}
                      <span aria-hidden>|</span> <span className="num">{x.dienst.aantal === 1 ? t.plek : fmt(t.plekken, { n: x.dienst.aantal })}</span>
                    </p>
                    {x.status === "open" && x.reden && (
                      <p className="mt-1 text-sm text-warn">
                        {t.reden[x.reden]}{" "}
                        {(x.reden === "geen-vestiging" || x.reden === "geen-functie") && (
                          <button type="button" onClick={naarKoppeltabel} className="font-semibold text-brand-600 underline">
                            {t.tabKoppeltabel}
                          </button>
                        )}
                      </p>
                    )}
                    {x.status === "conflict" && (
                      <p className="mt-1 text-sm text-warn">
                        {t.conflictUitleg}
                        {x.conflict ? ` (${x.conflict})` : ""}
                      </p>
                    )}
                    {x.werkers.filter((w) => !w.vrij && w.naam).length > 0 && (
                      <p className="mt-1 text-sm text-ink">{x.werkers.filter((w) => !w.vrij && w.naam).map((w) => w.naam).join(", ")}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-shrink-0 flex-col items-start gap-2 sm:items-end">
                  <span className={STATUS_KLASSE[x.status]}>{t.status[x.status]}</span>
                  {kanKiezen && (
                    <button type="button" onClick={() => void zetDoor([x.externId], x.externId)} disabled={bezig !== null} className="btn-primary min-h-11 text-sm">
                      {bezig === x.externId ? t.vulBezig : t.vulKnop}
                    </button>
                  )}
                  {x.shiftId && (
                    <Link href={`/werkgever/diensten/${x.shiftId}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 hover:underline">
                      {t.bekijkKlus}
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Kaart>
  );
}

// --- koppeltabel ---------------------------------------------------------------------------------------------------

interface FunctieInvoer {
  aan: boolean;
  titel: string;
  tarief: string;
}

function Koppeltabel({
  t,
  k,
  vestigingen,
  minCents,
  taal,
  beheerder,
  onBewaard,
}: {
  t: T;
  k: PubliekeKoppeling;
  vestigingen: RoosterOverzicht["vestigingen"];
  minCents: number;
  taal: string;
  beheerder: boolean;
  onBewaard: (k: PubliekeKoppeling) => void;
}) {
  const [vest, setVest] = useState<Record<string, string>>(() => ({ ...k.vestigingen }));
  const [func, setFunc] = useState<Record<string, FunctieInvoer>>(() => {
    const uit: Record<string, FunctieInvoer> = {};
    for (const f of k.externeFuncties) {
      const bestaand = k.functies[f.id];
      uit[f.id] = { aan: Boolean(bestaand), titel: bestaand?.titel ?? f.naam, tarief: invoerUitCenten(bestaand?.uurtariefCents ?? minCents) };
    }
    return uit;
  });
  const [fout, setFout] = useState<string | null>(null);
  const [gedaan, setGedaan] = useState<string | null>(null);
  const [bezig, setBezig] = useState<"opslaan" | "ververs" | null>(null);
  const min = new Intl.NumberFormat(taal, { style: "currency", currency: "EUR" }).format(minCents / 100);

  const opslaan = async (e: FormEvent) => {
    e.preventDefault();
    setFout(null);
    setGedaan(null);
    const functies: Record<string, { titel: string; uurtariefCents: number } | null> = {};
    for (const [id, f] of Object.entries(func)) {
      if (!f.aan) {
        functies[id] = null;
        continue;
      }
      const cents = centenUitInvoer(f.tarief);
      if (f.titel.trim().length < 3 || cents === null || cents < minCents) {
        setFout(fmt(t.functiesUitleg, { min }));
        return;
      }
      functies[id] = { titel: f.titel.trim(), uurtariefCents: cents };
    }
    const vestigingenUit: Record<string, string | null> = {};
    for (const v of k.externeVestigingen) vestigingenUit[v.id] = vest[v.id] || null;
    setBezig("opslaan");
    try {
      const r = await post<{ koppeling: PubliekeKoppeling }>({ action: "koppeltabel", provider: k.provider, vestigingen: vestigingenUit, functies });
      onBewaard(r.koppeling);
      setGedaan(t.opgeslagen);
    } catch (err) {
      setFout(foutTekst(err, t));
    } finally {
      setBezig(null);
    }
  };

  const ververs = async () => {
    setBezig("ververs");
    setFout(null);
    try {
      const r = await post<{ koppeling: PubliekeKoppeling }>({ action: "ververs", provider: k.provider });
      onBewaard(r.koppeling);
      // nieuwe functies erbij, bestaande invoer laten staan
      setFunc((oud) => {
        const uit = { ...oud };
        for (const f of r.koppeling.externeFuncties) if (!uit[f.id]) uit[f.id] = { aan: false, titel: f.naam, tarief: invoerUitCenten(minCents) };
        return uit;
      });
    } catch (err) {
      setFout(foutTekst(err, t));
    } finally {
      setBezig(null);
    }
  };

  const leeg = k.externeVestigingen.length === 0 && k.externeFuncties.length === 0;

  return (
    <form onSubmit={(e) => void opslaan(e)} className="space-y-6">
      <Kaart
        titel={t.vestigingenKop}
        uitleg={t.vestigingenUitleg}
        actie={
          beheerder ? (
            <button type="button" onClick={() => void ververs()} disabled={bezig !== null} className="btn-ghost min-h-11 text-sm">
              {bezig === "ververs" ? t.verversBezig : t.verversen}
            </button>
          ) : null
        }
      >
        {leeg && <p className="text-sm text-neutralx-600">{t.leegLijst}</p>}
        {vestigingen.length === 0 ? (
          <p className="text-sm text-neutralx-600">
            {t.geenZekerflexVestiging}{" "}
            <Link href="/werkgever/locaties" className="font-semibold text-brand-600 hover:underline">
              {t.vestigingMaken}
            </Link>
          </p>
        ) : (
          <ul className="divide-y divide-hair">
            {k.externeVestigingen.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <label htmlFor={`rooster-vest-${v.id}`} className="min-w-0 flex-1 basis-48 break-words text-sm font-semibold text-ink">
                  {v.naam}
                </label>
                <select
                  id={`rooster-vest-${v.id}`}
                  value={vest[v.id] ?? ""}
                  disabled={!beheerder}
                  onChange={(e) => setVest((oud) => ({ ...oud, [v.id]: e.target.value }))}
                  className="field-input !mt-0 min-h-11 w-full sm:w-72"
                >
                  <option value="">{t.geenVestiging}</option>
                  {vestigingen.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.naam}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        )}
      </Kaart>

      <Kaart titel={t.functiesKop} uitleg={fmt(t.functiesUitleg, { min })}>
        <ul className="divide-y divide-hair">
          {k.externeFuncties.map((f) => {
            const x = func[f.id] ?? { aan: false, titel: f.naam, tarief: invoerUitCenten(minCents) };
            const zet = (deel: Partial<FunctieInvoer>) => setFunc((oud) => ({ ...oud, [f.id]: { ...x, ...deel } }));
            return (
              <li key={f.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_8rem] sm:items-end">
                <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
                  <input type="checkbox" checked={x.aan} disabled={!beheerder} onChange={() => zet({ aan: !x.aan })} />
                  <span className="break-words">{f.naam}</span>
                </label>
                <div>
                  <label htmlFor={`rooster-titel-${f.id}`} className="field-label">
                    {t.functieTitel}
                  </label>
                  <input
                    id={`rooster-titel-${f.id}`}
                    value={x.titel}
                    maxLength={120}
                    disabled={!beheerder || !x.aan}
                    onChange={(e) => zet({ titel: e.target.value })}
                    className="field-input"
                  />
                </div>
                <div>
                  <label htmlFor={`rooster-tarief-${f.id}`} className="field-label">
                    {t.functieTarief}
                  </label>
                  <input
                    id={`rooster-tarief-${f.id}`}
                    value={x.tarief}
                    inputMode="decimal"
                    disabled={!beheerder || !x.aan}
                    onChange={(e) => zet({ tarief: e.target.value })}
                    className="field-input num"
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </Kaart>

      {fout && (
        <p role="alert" className="text-sm text-crit">
          {fout}
        </p>
      )}
      {gedaan && (
        <p role="status" className="text-sm text-ink">
          {gedaan}
        </p>
      )}
      {beheerder && (
        <button type="submit" disabled={bezig !== null} className="btn-primary min-h-11">
          {bezig === "opslaan" ? t.opslaanBezig : t.opslaan}
        </button>
      )}
    </form>
  );
}

// --- instellingen --------------------------------------------------------------------------------------------------

function Instellingen({
  t,
  k,
  log,
  taal,
  beheerder,
  onBewaard,
  onOntkoppeld,
}: {
  t: T;
  k: PubliekeKoppeling;
  log: RoosterOverzicht["log"];
  taal: string;
  beheerder: boolean;
  onBewaard: (k: PubliekeKoppeling) => void;
  onOntkoppeld: () => void;
}) {
  const [modus, setModus] = useState(k.modus);
  const [minUren, setMinUren] = useState(String(k.minUrenVoorAanvang));
  const [actief, setActief] = useState(k.actief);
  const [fout, setFout] = useState<string | null>(null);
  const [gedaan, setGedaan] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const [vraag, setVraag] = useState(false);

  const opslaan = async (e: FormEvent) => {
    e.preventDefault();
    setFout(null);
    setGedaan(null);
    setBezig(true);
    try {
      const uren = Number(minUren.replace(",", "."));
      const r = await post<{ koppeling: PubliekeKoppeling }>({
        action: "instellingen",
        provider: k.provider,
        modus,
        minUrenVoorAanvang: Number.isFinite(uren) ? Math.min(168, Math.max(0, uren)) : k.minUrenVoorAanvang,
        actief,
      });
      onBewaard(r.koppeling);
      setModus(r.koppeling.modus);
      setMinUren(String(r.koppeling.minUrenVoorAanvang));
      setActief(r.koppeling.actief);
      setGedaan(t.opgeslagen);
    } catch (err) {
      setFout(foutTekst(err, t));
    } finally {
      setBezig(false);
    }
  };

  const ontkoppel = async () => {
    setBezig(true);
    setFout(null);
    try {
      await post({ action: "ontkoppel", provider: k.provider });
      setVraag(false);
      onOntkoppeld();
    } catch (err) {
      setFout(foutTekst(err, t));
    } finally {
      setBezig(false);
    }
  };

  return (
    <div className="space-y-6">
      <Kaart titel={t.modusKop}>
        <form onSubmit={(e) => void opslaan(e)} className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="sr-only">{t.modusKop}</legend>
            {(
              [
                ["handmatig", t.modusHandmatig, t.modusHandmatigUitleg],
                ["automatisch", t.modusAutomatisch, t.modusAutomatischUitleg],
              ] as const
            ).map(([id, label, uitleg]) => (
              <label key={id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-hair p-4">
                <input type="radio" name="rooster-modus" className="mt-1" checked={modus === id} disabled={!beheerder} onChange={() => setModus(id)} />
                <span>
                  <span className="block text-sm font-semibold text-ink">{label}</span>
                  <span className="mt-0.5 block text-sm text-neutralx-600">{uitleg}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div>
            <label htmlFor="rooster-min-uren" className="field-label">
              {t.minUrenLabel}
            </label>
            <input
              id="rooster-min-uren"
              value={minUren}
              inputMode="numeric"
              disabled={!beheerder}
              onChange={(e) => setMinUren(e.target.value)}
              aria-describedby="rooster-min-uren-uitleg"
              className="field-input num w-28"
            />
            <p id="rooster-min-uren-uitleg" className="mt-2 text-sm text-neutralx-500">
              {t.minUrenUitleg}
            </p>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-ink">{t.actiefLabel}</p>
              <p id="rooster-actief-uitleg" className="mt-0.5 text-sm text-neutralx-600">
                {t.actiefUitleg}
              </p>
            </div>
            <Schakelaar aan={actief} label={t.actiefLabel} beschrijvingId="rooster-actief-uitleg" uit={!beheerder} onWissel={() => setActief((a) => !a)} tekst={actief ? t.aan : t.uit} />
          </div>
          {fout && (
            <p role="alert" className="text-sm text-crit">
              {fout}
            </p>
          )}
          {gedaan && (
            <p role="status" className="text-sm text-ink">
              {gedaan}
            </p>
          )}
          {beheerder && (
            <button type="submit" disabled={bezig} className="btn-primary min-h-11">
              {bezig ? t.opslaanBezig : t.opslaan}
            </button>
          )}
        </form>
      </Kaart>

      <Kaart titel={t.logKop} vulling={false}>
        {log.length === 0 ? (
          <p className="px-5 pb-5 pt-2 text-sm text-neutralx-600">{t.logLeeg}</p>
        ) : (
          <ul className="mt-3 divide-y divide-hair">
            {log.map((r) => (
              <li key={r.op} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
                <span className="num text-neutralx-500">{tijdstip(r.op, taal)}</span>
                <span className={r.fout ? "text-crit" : "text-ink"}>{r.fout ?? fmt(t.logRegel, { n: r.opgehaald, nieuw: r.nieuw, doorgezet: r.doorgezet, aangepast: r.aangepast })}</span>
              </li>
            ))}
          </ul>
        )}
      </Kaart>

      {beheerder && (
        <Kaart
          titel={t.ontkoppelKop}
          uitleg={t.ontkoppelUitleg}
          actie={
            <button type="button" onClick={() => setVraag(true)} className="btn-ghost min-h-11 text-sm text-crit">
              {t.ontkoppelKnop}
            </button>
          }
        />
      )}

      <Dialoog
        open={vraag}
        id="rooster-ontkoppel"
        titel={t.ontkoppelKop}
        uitleg={t.ontkoppelVraag}
        onSluit={() => setVraag(false)}
        acties={
          <>
            <button type="button" onClick={() => setVraag(false)} className="btn-ghost min-h-11">
              {t.annuleren}
            </button>
            <button type="button" disabled={bezig} onClick={() => void ontkoppel()} className="btn-primary min-h-11">
              {bezig ? t.opslaanBezig : t.ontkoppelJa}
            </button>
          </>
        }
      >
        {fout && (
          <p role="alert" className="mt-3 text-sm text-crit">
            {fout}
          </p>
        )}
      </Dialoog>
    </div>
  );
}
