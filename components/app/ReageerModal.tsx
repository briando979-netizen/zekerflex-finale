"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Portal } from "@/components/chat/Portal";
import { useToast } from "@/components/ui/Toast";
import { counterOfferAction } from "@/app/dashboard/klussen/actions";
import { moneyExact } from "@/components/app/ui";
import { useFT } from "@/components/i18n/useFT";
import { ReageerBlokSheet } from "@/components/app/ReageerBlokSheet";
import { UitzendAanvraagSheet } from "@/components/app/UitzendAanvraagSheet";
import type { ReageerStap } from "@/lib/onboarding/laat-weten";
import type { AkkoordTeksten, IntrekTeksten } from "@/lib/i18n/ronde2";
import type { TijdenTeksten } from "@/lib/i18n/ronde5";
import { controleerTijden } from "@/lib/offers/tijden";
import { STANDAARD_INTREK_KEUZE, intrekMoment, keuzeMogelijk, type IntrekKeuze } from "@/lib/shifts/auto-intrekken-kern";
import { amsterdamClock, amsterdamParts } from "@/lib/time/amsterdam";
import { vulIn } from "@/lib/i18n/vul-in";

/** De teksten van ronde 2 en 5 (lib/i18n/ronde2.ts, ronde5.ts) die de server meegeeft: dit bestand laadt zelf geen talen. */
export interface ReageerExtraTeksten {
  intrek: IntrekTeksten;
  akkoord: AkkoordTeksten;
  /** andere werktijden voorstellen (lib/offers/tijden.ts) */
  tijden: TijdenTeksten;
}

/** De keuzes voor automatisch intrekken, in de volgorde van het scherm, met een pictogram. */
const INTREK_RIJEN: { k: IntrekKeuze; icoon: string }[] = [
  { k: "avond", icoon: "🌙" },
  { k: "6u", icoon: "🕕" },
  { k: "12u", icoon: "🕛" },
  { k: "nooit", icoon: "📌" },
];

export interface OtherShiftOption {
  id: string;
  title: string;
  startsAt: string; // ISO
  hourlyRateCents: number;
}

/**
 * "Reageer op deze klus" — the confirmation screen a freelancer sees before
 * reacting, in de opzet van de sheet van YoungOnes (21 nov): waarschuwing,
 * beschikbaarheid (volledige dienst of flexibel), uurtarief (tegenbod),
 * motivatie, akkoord-vinkjes, "Bevestig je reactie". Pas daarna gaat de
 * reactie de deur uit.
 */
export function ReageerButton({
  shiftId,
  listedRateCents,
  clientName,
  startTime,
  endTime,
  conflict = false,
  agreementHref = null,
  dresscode = null,
  otherShifts = [],
  disabled = false,
  notReadyReason,
  label,
  full = false,
  fixedRate = false,
  blokkade = null,
  toestemming,
  uitzendBureau,
  startsAtISO,
  zelfstandig = false,
  extraTeksten,
}: {
  shiftId: string;
  listedRateCents: number;
  clientName: string;
  startTime: string; // "09:00"
  endTime: string; // "16:00"
  /** de begintijd van de klus: welke momenten voor automatisch intrekken nog kunnen */
  startsAtISO: string;
  /** een freelance klus (zzp): dan het vinkje "als zelfstandige" (niet bij uitzenden, een uitzendpartner of België) */
  zelfstandig?: boolean;
  extraTeksten: ReageerExtraTeksten;
  conflict?: boolean;
  agreementHref?: string | null;
  dresscode?: string | null;
  otherShifts?: OtherShiftOption[];
  disabled?: boolean;
  notReadyReason?: string | null;
  label?: string;
  full?: boolean;
  /** uitzendkracht: works for the listed (CAO) wage — no counter-offer */
  fixedRate?: boolean;
  /** de reden van de server waarom de werker nog niet mag reageren: dan opent de knop een uitleg-sheet */
  blokkade?: { reden: string; stap: ReageerStap } | null;
  /** klus van een uitzendpartner: welke gegevens met het bureau gedeeld worden als de werker op de knop tikt (YoungOnes-stijl) */
  toestemming?: string;
  /** klus van een uitzendpartner: de naam van het bureau; dan opent de knop het venster "Vraag uitzendcontract aan" */
  uitzendBureau?: string;
}) {
  const [open, setOpen] = useState(false);
  const ft = useFT();

  return (
    <>
      <div className={full ? "flex flex-col gap-1" : "flex flex-col items-end gap-1"}>
        <button
          type="button"
          disabled={disabled && !blokkade}
          onClick={() => setOpen(true)}
          className={`btn-primary text-sm disabled:opacity-50 ${full ? "w-full py-2.5" : "px-4 py-2"}`}
        >
          {label ?? ft.apply.button}
        </button>
        {notReadyReason && !blokkade && (
          <span className="max-w-[240px] text-right text-[11px] leading-snug text-neutralx-400">{notReadyReason}</span>
        )}
        {toestemming && <span className="text-center text-[11px] leading-snug text-neutralx-500">{toestemming}</span>}
      </div>
      {open && blokkade && <ReageerBlokSheet reden={blokkade.reden} stap={blokkade.stap} onClose={() => setOpen(false)} />}
      {open && !blokkade && uitzendBureau && (
        <UitzendAanvraagSheet
          shiftId={shiftId}
          listedRateCents={listedRateCents}
          klant={clientName}
          bureau={uitzendBureau}
          startTime={startTime}
          endTime={endTime}
          toestemming={toestemming}
          onClose={() => setOpen(false)}
        />
      )}
      {open && !blokkade && !uitzendBureau && (
        <Modal
          shiftId={shiftId}
          listedRateCents={listedRateCents}
          clientName={clientName}
          startTime={startTime}
          endTime={endTime}
          conflict={conflict}
          agreementHref={agreementHref}
          dresscode={dresscode}
          otherShifts={otherShifts}
          fixedRate={fixedRate}
          startsAtISO={startsAtISO}
          zelfstandig={zelfstandig}
          extraTeksten={extraTeksten}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function Modal({
  shiftId,
  listedRateCents,
  clientName,
  startTime,
  endTime,
  conflict,
  agreementHref,
  dresscode,
  otherShifts,
  fixedRate,
  startsAtISO,
  zelfstandig,
  extraTeksten,
  onClose,
}: {
  shiftId: string;
  listedRateCents: number;
  clientName: string;
  startTime: string;
  endTime: string;
  conflict: boolean;
  agreementHref: string | null;
  dresscode: string | null;
  otherShifts: OtherShiftOption[];
  fixedRate: boolean;
  startsAtISO: string;
  zelfstandig: boolean;
  extraTeksten: ReageerExtraTeksten;
  onClose: () => void;
}) {
  const toast = useToast();
  const router = useRouter();
  const ft = useFT();
  const a = ft.apply;
  const [pending, start] = useTransition();

  const [mode, setMode] = useState<"full" | "flex">("full");
  const [from, setFrom] = useState(startTime);
  const [to, setTo] = useState(endTime);
  const [rate, setRate] = useState((listedRateCents / 100).toFixed(2).replace(".", ","));
  const [motivation, setMotivation] = useState("");
  const [writing, setWriting] = useState(false);
  const [okAgreement, setOkAgreement] = useState(false);
  const [okDresscode, setOkDresscode] = useState(false);
  const [showDresscode, setShowDresscode] = useState(false);
  const [okZelfstandig, setOkZelfstandig] = useState(false);
  const [showZelfstandig, setShowZelfstandig] = useState(false);
  // automatisch intrekken (lib/shifts/auto-intrekken-kern.ts): standaard "nooit", zoals het altijd ging
  const [intrek, setIntrek] = useState<IntrekKeuze>(STANDAARD_INTREK_KEUZE);
  const it = extraTeksten.intrek;
  const ak = extraTeksten.akkoord;
  const tt = extraTeksten.tijden;
  // een klus over middernacht (22:00–06:00): dan geen min/max op de tijdvelden, de controle hieronder telt vanaf de begintijd
  const binnenDag = startTime < endTime;
  // het venster opent pas na een tik (nooit op de server): Date.now() geeft hier geen hydratieverschil
  const nu = Date.now();
  const wanneer = (d: Date) => {
    const p = amsterdamParts(d);
    return `${ft.date.wd[p.weekday]} ${p.day} ${ft.date.mon[p.month - 1]}. ${amsterdamClock(d)}`;
  };
  // een kledingvoorschrift alleen afvinken als de klus er een heeft
  const metKleding = Boolean(dresscode);
  const [extraIds, setExtraIds] = useState<Set<string>>(new Set());
  const [extraRates, setExtraRates] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);

  const rateCents = Math.round(parseFloat(rate.replace(",", ".")) * 100);
  const isCounter = Number.isFinite(rateCents) && rateCents !== listedRateCents;

  function toggleExtra(id: string, listedCents: number) {
    setExtraIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setExtraRates((prev) =>
      prev[id] !== undefined ? prev : { ...prev, [id]: (listedCents / 100).toFixed(2).replace(".", ",") },
    );
  }

  function submit() {
    setErr(null);
    // geen dode knop: wat nog ontbreekt, staat in de melding boven de knop (role="alert")
    if (!okAgreement) return setErr(ak.mistAkkoord);
    if (metKleding && !okDresscode) return setErr(ak.mistKleding);
    if (zelfstandig && !okZelfstandig) return setErr(ak.mistZelfstandig);
    if (!Number.isFinite(rateCents) || rateCents < 1000 || rateCents > 25000) {
      return setErr(a.errRate);
    }
    // andere werktijden (lib/offers/tijden.ts): binnen de klus, ook over middernacht; de hele klus = geen voorstel
    let tijden: { van: string; tot: string } | null = null;
    if (mode === "flex") {
      const check = controleerTijden({ van: startTime, tot: endTime }, { van: from, tot: to });
      if (!check.ok) return setErr(check.fout === "volgorde" ? a.errEndAfterStart : vulIn(tt.buiten, { van: startTime, tot: endTime }));
      tijden = check.tijden;
    }
    const extraRateCents: Record<string, number> = {};
    for (const id of extraIds) {
      const cents = Math.round(parseFloat((extraRates[id] ?? "").replace(",", ".")) * 100);
      if (!Number.isFinite(cents) || cents < 1000 || cents > 25000) {
        return setErr(a.errExtraRate);
      }
      extraRateCents[id] = cents;
    }
    // de tijden gaan los mee (CounterOffer.voorgesteld), niet meer als Nederlandse zin in de toelichting
    const note = motivation.trim();

    start(async () => {
      try {
        const r = await counterOfferAction(shiftId, rateCents, note, false, intrek, tijden);
        if (!r.ok) throw new Error(r.message);

        // Extra days from the same employer: each can carry its own
        // tegenbod — best-effort, one failing doesn't undo the main
        // reaction that already succeeded. Andere werktijden gelden alleen voor deze klus (tt.alleenDeze).
        const extras = otherShifts.filter((o) => extraIds.has(o.id));
        let extraFailed = 0;
        if (extras.length > 0) {
          const results = await Promise.allSettled(
            extras.map((o) => counterOfferAction(o.id, extraRateCents[o.id] ?? o.hourlyRateCents, note, false, intrek)),
          );
          extraFailed = results.filter((res) => res.status === "rejected" || !res.value.ok).length;
        }

        const extraOk = extras.length - extraFailed;
        toast.success(a.toastTitle, extraOk > 0 ? a.toastMany(clientName, 1 + extraOk, extraFailed) : a.toastOne(clientName));
        onClose();
        router.push("/dashboard/diensten");
        router.refresh();
      } catch (e) {
        setErr((e as Error).message);
      }
    });
  }

  return (
    <Portal>
      <div className="fixed inset-0 z-[75] flex items-end justify-center bg-ink/50" onClick={onClose}>
        <div
          className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-lift"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="border-b border-hair px-5 py-4 text-center font-display text-lg font-bold uppercase tracking-tight text-ink">
            {a.title}
          </h2>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <p className="rounded-lg border border-warn/40 bg-warn/5 px-3 py-2.5 text-sm text-neutralx-700">
              <span className="font-semibold">{a.heads}</span> {a.headsBody(clientName)}
            </p>

            {/* Beschikbaarheid */}
            <div>
              <p className="text-sm font-semibold text-ink">{a.availability}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("full")}
                  className={`rounded-xl border px-3 py-3 text-left ${
                    mode === "full" ? "border-brand-500 bg-brand-50" : "border-hairstrong"
                  }`}
                >
                  <span className="block text-sm font-bold text-ink">{a.fullShift}</span>
                  <span className="block text-xs text-neutralx-500">
                    {startTime} - {endTime}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode("flex")}
                  className={`rounded-xl border px-3 py-3 text-left ${
                    mode === "flex" ? "border-brand-500 bg-brand-50" : "border-hairstrong"
                  }`}
                >
                  <span className="block text-sm font-bold text-ink">{a.flexible}</span>
                  <span className="block text-xs text-neutralx-500">{a.proposeTimes}</span>
                </button>
              </div>
              {mode === "flex" ? (
                <div className="mt-2 rounded-lg bg-paper-soft p-3">
                  <div className="flex items-center gap-3">
                    <label className="flex-1 text-xs text-neutralx-600">
                      {a.from}
                      <input
                        type="time"
                        value={from}
                        min={binnenDag ? startTime : undefined}
                        max={binnenDag ? endTime : undefined}
                        onChange={(e) => setFrom(e.target.value)}
                        className="mt-1 w-full rounded border border-hairstrong px-2 py-1.5 text-sm"
                      />
                    </label>
                    <label className="flex-1 text-xs text-neutralx-600">
                      {a.to}
                      <input
                        type="time"
                        value={to}
                        min={binnenDag ? from : undefined}
                        max={binnenDag ? endTime : undefined}
                        onChange={(e) => setTo(e.target.value)}
                        className="mt-1 w-full rounded border border-hairstrong px-2 py-1.5 text-sm"
                      />
                    </label>
                  </div>
                  {/* andere werktijden zijn een voorstel: de klus verandert niet vanzelf (lib/offers/tijden.ts) */}
                  <p className="mt-2 text-xs leading-relaxed text-neutralx-600">{tt.uitleg}</p>
                  {extraIds.size > 0 && <p className="mt-1 text-xs leading-relaxed text-neutralx-600">{tt.alleenDeze}</p>}
                </div>
              ) : (
                <p className="mt-2 rounded-lg bg-paper-soft p-3 text-xs leading-relaxed text-neutralx-600">
                  <span className="font-semibold text-ink">{a.notFullQ}</span> {a.notFullBody}
                </p>
              )}
            </div>

            {/* Uurtarief */}
            <div>
              <label className="flex items-center justify-between text-sm font-semibold text-ink">
                {a.rate}
                <span
                  className="grid h-4 w-4 place-items-center rounded-full border border-neutralx-400 text-[9px] text-neutralx-400"
                  title={a.rateInfo}
                >
                  i
                </span>
              </label>
              <div className="mt-1.5 flex items-center rounded-lg border border-hairstrong bg-paper-soft px-3 py-2.5 text-sm">
                <span className="mr-1 text-neutralx-500">€</span>
                <input
                  value={rate}
                  inputMode="decimal"
                  onChange={(e) => setRate(e.target.value)}
                  readOnly={fixedRate}
                  className="w-full bg-transparent outline-none"
                />
              </div>
              {isCounter && (
                <p className="mt-1 text-[11px] text-warn">{a.counterHint(moneyExact(listedRateCents))}</p>
              )}
            </div>

            {/* Ook reageren op andere dagen van dezelfde werkgever */}
            {otherShifts.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-ink">{a.otherJobsQ(clientName)}</p>
                <p className="mt-0.5 text-xs text-neutralx-500">{a.otherJobsBody}</p>
                <div className="mt-2 space-y-2">
                  {otherShifts.map((o) => {
                    const od = new Date(o.startsAt);
                    const checked = extraIds.has(o.id);
                    return (
                      <div
                        key={o.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-hair px-3 py-2.5 text-sm"
                      >
                        <label className="flex min-w-0 flex-1 items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleExtra(o.id, o.hourlyRateCents)}
                            className="h-4 w-4 flex-shrink-0 accent-brand-500"
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-ink">{o.title}</span>
                            <span className="block text-[11px] text-neutralx-400">
                              {od.toLocaleDateString(ft.intl, { weekday: "short", day: "numeric", month: "short", timeZone: "Europe/Amsterdam" })} ·{" "}
                              {od.toLocaleTimeString(ft.intl, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" })}
                            </span>
                          </span>
                        </label>
                        {checked ? (
                          <span className="flex flex-shrink-0 items-center gap-1 font-semibold text-ink">
                            €
                            <input
                              value={extraRates[o.id] ?? ""}
                              inputMode="decimal"
                              onChange={(e) => setExtraRates((prev) => ({ ...prev, [o.id]: e.target.value }))}
                              readOnly={fixedRate}
                              className="w-14 rounded border border-hairstrong bg-white px-1.5 py-1 text-right text-sm"
                            />
                            {ft.card.perHourShort}
                          </span>
                        ) : (
                          <span className="flex-shrink-0 font-semibold text-ink">{moneyExact(o.hourlyRateCents)}{ft.card.perHourShort}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Motivatie */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{a.whyYouQ(clientName)}</p>
                <button
                  type="button"
                  disabled={writing}
                  onClick={async () => {
                    setWriting(true);
                    try {
                      const r = await fetch("/api/me/ai/motivation", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ shiftId, draft: motivation || undefined }),
                      });
                      const d = await r.json();
                      if (r.ok && d.text) setMotivation(d.text);
                      else setErr(d?.error?.message ?? null);
                    } catch {
                      /* the field just stays as it was */
                    } finally {
                      setWriting(false);
                    }
                  }}
                  className="shrink-0 rounded-full border border-hair bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100 disabled:opacity-50"
                >
                  {writing ? "…" : "✨ Help me"}
                </button>
              </div>
              <textarea
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder={a.motivation}
                className="mt-1.5 w-full rounded-lg border border-hairstrong bg-paper-soft px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            {/* Akkoord */}
            <div className="space-y-2.5">
              <label className="flex items-start gap-3 text-sm text-neutralx-700">
                <input
                  type="checkbox"
                  checked={okAgreement}
                  onChange={(e) => setOkAgreement(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand-500"
                />
                <span>
                  {a.agreeTo}{" "}
                  {agreementHref ? (
                    <a href={agreementHref} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                      {a.agreement}
                    </a>
                  ) : (
                    <span className="font-semibold underline">{a.agreement}</span>
                  )}
                </span>
              </label>
              {metKleding && (
                <>
                  <label className="flex items-start gap-3 text-sm text-neutralx-700">
                    <input
                      type="checkbox"
                      checked={okDresscode}
                      onChange={(e) => setOkDresscode(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-brand-500"
                    />
                    <span>
                      {a.agreeTo}{" "}
                      <button
                        type="button"
                        onClick={() => setShowDresscode((v) => !v)}
                        aria-expanded={showDresscode}
                        className="font-semibold underline"
                      >
                        {a.dresscode}
                      </button>{" "}
                      {a.forThisJob}
                    </span>
                  </label>
                  {showDresscode && (
                    <p className="rounded-lg bg-paper-soft p-3 text-xs leading-relaxed text-neutralx-600">{dresscode}</p>
                  )}
                </>
              )}
              {/* een freelance klus: de werker bevestigt dat hij hem als zelfstandige doet, met de uitleg erbij */}
              {zelfstandig && (
                <>
                  <label className="flex items-start gap-3 text-sm text-neutralx-700">
                    <input
                      type="checkbox"
                      checked={okZelfstandig}
                      onChange={(e) => setOkZelfstandig(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-brand-500"
                    />
                    <span>
                      {ak.zelfstandig}{" "}
                      <button
                        type="button"
                        onClick={() => setShowZelfstandig((v) => !v)}
                        aria-expanded={showZelfstandig}
                        className="font-semibold underline"
                      >
                        {ak.watBetekent}
                      </button>
                    </span>
                  </label>
                  {showZelfstandig && (
                    <div className="rounded-lg bg-paper-soft p-3 text-xs leading-relaxed text-neutralx-600">
                      <p>{ak.zelfstandigUitleg}</p>
                      <ul className="mt-2 list-disc space-y-0.5 pl-4">
                        {ft.market.typeFreelance.map((regel) => (
                          <li key={regel}>{regel}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Automatisch intrekken (9 dec 2026): de server bewaart de keuze en trekt de reactie op dat moment echt in
                (lib/shifts/auto-intrekken.ts), met een melding. Een moment dat al voorbij is, kan niet. */}
            <fieldset>
              <legend className="text-sm font-semibold text-ink">{it.kop}</legend>
              <p className="mt-0.5 text-xs leading-relaxed text-neutralx-500">{it.uitleg}</p>
              <div className="mt-2 space-y-2">
                {INTREK_RIJEN.map(({ k, icoon }) => {
                  const moment = intrekMoment(k, startsAtISO);
                  const kan = keuzeMogelijk(k, startsAtISO, nu);
                  const label = k === "avond" ? it.avond : k === "6u" ? it.uur6 : k === "12u" ? it.uur12 : it.nooit;
                  const onder = !kan ? it.voorbij : moment ? vulIn(it.op, { wanneer: wanneer(moment) }) : it.nooitSub;
                  return (
                    <label
                      key={k}
                      className={`flex items-start gap-3 rounded-xl border px-3 py-2.5 text-sm ${
                        !kan ? "border-hair opacity-60" : intrek === k ? "border-brand-500 bg-brand-50" : "border-hairstrong"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`intrek-${shiftId}`}
                        value={k}
                        checked={intrek === k}
                        disabled={!kan}
                        onChange={() => setIntrek(k)}
                        className="mt-0.5 h-4 w-4 accent-brand-500"
                      />
                      <span aria-hidden>{icoon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                          {label}
                          {k === "avond" && (
                            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">{it.aanbevolen}</span>
                          )}
                        </span>
                        <span className="block text-xs text-neutralx-500">{onder}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

          </div>

          <div className="border-t border-hair p-4">
            {/* vlak boven de knop, zodat je ziet wat er nog ontbreekt (een vinkje, het tarief, de tijden) */}
            {err && (
              <p role="alert" className="mb-2 text-center text-xs leading-relaxed text-crit">
                {err}
              </p>
            )}
            {conflict && (
              <p role="alert" className="mb-2 text-center text-xs leading-relaxed text-crit">
                {a.conflict}
              </p>
            )}
            <button
              type="button"
              onClick={submit}
              disabled={pending}
              className="btn-primary w-full py-3 text-sm disabled:opacity-50"
            >
              {pending ? a.sending : a.confirm}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="mt-2 block w-full text-center text-sm font-medium text-neutralx-500 underline hover:text-ink"
            >
              {a.cancel}
            </button>
          </div>
        </div>
      </div>
    </Portal>
  );
}
