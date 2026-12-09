"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { Dialoog } from "@/components/werkgever/Dialoog";
import { LinkKopieren } from "@/components/werkgever/LinkKopieren";
import { fmt } from "@/lib/i18n/dictionaries";
import { groepVanStatus, klusBewerkbaar, toonVanStatus } from "@/lib/werkgever/kalender-filter";

// Een kluskaartje in het weekrooster (app/werkgever/week, 9 dec 2026): de begintijd, de titel, de bezetting "x/y" en de status
// in woorden (niet alleen de kleur). Een klik opent een klein venster (Dialoog) met de klus: datum, tijd, plaats, reacties,
// status, contactpersoon en bezetting, met de knoppen Link kopiëren, Bewerken en Ga naar deze klus.
// De pagina is een servercomponent en geeft alleen gewone gegevens mee: de tijden al in Nederlandse tijd opgemaakt
// (lib/time/amsterdam.ts), de datum in de taal van de app. De teksten komen hier uit useT().

export interface WeekKlus {
  id: string;
  titel: string;
  /** "09:00", Nederlandse tijd */
  begin: string;
  /** "09:00 - 17:00", Nederlandse tijd */
  tijden: string;
  /** "dinsdag 8 december", in de taal van de app */
  datum: string;
  vestiging: string;
  /** de plaats van de vestiging; "" = onbekend */
  plaats: string;
  gevuld: number;
  plekken: number;
  /** ShiftStatus (OPEN, FILLED, …) */
  status: string;
  /** open reacties op de klus */
  reacties: number;
  /** de eerste actieve vestigingsmanager (lib/dashboard/employer-calendar.ts); null = geen */
  contact: string | null;
}

/** Eén regel in het venster: het label links, de waarde rechts. */
function Regel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
      <dt className="text-neutralx-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-ink">{children}</dd>
    </div>
  );
}

export function WeekKlusVenster({ klus }: { klus: WeekKlus }) {
  const t = useT();
  const c = t.calendar;
  const id = useId();
  const [open, setOpen] = useState(false);

  const groep = groepVanStatus(klus.status);
  const statusNaam = (t.shiftStatus as Record<string, string>)[klus.status] ?? klus.status;
  // op het kaartje het korte woord van de groep (zelfde kleur, zelfde betekenis); in het venster de volledige status
  const statusKort = groep ? c.groep[groep] : statusNaam;
  const reactiesTekst = klus.reacties === 0 ? c.geenReacties : klus.reacties === 1 ? c.reactiesEen : fmt(c.reacties, { n: klus.reacties });
  const toon = toonVanStatus(klus.status);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        title={`${klus.titel} · ${klus.vestiging} · ${klus.gevuld}/${klus.plekken}`}
        className={`relative block min-h-11 w-full rounded px-1 py-1 text-left text-[11px] font-medium sm:px-1.5 ${toon}`}
      >
        <span className="block truncate">
          <span className="num">{klus.begin}</span> {klus.titel}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[10px]">
          <span className="num font-semibold" aria-hidden>
            {klus.gevuld}/{klus.plekken}
          </span>
          <span className="sr-only">{fmt(c.gevuldSr, { filled: klus.gevuld, positions: klus.plekken })}</span>
          <span aria-hidden>·</span>
          <span>{statusKort}</span>
          {klus.reacties > 0 && (
            <span className="num rounded bg-warn/20 px-1 text-warn">
              <span aria-hidden>{klus.reacties}</span>
              <span className="sr-only">{reactiesTekst}</span>
            </span>
          )}
        </span>
      </button>

      <Dialoog
        open={open}
        id={`${id}-klus`}
        titel={klus.titel}
        onSluit={() => setOpen(false)}
        sluitLabel={c.sluiten}
        acties={
          <>
            <LinkKopieren shiftId={klus.id} />
            {klusBewerkbaar(klus.status) && (
              <Link href={`/werkgever/diensten/${encodeURIComponent(klus.id)}/bewerken`} className="btn-ghost min-h-11 text-sm">
                {t.common.edit}
              </Link>
            )}
            <Link href={`/werkgever/diensten/${encodeURIComponent(klus.id)}`} className="btn-primary min-h-11 text-sm">
              {c.naarKlus}
            </Link>
          </>
        }
      >
        <dl className="divide-y divide-hair text-sm">
          <Regel label={c.vDatum}>{klus.datum}</Regel>
          <Regel label={c.vTijd}>
            <span className="num">{klus.tijden}</span>
          </Regel>
          <Regel label={c.vPlaats}>
            {klus.vestiging}
            {klus.plaats ? ` (${klus.plaats})` : ""}
          </Regel>
          <Regel label={c.statusLabel}>
            <span className={`inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${toon}`}>{statusNaam}</span>
          </Regel>
          <Regel label={t.shiftStatus.occupancy}>
            <span className="num">{fmt(c.gevuld, { filled: klus.gevuld, positions: klus.plekken })}</span>
          </Regel>
          <Regel label={c.vReacties}>
            <span className="num">{reactiesTekst}</span>
          </Regel>
          <Regel label={c.vContact}>
            {klus.contact ? (
              klus.contact
            ) : (
              <>
                <span aria-hidden>–</span>
                <span className="sr-only">{c.geenContact}</span>
              </>
            )}
          </Regel>
        </dl>
        <Link
          href={`/werkgever/diensten/${encodeURIComponent(klus.id)}#reacties`}
          className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand-600 hover:underline"
        >
          {c.alleReacties}
        </Link>
      </Dialoog>
    </>
  );
}
