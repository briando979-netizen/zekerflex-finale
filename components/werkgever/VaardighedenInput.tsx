"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";

// De vaardigheden van een nieuwe klus: zelf typen (Enter of komma) of aanvinken uit een korte lijst die bij de branche past
// (9 dec 2026, lib/werkgever/vaardigheid-suggesties.ts). Hooguit MAX vaardigheden; het formulier krijgt ze als één verborgen
// veld "vaardigheden" (komma's ertussen, app/werkgever/diensten/nieuw/actions.ts). Teksten uit newShiftForm (NL en EN).

const MAX = 10;

const gelijk = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function VaardighedenInput({ initial = [], suggesties = [] }: { initial?: string[]; suggesties?: readonly string[] }) {
  const n = useT().newShiftForm;
  const [tags, setTags] = useState<string[]>(initial);
  const [invoer, setInvoer] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function voegToe() {
    // een komma scheidt vaardigheden in het verborgen veld, dus niet in één vaardigheid
    const nieuw = invoer.replace(/,/g, " ").trim();
    if (!nieuw || tags.length >= MAX || tags.some((t) => gelijk(t, nieuw))) {
      setInvoer("");
      return;
    }
    setTags((prev) => [...prev, nieuw]);
    setInvoer("");
    inputRef.current?.focus();
  }

  function verwijder(i: number) {
    setTags((prev) => prev.filter((_, idx) => idx !== i));
  }

  function wisselSuggestie(s: string) {
    setTags((prev) => (prev.some((t) => gelijk(t, s)) ? prev.filter((t) => !gelijk(t, s)) : prev.length >= MAX ? prev : [...prev, s]));
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      voegToe();
    }
  }

  return (
    <div>
      {/* hidden input zodat de form de waarden meestuurt */}
      <input type="hidden" name="vaardigheden" value={tags.join(",")} />

      {suggesties.length > 0 && (
        <fieldset className="mb-3">
          <legend className="mb-1.5 text-xs font-semibold text-neutralx-600">{n.vaardighedenSuggesties}</legend>
          <div className="flex flex-wrap gap-2">
            {suggesties.map((s) => {
              const aan = tags.some((t) => gelijk(t, s));
              const vol = !aan && tags.length >= MAX;
              return (
                <label
                  key={s}
                  className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm ${aan ? "border-brand-500 bg-brand-50 text-brand-700" : "border-hairstrong text-ink"} ${vol ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <input type="checkbox" checked={aan} disabled={vol} onChange={() => wisselSuggestie(s)} className="h-4 w-4 accent-brand-600" />
                  {s}
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="mb-2 flex flex-wrap gap-2">
        {tags.map((tag, i) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700">
            {tag}
            <button type="button" onClick={() => verwijder(i)} className="ml-0.5 text-brand-400 hover:text-brand-700" aria-label={fmt(n.vaardigheidWeg, { v: tag })}>
              ×
            </button>
          </span>
        ))}
      </div>

      {tags.length < MAX && (
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={invoer}
            onChange={(e) => setInvoer(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={60}
            placeholder={n.vaardigheidPh}
            aria-label={n.vaardigheidPh}
            className="input max-w-sm flex-1"
          />
          <button type="button" onClick={voegToe} disabled={!invoer.trim()} className="btn-ghost px-3 py-2 text-sm">
            {n.vaardigheidToevoegen}
          </button>
        </div>
      )}

      <p className="mt-1 text-xs text-neutralx-400">{fmt(n.vaardighedenTeller, { n: tags.length, max: MAX })}</p>
    </div>
  );
}
