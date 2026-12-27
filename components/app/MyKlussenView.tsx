"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { MyWorkItem, UitnodigingKaart } from "@/lib/dashboard/my-work";
import type { UitnodigingTeksten } from "@/lib/i18n/uitnodigingen";
import type { ArchiefTeksten } from "@/lib/i18n/ronde2";
import type { ZoekTeksten } from "@/lib/i18n/ronde4";
import { vulIn } from "@/lib/i18n/vul-in";
import { KlusChip, ShiftCard } from "@/components/app/ShiftCard";
import { CompanyReviewInline } from "@/components/app/CompanyReviewInline";
import { CancellationClaimButton } from "@/components/app/CancellationClaimButton";
import { dismissWorkItemAction, dismissWorkItemsAction } from "@/app/dashboard/diensten/actions";
import { useFT } from "@/components/i18n/useFT";
import type { FreelancerDict } from "@/lib/i18n/freelancer";
import { amsterdamDayKey, amsterdamParts } from "@/lib/time/amsterdam";

// Mijn klussen in de opzet van de app van YoungOnes (21 nov 2026): een strakke tabbalk In afwachting · Uitgekozen ·
// Gearchiveerd met een turquoise streep onder de actieve tab, de kaarten eronder, en een lege staat als gewone zin.
// De kop "Mijn klussen" staat in de balk bovenaan (FreelancerShell), niet nog eens op de pagina.

// Sinds 9 dec 2026 vooraan ook "Uitnodigingen": een bedrijf dat je kent nodigt je persoonlijk uit voor een klus
// (lib/uitnodigingen). Die kaarten komen niet uit de bakken van getMyWork; de teksten geeft de pagina mee als props.
type TabId = "uitnodigingen" | "pending" | "active" | "history";
type WerkTab = Exclude<TabId, "uitnodigingen">;

const TABS: { id: WerkTab; key: "tabPending" | "tabActive" | "tabHistory" }[] = [
  { id: "pending", key: "tabPending" },
  { id: "active", key: "tabActive" },
  { id: "history", key: "tabHistory" },
];
type W = FreelancerDict["work"];
// Dutch days: rendered on the UTC server first, and shifts happen in Dutch time.
const dayKey = (d: Date) => amsterdamDayKey(d);

export function MyKlussenView({
  work,
  uitnodigingen,
  uitnodigingTeksten: ut,
  archiefTeksten: at,
  zoekTeksten,
  beginTab = null,
}: {
  /** het zoekveld (titel, bedrijf, plaats) boven de lijst (lib/i18n/ronde4.ts); zonder teksten geen zoekveld */
  zoekTeksten?: ZoekTeksten;
  /** notChosen: klussen you were not chosen for — shown under "Gearchiveerd", apart from the real archive */
  work: { pending: MyWorkItem[]; active: MyWorkItem[]; history: MyWorkItem[]; notChosen?: MyWorkItem[] };
  /** open persoonlijke uitnodigingen bij een klus die nog beschikbaar is (lib/dashboard/my-work.ts, getMijnUitnodigingen) */
  uitnodigingen: UitnodigingKaart[];
  /** de teksten van het tabblad Uitnodigingen in de taal van de werker (lib/i18n/uitnodigingen.ts) */
  uitnodigingTeksten: UitnodigingTeksten;
  /** de extra regels in het archief (vervanging, uitbetaaldatum) in de taal van de werker (lib/i18n/ronde2.ts) */
  archiefTeksten: ArchiefTeksten;
  /** ?tab=uitnodigingen (de push van een uitnodiging): meteen op dat tabblad; anders zoals altijd */
  beginTab?: "uitnodigingen" | null;
}) {
  const ft = useFT();
  const w = ft.work;
  // Open op Uitgekozen zodra er iets is uitgekozen; anders op wat er wel is; leeg → Uitgekozen (zoals YoungOnes).
  const [tab, setTab] = useState<TabId>(
    beginTab === "uitnodigingen"
      ? "uitnodigingen"
      : work.active.length > 0
        ? "active"
        : work.pending.length > 0
          ? "pending"
          : work.history.length > 0 || (work.notChosen?.length ?? 0) > 0
            ? "history"
            : "active",
  );
  const [panel, setPanel] = useState(false);
  // zelf gekozen volgorde; zonder keuze staat het archief op nieuwste eerst, de rest op eerstvolgende eerst
  const [orderKeuze, setOrder] = useState<"asc" | "desc" | null>(null);
  const order = orderKeuze ?? (tab === "history" ? "desc" : "asc");
  const [days, setDays] = useState<Set<string>>(new Set());
  // zoeken op titel, bedrijf of plaats (ronde 4)
  const [zoek, setZoek] = useState("");
  const zoekterm = zoek.trim().toLowerCase();
  const pastBijZoek = (it: MyWorkItem) =>
    !zoekterm || `${it.shift.title} ${it.shift.company} ${it.shift.city}`.toLowerCase().includes(zoekterm);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  // uitnodigingen waarop de werker hier "Nee, bedankt" zei: meteen weg, zonder de pagina te herladen
  const [bedankt, setBedankt] = useState<Set<string>>(new Set());
  const [bezigId, setBezigId] = useState<string | null>(null);
  const [foutId, setFoutId] = useState<string | null>(null);
  const openUitnodigingen = uitnodigingen.filter((u) => !bedankt.has(u.uitnodigingId));

  async function neeBedankt(id: string) {
    setBezigId(id);
    setFoutId(null);
    try {
      const r = await fetch(`/api/me/uitnodigingen/${encodeURIComponent(id)}/afwijzen`, { method: "POST" });
      // 404: de uitnodiging is er al niet meer (ingetrokken, al gereageerd): dan ook gewoon weg
      if (r.ok || r.status === 404) setBedankt((prev) => new Set(prev).add(id));
      else setFoutId(id);
    } catch {
      setFoutId(id);
    } finally {
      setBezigId(null);
    }
  }

  const tabbladen: { id: TabId; label: string; aantal: number }[] = [
    { id: "uitnodigingen", label: ut.tab, aantal: openUitnodigingen.length },
    ...TABS.map((t) => ({ id: t.id, label: w[t.key], aantal: 0 })),
  ];

  function hideItem(workKey: string) {
    setHidden((prev) => new Set(prev).add(workKey));
    void dismissWorkItemAction(workKey);
  }

  const items: MyWorkItem[] = useMemo(
    () => (tab === "uitnodigingen" ? [] : work[tab].filter((it) => !hidden.has(it.workKey))),
    [tab, work, hidden],
  );
  const notChosen = (work.notChosen ?? [])
    .filter((it) => !hidden.has(it.workKey) && pastBijZoek(it))
    .sort((a, b) => new Date(b.shift.startsAt).getTime() - new Date(a.shift.startsAt).getTime());

  // "Alles verbergen": every klus you were not chosen for at once, instead of one by one
  function hideAll() {
    const keys = notChosen.map((it) => it.workKey);
    setHidden((prev) => new Set([...prev, ...keys]));
    void dismissWorkItemsAction(keys);
  }

  const dayOptions = useMemo(() => {
    const seen = new Map<string, Date>();
    for (const it of items) {
      const d = new Date(it.shift.startsAt);
      if (!seen.has(dayKey(d))) seen.set(dayKey(d), d);
    }
    return [...seen.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).slice(0, 21);
  }, [items]);

  const shown = useMemo(() => {
    let out = (days.size ? items.filter((it) => days.has(dayKey(new Date(it.shift.startsAt)))) : [...items]).filter(pastBijZoek);
    out.sort((a, b) => {
      const d = new Date(a.shift.startsAt).getTime() - new Date(b.shift.startsAt).getTime();
      return order === "asc" ? d : -d;
    });
    return out;
    // pastBijZoek hangt alleen af van de zoekterm
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, days, order, zoekterm]);

  // niets te tonen op dit tabblad (Gearchiveerd met alleen niet-uitgekozen klussen toont die lijst, geen lege zin)
  const toonLeeg = shown.length === 0 && !(tab === "history" && notChosen.length > 0);

  return (
    <div>
      {/* Tabs: vier even brede knoppen, turquoise streep onder de actieve (de tabbalk van YoungOnes); een bolletje met het aantal open uitnodigingen */}
      <div role="tablist" className="mb-4 grid grid-cols-4 border-b border-hair">
        {tabbladen.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(t.id);
                setDays(new Set());
              }}
              className={`-mb-px flex min-h-[44px] items-center justify-center gap-1 border-b-2 px-0.5 pb-2.5 pt-1 text-center text-[13px] leading-tight transition sm:text-sm ${
                active ? "border-[#14D9C9] font-bold text-ink" : "border-transparent font-medium text-neutralx-400 hover:text-neutralx-600"
              }`}
            >
              <span>{t.label}</span>
              {t.aantal > 0 && (
                <span className="inline-flex h-[18px] min-w-[18px] flex-shrink-0 items-center justify-center rounded-full bg-[#14D9C9] px-1 text-[10px] font-bold text-[#0B1238]">
                  {t.aantal}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filter row — alleen als er iets te filteren valt; een lege lijst krijgt een knop naar het zoeken */}
      {/* zoeken op titel, bedrijf of plaats: alleen als er op dit tabblad iets te zoeken valt */}
      {zoekTeksten && items.length > 0 && (
        <input
          type="search"
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          placeholder={zoekTeksten.label}
          aria-label={zoekTeksten.label}
          className="mb-3 w-full rounded-full border border-hairstrong bg-white px-4 py-2 text-sm outline-none focus:border-brand-500"
        />
      )}
      {items.length > 0 && (
      <div className="mb-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPanel((v) => !v)}
          aria-label={w.filters}
          className={`grid h-9 w-9 place-items-center rounded-full border ${
            panel || days.size ? "border-brand-500 bg-brand-mint text-ink" : "border-hairstrong bg-white text-neutralx-600"
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setOrder(order === "asc" ? "desc" : "asc")}
          aria-label={w.sortOrder}
          className="grid h-9 w-9 place-items-center rounded-full border border-hairstrong bg-white text-neutralx-600"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d={order === "asc" ? "M7 4v16M7 20l-3-3M7 20l3-3M12 6h9M12 12h6M12 18h3" : "M7 20V4M7 4l-3 3M7 4l3 3M12 6h9M12 12h6M12 18h3"}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {dayOptions.length > 0 && (
          <button
            type="button"
            onClick={() => setPanel((v) => !v)}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              days.size ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong bg-white text-neutralx-600"
            }`}
          >
            {w.days}{days.size ? ` (${days.size})` : ""}
            <span className="text-[9px]" aria-hidden>▼</span>
          </button>
        )}
      </div>
      )}

      {items.length > 0 && panel && (
        <div className="mb-5 rounded-xl border border-hair bg-white p-3 text-sm">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOrder("asc")}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${order === "asc" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong"}`}
            >
              {w.dateAsc}
            </button>
            <button
              type="button"
              onClick={() => setOrder("desc")}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${order === "desc" ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong"}`}
            >
              {w.dateDesc}
            </button>
          </div>
          {dayOptions.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-semibold text-neutralx-500">{w.whichDays}</p>
              <div className="flex flex-wrap gap-1.5">
                {dayOptions.map(([k, d]) => {
                  const p = amsterdamParts(d);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        setDays((prev) => {
                          const n = new Set(prev);
                          n.has(k) ? n.delete(k) : n.add(k);
                          return n;
                        })
                      }
                      className={`rounded-lg border px-2 py-1 text-[11px] ${days.has(k) ? "border-brand-500 bg-brand-500 text-white" : "border-hairstrong text-neutralx-600"}`}
                    >
                      {ft.date.wd[p.weekday]} {p.day}/{p.month}
                    </button>
                  );
                })}
              </div>
              {days.size > 0 && (
                <button type="button" onClick={() => setDays(new Set())} className="mt-2 text-xs text-brand-600 hover:underline">
                  {w.clearDays}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "uitnodigingen" ? (
        openUitnodigingen.length === 0 ? (
          <LeegUitnodigingen tekst={ut.leeg} w={w} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {openUitnodigingen.map((u) => (
              <ShiftCard
                key={u.uitnodigingId}
                shift={u.shift}
                t={ft}
                href={`/dashboard/klussen/${u.shift.id}`}
                footerOverride={
                  <UitnodigingVoet
                    shiftId={u.shift.id}
                    ut={ut}
                    bezig={bezigId === u.uitnodigingId}
                    fout={foutId === u.uitnodigingId}
                    onNee={() => void neeBedankt(u.uitnodigingId)}
                  />
                }
              />
            ))}
          </div>
        )
      ) : shown.length === 0 && zoekterm && items.length > 0 ? (
        <p role="status" className="px-6 py-10 text-center text-sm text-neutralx-500">
          {zoekTeksten?.geenResultaat}
        </p>
      ) : shown.length === 0 ? (
        toonLeeg ? <Empty tab={tab} w={w} zoek={items.length === 0} /> : null
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {shown.map((item) => (
            <ShiftCard
              key={item.workKey}
              shift={item.shift}
              t={ft}
              href={`/dashboard/klussen/${item.shift.id}`}
              idReminder={tab === "active"}
              dim={tab === "history" && item.status !== "done"}
              {...(tab === "active" && item.shift.busy ? { ribbon: { label: w.doubleBooked, tone: "crit" as const } } : {})}
              footerOverride={
                tab === "pending" ? null : tab === "active" ? (
                  <ActiveFooter item={item} w={w} geenInchecken={ft.checkinPage.geenInchecken} />
                ) : (
                  <div className="space-y-3">
                    <HistoryFooter item={item} onHide={hideItem} w={w} at={at} mon={ft.date.mon} />
                    {item.status === "done" && item.clientTenantId && (
                      <CompanyReviewInline tenantId={item.clientTenantId} shiftId={item.shift.id} />
                    )}
                  </div>
                )
              }
            />
          ))}
        </div>
      )}

      {/* niet uitgekozen: onder Gearchiveerd, apart van de echte historie (afgerond/geannuleerd) */}
      {tab === "history" && notChosen.length > 0 && (
        <section className={shown.length > 0 ? "mt-8" : ""} aria-labelledby="niet-gekozen-kop">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 id="niet-gekozen-kop" className="font-display text-base font-bold text-ink">
                {w.notChosenTitle(notChosen.length)}
              </h2>
              <p className="mt-0.5 text-xs text-neutralx-500">{w.notChosenBody}</p>
            </div>
            <button type="button" onClick={hideAll} className="btn-ghost flex-shrink-0 text-sm">
              {w.hideAll}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {notChosen.map((item) => (
              <ShiftCard
                key={item.workKey}
                shift={item.shift}
                t={ft}
                href={`/dashboard/klussen/${item.shift.id}`}
                dim
                footerOverride={<HistoryFooter item={item} onHide={hideItem} w={w} at={at} mon={ft.date.mon} />}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** De regel onder een uitgekozen klus: "Dit is jouw klus! 🎉" met een pijl, zoals bij YoungOnes; ervoor eventueel
 *  "De opdrachtgever heeft aanvullende informatie voor je achtergelaten" (de tekst zelf staat op de kluspagina). */
function ActiveFooter({ item, w, geenInchecken }: { item: MyWorkItem; w: W; geenInchecken: string }) {
  return (
    <div className="space-y-2">
      {item.shift.extraInfo && <p className="text-xs text-neutralx-500">{w.extraInfoLeft}</p>}
      <ActiveAction item={item} w={w} geenInchecken={geenInchecken} />
    </div>
  );
}

function ActiveAction({ item, w, geenInchecken }: { item: MyWorkItem; w: W; geenInchecken: string }) {
  const startMs = new Date(item.shift.startsAt).getTime();
  const endMs = new Date(item.shift.endsAt).getTime();

  // Vervanging gevraagd → naar de vervangingspagina.
  if (item.replacementRequested && item.replacementRequestId) {
    return (
      <Link
        href={`/dashboard/diensten/vervanging/${item.replacementRequestId}`}
        className="flex items-center justify-between text-sm font-semibold text-warn"
      >
        <span>
          {w.replacementAsked}
          {item.replacementResponseCount > 0 ? ` · ${w.responses(item.replacementResponseCount)}` : ""}
        </span>
        <span aria-hidden>→</span>
      </Link>
    );
  }

  // Op de dag van de klus: inchecken/uitchecken heeft voorrang (eigen pagina; uren pas na afloop).
  if (item.timesheetId && Date.now() >= startMs - 60 * 60_000 && Date.now() <= endMs) {
    // Dit bedrijf vraagt geen inchecken (lib/checkin/vereist.ts): geen knop, wel wat de werker wel moet doen
    if (item.zonderInchecken) {
      return (
        <Link href={`/dashboard/klussen/${item.shift.id}`} className="flex items-center justify-between gap-3 text-sm font-semibold text-neutralx-700">
          <span>{geenInchecken}</span>
          <span aria-hidden>→</span>
        </Link>
      );
    }
    return (
      <Link href={`/dashboard/inchecken/${item.timesheetId}`} className="btn-primary flex w-full items-center justify-between">
        <span>{w.checkInOut}</span>
        <span aria-hidden>→</span>
      </Link>
    );
  }

  // Geaccepteerde reactie zonder toewijzing (bedrijf nog niet geverifieerd):
  // eerlijke status, de kaart opent gewoon de klus.
  if (!item.assignmentId) {
    return (
      <Link href={`/dashboard/klussen/${item.shift.id}`} className="flex items-center justify-between text-sm font-semibold text-neutralx-600">
        <span>{w.acceptedView}</span>
        <span aria-hidden>→</span>
      </Link>
    );
  }

  // Toewijzing: de kaart opent de klus. De acties (bevestigen, agenda,
  // vervanging, afzeggen, annuleringstermijn, extra info) staan op de
  // detailpagina — je ziet ze dus zodra je de klus aanklikt.
  return (
    <Link href={`/dashboard/klussen/${item.shift.id}`} className="flex items-center justify-between font-display text-base font-bold text-ink">
      <span>{w.yourJob}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}

/** "9 dec" in Nederlandse tijd, met de maandnamen van de taal van de werker */
function korteDatum(iso: string, mon: readonly string[]): string {
  const p = amsterdamParts(new Date(iso));
  return `${p.day} ${mon[p.month - 1] ?? ""}`.trim();
}

function HistoryFooter({
  item,
  onHide,
  w,
  at,
  mon,
}: {
  item: MyWorkItem;
  onHide: (workKey: string) => void;
  w: W;
  at: ArchiefTeksten;
  mon: readonly string[];
}) {
  // zelf vervanging geregeld en iemand nam het over: dat zeggen, niet alleen "geannuleerd"
  if (item.status === "cancelled" && item.vervangenDoor !== undefined) {
    return (
      <p className="text-sm font-semibold text-neutralx-600">
        {item.vervangenDoor ? vulIn(at.vervangen, { naam: item.vervangenDoor }) : at.vervangenZonderNaam}
      </p>
    );
  }
  // de dag waarop het geld is overgemaakt, of anders waarop de betaalopdracht naar de bank ging
  const betaalRegel = item.betaling?.uitbetaaldOp
    ? vulIn(at.uitbetaaldOp, { datum: korteDatum(item.betaling.uitbetaaldOp, mon) })
    : item.betaling?.verstuurdOp
      ? vulIn(at.opdrachtOp, { datum: korteDatum(item.betaling.verstuurdOp, mon) })
      : null;
  if (item.status === "cancelled") {
    if (item.cancelledByEmployer) {
      return (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-crit">{w.cancelledByClient}</p>
          {/* alleen bij te laat annuleren hoort er een vergoeding bij (lib/claims/bedrijf-afzeggen.ts) */}
          {item.vergoedingClaimbaar && <CancellationClaimButton shiftId={item.shift.id} shiftTitle={item.shift.title} />}
        </div>
      );
    }
    return <p className="text-sm font-semibold text-crit">{w.cancelled}</p>;
  }
  if (item.status === "rejected") {
    // niet uitgekozen of verlopen: meteen een alternatief aanbieden, en de kaart kunnen wegklikken
    return (
      <div className="space-y-2">
        <div>
          <p className="text-sm font-semibold text-neutralx-500">{item.rejectedKind === "counter" ? w.counterDeclined : w.notChosen}</p>
          {item.rejectedKind === "expired" && <p className="mt-0.5 text-xs text-neutralx-500">{w.notChosenExpired}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/dashboard/klussen" className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100">
            {w.findOther} <span aria-hidden>→</span>
          </Link>
          <button
            type="button"
            onClick={() => onHide(item.workKey)}
            className="flex-shrink-0 text-xs font-medium text-neutralx-500 underline-offset-2 hover:text-neutralx-700 hover:underline"
          >
            {w.hide}
          </button>
        </div>
      </div>
    );
  }
  // Archief-item uit een reactie (geaccepteerde reactie die voorbij is, of een
  // bedrijf dat niet inplande) — er is geen urenbriefje om in te vullen.
  if (!item.assignmentId) {
    return <p className="text-sm font-semibold text-neutralx-500">{w.over}</p>;
  }
  switch (item.timesheetStatus) {
    case "PAID":
      return (
        <div>
          <p className="text-sm font-semibold text-money">{w.paid}</p>
          {betaalRegel && <p className="mt-0.5 text-xs text-neutralx-500">{betaalRegel}</p>}
        </div>
      );
    case "APPROVED":
      return (
        <div>
          <p className="text-sm font-semibold text-money">{w.approved}</p>
          <p className="mt-0.5 text-xs text-neutralx-500">{betaalRegel ?? w.approvedBody}</p>
        </div>
      );
    case "SUBMITTED":
      return <p className="text-sm font-semibold text-plan-ink">{w.submitted}</p>;
    case "DISPUTED":
      return <p className="text-sm font-semibold text-warn">{w.disputed}</p>;
    default:
      return (
        <Link
          href={item.timesheetId ? `/dashboard/uren/${item.timesheetId}` : "/dashboard/uren"}
          className="flex items-center justify-between rounded-xl bg-warn/10 px-3 py-2.5 text-sm font-semibold text-warn"
        >
          <span>{w.fillHours}</span>
          <span aria-hidden>→</span>
        </Link>
      );
  }
}

// De voet van een uitnodiging: de chip "Persoonlijk uitgenodigd", de knop naar de klus (daar reageer je zoals altijd) en
// "Nee, bedankt". De hele kaart opent ook de klus.
function UitnodigingVoet({
  shiftId,
  ut,
  bezig,
  fout,
  onNee,
}: {
  shiftId: string;
  ut: UitnodigingTeksten;
  bezig: boolean;
  fout: boolean;
  onNee: () => void;
}) {
  return (
    <div className="space-y-3">
      <KlusChip tone="teal">{ut.chip}</KlusChip>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/dashboard/klussen/${shiftId}`} className="btn-primary flex-1 justify-center text-center">
          {ut.bekijk}
        </Link>
        <button type="button" onClick={onNee} disabled={bezig} aria-busy={bezig} className="btn-ghost flex-shrink-0 disabled:opacity-60">
          {bezig ? ut.bezig : ut.nee}
        </button>
      </div>
      {fout && (
        <p role="alert" className="text-xs font-semibold text-crit">
          {ut.fout}
        </p>
      )}
    </div>
  );
}

// Nog geen uitnodigingen: wat het is, dat je ze hier vindt en hoe lang ze blijven staan; en een knop naar het zoeken.
function LeegUitnodigingen({ tekst, w }: { tekst: string; w: W }) {
  return (
    <div className="px-6 py-16 text-center">
      <p className="mx-auto max-w-sm text-base leading-relaxed text-neutralx-500">{tekst}</p>
      <Link href="/dashboard/klussen" className="btn-primary mt-6">
        {w.emptyCta}
      </Link>
    </div>
  );
}

// De lege staat van YoungOnes: één gewone zin, gecentreerd, veel lucht. zoek: de lijst van dit tabblad is echt leeg
// (niet weggefilterd op dag) → ook een knop naar het zoeken van klussen.
function Empty({ tab, w, zoek }: { tab: WerkTab; w: W; zoek: boolean }) {
  const text = tab === "pending" ? w.emptyPending : tab === "active" ? w.emptyActive : w.emptyHistory;
  return (
    <div className="px-6 py-16 text-center">
      <p className="mx-auto max-w-sm text-base leading-relaxed text-neutralx-500">{text}</p>
      {zoek && (
        <Link href="/dashboard/klussen" className="btn-primary mt-6">
          {w.emptyCta}
        </Link>
      )}
    </div>
  );
}
