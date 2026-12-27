"use client";

import { useState } from "react";
import Link from "next/link";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { CHECK_TEKSTEN as T, CHECK_VRAGEN, SOLLICITEER_PAD } from "@/lib/marketing/verkopers-werving";

// "Kom je in aanmerking?" op /werken-bij (27 dec 2026): drie ja/nee-vragen. Alle drie ja = solliciteren; één nee = eerlijk
// zeggen dat het nu niet past en flexwerk laten zien. Niets wordt verstuurd of bewaard: het is alleen een hulp voor de bezoeker.
export function VerkoperCheck() {
  const tx = useSiteT();
  const [antwoorden, setAntwoorden] = useState<(boolean | null)[]>(() => CHECK_VRAGEN.map(() => null));
  const klaar = antwoorden.every((a) => a !== null);
  const past = klaar && antwoorden.every((a) => a === true);

  function kies(i: number, ja: boolean) {
    setAntwoorden((oud) => oud.map((a, j) => (j === i ? ja : a)));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <ol className="space-y-3">
        {CHECK_VRAGEN.map((vraag, i) => (
          <li key={vraag}>
            <fieldset className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <legend className="sr-only">{tx(vraag)}</legend>
              <p className="text-[0.97rem] font-medium text-ink" aria-hidden="true">
                <span className="mr-2 font-display text-brand-700">{i + 1}.</span>
                {tx(vraag)}
              </p>
              <div className="flex flex-shrink-0 gap-2">
                {[true, false].map((ja) => {
                  const gekozen = antwoorden[i] === ja;
                  return (
                    <label
                      key={String(ja)}
                      className={`cursor-pointer rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-brand-500 ${
                        gekozen
                          ? ja
                            ? "border-brand-600 bg-brand-600 text-white"
                            : "border-ink bg-ink text-white"
                          : "border-hairstrong bg-white text-ink hover:border-ink"
                      }`}
                    >
                      <input
                        type="radio"
                        className="sr-only"
                        name={`verkoper-check-${i}`}
                        checked={gekozen}
                        onChange={() => kies(i, ja)}
                      />
                      {tx(ja ? T.ja : T.nee)}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      <div
        aria-live="polite"
        className={`rounded-2xl border p-6 ${
          !klaar ? "border-dashed border-hairstrong bg-white" : past ? "border-brand-600 bg-mintwash" : "border-hairstrong bg-paper-soft"
        }`}
      >
        {!klaar ? (
          <p className="text-sm text-neutralx-600">{tx(T.nogNiet)}</p>
        ) : past ? (
          <>
            <p className="font-display text-xl font-bold text-ink">{tx(T.past)}</p>
            <p className="mt-2 text-sm text-neutralx-700">{tx(T.pastTekst)}</p>
            <Link href={SOLLICITEER_PAD} className="btn-primary mt-5 inline-flex">
              {tx(T.verder)}
            </Link>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-bold text-ink">{tx(T.pastNiet)}</p>
            <p className="mt-2 text-sm text-neutralx-700">{tx(T.pastNietTekst)}</p>
            <Link href="/flexwerk" className="btn-ghost mt-5 inline-flex">
              {tx(T.flexwerk)}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
