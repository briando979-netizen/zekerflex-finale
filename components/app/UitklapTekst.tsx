"use client";

import { useState } from "react";

/** Vanaf zoveel tekens (of regels) krijgt een tekst een knop "meer lezen". */
const LANG_TEKENS = 280;
const LANG_REGELS = 4;

/**
 * Een lange tekst ingekort tot een paar regels, met "meer lezen" en "minder" (9 dec 2026: de bedrijfstekst op de
 * klus-pagina). Een korte tekst staat er gewoon helemaal. De knopteksten komen als prop (de taal van de werker).
 */
export function UitklapTekst({ tekst, meer, minder, className = "" }: { tekst: string; meer: string; minder: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const lang = tekst.length > LANG_TEKENS || tekst.split("\n").length > LANG_REGELS;
  return (
    <div className={className}>
      <p className={`whitespace-pre-line ${lang && !open ? "line-clamp-4" : ""}`}>{tekst}</p>
      {lang && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="mt-1 text-sm font-semibold text-brand-600 hover:underline">
          {open ? minder : meer}
        </button>
      )}
    </div>
  );
}
