import type { Dict } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/dictionaries";
import type { EerdereStatus } from "@/lib/dashboard/employer-shift";
import { BewaarKnop } from "@/components/werkgever/BewaarKnop";
import { WerkerMeldenKnop } from "@/components/werkgever/WerkerMeldenKnop";

// De eerdere reacties op een klus (9 dec 2026): afgewezen, verlopen of door de werker ingetrokken. Dichtgeklapt onder de open
// reacties, zodat een bedrijf een werker die het niet koos toch kan bewaren voor later of kan melden. Alleen de naam zoals vóór
// een match, de stand en de dag van de reactie (lib/dashboard/employer-shift.ts eerdereReacties): geen foto, geen cijfers en
// geen profielkaart (die blijft voor open reacties en ingeplande werkers). Geen hooks: de pagina rendert hem op de server.

export interface EerdereReactie {
  id: string;
  userId: string;
  naam: string;
  status: EerdereStatus;
  /** de dag van de reactie, al in Nederlandse tijd en in de taal van de app */
  dag: string;
  bewaard: boolean;
  bewaardNotitie: string;
}

const STAND = { declined: "standDeclined", expired: "standExpired", withdrawn: "standWithdrawn" } as const satisfies Record<EerdereStatus, keyof Dict["bewaard"]>;

export function EerdereReacties({ shiftId, reacties, b }: { shiftId: string; reacties: EerdereReactie[]; b: Dict["bewaard"] }) {
  if (reacties.length === 0) return null;
  return (
    <details className="group rounded-xl border border-hair bg-white shadow-e1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block font-display text-base font-bold text-ink">{reacties.length === 1 ? b.eerderKopEen : fmt(b.eerderKop, { n: reacties.length })}</span>
          <span className="mt-0.5 block text-sm text-neutralx-600">{b.eerderUitleg}</span>
        </span>
        <svg viewBox="0 0 24 24" className="h-5 w-5 flex-shrink-0 text-neutralx-500 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <ul className="divide-y divide-hair border-t border-hair">
        {reacties.map((r) => (
          <li key={r.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold text-ink">{r.naam}</p>
              <p className="mt-0.5 text-xs text-neutralx-500">
                <span className="font-semibold">{b[STAND[r.status]]}</span> · {fmt(b.reageerdeOp, { date: r.dag })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <BewaarKnop userId={r.userId} naam={r.naam} bewaard={r.bewaard} notitie={r.bewaardNotitie} idVoorvoegsel="eerder-bewaar" />
              <WerkerMeldenKnop werkerUserId={r.userId} naam={r.naam} shiftId={shiftId} idVoorvoegsel="eerder-melden" klein />
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
