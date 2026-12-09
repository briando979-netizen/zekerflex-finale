"use client";

import { useId, useState } from "react";
import { vulIn } from "@/lib/i18n/vul-in";
import type { VorigeOpdrachtgeversTeksten } from "@/lib/i18n/account-extra";

// De lijst op Account → Vorige opdrachtgevers (9 dec 2026): een zoekveld dat lokaal filtert en eerst vijf bedrijven, met een
// knop "Toon er nog N" voor de rest. De pagina geeft een platte lijst door (naam, aantal klussen en de laatste datum al als
// tekst in de taal van de werker); de teksten zijn gewone tekst met plaatshouders, geen functies.

export interface VorigeRij {
  naam: string;
  aantal: number;
  /** de datum van de laatste klus, al opgemaakt door de pagina (Amsterdamse tijd, taal van de werker) */
  laatst: string;
}

const EERST = 5;

/** Zonder hoofdletters en accenten, zodat "cafe" ook "Café" vindt. */
const sleutel = (s: string): string => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function VorigeOpdrachtgevers({ lijst, texts }: { lijst: VorigeRij[]; texts: VorigeOpdrachtgeversTeksten }) {
  const zoekId = useId();
  const [zoek, setZoek] = useState("");
  const [alles, setAlles] = useState(false);

  const gezocht = sleutel(zoek);
  const gefilterd = gezocht ? lijst.filter((r) => sleutel(r.naam).includes(gezocht)) : lijst;
  const zichtbaar = alles ? gefilterd : gefilterd.slice(0, EERST);
  const rest = gefilterd.length - zichtbaar.length;

  return (
    <div>
      <div className="relative">
        <label htmlFor={zoekId} className="sr-only">
          {texts.zoekLabel}
        </label>
        <input
          id={zoekId}
          type="search"
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          placeholder={texts.zoekPlaatshouder}
          autoComplete="off"
          className="field-input min-h-[48px] w-full"
        />
      </div>

      {gefilterd.length === 0 ? (
        <p role="status" className="px-1 py-8 text-center text-sm text-neutralx-500">
          {texts.geenResultaat}
        </p>
      ) : (
        <ul className="mt-4 overflow-hidden rounded-2xl border border-hair bg-white shadow-card">
          {zichtbaar.map((r, i) => (
            <li key={`${r.naam}|${r.laatst}|${i}`} className="flex min-h-[56px] items-center gap-3 border-b border-hair px-5 py-3 last:border-b-0">
              <span
                aria-hidden
                className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-paper-soft text-sm font-semibold text-neutralx-500"
              >
                {r.naam.trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-medium text-ink">{r.naam}</p>
                <p className="mt-0.5 text-xs text-neutralx-500">
                  {vulIn(texts.klussen, { n: r.aantal })} · {vulIn(texts.laatst, { datum: r.laatst })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {rest > 0 && (
        <button
          type="button"
          onClick={() => setAlles(true)}
          className="btn-ghost mt-4 inline-flex min-h-[44px] w-full justify-center text-sm"
        >
          {vulIn(texts.toonMeer, { n: rest })}
        </button>
      )}
    </div>
  );
}
