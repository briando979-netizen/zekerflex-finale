"use client";

import Link from "next/link";
import { useState } from "react";
import type { HuidigAbonnement, PlanRegel, UitbreidingGroep } from "@/lib/abonnement/overzicht";
import { InstellingenKop } from "@/components/werkgever/InstellingenKop";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";

// Abonnement en uitbreidingen. Kleuren: geld = goud (money), "wacht op jou" = amber (warn).
// In de Android- en iPhone-app staat hier nooit een koopknop (Play en Apple hebben eigen betaalregels
// voor digitale abonnementen): alleen het overzicht en de regel dat je het op zekerflex.com regelt.

// Snelle uitbetaling en factoring zijn in de app verborgen (lib/app-mode.ts): ook de regel in een plankaart. Dat filter staat
// sinds 27 dec 2026 in planRegels (lib/abonnement/overzicht.ts), want het toetst op het Nederlands, vóór het vertalen.

export function AbonnementScherm({ huidig, plannen, groepen, inApp }: { huidig: HuidigAbonnement; plannen: PlanRegel[]; groepen: UitbreidingGroep[]; inApp: boolean }) {
  const d0 = useT();
  const t = d0.abonnement;
  const [bezig, setBezig] = useState<string | null>(null);
  const [fout, setFout] = useState<string | null>(null);

  async function koop(planKey: string) {
    setBezig(planKey);
    setFout(null);
    try {
      const res = await fetch("/api/werkgever/saas-subscription/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planKey }),
      });
      const d = (await res.json().catch(() => ({}))) as { url?: string; error?: { message?: string } };
      if (res.ok && d.url) {
        window.location.href = d.url;
        return;
      }
      setFout(d.error?.message ?? t.koopFout);
    } catch {
      setFout(t.netwerkFout);
    }
    setBezig(null);
  }

  const huidigNaam = plannen.find((p) => p.sleutel === huidig.plan)?.naam ?? "Starter";
  const tot = huidig.tot ? new Date(huidig.tot).toLocaleDateString(d0.opmaak.datum, { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <div className="space-y-10">
      {/* een onderpagina van Instellingen: dezelfde kop met "Terug naar instellingen" als de rest (23 nov 2026) */}
      <InstellingenKop title={t.titel} subtitle={t.uitleg} />

      {inApp && (
        <div role="note" className="rounded-2xl bg-white p-5 shadow-card">
          <p className="text-sm font-semibold text-warn">{t.regelOpSite}</p>
          <p className="mt-1 text-sm text-neutralx-600">{t.regelOpSiteTekst}</p>
        </div>
      )}

      {/* zonder pakketten (vlag publiek-alleen-flexwerk): geen "Jouw abonnement" en geen pakketkeuze, alleen de uitbreidingen */}
      {plannen.length > 0 && (
      <section aria-labelledby="abo-nu" className="rounded-2xl bg-white p-6 shadow-card">
        <h2 id="abo-nu" className="font-display text-lg font-bold text-ink">{t.jouw}</h2>
        <p className="mt-2 text-sm text-ink">
          {t.jeHebt} <strong>{huidigNaam}</strong>
          {huidig.status === "opgezegd" && tot ? fmt(t.liepTot, { datum: tot }) : ""}.
        </p>
        {huidig.status === "betaling-mislukt" && (
          <p role="alert" className="mt-2 text-sm font-semibold text-warn">
            {t.betalingMislukt}
          </p>
        )}
        {huidig.status === "actief" && tot && huidig.plan !== "starter" && <p className="mt-1 text-sm text-neutralx-600">{fmt(t.lopendTot, { datum: tot })}</p>}
      </section>
      )}

      {plannen.length > 0 && (
      <section aria-labelledby="abo-plannen">
        <h2 id="abo-plannen" className="mb-4 font-display text-lg font-bold text-ink">{t.abonnementen}</h2>
        {fout && <p role="alert" className="mb-3 text-sm font-semibold text-warn">{fout}</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plannen.map((p) => (
            <article key={p.sleutel} className="relative flex flex-col rounded-2xl bg-white p-5 shadow-card" aria-current={p.actie === "huidig" ? "true" : undefined}>
              <h3 className="font-display text-base font-bold text-ink">
                {p.naam}
                {p.actie === "huidig" && <span className="ml-2 text-xs font-semibold text-money-ink">{t.ditHeb}</span>}
              </h3>
              <p className="mt-1 text-lg font-bold text-money-ink">{p.prijs}</p>
              <p className="mt-2 text-sm text-neutralx-600">{p.tagline}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink">
                {p.punten.map((punt) => (
                  <li key={punt}>{punt}</li>
                ))}
              </ul>
              <div className="mt-auto pt-4">
                {!inApp && p.actie === "kopen" && (
                  <button type="button" className="btn-primary w-full" disabled={bezig !== null} onClick={() => void koop(p.sleutel)}>
                    {bezig === p.sleutel ? t.evenGeduld : fmt(t.kies, { naam: p.naam })}
                  </button>
                )}
                {!inApp && p.actie === "contact" && (
                  <a className="btn-ghost block w-full text-center" href="mailto:sales@zekerflex.com?subject=Abonnement%20op%20maat">
                    {t.contact}
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
      )}

      <section aria-labelledby="abo-uitbreidingen">
        <h2 id="abo-uitbreidingen" className="mb-1 font-display text-lg font-bold text-ink">{t.uitbreidingen}</h2>
        <p className="mb-5 max-w-2xl text-sm text-neutralx-600">{t.uitbreidingenUitlegVast}</p>
        <div className="space-y-8">
          {groepen.map((g) => (
            <div key={g.pijler}>
              <h3 className="mb-3 font-display text-base font-bold text-ink">{g.naam}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {g.items.map((i) => (
                  <li key={i.slug} className="relative rounded-2xl bg-white p-4 shadow-card">
                    <p className="text-sm font-semibold text-ink">
                      {inApp ? i.naam : <Link href={i.href} className="underline-offset-2 hover:underline">{i.naam}</Link>}
                    </p>
                    <p className="mt-1 text-sm text-neutralx-600">{i.kort}</p>
                    <p className="mt-2 text-sm font-semibold text-money-ink">{i.prijs}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
