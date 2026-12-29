"use client";

import { useState, type ReactNode } from "react";
import { viewAsAanroep } from "@/components/admin/ViewAsControls";

// De knoppen van Beheer → Dashboards bekijken. Meekijken loopt via het bestaande "Bekijk als" (alleen-lezen,
// app/api/admin/view-as); fouten komen als melding onder de knop.

const MISLUKT = "Dat lukte niet. Probeer het nog eens.";

function Fout({ tekst }: { tekst: string | null }) {
  if (!tekst) return null;
  return (
    <p role="alert" className="mt-2 text-xs font-medium" style={{ color: "var(--a-crit)" }}>
      {tekst}
    </p>
  );
}

/** Kies zo nodig eerst het voorbeeldaccount, start de kijksessie en open het dashboard. Geeft een foutmelding of null. */
async function kijk(role: "freelancer" | "employer", naar: string, kies: string | null): Promise<string | null> {
  try {
    if (kies) {
      const gekozen = await viewAsAanroep({ action: "choose", role, userId: kies });
      if (!gekozen.ok) return gekozen.message ?? MISLUKT;
    }
    const gestart = await viewAsAanroep({ action: "start", role });
    if (!gestart.ok) return gestart.message ?? MISLUKT;
    window.location.assign(naar);
    return null;
  } catch {
    return MISLUKT;
  }
}

export function WerkerKijkKnop({ naar }: { naar: string }) {
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className="a-button a-button-primary"
        disabled={bezig}
        onClick={async () => {
          setBezig(true);
          setFout(null);
          const melding = await kijk("freelancer", naar, null);
          if (melding) {
            setFout(melding);
            setBezig(false);
          }
        }}
      >
        {bezig ? "Bezig…" : "Bekijk"}
      </button>
      <Fout tekst={fout} />
    </div>
  );
}

export function BedrijfKijkKnop({ id, bedrijven, huidig, naar }: { id: string; bedrijven: { userId: string; label: string }[]; huidig: string | null; naar: string }) {
  const [keuze, setKeuze] = useState(bedrijven.find((b) => b.userId === huidig)?.userId ?? bedrijven[0]?.userId ?? "");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <label className="a-label" htmlFor={id}>
        Voorbeeldbedrijf
      </label>
      <select id={id} className="a-input" value={keuze} onChange={(e) => setKeuze(e.target.value)}>
        {bedrijven.map((b) => (
          <option key={b.userId} value={b.userId}>
            {b.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="a-button a-button-primary"
        disabled={bezig}
        onClick={async () => {
          setBezig(true);
          setFout(null);
          const melding = await kijk("employer", naar, keuze === huidig ? null : keuze);
          if (melding) {
            setFout(melding);
            setBezig(false);
          }
        }}
      >
        {bezig ? "Bezig…" : "Bekijk"}
      </button>
      <Fout tekst={fout} />
    </div>
  );
}

/**
 * Een link naar een dashboard buiten /admin dat je met je eigen inlog opent. Eerst stopt een nog lopende "Bekijk als",
 * anders opent het dashboard als dat voorbeeldaccount. Bewust een gewone <a> (volledige paginalading, nodig voor /os).
 */
export function OpenBuitenBeheer({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  const [fout, setFout] = useState<string | null>(null);
  return (
    <>
      <a
        href={href}
        className={className}
        onClick={async (e) => {
          e.preventDefault();
          setFout(null);
          const gestopt = await viewAsAanroep({ action: "stop" }).catch(() => null);
          if (gestopt?.ok) window.location.assign(href);
          else setFout(gestopt?.message ?? MISLUKT);
        }}
      >
        {children}
      </a>
      <Fout tekst={fout} />
    </>
  );
}
