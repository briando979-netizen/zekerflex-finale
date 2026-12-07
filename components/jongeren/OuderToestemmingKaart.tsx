"use client";

import { useEffect, useState } from "react";
import { useFT } from "@/components/i18n/useFT";

// De kaart "Toestemming van je ouder of voogd" in de werkersapp (7 dec 2026): alleen zichtbaar voor wie 13, 14 of 15 jaar
// is en de vlag jongeren-werk aan staat (GET /api/me/jongeren/ouder zegt anders "niet-nodig" en dan staat er niets).
// De jongere vult naam en e-mailadres van een ouder in; die krijgt een mail met een eigen link (lib/jongeren/ouder.ts).

type Status = "niet-nodig" | "geen" | "gevraagd" | "verlopen" | "bevestigd" | "ingetrokken";
interface Stand {
  status: Status;
  naam: string | null;
  email: string | null;
}

export function OuderToestemmingKaart() {
  const t = useFT().jong.ouder;
  const [stand, setStand] = useState<Stand | null>(null);
  const [naam, setNaam] = useState("");
  const [email, setEmail] = useState("");
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const [opnieuw, setOpnieuw] = useState(false);

  useEffect(() => {
    let weg = false;
    void fetch("/api/me/jongeren/ouder", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Stand | null) => {
        if (!weg && d) setStand(d);
      })
      .catch(() => undefined);
    return () => {
      weg = true;
    };
  }, []);

  if (!stand || stand.status === "niet-nodig") return null;

  async function verstuur(e: React.FormEvent) {
    e.preventDefault();
    if (bezig) return;
    setMelding(null);
    setBezig(true);
    try {
      const res = await fetch("/api/me/jongeren/ouder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ naam, email }) });
      const d = (await res.json().catch(() => null)) as (Stand & { error?: { message?: string } }) | null;
      if (!res.ok || !d) setMelding(d?.error?.message ?? t.mislukt);
      else {
        setStand(d);
        setOpnieuw(false);
      }
    } catch {
      setMelding(t.offline);
    } finally {
      setBezig(false);
    }
  }

  const formulier = stand.status === "geen" || stand.status === "verlopen" || opnieuw;
  return (
    <section className="relative mb-4 rounded-2xl border border-hairstrong bg-white p-4" aria-labelledby="ouder-titel">
      <h2 id="ouder-titel" className="font-semibold text-ink">
        {t.titel}
      </h2>
      {stand.status === "bevestigd" && <p className="mt-1 text-sm text-neutralx-600">{t.bevestigd}</p>}
      {stand.status === "ingetrokken" && (
        <p role="alert" className="mt-1 text-sm font-medium text-crit">
          {t.ingetrokken}
        </p>
      )}
      {stand.status === "gevraagd" && !opnieuw && (
        <>
          <p className="mt-1 text-sm text-neutralx-600">{t.gevraagd.replace("{email}", stand.email ?? "")}</p>
          <button type="button" onClick={() => setOpnieuw(true)} className="mt-3 rounded-xl border border-hairstrong px-4 py-2 text-sm font-semibold text-ink">
            {t.opnieuw}
          </button>
        </>
      )}
      {formulier && (
        <form onSubmit={verstuur} className="mt-2 space-y-3">
          <p className="text-sm text-neutralx-600">{stand.status === "verlopen" ? t.verlopen : t.uitleg}</p>
          <div>
            <label htmlFor="ouder-naam-veld" className="block text-xs font-medium text-neutralx-500">
              {t.naam}
            </label>
            <input
              id="ouder-naam-veld"
              value={naam}
              onChange={(e) => setNaam(e.target.value)}
              maxLength={120}
              className="mt-1 block w-full rounded-xl border border-hairstrong bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <div>
            <label htmlFor="ouder-email-veld" className="block text-xs font-medium text-neutralx-500">
              {t.email}
            </label>
            <input
              id="ouder-email-veld"
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={200}
              className="mt-1 block w-full rounded-xl border border-hairstrong bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          {melding && (
            <p role="alert" className="text-sm font-medium text-crit">
              {melding}
            </p>
          )}
          <button type="submit" disabled={bezig} className="w-full rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60">
            {bezig ? t.bezig : t.stuur}
          </button>
        </form>
      )}
    </section>
  );
}
