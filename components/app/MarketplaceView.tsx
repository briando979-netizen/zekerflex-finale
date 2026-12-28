"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import type { MarketplaceShift } from "@/lib/dashboard/marketplace";
import { SHIFT_CATEGORIES, shiftCategory, type ShiftCategoryKey } from "@/lib/shifts/category";
import { ShiftCard, ShiftStatusButton } from "@/components/app/ShiftCard";
import { LocationSheet, type LocFilter } from "@/components/app/LocationSheet";
import { hiddenEmployers } from "@/components/app/ShiftMenu";
import { useFT } from "@/components/i18n/useFT";
import { amsterdamClock, amsterdamDayKey, amsterdamParts } from "@/lib/time/amsterdam";
import { moneyExact } from "@/components/app/ui";
import { SAVED_EVENT, deviceStore, readSaved } from "@/lib/shifts/bewaard";
import { FILTER_SLEUTEL, leesFilters, schrijfFilters } from "@/lib/shifts/filter-onthoud";
import { echteKlussenEerst } from "@/lib/shifts/testklus";
import { ALLE_BRANCHES_ICOON, brancheIcoon } from "@/lib/shifts/branche-keuze";
import { pastBijSeizoen, type SeizoenFilter } from "@/lib/shifts/seizoen-filter";
import { JaarKaart } from "@/components/app/JaarKaart";
import type { JaarTeksten } from "@/lib/i18n/jaar";
import type { OntdekkenTeksten } from "@/lib/i18n/ronde2";
import type { OntdekkenFilterTeksten } from "@/lib/i18n/ronde3";
import type { FavorietRijTeksten } from "@/lib/i18n/ronde4";
import {
  WEEKDAGEN_MA_ZO,
  maandRaster,
  maandenTussen,
  pastBijWeekdagen,
  schuifMaand,
  tariefSchuifMax,
  vergelijkAanbevolen,
} from "@/lib/shifts/ontdekken-kern";

type Sort = "aanbevolen" | "match" | "soonest" | "pay" | "near";

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
/** Type klus in het filter (zoals YoungOnes, 21 nov): beide staan standaard aan */
type KlusType = "freelance" | "uitzend";
const ALLE_TYPEN: readonly KlusType[] = ["freelance", "uitzend"];

/** Een rij met een vinkje in het filter (Type klus, branches), zoals in de app van YoungOnes. */
function VinkRij({ label, aan, onClick, icoon, rechts }: { label: string; aan: boolean; onClick: () => void; icoon?: string; rechts?: ReactNode }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={aan}
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm ${aan ? "border-brand-500" : "border-hairstrong"}`}
    >
      <span aria-hidden className={`grid h-5 w-5 flex-shrink-0 place-items-center rounded-md border ${aan ? "border-brand-500 bg-brand-500 text-white" : "border-hairstrong bg-white"}`}>
        {aan && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M5 12l5 5 9-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      {icoon && <span aria-hidden>{icoon}</span>}
      <span className="min-w-0 flex-1 font-medium text-ink">{label}</span>
      {rechts}
    </button>
  );
}

// Days in Dutch time: the list is rendered on the UTC server first, and a shift
// at 00:30 belongs to the Dutch day whatever zone the phone is in.
const dayKey = (d: Date) => amsterdamDayKey(d);

/** De tekst waarop een klus bij een seizoen hoort: titel en omschrijving (lib/shifts/seizoen-filter.ts). */
const seizoenTekst = (s: MarketplaceShift) => `${s.title} ${s.description ?? ""}`;

function isTomorrow(d: Date): boolean {
  const p = amsterdamParts(new Date());
  return dayKey(d) === new Date(Date.UTC(p.year, p.month - 1, p.day + 1)).toISOString().slice(0, 10);
}
function isUpcomingWeekend(d: Date): boolean {
  const day = amsterdamParts(d).weekday; // 0 = Sun, 6 = Sat
  if (day !== 0 && day !== 6) return false;
  const diff = (d.getTime() - Date.now()) / 86_400_000;
  return diff >= -0.5 && diff <= 8;
}

export function MarketplaceView({
  shifts,
  home,
  homeLabel = null,
  initialQuery = "",
  canApply,
  blockReason = null,
  defaultMinRateCents,
  defaultMaxTravel,
  defaultBranches = [],
  alleenUitzend = false,
  leeg,
  seizoen = null,
  favorietHierLabel,
  jaarKaart = null,
  ontdekken,
  beschikbareDagen = [],
  filterTeksten,
  favorietRij,
}: {
  /** de rij "hoge kans" bovenaan: klussen van bedrijven die jou als favoriet hebben (lib/i18n/ronde4.ts, van de server) */
  favorietRij?: FavorietRijTeksten;
  /** de teksten van de maandkalender, de tariefschuif en het verschil freelance/uitzend (lib/i18n/ronde3.ts, van de server) */
  filterTeksten?: OntdekkenFilterTeksten;
  /** de teksten van "Aanbevolen" en "Jouw beschikbare dagen" (lib/i18n/ronde2.ts, van de server); zonder teksten de oude sortering */
  ontdekken?: OntdekkenTeksten;
  /** de weekdagen (0 = zondag) waarop de werker in zijn voorkeuren beschikbaar is: de knop "Mijn beschikbaarheid" */
  beschikbareDagen?: number[];
  /** de aankondiging van "Jouw jaar" (1 december t/m 31 januari; lib/worker/jaar-kern.ts), op de server bepaald */
  jaarKaart?: { jaar: number; teksten: JaarTeksten["kaart"] } | null;
  /**
   * het seizoen van dit moment (lib/shifts/seizoen-filter.ts), op de server bepaald (geen `new Date()` in de browser: hydratiefout) met
   * de knoptekst in de taal van de werker. De knop staat er alleen als er een klus bij past.
   */
  seizoen?: (SeizoenFilter & { label: string }) | null;
  /** de tekst van het snelle filter "Waar ik favoriet ben" (lib/i18n/klus-extra.ts); zonder tekst geen filter */
  favorietHierLabel?: string;
  /** de branches die de werker bij de start koos: het filter staat er standaard op (en kan weg) */
  defaultBranches?: ShiftCategoryKey[];
  /** uitzendkracht zonder KVK: Type klus staat standaard alleen op Uitzendklussen (hij kan alleen daarop reageren) */
  alleenUitzend?: boolean;
  /**
   * Zonder één klus: wat er in het vak staat, met één knop. De filterbalk met het zoekveld blijft dan gewoon staan
   * (zoals bij YoungOnes; 21 nov: het vergrootglas in de balk springt naar #zoeken en deed anders niets).
   */
  leeg?: { titel: string; tekst: string; knop: string; href: string };
  shifts: MarketplaceShift[];
  home: { lat: number; lng: number } | null;
  homeLabel?: string | null;
  initialQuery?: string;
  canApply: boolean;
  /** why applying is blocked (verification pending, …) — shown as a hint on each card */
  blockReason?: string | null;
  defaultMinRateCents: number | null;
  defaultMaxTravel: number | null;
}) {
  void canApply;
  void blockReason;
  void defaultMaxTravel;
  void favorietHierLabel;
  const t = useFT();
  const mk = t.market;
  // standaard "Aanbevolen" (matchscore, favoriet, gevolgd, eerder gewerkt; lib/shifts/ontdekken-kern.ts)
  const standaardSort: Sort = ontdekken ? "aanbevolen" : home ? "match" : "soonest";
  const [sort, setSort] = useState<Sort>(standaardSort);
  const [q, setQ] = useState(initialQuery);
  const [minRate, setMinRate] = useState<number>(defaultMinRateCents ? Math.round(defaultMinRateCents / 100) : 0);
  // "Tijden" (ochtend/middag/avond) staat sinds 21 nov niet meer in het filter (eigenaar: "haal tijden weg in de filter")
  const [typen, setTypen] = useState<Set<KlusType>>(new Set(alleenUitzend ? ["uitzend"] : ALLE_TYPEN));
  // Branches (sectors) — multi-select over the full list, not just what happens to be on screen.
  const [branches, setBranches] = useState<Set<ShiftCategoryKey>>(new Set(defaultBranches));
  const [quick, setQuick] = useState<Set<string>>(new Set());
  // de seizoensknop (bijv. "🎄 Kerstklussen"): aan = alleen klussen die bij het seizoen horen
  const [seizoenAan, setSeizoenAan] = useState(false);
  const [dates, setDates] = useState<Set<string>>(new Set());
  // de maand die de kalender bij Dagen toont; null = de huidige maand (pas in de browser bepaald, bij het openen)
  const [kalMaand, setKalMaand] = useState<{ jaar: number; maand: number } | null>(null);
  // het uitklapblok "Wat is het verschil?" bij Type klus
  const [typeUitleg, setTypeUitleg] = useState(false);
  // "Jouw beschikbare dagen": alleen klussen op deze weekdagen (0 = zondag); leeg = alle dagen
  const [weekdagen, setWeekdagen] = useState<Set<number>>(new Set());
  const wisselWeekdag = (d: number) =>
    setWeekdagen((prev) => {
      const n = new Set(prev);
      if (n.has(d)) n.delete(d);
      else n.add(d);
      return n;
    });
  const [openChip, setOpenChip] = useState<string | null>(null);
  // "Melding bij nieuwe klussen" onder het zoekveld (24 dec 2026): bewaart het zoekwoord als klus-melding, dezelfde die je bij
  // Beschikbaarheid kunt maken (PUT /api/me/preferences, addAlert). `alertVoor` = het zoekwoord waarvoor hij net is aangezet.
  const [alertVoor, setAlertVoor] = useState<string | null>(null);
  const [alertBezig, setAlertBezig] = useState(false);
  const [alertFout, setAlertFout] = useState(false);
  async function bewaarAlert() {
    const label = q.trim().slice(0, 80);
    if (label.length < 3 || alertBezig) return;
    setAlertBezig(true);
    setAlertFout(false);
    try {
      const r = await fetch("/api/me/preferences", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addAlert: { label } }) });
      if (r.ok) setAlertVoor(label);
      else setAlertFout(true);
    } catch {
      setAlertFout(true);
    } finally {
      setAlertBezig(false);
    }
  }
  const [loc, setLoc] = useState<LocFilter | null>(null);
  const [locOpen, setLocOpen] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  // klussen bewaard met het hartje (op dit apparaat); volgt het hartje meteen
  const [saved, setSaved] = useState<Set<string>>(new Set());

  useEffect(() => {
    setHidden(hiddenEmployers());
  }, []);

  // De filters van het vorige bezoek terugzetten (lib/shifts/filter-onthoud.ts), één keer, na het eerste tekenen: de server kent de
  // opslag van de browser niet. Een sortering die hier niet bestaat (geen thuisadres meer) en het soort klus van een uitzendkracht
  // zonder KVK (alleen uitzendklussen) nemen we niet over.
  const [filtersGeladen, setFiltersGeladen] = useState(false);
  useEffect(() => {
    try {
      const f = leesFilters(localStorage.getItem(FILTER_SLEUTEL));
      if (f) {
        const magSort = f.sort !== null && (f.sort === "aanbevolen" ? Boolean(ontdekken) : f.sort === "match" || f.sort === "near" ? Boolean(home) : true);
        if (f.sort !== null && magSort) setSort(f.sort);
        if (f.quick.length) setQuick(new Set(f.quick));
        if (f.weekdagen.length) setWeekdagen(new Set(f.weekdagen));
        if (!alleenUitzend && f.typen.length) setTypen(new Set(f.typen));
        if (f.loc) setLoc(f.loc);
      }
    } catch {
      /* opslag geblokkeerd: de filters beginnen gewoon zoals altijd */
    }
    setFiltersGeladen(true);
    // alleen bij het openen van het scherm
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // bewaren bij elke wijziging, pas nadat het terugzetten klaar is (anders schrijft het begin de bewaarde keuze weg)
  useEffect(() => {
    if (!filtersGeladen) return;
    try {
      // "saved" (de knop met het hartje) is een weergave, geen filter om te onthouden: leesFilters laat hem vallen
      localStorage.setItem(FILTER_SLEUTEL, schrijfFilters({ sort, quick: [...quick], weekdagen: [...weekdagen], typen: [...typen], loc }));
    } catch {
      /* opslag vol of geblokkeerd */
    }
  }, [filtersGeladen, sort, quick, weekdagen, typen, loc]);

  useEffect(() => {
    const load = () => setSaved(readSaved(deviceStore()));
    load();
    window.addEventListener(SAVED_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(SAVED_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const toggle = (setter: typeof setQuick) => (key: string) =>
    setter((prev) => {
      const n = new Set(prev);
      n.has(key) ? n.delete(key) : n.add(key);
      return n;
    });

  const dayOptions = useMemo(() => {
    const seen = new Map<string, Date>();
    for (const s of shifts) {
      const d = new Date(s.startsAt);
      const k = dayKey(d);
      if (!seen.has(k)) seen.set(k, d);
    }
    return [...seen.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, 21);
  }, [shifts]);
  // de dagen met minstens één klus: een stip in de kalender
  const dagenMetKlus = useMemo(() => new Set(shifts.map((s) => dayKey(new Date(s.startsAt)))), [shifts]);
  // de schuif bij Min. uurtarief loopt tot het hoogste tarief in de lijst
  const schuifMax = useMemo(() => tariefSchuifMax(shifts.map((s) => s.hourlyRateCents), minRate), [shifts, minRate]);

  // 21 dec 2026 (eigenaar: "te veel filters die hetzelfde doen"): Snel heeft nog drie knoppen.
  // - "Bewaard" staat hier niet meer: daarvoor is de eigen knop met het hartje naast de filters.
  // - "Je bent hier favoriet" is weg: "Favorieten" toont die bedrijven al (samen met gevolgd en eerder gewerkt).
  // - "Morgen" en "Weekend" staan bij Dagen (DAG_SNEL), naast de kalender en de weekdagen: alles over wanneer op één plek.
  const QUICK: { k: string; l: string }[] = [
    { k: "favorites", l: mk.qFavorites },
    { k: "replacement", l: mk.qReplacement },
    { k: "free", l: mk.qFree },
  ];
  const DAG_SNEL: { k: string; l: string }[] = [
    { k: "tomorrow", l: mk.qTomorrow },
    { k: "weekend", l: mk.qWeekend },
  ];
  const dagSnelAan = DAG_SNEL.filter((f) => quick.has(f.k)).length;
  const dagSnel = (
    <div className="mb-2 flex flex-wrap gap-2">
      {DAG_SNEL.map((f) => (
        <button
          key={f.k}
          type="button"
          onClick={() => toggle(setQuick)(f.k)}
          aria-pressed={quick.has(f.k)}
          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${quick.has(f.k) ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong"}`}
        >
          {f.l}
        </button>
      ))}
    </div>
  );

  const SORTS: { k: Sort; l: string }[] = [
    ...(ontdekken ? [{ k: "aanbevolen" as Sort, l: ontdekken.aanbevolen }] : []),
    ...(home ? [{ k: "match" as Sort, l: mk.sortMatch }] : []),
    { k: "soonest", l: mk.sortSoonest },
    { k: "pay", l: mk.sortPay },
    ...(home ? [{ k: "near" as Sort, l: mk.sortNear }] : []),
  ];
  const activeFilters =
    quick.size + dates.size + (weekdagen.size ? 1 : 0) + (typen.size < ALLE_TYPEN.length ? 1 : 0) + (minRate ? 1 : 0) + (branches.size ? 1 : 0) + (loc ? 1 : 0) + (seizoenAan ? 1 : 0);
  function clearAll() {
    setQuick(new Set());
    setSeizoenAan(false);
    setDates(new Set());
    setWeekdagen(new Set());
    setTypen(new Set(ALLE_TYPEN));
    setMinRate(0);
    setBranches(new Set());
    setLoc(null);
    setQ("");
  }

  // mark the marketplace as seen (clears the "nieuw" badge next visit)
  useEffect(() => {
    fetch("/api/me/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marketplaceSeenAt: new Date().toISOString() }),
    }).catch(() => undefined);
  }, []);

  const categoryOf = useMemo(() => new Map(shifts.map((s) => [s.id, shiftCategory(s.title, s.skill).key])), [shifts]);
  const branchCounts = useMemo(() => {
    const c = new Map<ShiftCategoryKey, number>();
    for (const k of categoryOf.values()) c.set(k, (c.get(k) ?? 0) + 1);
    return c;
  }, [categoryOf]);

  const filtered = useMemo(() => {
    let out = shifts.filter((s) => {
      if (hidden.has(s.branch)) return false;
      if (q && !`${s.title} ${s.company} ${s.branch} ${s.city}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (minRate && s.hourlyRateCents < minRate * 100) return false;
      if (loc && loc.maxKm < 60 && haversineKm(loc, { lat: s.branchLat, lng: s.branchLng }) > loc.maxKm) return false;
      if (!typen.has(s.viaUitzendbureau || s.uitzendPartner ? "uitzend" : "freelance")) return false;
      if (branches.size && !branches.has(categoryOf.get(s.id) ?? "algemeen")) return false;
      const d = new Date(s.startsAt);
      // Favorieten: bedrijven die je volgt (❤️) of waar je al eerder werkte.
      if (quick.has("favorites") && s.workedHereBefore <= 0 && !s.followed && !s.favorietBijBedrijf) return false;
      if (seizoen && seizoenAan && !pastBijSeizoen(seizoenTekst(s), seizoen.woorden)) return false;
      if (quick.has("saved") && !saved.has(s.id)) return false;
      if (quick.has("replacement") && !s.isReplacement) return false;
      if (quick.has("tomorrow") && !isTomorrow(d)) return false;
      if (quick.has("weekend") && !isUpcomingWeekend(d)) return false;
      if (quick.has("free") && s.busy) return false; // overlaps own work (lib/shifts/worker-overlap)
      if (dates.size && !dates.has(dayKey(d))) return false;
      if (!pastBijWeekdagen(s.weekday, weekdagen)) return false;
      return true;
    });
    out = [...out].sort((a, b) => {
      // Echte klussen altijd boven testklussen (geen werk achter), daarna de eigen klus-alerts
      // ("verschijnt bovenaan"), dan de gekozen volgorde.
      const echt = echteKlussenEerst(a, b);
      if (echt !== 0) return echt;
      // een klus waar het bedrijf met spoed iemand zoekt (spoedoproep met toeslag) staat daarboven
      if (Boolean(a.spoed) !== Boolean(b.spoed)) return a.spoed ? -1 : 1;
      if (Boolean(a.alert) !== Boolean(b.alert)) return a.alert ? -1 : 1;
      if (sort === "aanbevolen") return vergelijkAanbevolen(a, b);
      if (sort === "match") return (b.match?.score ?? 0) - (a.match?.score ?? 0);
      if (sort === "pay") return b.hourlyRateCents - a.hourlyRateCents;
      if (sort === "near") return (a.match?.distanceKm ?? 999) - (b.match?.distanceKm ?? 999);
      return a.startsAt < b.startsAt ? -1 : 1;
    });
    return out;
  }, [shifts, q, minRate, loc, typen, branches, categoryOf, sort, quick, dates, weekdagen, hidden, saved, seizoen, seizoenAan]);
  const savedCount = useMemo(() => shifts.filter((s) => saved.has(s.id)).length, [shifts, saved]);
  // De rij "hoge kans" (ronde 4) alleen zolang de werker niets zocht of filterde: alle filters staan nog zoals bij het openen
  // (de eigen voorkeuren als minimumtarief en branches tellen dus niet als "filter").
  const startMinRate = defaultMinRateCents ? Math.round(defaultMinRateCents / 100) : 0;
  const zoalsBegin =
    !q.trim() &&
    quick.size === 0 &&
    dates.size === 0 &&
    weekdagen.size === 0 &&
    !loc &&
    !seizoenAan &&
    minRate === startMinRate &&
    typen.size === (alleenUitzend ? 1 : ALLE_TYPEN.length) &&
    branches.size === defaultBranches.length &&
    defaultBranches.every((b) => branches.has(b));
  const favorieten = useMemo(
    () =>
      favorietRij
        ? filtered
            .filter((s) => s.favorietBijBedrijf && !s.busy && !s.testklus)
            .sort((a, b) => (a.startsAt < b.startsAt ? -1 : 1))
            .slice(0, 10)
        : [],
    [filtered, favorietRij],
  );
  // hoeveel klussen er bij het seizoen horen (zonder de verborgen opdrachtgevers): de knop verschijnt alleen als dat er minstens één is
  const seizoenAantal = useMemo(
    () => (seizoen ? shifts.filter((s) => !hidden.has(s.branch) && pastBijSeizoen(seizoenTekst(s), seizoen.woorden)).length : 0),
    [shifts, seizoen, hidden],
  );

  const Chip = ({ id, label, count, active }: { id: string; label: string; count?: number; active?: boolean }) => {
    const on = openChip === id || Boolean(count) || active;
    return (
      <button
        type="button"
        onClick={() => setOpenChip((v) => (v === id ? null : id))}
        className={`flex flex-shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
          on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong bg-white text-neutralx-600"
        }`}
      >
        {label}
        {count ? <span className="rounded-full bg-brand-500 px-1.5 text-[10px] text-white">{count}</span> : null}
        <span className={`text-[9px] transition ${openChip === id ? "rotate-180" : ""}`} aria-hidden>▼</span>
      </button>
    );
  };

  return (
    <div>
      {/* filter chips */}
      <div className="sticky top-14 z-10 -mx-4 mb-5 border-b border-hair bg-paper-soft/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <input
          id="zoeken"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={mk.search}
          aria-label={mk.search}
          className="mb-2.5 w-full rounded-full border border-hairstrong bg-white px-4 py-2 text-sm outline-none focus:border-brand-500"
        />
        {q.trim().length >= 3 &&
          (alertVoor === q.trim().slice(0, 80) ? (
            <p role="status" className="mb-2.5 text-xs font-medium text-brand-700">
              {mk.alertAan}
            </p>
          ) : (
            <div className="mb-2.5">
              <button
                type="button"
                onClick={() => void bewaarAlert()}
                disabled={alertBezig}
                className="min-h-[40px] max-w-full truncate rounded-full border border-hairstrong bg-white px-3.5 text-xs font-semibold text-ink disabled:opacity-60"
              >
                {mk.alertKnop(q.trim().slice(0, 40))}
              </button>
              {alertFout && (
                <p role="alert" className="mt-1 text-xs font-medium text-crit">
                  {mk.alertMislukt}
                </p>
              )}
            </div>
          ))}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setOpenChip((v) => (v === "all" ? null : "all"))}
            aria-label={mk.allFilters}
            className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-full border ${
              activeFilters ? "border-brand-500 bg-brand-500 text-white" : "border-hairstrong bg-white text-neutralx-600"
            }`}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          {/* sorteren als icoonknop naast de filters, dan Snelle filters · Dagen · Locatie: de balk van YoungOnes (20 nov) */}
          <button
            type="button"
            onClick={() => setOpenChip((v) => (v === "sort" ? null : "sort"))}
            aria-label={mk.sort}
            title={mk.sort}
            aria-expanded={openChip === "sort"}
            className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-full border ${
              sort !== standaardSort || openChip === "sort" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong bg-white text-neutralx-600"
            }`}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M4 7h10M4 12h7M4 17h4M17 6v12m0 0-3-3m3 3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {/* het seizoen van dit moment: opvallend vooraan de snelle filters, alleen als er een klus bij past (nog eens tikken zet hem uit) */}
          {seizoen && (seizoenAantal > 0 || seizoenAan) && (
            <button
              type="button"
              onClick={() => setSeizoenAan((v) => !v)}
              aria-pressed={seizoenAan}
              className={`flex flex-shrink-0 items-center gap-1 rounded-full border-2 border-[#E5484D] px-3 py-[5px] text-xs font-semibold transition ${
                seizoenAan ? "bg-[#FDE2E3] text-[#7F1D1D]" : "bg-white text-ink"
              }`}
            >
              <span aria-hidden>{seizoen.emoji}</span>
              {seizoen.label}
            </button>
          )}
          <Chip id="quick" label={mk.quick} count={QUICK.filter((f) => quick.has(f.k)).length} />
          <Chip id="days" label={mk.days} count={dates.size + weekdagen.size + dagSnelAan} />
          <button
            type="button"
            onClick={() => setLocOpen(true)}
            className={`flex flex-shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              loc ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong bg-white text-neutralx-600"
            }`}
          >
            {mk.location}
            {loc && <span className="rounded-full bg-brand-500 px-1.5 text-[10px] text-white">1</span>}
            <span className="text-[9px]" aria-hidden>▾</span>
          </button>
          <Chip id="branch" label={mk.branches} count={branches.size} />
          <Chip id="type" label={mk.filterTypeKop} active={typen.size < ALLE_TYPEN.length} />
          <Chip id="rate" label={mk.rate} active={minRate > 0} />
          {(savedCount > 0 || quick.has("saved")) && (
            <button
              type="button"
              onClick={() => toggle(setQuick)("saved")}
              aria-pressed={quick.has("saved")}
              className={`flex flex-shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                quick.has("saved") ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong bg-white text-neutralx-600"
              }`}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="text-crit" aria-hidden>
                <path d="M12 20s-7-4.4-9.2-8.5C1.3 8.7 2.8 5.5 6 5.5c2 0 3.2 1.2 4 2.4.8-1.2 2-2.4 4-2.4 3.2 0 4.7 3.2 3.2 6C19 15.6 12 20 12 20Z" />
              </svg>
              {mk.saved}
              <span className="rounded-full bg-brand-500 px-1.5 text-[10px] text-white">{savedCount}</span>
            </button>
          )}
        </div>

        {openChip && (
          <div className="mt-3 rounded-xl border border-hair bg-white p-3 text-sm">
            {(openChip === "sort") && (
              <div className="flex flex-wrap gap-2">
                {SORTS.map((o) => (
                  <button
                    key={o.k}
                    type="button"
                    onClick={() => { setSort(o.k); setOpenChip(null); }}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${sort === o.k ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong"}`}
                  >
                    {o.l}
                  </button>
                ))}
              </div>
            )}
            {(openChip === "quick" || openChip === "all") && (
              <div className="flex flex-wrap gap-2">
                {QUICK.map((f) => (
                  <button
                    key={f.k}
                    type="button"
                    onClick={() => toggle(setQuick)(f.k)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium ${quick.has(f.k) ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong"}`}
                  >
                    {f.l}
                  </button>
                ))}
              </div>
            )}
            {(openChip === "type" || openChip === "all") && (
              <div className={openChip === "all" ? "mt-3" : ""}>
                {openChip === "all" && <p className="mb-1.5 text-xs font-semibold text-neutralx-500">{mk.filterTypeKop}</p>}
                <div className="space-y-2">
                  {ALLE_TYPEN.map((k) => (
                    <VinkRij
                      key={k}
                      label={k === "freelance" ? mk.filterFreelance : mk.filterUitzend}
                      aan={typen.has(k)}
                      onClick={() =>
                        setTypen((prev) => {
                          const n = new Set(prev);
                          if (n.has(k)) n.delete(k);
                          else n.add(k);
                          // minstens één type: anders zie je niets
                          return n.size === 0 ? prev : n;
                        })
                      }
                    />
                  ))}
                </div>
                {/* het verschil tussen freelance en uitzend naast elkaar (de bestaande teksten van de klus-pagina) */}
                {filterTeksten && (
                  <div className="mt-2">
                    <button
                      type="button"
                      aria-expanded={typeUitleg}
                      onClick={() => setTypeUitleg((v) => !v)}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      {typeUitleg ? filterTeksten.type.dicht : filterTeksten.type.open}
                    </button>
                    {typeUitleg && (
                      <div className="mt-2 rounded-xl border border-hair bg-paper-soft p-3">
                        <p className="mb-2 text-xs font-semibold text-ink">{mk.typeTitle}</p>
                        <div className="grid grid-cols-2 gap-3 text-[11px] leading-snug text-neutralx-600">
                          {(
                            [
                              [mk.filterFreelance, mk.typeFreelance],
                              [mk.filterUitzend, mk.typeUitzend],
                            ] as const
                          ).map(([kop, regels]) => (
                            <div key={kop}>
                              <p className="mb-1 font-semibold text-ink">{kop}</p>
                              <ul className="space-y-1">
                                {regels.map((r) => (
                                  <li key={r} className="flex gap-1">
                                    <span aria-hidden>•</span>
                                    <span>{r}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {(openChip === "rate" || openChip === "all") && (
              <div className={openChip === "all" ? "mt-3" : ""}>
                {/* een schuif voor het minimale uurtarief; het getal blijft ernaast staan (en is ook in te typen) */}
                <input
                  type="range"
                  min={0}
                  max={schuifMax}
                  step={1}
                  value={Math.min(minRate, schuifMax)}
                  onChange={(e) => setMinRate(Number(e.target.value))}
                  aria-label={filterTeksten?.tarief.schuif ?? mk.minRate}
                  aria-valuetext={minRate > 0 ? `€ ${minRate} ${mk.perHourUnit}` : (filterTeksten?.tarief.geenMinimum ?? "0")}
                  className="mb-2 w-full accent-brand-500"
                />
                <label className="flex items-center gap-2 text-xs">
                  {mk.minRate}
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={minRate || ""}
                    onChange={(e) => setMinRate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-20 rounded-lg border border-hairstrong px-2 py-1"
                  />
                  {mk.perHourUnit}
                  {minRate === 0 && filterTeksten && <span className="text-neutralx-400">· {filterTeksten.tarief.geenMinimum}</span>}
                </label>
              </div>
            )}
            {openChip === "all" && (
              <button
                type="button"
                onClick={() => setLocOpen(true)}
                className="mt-3 rounded-full border border-hairstrong px-2.5 py-1 text-xs font-medium"
              >
                {mk.locationDistance}{loc ? ` · ${loc.maxKm >= 60 ? mk.everywhere : `${loc.maxKm} km`}` : ""}
              </button>
            )}
            {(openChip === "branch" || openChip === "all") && (
              <div className={openChip === "all" ? "mt-3" : ""}>
                {openChip === "all" && <p className="mb-1.5 text-xs font-semibold text-neutralx-500">{mk.branches}</p>}
                {/* zoals YoungOnes: "Alle branches" bovenaan, dan elke branche met een vinkje; alles staat standaard aan.
                    Intern betekent een lege lijst "alle branches". */}
                <div className="space-y-2">
                  <VinkRij icoon={ALLE_BRANCHES_ICOON} label={t.start.alleBranches} aan={branches.size === 0} onClick={() => setBranches(new Set())} />
                  {SHIFT_CATEGORIES.map((c) => (
                    <VinkRij
                      key={c.key}
                      icoon={brancheIcoon(c.key)}
                      label={c.key === "algemeen" ? t.cat.overig : t.cat[c.key]}
                      aan={branches.size === 0 || branches.has(c.key)}
                      rechts={<span className="text-xs text-neutralx-400">{branchCounts.get(c.key) ?? 0}</span>}
                      onClick={() =>
                        setBranches((prev) => {
                          const alle = SHIFT_CATEGORIES.map((x) => x.key);
                          const next = new Set(prev.size === 0 ? alle : prev);
                          if (next.has(c.key)) next.delete(c.key);
                          else next.add(c.key);
                          return next.size === 0 || next.size === alle.length ? new Set<ShiftCategoryKey>() : next;
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            )}
            {/* Dagen: een echte maandkalender (ronde 3); zonder teksten de oude rij met de eerstvolgende dagen */}
            {(openChip === "days" || openChip === "all") && filterTeksten && (
              <div className={openChip === "all" ? "mt-3" : ""}>
                {openChip === "all" && <p className="mb-1.5 text-xs font-semibold text-neutralx-500">{mk.days}</p>}
                {dagSnel}
                {(() => {
                  const k = filterTeksten.kalender;
                  const vandaag = dayKey(new Date());
                  const nu = amsterdamParts(new Date());
                  const dezeMaand = { jaar: nu.year, maand: nu.month };
                  const toon = kalMaand ?? dezeMaand;
                  const terugKan = maandenTussen(dezeMaand, toon) > 0;
                  const verderKan = maandenTussen(dezeMaand, toon) < 12;
                  return (
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <button
                          type="button"
                          aria-label={k.vorige}
                          disabled={!terugKan}
                          onClick={() => setKalMaand(schuifMaand(toon.jaar, toon.maand, -1))}
                          className="grid h-8 w-8 place-items-center rounded-full border border-hairstrong text-neutralx-600 disabled:opacity-30"
                        >
                          <span aria-hidden>‹</span>
                        </button>
                        <p className="text-sm font-semibold text-ink" aria-live="polite">
                          {t.date.mon[toon.maand - 1]} {toon.jaar}
                        </p>
                        <button
                          type="button"
                          aria-label={k.volgende}
                          disabled={!verderKan}
                          onClick={() => setKalMaand(schuifMaand(toon.jaar, toon.maand, 1))}
                          className="grid h-8 w-8 place-items-center rounded-full border border-hairstrong text-neutralx-600 disabled:opacity-30"
                        >
                          <span aria-hidden>›</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-neutralx-400">
                        {WEEKDAGEN_MA_ZO.map((d) => (
                          <span key={d}>{t.date.wd[d]}</span>
                        ))}
                      </div>
                      <div className="mt-1 grid grid-cols-7 gap-1">
                        {maandRaster(toon.jaar, toon.maand)
                          .flat()
                          .map((sleutel, i) => {
                            if (!sleutel) return <span key={`leeg-${i}`} />;
                            const dag = Number(sleutel.slice(8, 10));
                            const voorbij = sleutel < vandaag;
                            const gekozen = dates.has(sleutel);
                            const isVandaag = sleutel === vandaag;
                            return (
                              <button
                                key={sleutel}
                                type="button"
                                disabled={voorbij}
                                aria-pressed={gekozen}
                                aria-label={`${dag} ${t.date.mon[toon.maand - 1] ?? ""} ${toon.jaar}${isVandaag ? ` · ${k.vandaag}` : ""}`}
                                onClick={() => toggle(setDates)(sleutel)}
                                className={`relative flex h-9 flex-col items-center justify-center rounded-lg text-xs ${
                                  gekozen
                                    ? "bg-brand-500 font-semibold text-white"
                                    : isVandaag
                                      ? "border border-brand-500 font-semibold text-ink"
                                      : "text-ink hover:bg-paper-soft"
                                } disabled:text-neutralx-300`}
                              >
                                {dag}
                                {dagenMetKlus.has(sleutel) && !voorbij && (
                                  <span aria-hidden className={`absolute bottom-1 h-1 w-1 rounded-full ${gekozen ? "bg-white" : "bg-brand-500"}`} />
                                )}
                              </button>
                            );
                          })}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-[11px] text-neutralx-400">{k.uitleg}</p>
                        {dates.size > 0 && (
                          <button type="button" onClick={() => setDates(new Set())} className="flex-shrink-0 text-xs font-semibold text-brand-600 hover:underline">
                            {k.wis}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
            {(openChip === "days" || openChip === "all") && !filterTeksten && dayOptions.length > 0 && (
              <div className={openChip === "all" ? "mt-3" : ""}>
                {openChip === "all" && <p className="mb-1.5 text-xs font-semibold text-neutralx-500">{mk.days}</p>}
                {dagSnel}
                <div className="flex flex-wrap gap-1.5">
                  {dayOptions.map(([k, d]) => {
                    const p = amsterdamParts(d);
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => toggle(setDates)(k)}
                        className={`rounded-lg border px-2 py-1 text-[11px] ${dates.has(k) ? "border-brand-500 bg-brand-500 text-white" : "border-hairstrong text-neutralx-600"}`}
                      >
                        {t.date.wd[p.weekday]} {p.day}/{p.month}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {/* Jouw beschikbare dagen: ma t/m zo aan of uit, met één tik je eigen beschikbaarheid uit je voorkeuren */}
            {(openChip === "days" || openChip === "all") && ontdekken && (
              <div className="mt-3">
                <p className="text-xs font-semibold text-neutralx-500">{ontdekken.dagenKop}</p>
                <p className="mb-1.5 text-[11px] text-neutralx-400">{ontdekken.dagenUitleg}</p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAGEN_MA_ZO.map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={weekdagen.has(d)}
                      onClick={() => wisselWeekdag(d)}
                      className={`min-w-[40px] rounded-lg border px-2 py-1 text-[11px] font-medium ${weekdagen.has(d) ? "border-brand-500 bg-brand-500 text-white" : "border-hairstrong text-neutralx-600"}`}
                    >
                      {t.date.wd[d]}
                    </button>
                  ))}
                </div>
                {(beschikbareDagen.length > 0 || weekdagen.size > 0) && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {beschikbareDagen.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setWeekdagen(new Set(beschikbareDagen))}
                        className="rounded-full border border-hairstrong px-2.5 py-1 text-xs font-medium"
                      >
                        {ontdekken.mijnDagen}
                      </button>
                    )}
                    {weekdagen.size > 0 && (
                      <button type="button" onClick={() => setWeekdagen(new Set())} className="rounded-full border border-hairstrong px-2.5 py-1 text-xs font-medium">
                        {ontdekken.alleDagen}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            <div className="mt-3 flex items-center justify-between border-t border-hair pt-2 text-xs text-neutralx-400">
              <span>{mk.nOfM(filtered.length, shifts.length)}</span>
              {activeFilters > 0 && (
                <button type="button" onClick={clearAll} className="font-medium text-brand-600 hover:underline">
                  {mk.clearAll}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* JAARKAART */}
      {jaarKaart && (
        <div className="mb-4">
          <JaarKaart jaar={jaarKaart.jaar} teksten={jaarKaart.teksten} />
        </div>
      )}

      {/* Hoge kans: een horizontale rij met klussen van bedrijven waar jij favoriet bent; alleen zonder zoekterm of filter */}
      {favorietRij && zoalsBegin && favorieten.length > 0 && (
        <section className="mb-5" aria-labelledby="favoriet-rij-kop">
          <div className="mb-2 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="favoriet-rij-kop" className="font-display text-base font-bold text-ink">
                ⭐ {favorietRij.kop}
              </h2>
              <p className="text-xs text-neutralx-500">{favorietRij.uitleg}</p>
            </div>
          </div>
          <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 lg:-mx-8 lg:px-8">
            {favorieten.map((s) => {
              const d = new Date(s.startsAt);
              const p = amsterdamParts(d);
              return (
                <li key={s.id} className="w-60 flex-shrink-0 snap-start">
                  <Link href={`/dashboard/klussen/${s.id}`} className="block h-full rounded-2xl border border-hair bg-white p-3.5 shadow-card hover:border-brand-500">
                    <span className="inline-flex items-center rounded-full bg-brand-mint px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink">
                      {favorietRij.hogeKans}
                    </span>
                    <p className="mt-2 truncate text-xs font-medium text-neutralx-500">{s.company}</p>
                    <p className="truncate font-semibold text-ink">{s.title}</p>
                    <p className="mt-1 text-xs text-neutralx-600">
                      {t.date.wd[p.weekday]} {p.day} {t.date.mon[p.month - 1]} · {amsterdamClock(d)}
                    </p>
                    <p className="num mt-2 font-display text-base font-bold text-ink">{moneyExact(s.hourlyRateCents)}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {shifts.length === 0 && leeg ? (
        <div className="card">
          <div className="px-5 py-14 text-center">
            <p className="font-medium text-ink">{leeg.titel}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-neutralx-500">{leeg.tekst}</p>
            <Link href={leeg.href} className="btn-primary mt-4 inline-flex">
              {leeg.knop}
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="px-5 py-14 text-center">
            <p className="font-medium text-ink">{mk.emptyTitle}</p>
            <p className="mt-1 text-sm text-neutralx-500">{mk.emptyBody}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((s) => {
            const pendingOffer = s.myOffer?.status === "pending";
            return (
              <ShiftCard
                key={s.id}
                shift={s}
                t={t}
                href={`/dashboard/klussen/${s.id}`}
                dim={Boolean(s.busy)}
                {...(s.isReplacement ? { ribbon: { label: mk.replacement, tone: "amber" as const } } : {})}
                {...(pendingOffer
                  ? {
                      footerOverride: (
                        <ShiftStatusButton
                          label={
                            s.myOffer && s.myOffer.proposedRateCents === s.hourlyRateCents
                              ? t.card.responseSent
                              : mk.counterRunning
                          }
                          hint={mk.waiting}
                          tone="warn"
                        />
                      ),
                    }
                  : {})}
              />
            );
          })}
        </div>
      )}

      <LocationSheet
        open={locOpen}
        onClose={() => setLocOpen(false)}
        home={home}
        homeLabel={homeLabel}
        value={loc}
        onApply={(v) => {
          setLoc(v);
          setLocOpen(false);
        }}
      />
    </div>
  );
}
