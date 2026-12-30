import Link from "next/link";

/**
 * De vaste vorm van een melding bovenaan de werker-app die op de werker wacht (zijn uitbetaling staat stil tot hij iets
 * doet, 30 dec 2026, eigenaar: "moet netter"). Amber = wacht op jou: een rond icoon, een korte titel, één zin uitleg,
 * eventueel wat er precies nog mist, en één knop. Op een telefoon staat de knop over de hele breedte onder de tekst, op
 * een groter scherm rechts ernaast. Puur opmaak, geen gegevens: IbanHoldBanner en UitbetaalGegevensBanner halen die zelf.
 */
export function WerkerMeldingBalk({
  icoon,
  titel,
  tekst,
  knop,
  href,
  nodig = [],
  nodigLabel,
}: {
  icoon: "klok" | "bank";
  titel: string;
  tekst: string;
  knop: string;
  href: string;
  /** wat er nog ontbreekt, als losse labels onder de uitleg */
  nodig?: string[];
  /** schermlezertekst voor die lijst ("Nog nodig") */
  nodigLabel?: string;
}) {
  return (
    <section aria-label={titel} className="mx-auto mt-3 max-w-2xl px-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-warn/30 bg-amber-50 p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-warn/15 text-warn">
            {icoon === "klok" ? (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10 12 4l9 6" />
                <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8" />
                <path d="M3 20h18" />
              </svg>
            )}
          </span>
          <div className="min-w-0">
            <p className="font-semibold leading-snug text-ink">{titel}</p>
            <p className="mt-0.5 text-sm text-neutralx-700">{tekst}</p>
            {nodig.length > 0 && (
              <ul aria-label={nodigLabel} className="mt-2 flex flex-wrap gap-1.5">
                {nodig.map((n) => (
                  <li
                    key={n}
                    className="inline-flex items-center gap-1.5 rounded-full border border-warn/30 bg-white px-2.5 py-1 text-xs font-medium text-ink"
                  >
                    <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-warn" />
                    {n}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <Link href={href} className="btn-primary w-full px-4 py-2 text-sm sm:w-auto sm:shrink-0">
          {knop}
        </Link>
      </div>
    </section>
  );
}
