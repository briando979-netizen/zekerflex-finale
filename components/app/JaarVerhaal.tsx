"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { copyText } from "@/lib/clipboard";
import { vulIn } from "@/lib/i18n/vul-in";
import { LogoGlyph } from "@/components/brand/Logo";
import type { JaarAantal, JaarTeksten } from "@/lib/i18n/jaar";
import type { JaarCijfers } from "@/lib/worker/jaar-kern";

// ---------------------------------------------------------------------------
// "Jouw jaar" (9 dec 2026): het jaar van de werker als verhaal in dia's, schermvullend. Tik rechts = volgende, tik links
// = vorige, pijltjes en Escape op het toetsenbord; het loopt nooit vanzelf door. De dia's zijn om en om donker en licht,
// in vaste eigen kleuren (inline), zodat het thema van de app er niets aan verandert. Alle tekst komt als prop uit
// lib/i18n/jaar.ts (de taalbewaker keurt vaste zinnen hier af), de cijfers uit lib/worker/jaar-kern.ts; maandnamen,
// weekdagen en bedragen maakt Intl in de taal van de teksten.
// Het venster staat in een portal op body: <main> van de werker-app is verschoven (animatie), daarbinnen pakt fixed niet
// het hele scherm en ligt de balk onderaan eroverheen. Het verschijnt pas in de browser, dus geen hydratieverschil.
// ---------------------------------------------------------------------------

const KLUSSEN_HREF = "/dashboard/klussen";
const DEEL_URL = "https://zekerflex.com";
const GEEL = "#F5C842";
const INKT = "#0A0F0D";

interface Thema {
  achter: string;
  tekst: string;
  zacht: string;
  accent: string;
  spoor: string;
  vol: string;
  knop: string;
  knopTekst: string;
}

const DONKER: Thema = {
  achter: "radial-gradient(80rem 50rem at 115% -15%, rgba(79, 224, 160, 0.2), transparent 55%), #0A0F0D",
  tekst: "#F4F5F2",
  zacht: "rgba(244, 245, 242, 0.74)",
  accent: "#4FE0A0",
  spoor: "rgba(244, 245, 242, 0.24)",
  vol: "#F4F5F2",
  knop: "#4FE0A0",
  knopTekst: INKT,
};

const LICHT: Thema = {
  achter: "radial-gradient(70rem 45rem at -20% 115%, rgba(79, 224, 160, 0.3), transparent 55%), #F4F5F2",
  tekst: INKT,
  zacht: "rgba(10, 15, 13, 0.7)",
  accent: "#0E5C4A",
  spoor: "rgba(10, 15, 13, 0.16)",
  vol: INKT,
  knop: INKT,
  knopTekst: "#F4F5F2",
};

interface Dia {
  sleutel: string;
  kop: string;
  /** het grote: een getal, jaartal, bedrag, of (grootIsTekst) een maandnaam of korte zin */
  groot: string;
  grootIsTekst: boolean;
  /** het grote is een bedrag: geel */
  grootIsGeld: boolean;
  /** de vette zin onderaan; {bedrag} erin wordt `bedrag`, in geel */
  zin: string;
  bedrag: string | null;
  noot: string | null;
  knoppen: "slot" | "leeg" | null;
}

const GEWONE_DIA = { grootIsTekst: false, grootIsGeld: false, bedrag: null, noot: null, knoppen: null } as const;

const getal = (n: number, taal: string, decimalen = 0): string =>
  new Intl.NumberFormat(taal, { minimumFractionDigits: 0, maximumFractionDigits: decimalen }).format(n);

const euro = (cents: number, taal: string, decimalen: 0 | 2): string =>
  new Intl.NumberFormat(taal, { style: "currency", currency: "EUR", minimumFractionDigits: decimalen, maximumFractionDigits: decimalen }).format(
    cents / 100,
  );

const procent = (p: number, taal: string): string =>
  new Intl.NumberFormat(taal, { style: "percent", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(p / 100);

/** De naam van een maand (1-12) in de taal van de teksten, met een hoofdletter (hij staat groot en alleen). */
function maandNaam(jaar: number, maand: number, taal: string): string {
  const naam = new Intl.DateTimeFormat(taal, { month: "long", timeZone: "Europe/Amsterdam" }).format(new Date(Date.UTC(jaar, maand - 1, 15, 12)));
  return naam.charAt(0).toLocaleUpperCase(taal) + naam.slice(1);
}

/** De naam van een weekdag (0 = zondag … 6 = zaterdag); 7 januari 2024 was een zondag. */
function weekdagNaam(weekdag: number, taal: string): string {
  return new Intl.DateTimeFormat(taal, { weekday: "long", timeZone: "Europe/Amsterdam" }).format(new Date(Date.UTC(2024, 0, 7 + weekdag, 12)));
}

/** De vorm van een tekst bij een aantal (JaarAantal in lib/i18n/jaar.ts), met {n} en de andere waarden ingevuld. */
function telVorm(tekst: JaarAantal, n: number, taal: string, waarden: Record<string, string | number> = {}): string {
  let vorm = tekst.meer;
  if (n === 1) vorm = tekst.een;
  else {
    const soort = new Intl.PluralRules(taal).select(n);
    if (soort === "one") vorm = tekst.one ?? tekst.meer;
    else if (soort === "few") vorm = tekst.few ?? tekst.meer;
    else if (soort === "many") vorm = tekst.many ?? tekst.meer;
  }
  return vulIn(vorm, { ...waarden, n: getal(n, taal) });
}

/** De dia's van het verhaal: de volledige rij, of de korte versie zonder gewerkte uren. */
function maakDias(c: JaarCijfers, t: JaarTeksten, taal: string): [Dia, ...Dia[]] {
  const intro: Dia = { ...GEWONE_DIA, sleutel: "intro", kop: t.intro.kop, groot: String(c.jaar), zin: t.intro.zin };
  if (c.klussen === 0) {
    return [
      intro,
      {
        ...GEWONE_DIA,
        sleutel: "leeg",
        kop: vulIn(t.leeg.kop, { jaar: c.jaar }),
        groot: t.leeg.groot,
        grootIsTekst: true,
        zin: t.leeg.zin,
        noot: t.leeg.uitleg,
        knoppen: "leeg",
      },
    ];
  }
  const dag = c.favorieteWeekdag === null ? "" : weekdagNaam(c.favorieteWeekdag, taal);
  const maand = c.topMaand === null ? "" : maandNaam(c.jaar, c.topMaand, taal);
  const dias: [Dia, ...Dia[]] = [
    intro,
    { ...GEWONE_DIA, sleutel: "klussen", kop: vulIn(t.klussen.kop, { jaar: c.jaar }), groot: getal(c.klussen, taal), zin: telVorm(t.klussen.zin, c.opdrachtgevers, taal) },
  ];
  if (c.topFunctie) {
    // de naam zoals het bedrijf hem schreef (bedrijfstaal); afgekapt, want een titel kan een hele zin zijn
    const naam = c.topFunctie.naam.length > 40 ? `${c.topFunctie.naam.slice(0, 39).trimEnd()}…` : c.topFunctie.naam;
    dias.push({ ...GEWONE_DIA, sleutel: "functie", kop: t.functie.kop, groot: naam, grootIsTekst: true, zin: telVorm(t.functie.zin, c.topFunctie.klussen, taal) });
  }
  dias.push(
    { ...GEWONE_DIA, sleutel: "uren", kop: t.uren.kop, groot: getal(c.uren, taal, 1), zin: vulIn(t.uren.zin, { dag }) },
    {
      ...GEWONE_DIA,
      sleutel: "maand",
      kop: t.maand.kop,
      groot: maand,
      grootIsTekst: true,
      zin: t.maand.zin,
      bedrag: euro(c.verdiendCents, taal, 0),
      noot: t.maand.noot,
    },
    { ...GEWONE_DIA, sleutel: "dagen", kop: t.dagen.kop, groot: getal(c.gewerkteDagen, taal), zin: telVorm(t.dagen.zin, c.gewerkteDagen, taal) },
    { ...GEWONE_DIA, sleutel: "reeks", kop: t.reeks.kop, groot: getal(c.langsteReeks, taal), zin: telVorm(t.reeks.zin, c.langsteReeks, taal) },
    { ...GEWONE_DIA, sleutel: "tarief", kop: t.tarief.kop, groot: euro(c.gemiddeldTariefCents ?? 0, taal, 2), grootIsGeld: true, zin: t.tarief.zin },
  );
  if (c.betaling) {
    dias.push({ ...GEWONE_DIA, sleutel: "betaling", kop: t.betaling.kop, groot: procent(c.betaling.procent, taal), zin: vulIn(t.betaling.zin, { dagen: c.betaling.dagen }) });
  }
  dias.push({ ...GEWONE_DIA, sleutel: "slot", kop: t.slot.kop, groot: String(c.jaar + 1), zin: t.slot.zin, knoppen: "slot" });
  return dias;
}

/** Hoe groot het grote staat: hoe langer, hoe kleiner, zodat het op een telefoon op één regel past. */
function grootMaat(d: Dia): string {
  if (d.grootIsTekst) {
    // een functienaam kan lang zijn ("Promotiemedewerker evenementen"): dan kleiner, zodat hij niet over vier regels loopt
    if (d.groot.length > 24) return "clamp(1.75rem, 8vw, 3rem)";
    if (d.groot.length > 12) return "clamp(2.25rem, 10vw, 4rem)";
    return "clamp(2.75rem, 13vw, 5rem)";
  }
  const lengte = d.groot.length;
  if (lengte <= 2) return "clamp(6rem, 42vw, 11rem)";
  if (lengte <= 4) return "clamp(5rem, 30vw, 10rem)";
  if (lengte <= 6) return "clamp(3.75rem, 21vw, 8rem)";
  if (lengte <= 8) return "clamp(3rem, 16vw, 6.5rem)";
  return "clamp(2.5rem, 13vw, 5.5rem)";
}

/** Een bedrag: geel op donker, op licht een gele markering met donkere tekst (geel op licht is onleesbaar). */
function Geld({ waarde, donker }: { waarde: string; donker: boolean }) {
  return (
    <span
      className="box-decoration-clone rounded-[0.18em]"
      style={donker ? { color: GEEL } : { backgroundColor: GEEL, color: INKT, padding: "0 0.12em" }}
    >
      {waarde}
    </span>
  );
}

/** De zin onderaan, met het bedrag op de plek van {bedrag}. */
function ZinMetBedrag({ zin, bedrag, donker }: { zin: string; bedrag: string | null; donker: boolean }) {
  if (bedrag === null) return <>{zin}</>;
  return (
    <>
      {zin.split("{bedrag}").map((deel, i) => (
        <Fragment key={i}>
          {i > 0 && <Geld waarde={bedrag} donker={donker} />}
          {deel}
        </Fragment>
      ))}
    </>
  );
}

export function JaarVerhaal({ cijfers, teksten, taal }: { cijfers: JaarCijfers; teksten: JaarTeksten; taal: string }) {
  const router = useRouter();
  const dias = useMemo(() => maakDias(cijfers, teksten, taal), [cijfers, teksten, taal]);
  const [index, setIndex] = useState(0);
  const [inBrowser, setInBrowser] = useState(false);
  const [melding, setMelding] = useState<string | null>(null);
  const venster = useRef<HTMLDivElement>(null);

  const laatste = dias.length - 1;
  const huidig = Math.min(index, laatste);
  const dia = dias[huidig] ?? dias[0];

  const volgende = useCallback(() => {
    setMelding(null);
    setIndex((i) => Math.min(i + 1, laatste));
  }, [laatste]);
  const vorige = useCallback(() => {
    setMelding(null);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);
  const sluit = useCallback(() => {
    router.push(KLUSSEN_HREF);
  }, [router]);

  useEffect(() => {
    setInBrowser(true);
  }, []);

  // zolang het verhaal open is: de pagina eronder scrolt niet mee, en het toetsenbord zit meteen in het venster
  useEffect(() => {
    if (!inBrowser) return;
    const eerder = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    venster.current?.focus();
    return () => {
      document.body.style.overflow = eerder;
    };
  }, [inBrowser]);

  useEffect(() => {
    const toets = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") volgende();
      else if (e.key === "ArrowLeft") vorige();
      else if (e.key === "Escape") sluit();
    };
    window.addEventListener("keydown", toets);
    return () => {
      window.removeEventListener("keydown", toets);
    };
  }, [volgende, vorige, sluit]);

  async function deel() {
    const tekst = telVorm(teksten.slot.deelTekst, cijfers.klussen, taal, { jaar: cijfers.jaar });
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: teksten.slot.deelTitel, text: tekst, url: DEEL_URL });
        return;
      } catch (e) {
        // zelf afgebroken: klaar; een andere fout (geen toestemming, niet ondersteund): dan kopiëren
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    if (await copyText(`${tekst} ${DEEL_URL}`)) setMelding(teksten.slot.gekopieerd);
  }

  // vóór de browser het overneemt (en zonder JavaScript): het begin van het verhaal gewoon op de pagina. Alleen de dia's
  // zonder Intl-opmaak, zodat server en browser precies dezelfde tekst tekenen (geen hydratiefout)
  if (!inBrowser) {
    return (
      <section aria-label={teksten.titel} className="overflow-hidden rounded-3xl px-6 py-10" style={{ background: DONKER.achter, color: DONKER.tekst }}>
        {dias
          .filter((d) => d.sleutel === "intro" || d.sleutel === "leeg")
          .map((d) => (
            <div key={d.sleutel} className="mb-10 last:mb-0">
              <p className="text-sm font-bold uppercase tracking-[0.14em]" style={{ color: DONKER.accent }}>
                {d.kop}
              </p>
              <p className="mt-3 font-display font-black leading-[0.95] tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: grootMaat(d) }}>
                {d.groot}
              </p>
              <p className="mt-6 font-display text-2xl font-extrabold leading-snug">{d.zin}</p>
              {d.noot && (
                <p className="mt-2 text-sm" style={{ color: DONKER.zacht }}>
                  {d.noot}
                </p>
              )}
              {d.knoppen === "leeg" && (
                <Link
                  href={KLUSSEN_HREF}
                  className="mt-8 grid min-h-12 place-items-center rounded-full px-6 text-base font-bold"
                  style={{ backgroundColor: DONKER.knop, color: DONKER.knopTekst }}
                >
                  {teksten.leeg.knop}
                </Link>
              )}
            </div>
          ))}
      </section>
    );
  }

  const thema = huidig % 2 === 0 ? DONKER : LICHT;
  const donker = thema === DONKER;
  const voortgang = vulIn(teksten.voortgang, { n: huidig + 1, totaal: dias.length });
  const randFocus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

  return createPortal(
    <div
      ref={venster}
      role="dialog"
      aria-modal="true"
      aria-label={teksten.titel}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex select-none flex-col overflow-hidden outline-none"
      style={{ background: thema.achter, color: thema.tekst }}
    >
      {/* bovenin: voortgang, merk, jaar en sluiten (boven de tikvlakken) */}
      <div className="relative z-20 mx-auto w-full max-w-md px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div
          role="progressbar"
          aria-label={teksten.titel}
          aria-valuemin={1}
          aria-valuemax={dias.length}
          aria-valuenow={huidig + 1}
          aria-valuetext={voortgang}
          className="flex gap-1.5"
        >
          {dias.map((d, i) => (
            <span key={d.sleutel} className="h-1 flex-1 rounded-full" style={{ backgroundColor: i <= huidig ? thema.vol : thema.spoor }} />
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span aria-hidden className="flex items-center gap-2 font-display text-base font-extrabold tracking-tight">
            <LogoGlyph size={24} tone={donker ? "light" : "dark"} />
            ZekerFlex
          </span>
          <span className="ml-auto text-xs font-bold uppercase tracking-[0.2em]" style={{ color: thema.accent }}>
            {vulIn(teksten.jaarLabel, { jaar: cijfers.jaar })}
          </span>
          <button type="button" onClick={sluit} aria-label={teksten.sluiten} className={`-mr-2 grid h-11 w-11 place-items-center rounded-full ${randFocus}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      </div>

      {/* tikvlakken: links terug, rechts verder */}
      <button
        type="button"
        onClick={vorige}
        aria-label={teksten.vorige}
        aria-disabled={huidig === 0}
        className="absolute inset-y-0 left-0 z-10 w-1/2 cursor-default focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-current focus-visible:[outline-offset:-4px]"
      />
      <button
        type="button"
        onClick={volgende}
        aria-label={teksten.volgende}
        aria-disabled={huidig === laatste}
        className="absolute inset-y-0 right-0 z-10 w-1/2 cursor-default focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-current focus-visible:[outline-offset:-4px]"
      />

      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-end px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div aria-live="polite" aria-atomic="true">
          <div key={dia.sleutel} className="pointer-events-none motion-safe:animate-slide-up-fade">
            <p className="sr-only">{voortgang}</p>
            <p className="text-sm font-bold uppercase tracking-[0.14em]" style={{ color: thema.accent }}>
              {dia.kop}
            </p>
            <p className="mt-3 font-display font-black leading-[0.95] tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: grootMaat(dia) }}>
              {dia.grootIsGeld ? <Geld waarde={dia.groot} donker={donker} /> : dia.groot}
            </p>
            <p className="mt-6 font-display text-2xl font-extrabold leading-snug">
              <ZinMetBedrag zin={dia.zin} bedrag={dia.bedrag} donker={donker} />
            </p>
            {dia.noot && (
              <p className="mt-2 text-sm" style={{ color: thema.zacht }}>
                {dia.noot}
              </p>
            )}
          </div>
        </div>

        {/* de knoppen van de laatste dia liggen boven de tikvlakken */}
        {dia.knoppen && (
          <div className="relative z-20 mt-8 flex flex-col gap-3">
            {dia.knoppen === "slot" && (
              <button
                type="button"
                onClick={() => void deel()}
                className={`min-h-12 rounded-full px-6 text-base font-bold ${randFocus}`}
                style={{ backgroundColor: thema.knop, color: thema.knopTekst }}
              >
                {teksten.slot.deel}
              </button>
            )}
            <Link
              href={KLUSSEN_HREF}
              className={`grid min-h-12 place-items-center rounded-full border-2 px-6 text-base font-bold ${randFocus}`}
              style={
                dia.knoppen === "leeg"
                  ? { backgroundColor: thema.knop, borderColor: thema.knop, color: thema.knopTekst }
                  : { borderColor: thema.tekst, color: thema.tekst }
              }
            >
              {dia.knoppen === "leeg" ? teksten.leeg.knop : teksten.slot.klussen}
            </Link>
            {melding && (
              <p role="status" className="text-center text-sm" style={{ color: thema.zacht }}>
                {melding}
              </p>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
