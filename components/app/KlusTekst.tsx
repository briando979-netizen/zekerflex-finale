import { Fragment } from "react";
import { leesKlusTekst, type TekstRegel } from "@/lib/tekst/klus-opmaak";

// De omschrijving van een klus met zijn opmaak (9 dec 2026): vet, schuin, lijsten en regelovergangen, zoals het bedrijf ze
// in het formulier zette (lib/tekst/klus-opmaak.ts). Alles wordt gewone React-tekst: geen HTML uit de omschrijving en geen
// dangerouslySetInnerHTML. Geen hooks, dus een server- én een clientcomponent kunnen hem tonen (de kluspagina van het
// bedrijf, het voorbeeld in het formulier, de kluspagina van de werker en de openbare kluspagina).

function Regel({ regel }: { regel: TekstRegel }) {
  return (
    <>
      {regel.map((s, i) => {
        if (s.vet && s.schuin) {
          return (
            <strong key={i} className="font-semibold">
              <em>{s.tekst}</em>
            </strong>
          );
        }
        if (s.vet) {
          return (
            <strong key={i} className="font-semibold">
              {s.tekst}
            </strong>
          );
        }
        if (s.schuin) return <em key={i}>{s.tekst}</em>;
        return <Fragment key={i}>{s.tekst}</Fragment>;
      })}
    </>
  );
}

export function KlusTekst({ tekst, className = "" }: { tekst: string; className?: string }) {
  const blokken = leesKlusTekst(tekst);
  return (
    <div className={`space-y-3 break-words ${className}`}>
      {blokken.map((b, i) =>
        b.soort === "lijst" ? (
          <ul key={i} className="list-disc space-y-1 pl-5">
            {b.punten.map((p, j) => (
              <li key={j}>
                <Regel regel={p} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            {b.regels.map((r, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                <Regel regel={r} />
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
