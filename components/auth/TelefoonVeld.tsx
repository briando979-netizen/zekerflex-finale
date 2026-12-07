"use client";

import { useMemo, useState } from "react";
import { LANDNUMMERS, STANDAARD_LANDNUMMER, herkenLandnummer, telefoonNaarE164 } from "@/lib/onboarding/wie-ben-jij";

/**
 * Het telefoonnummer bij "Account aanmaken" (7 dec 2026, eigenaar: verplicht bij de eerste stap, daarna niet nog eens):
 * een landkeuze op alfabet en het nummer. Staat het landnummer in wat iemand typt, plakt of automatisch laat invullen
 * ("+30 694…" of "0030 694…"), dan springt het land vanzelf mee. Het formulier krijgt één veld `phone` mee, in de vorm
 * +31612345678; klopt het nummer niet, dan gaat mee wat er getypt is en zegt het formulier of de server wat er mist.
 */
export function TelefoonVeld({ label, landLabel, locale }: { label: string; landLabel: string; locale: string }) {
  const [landnummer, setLandnummer] = useState(STANDAARD_LANDNUMMER);
  const [nummer, setNummer] = useState("");

  const landen = useMemo(() => {
    let namen: Intl.DisplayNames | null = null;
    try {
      namen = new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      namen = null;
    }
    return LANDNUMMERS.map((l) => ({ ...l, naam: namen?.of(l.land) ?? l.land })).sort((a, b) => a.naam.localeCompare(b.naam, locale));
  }, [locale]);

  function zetNummer(v: string) {
    const herkend = herkenLandnummer(v);
    if (herkend) {
      setLandnummer(herkend.landnummer);
      setNummer(herkend.nummer);
    } else setNummer(v);
  }

  const heel = telefoonNaarE164(landnummer, nummer) ?? nummer.trim();
  return (
    <div>
      <label htmlFor="register-telefoon" className="field-label">
        {label}
      </label>
      <input type="hidden" name="phone" value={heel} />
      <div className="grid grid-cols-[minmax(0,9.5rem)_1fr] gap-2">
        <select aria-label={landLabel} value={landnummer} onChange={(e) => setLandnummer(e.target.value)} autoComplete="tel-country-code" className="field-input" suppressHydrationWarning>
          {landen.map((l) => (
            <option key={l.land} value={l.nummer} suppressHydrationWarning>
              {l.naam} ({l.nummer})
            </option>
          ))}
        </select>
        <input
          id="register-telefoon"
          type="tel"
          inputMode="tel"
          value={nummer}
          onChange={(e) => zetNummer(e.target.value)}
          autoComplete="tel"
          aria-required="true"
          maxLength={24}
          placeholder="06 12345678"
          className="field-input"
        />
      </div>
    </div>
  );
}
