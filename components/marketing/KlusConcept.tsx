"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CONCEPT_KEY, conceptCost, conceptOntbreekt, conceptOntbreektVeld, type KlusConcept as Concept } from "@/lib/klusconcept/concept";
import { meldOntbreekt, meldVerstuurd } from "@/components/analytics/formulier";
import { VIA_WERKER, type KlusVia, type ViaStap } from "@/lib/klusconcept/via";
import type { Kanaal } from "@/lib/klusconcept/kanaal";
import { initialen, websiteOmschrijving, type WebsiteKlus } from "@/lib/klusconcept/website";
import { centsFrom, euroCents, numberFrom } from "@/lib/rekentools/invoer";
import { kostenBedragen } from "@/lib/klusconcept/kosten-tekst";
import { KostenLijst } from "@/components/app/KostenLijst";
import { tekstOp } from "@/lib/rijschool/kleuren";
import { Groep, Veld, useEersteGebruik } from "@/components/marketing/rekentools/Veld";
import { KlusKaart } from "@/components/marketing/KlusKaart";
import { KlusSimulatie } from "@/components/marketing/KlusSimulatie";
import { KlusAanvraag } from "@/components/marketing/KlusAanvraag";
import { useSiteT, useSiteTaal } from "@/components/marketing/SiteTaal";
import { SjabloonGalerij } from "@/components/app/SjabloonGalerij";
import { vulInMet } from "@/lib/i18n/site";
import { KLUS_CONCEPT_TEKSTEN as T, sjabloonTeksten } from "@/lib/marketing/klus-concept-teksten";
import type { ShiftCategoryKey } from "@/lib/shifts/category";
import { startTariefCents } from "@/lib/shifts/uurtarief";

export interface ConceptTemplate {
  key: string;
  label: string;
  rateCents: number;
  breakMinutes: number;
  description: string;
  branche?: ShiftCategoryKey | undefined;
}

const ANDERS = "anders";
const PAUZES = [0, 15, 30, 45, 60];
const BRAND = "#0E5C4A";

const pad = (n: number) => String(n).padStart(2, "0");
// Shift hours keep their half and quarter hours (7,5 uur), unlike the rounded totals in invoer.ts.
const uurNl = (h: number) => h.toLocaleString("nl-NL", { maximumFractionDigits: 2 });
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// de dag en maand in de taal van de bezoeker (Nederlands blijft "nl-NL"); de tijdzone blijft Amsterdam
function dateNl(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }, taal = "nl"): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(taal === "nl" ? "nl-NL" : taal, { ...opts, timeZone: "Europe/Amsterdam" });
}

const field = "w-full rounded-xl border border-hair bg-paper px-4 py-2.5 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500";

/** What we took over from the company's website, so the visitor can check it. */
function WebsiteGevonden({ w, functie, onOpnieuw }: { w: WebsiteKlus; functie: string | null; onOpnieuw: () => void }) {
  const tx = useSiteT();
  const bg = w.kleur ?? BRAND;
  const ingevuld = [
    functie ? tx(T.functieIngevuld, { functie }) : null,
    w.plaats ? tx(T.plaatsIngevuld, { plaats: w.plaats }) : null,
    w.bedrijf || w.over ? tx(T.omschrijvingIngevuld) : null,
  ].filter(Boolean);
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-mintwash p-4 sm:flex-row sm:items-center">
      {w.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={w.logo} alt={tx(T.logoVan, { naam: w.bedrijf ?? w.host })} className="h-12 w-12 flex-shrink-0 rounded-xl border border-hair bg-white object-contain p-1" />
      ) : (
        <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl font-bold" style={{ background: bg, color: tekstOp(bg) }} aria-hidden="true">
          {initialen(w.bedrijf ?? w.host)}
        </span>
      )}
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold text-ink">
          {w.bedrijf ?? w.host} <span className="font-normal text-neutralx-600">· {w.host}</span>
        </p>
        <p className="mt-0.5 text-brand-700">
          {ingevuld.length ? tx(T.wijVulden, { lijst: ingevuld.join(", ") }) : tx(T.weinigGevonden)}
          {functie ? "" : ` ${tx(T.functieKiesZelf)}`} {tx(T.klopt)}
        </p>
      </div>
      <button type="button" onClick={onOpnieuw} className="btn-ghost flex-shrink-0 text-sm">
        {tx(T.andereWebsite)}
      </button>
    </div>
  );
}

export function KlusConcept({
  templates,
  minRateCents,
  cities,
  initial = {},
  via = null,
  kanaal = null,
  gratisMaand = false,
}: {
  templates: ConceptTemplate[];
  minRateCents: number;
  cities: { name: string; supply: string | null }[];
  /** from a sector/city page link (lib/klusconcept/concept.ts klusUrl) */
  initial?: { templateKey?: string; city?: string };
  /** de bron van de link (alleen "werker", uit /klus-plaatsen?via=werker): telt als totaal, nooit een persoon */
  via?: KlusVia | null;
  /** een eigen kanaal uit de link (/klus-plaatsen?via=flyer, bellen, facebook, …): ook alleen een totaal per maand */
  kanaal?: Kanaal | null;
  /** de vlag eerste-maand-gratis staat aan: een nieuw bedrijf betaalt de eerste 30 dagen geen platformkosten (lib/billing/partnerdeal-vrij.ts) */
  gratisMaand?: boolean;
}) {
  const router = useRouter();
  const tx = useSiteT();
  const taal = useSiteTaal();
  // de functiekiezer in de taal van de bezoeker (de zinnen staan in lib/marketing/klus-concept-teksten.ts)
  const kiezerTeksten = useMemo(() => sjabloonTeksten(tx), [tx]);
  const used = useEersteGebruik("klus-concept");
  // alleen een telling per maand (lib/klusconcept/via-opslag.ts); een storing houdt niets tegen
  const telVia = (stap: ViaStap) => {
    const bron = via === VIA_WERKER ? via : (kanaal ?? null);
    if (!bron) return;
    void fetch("/api/klus-plaatsen/via", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ via: bron, stap }), keepalive: true }).catch(() => undefined);
  };
  const first = templates.find((t) => t.key === initial.templateKey) ?? templates[0];
  const [tpl, setTpl] = useState(first?.key ?? ANDERS);
  const [eigen, setEigen] = useState("");
  const [description, setDescription] = useState(first?.description ?? "");
  const [city, setCity] = useState(initial.city ?? "");
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [breakMinutes, setBreakMinutes] = useState(first?.breakMinutes ?? 30);
  const [positions, setPositions] = useState("1");
  const [rate, setRate] = useState(((first?.rateCents ?? startTariefCents(minRateCents)) / 100).toFixed(2).replace(".", ","));
  const [saving, setSaving] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [employer, setEmployer] = useState(false);
  // the company's own website, read by /api/klus-plaatsen/website
  const [site, setSite] = useState("");
  const [reading, setReading] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [found, setFound] = useState<WebsiteKlus | null>(null);
  // geopend via de tip van een werker: één keer tellen
  useEffect(() => {
    telVia("bezoek");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- alleen bij het openen
  }, []);

  // Dates in the browser's own (Dutch) time: the server runs in UTC.
  useEffect(() => {
    const now = new Date();
    setToday(localDay(now));
    setDate(localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)));
  }, []);

  // Already signed in as a werkgever: skip sign-up and go straight to Nieuwe dienst.
  useEffect(() => {
    fetch("/api/auth/werkgever", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { werkgever?: boolean } | null) => setEmployer(me?.werkgever === true))
      .catch(() => undefined);
  }, []);

  function pickTemplate(key: string, w: WebsiteKlus | null = found) {
    setTpl(key);
    const t = templates.find((x) => x.key === key);
    if (t) {
      setDescription(w ? websiteOmschrijving(t.description, w) : t.description);
      setBreakMinutes(t.breakMinutes);
      setRate((t.rateCents / 100).toFixed(2).replace(".", ","));
    }
  }

  async function readSite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (reading || site.trim().length < 3) return;
    used();
    setReading(true);
    setSiteError(null);
    try {
      const res = await fetch("/api/klus-plaatsen/website", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: site.trim() }),
      });
      const body = (await res.json().catch(() => null)) as { result?: WebsiteKlus; error?: { message?: string } } | null;
      const w = body?.result;
      if (!res.ok || !w) {
        setSiteError(body?.error?.message ?? tx(T.websiteNietGelezen));
        return;
      }
      setFound(w);
      const key = w.templateKey && templates.some((t) => t.key === w.templateKey) ? w.templateKey : tpl;
      if (key === ANDERS) setDescription((d) => websiteOmschrijving(d.split("\n\nOver ")[0] ?? d, w));
      else pickTemplate(key, w);
      if (w.plaats) setCity(cities.find((c) => c.name.toLowerCase() === w.plaats!.toLowerCase())?.name ?? w.plaats);
    } catch {
      setSiteError(tx(T.geenVerbinding));
    } finally {
      setReading(false);
    }
  }

  function forgetSite() {
    setFound(null);
    setSite("");
    setSiteError(null);
    const t = templates.find((x) => x.key === tpl);
    if (t) setDescription(t.description);
  }

  const title = tpl === ANDERS ? eigen.trim() : (templates.find((t) => t.key === tpl)?.label ?? "");
  const rateCents = centsFrom(rate);
  const effectiveRate = Math.max(rateCents, minRateCents);
  const people = Math.max(1, Math.min(50, Math.round(numberFrom(positions)) || 1));
  const cost = useMemo(
    () => conceptCost({ start, end, breakMinutes, positions: people, rateCents: effectiveRate }),
    [start, end, breakMinutes, people, effectiveRate],
  );
  const bedragen = kostenBedragen(cost);
  // in de gratis eerste maand (27 nov 2026): platformkosten € 0, het totaal is alleen het loon; wat het daarna kost staat eronder
  const eersteMaand = kostenBedragen({ grossTotalCents: cost.grossTotalCents, feeTotalCents: 0 });
  const costOne = useMemo(
    () => conceptCost({ start, end, breakMinutes, positions: 1, rateCents: effectiveRate }),
    [start, end, breakMinutes, effectiveRate],
  );
  const supply = cities.find((c) => c.name.toLowerCase() === city.trim().toLowerCase())?.supply ?? null;
  const ontbreekt = conceptOntbreekt({ title, city, date, today, hours: cost.hours });
  const ready = ontbreekt === null;
  const bedrijf = found?.bedrijf ?? tx(T.jouwBedrijf);
  const when = `${date ? dateNl(date, { weekday: "short", day: "numeric", month: "short" }, taal) : tx(T.datum)} · ${start}–${end}`;
  const kaart = { title: title || tx(T.jeKlus), bedrijf, city: city.trim() || tx(T.plaats), when, start, rateCents: effectiveRate, hours: cost.hours };

  // zodra de bezoeker iets aanpast, verdwijnt de melding van de vorige poging
  useEffect(() => {
    setFout(null);
  }, [title, city, date, start, end, breakMinutes]);

  function save() {
    // de knop staat altijd aan: wie drukt, hoort precies wat er nog ontbreekt
    if (ontbreekt) {
      // de zinnen van conceptOntbreekt staan als vt() in lib/marketing/klus-concept-teksten.ts (tests/klusconcept.test.ts bewaakt dat)
      setFout(tx(ontbreekt));
      // anoniem meten welk veld de melding veroorzaakte (alleen een code)
      meldOntbreekt("klus-plaatsen", conceptOntbreektVeld({ title, city, date, today, hours: cost.hours }) ?? "onbekend");
      return;
    }
    setSaving(true);
    const concept: Concept = {
      v: 1,
      title,
      description: description.trim(),
      city: city.trim(),
      date,
      start,
      end,
      breakMinutes,
      positions: people,
      rateCents: effectiveRate,
      savedAt: Date.now(),
    };
    try {
      localStorage.setItem(CONCEPT_KEY, JSON.stringify(concept));
    } catch {
      /* private mode: sign-up still works, the form just starts empty */
    }
    telVia("concept");
    meldVerstuurd("klus-plaatsen");
    const company = found?.bedrijf ? `&company=${encodeURIComponent(found.bedrijf)}` : "";
    router.push(employer ? "/werkgever/diensten/nieuw" : `/register?type=bedrijf${company}`);
  }

  return (
    // meetcodes voor de eigen analytics (lib/analytics/label-privacy.ts): alleen codes, nooit wat iemand intypt
    <div className="space-y-8" data-track-ctx="stap=klus-concept">
      {/* de velden en knoppen in dit formulier, het formulier eronder en het overzicht met de plaatsknop liggen nooit onder de chatknop
          rechtsonder (data-chatknop-velden, lib/marketing/chatknop-vrij.ts, 23 nov 2026) */}
      <form onSubmit={readSite} className="rounded-3xl border border-hair bg-white p-5 shadow-sm md:p-6" noValidate data-chatknop-velden="">
        <label className="block" htmlFor="klus-site">
          <span className="block font-display text-lg font-semibold text-ink">{tx(T.websiteKop)}</span>
          <span className="mt-1 block text-sm text-neutralx-600">
            {tx(T.websiteUitleg)}
          </span>
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="klus-site"
            data-track="klus-website"
            type="text"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            value={site}
            onChange={(e) => setSite(e.target.value)}
            maxLength={500}
            placeholder="jouwbedrijf.nl"
            aria-invalid={siteError ? true : undefined}
            aria-describedby={siteError ? "klus-site-fout" : undefined}
            className={field}
          />
          <button type="submit" disabled={reading || site.trim().length < 3} className="btn-primary flex-shrink-0 disabled:opacity-50">
            {reading ? tx(T.websiteLezen) : tx(T.websiteKnop)}
          </button>
        </div>
        {siteError ? (
          <p id="klus-site-fout" role="alert" className="mt-3 text-sm font-medium text-crit">
            {siteError}
          </p>
        ) : null}
        {found ? (
          <WebsiteGevonden w={found} functie={templates.find((t) => t.key === found.templateKey)?.label ?? null} onOpnieuw={forgetSite} />
        ) : (
          <p className="mt-3 text-xs text-neutralx-500">{tx(T.geenWebsite)}</p>
        )}
      </form>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
        <div className="min-w-0 space-y-5" onChange={used} data-chatknop-velden="">
          <Groep title={tx(T.watMoetEr)}>
            <div className="min-w-0 sm:col-span-2">
              <SjabloonGalerij
                sjablonen={templates.map((t) => ({ key: t.key, label: t.label, rateCents: t.rateCents, branche: t.branche }))}
                gekozen={tpl === ANDERS ? "" : tpl}
                onKies={(key) => pickTemplate(key)}
                kop={tx(T.kiesFunctie)}
                teksten={kiezerTeksten}
                verplicht
                meetcode="klus-functie"
                onEigen={() => setTpl(ANDERS)}
              />
            </div>
            {tpl === ANDERS ? (
              <label className="block sm:col-span-2">
                <span className="block text-sm font-medium text-ink">{tx(T.naamKlus)}</span>
                <input value={eigen} onChange={(e) => setEigen(e.target.value)} maxLength={120} placeholder={tx(T.naamKlusVoorbeeld)} className={`mt-1.5 ${field}`} />
              </label>
            ) : null}
            <label className="block sm:col-span-2">
              <span className="block text-sm font-medium text-ink">{tx(T.omschrijving)}</span>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={found ? 5 : 3} maxLength={2000} className={`mt-1.5 ${field}`} />
            </label>
          </Groep>

          <Groep title={tx(T.waarWanneer)}>
            <label className="block">
              <span className="block text-sm font-medium text-ink">{tx(T.plaats)}</span>
              <input data-track="klus-plaats" value={city} onChange={(e) => setCity(e.target.value)} list="klus-steden" maxLength={80} autoComplete="address-level2" placeholder={tx(T.plaatsVoorbeeld)} className={`mt-1.5 ${field}`} />
              <datalist id="klus-steden">
                {cities.map((c) => (
                  <option key={c.name} value={c.name} />
                ))}
              </datalist>
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-ink">{tx(T.datum)}</span>
              <input type="date" data-track="klus-datum" value={date} min={today || undefined} onChange={(e) => setDate(e.target.value)} className={`mt-1.5 ${field}`} />
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-ink">{tx(T.van)}</span>
              <input type="time" data-track="klus-tijd" value={start} onChange={(e) => setStart(e.target.value)} className={`mt-1.5 ${field}`} />
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-ink">{tx(T.tot)}</span>
              <input type="time" data-track="klus-tijd" value={end} onChange={(e) => setEnd(e.target.value)} className={`mt-1.5 ${field}`} />
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-ink">{tx(T.pauze)}</span>
              <select value={breakMinutes} onChange={(e) => setBreakMinutes(Number(e.target.value))} className={`mt-1.5 ${field}`}>
                {PAUZES.map((p) => (
                  <option key={p} value={p}>
                    {p === 0 ? tx(T.geenPauze) : tx(T.minuten, { p })}
                  </option>
                ))}
              </select>
            </label>
          </Groep>

          <Groep title={tx(T.hoeveelTarief)}>
            <Veld id="klus-positions" label={tx(T.aantalMensen)} value={positions} onChange={setPositions} />
            <Veld
              id="klus-rate"
              label={tx(T.uurtarief)}
              value={rate}
              onChange={setRate}
              prefix="€"
              hint={rateCents < minRateCents ? tx(T.minimum, { bedrag: euroCents(minRateCents) }) : tx(T.hogerTarief)}
            />
          </Groep>
        </div>

        <div className="rounded-3xl border border-hair bg-white p-6 shadow-sm md:p-8 lg:sticky lg:top-24" aria-live="polite" data-chatknop-velden="">
          <p className="eyebrow">{tx(T.zoZietHij)}</p>
          <p className="mt-1 text-xs text-neutralx-500">{tx(T.zoZienKrachten)}</p>
          <div className="mx-auto mt-4 max-w-sm">
            <KlusKaart title={kaart.title} bedrijf={bedrijf} city={kaart.city} when={when} rateCents={effectiveRate} hours={cost.hours} />
          </div>
          <p className="mt-3 text-center text-xs text-neutralx-600">
            {people === 1 ? tx(T.eenPersoon, { n: people, uren: uurNl(cost.hours) }) : tx(T.meerMensen, { n: people, uren: uurNl(cost.hours) })}
          </p>

          {/* de chatknop rechtsonder valt niet over de bedragen (lib/marketing/chatknop-vrij.ts, 22 nov 2026); alle bedragen op de cent
              en het totaal is de som van de twee erboven (lib/klusconcept/kosten-tekst.ts, 23 nov 2026) */}
          {gratisMaand ? (
            <>
              <KostenLijst
                className="mt-5"
                chatknopVrij
                groot
                loonLabel={people > 1 ? tx(T.loonKrachten) : tx(T.loonKracht)}
                platformLabel={tx(T.platformEersteMaand)}
                totaalLabel={tx(T.totaalEersteMaand)}
                loon={eersteMaand.loon}
                platform={eersteMaand.platform}
                totaal={eersteMaand.totaal}
              />
              <p className="mt-2 text-xs leading-relaxed text-neutralx-500">
                {tx(T.eersteMaandUitleg, { bedrag: bedragen.platform })}
              </p>
            </>
          ) : (
            <KostenLijst
              className="mt-5"
              chatknopVrij
              groot
              loonLabel={people > 1 ? tx(T.loonKrachten) : tx(T.loonKracht)}
              platformLabel={tx(T.platformUren, { uren: uurNl(cost.totalHours) })}
              totaalLabel={tx(T.totaalExcl)}
              loon={bedragen.loon}
              platform={bedragen.platform}
              totaal={bedragen.totaal}
            />
          )}

          {supply ? (
            <p className="mt-5 rounded-2xl bg-mintwash p-4 text-sm text-brand-700">
              {vulInMet(tx(T.aanbod), { aantal: <strong>{supply}</strong>, plaats: city.trim() })}
            </p>
          ) : null}

          <button type="button" data-track="klus-plaatsknop" onClick={save} disabled={saving} className="btn-primary mt-6 w-full disabled:opacity-50">
            {saving ? tx(T.geduld) : employer ? tx(T.plaatsKnopWerkgever) : tx(T.plaatsKnop)}
          </button>
          {fout ? (
            <p role="alert" className="mt-3 text-sm font-medium text-crit">
              {fout}
            </p>
          ) : null}
          <p className="mt-3 text-xs leading-relaxed text-neutralx-500">
            {!ready ? tx(T.hintVul) : employer ? tx(T.hintWerkgever) : tx(T.hintBrowser)}
          </p>
          {employer ? null : (
            <KlusAanvraag
              klus={{ functie: title, plaats: city.trim(), datum: date, van: start, tot: end, aantal: people, tariefCents: effectiveRate, omschrijving: description.trim().slice(0, 1000) }}
              bedrijfVoorstel={found?.bedrijf ?? ""}
            />
          )}
        </div>
      </div>

      <KlusSimulatie
        klus={kaart}
        supply={supply}
        logo={found?.logo ?? null}
        kleur={found?.kleur ?? null}
        kosten={
          gratisMaand
            ? { loonCents: costOne.grossTotalCents, feeCents: 0, totaalCents: costOne.grossTotalCents }
            : { loonCents: costOne.grossTotalCents, feeCents: costOne.feeTotalCents, totaalCents: costOne.totalCents }
        }
      />
    </div>
  );
}
