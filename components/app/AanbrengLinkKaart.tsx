"use client";

import { useState } from "react";

// De persoonlijke link van de aanbrengbonus (/dashboard/aanbrengbonus, lib/rewards/aanbrengbonus.ts): tonen, kopiëren en delen
// (Web Share API met een kant-en-klaar bericht, anders kopiëren). Eén link tegelijk: geen contactenlijst, geen groepen, geen
// verzenden in bulk. De teksten komen als prop van de server (lib/i18n/aanbrengbonus.ts, in de taal van de werker).

export interface AanbrengLinkTeksten {
  linkKop: string;
  kopieer: string;
  deel: string;
  gekopieerd: string;
  mislukt: string;
  deelHint: string;
  deelTitel: string;
  deelTekst: string;
}

export function AanbrengLinkKaart({ link, texts: t }: { link: string; texts: AanbrengLinkTeksten }) {
  const [melding, setMelding] = useState<{ tekst: string; fout: boolean } | null>(null);

  async function kopieer() {
    setMelding(null);
    try {
      await navigator.clipboard.writeText(link);
      setMelding({ tekst: t.gekopieerd, fout: false });
    } catch {
      setMelding({ tekst: t.mislukt, fout: true });
    }
  }

  async function deel() {
    setMelding(null);
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: t.deelTitel, text: t.deelTekst, url: link });
        return;
      }
      await kopieer();
    } catch (err) {
      // de werker sloot het deelmenu zelf: geen fout
      if (err instanceof DOMException && err.name === "AbortError") return;
      await kopieer();
    }
  }

  return (
    <section aria-labelledby="aanbreng-link-kop" className="card mb-5 p-5">
      <h2 id="aanbreng-link-kop" className="font-display text-base font-bold text-ink">
        {t.linkKop}
      </h2>
      <p className="mt-2 break-all rounded-lg border border-hair bg-paper-soft px-3 py-2 font-mono text-sm text-ink">{link}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" data-track="aanbreng-delen" onClick={() => void deel()} className="btn-primary min-h-[44px] px-4 py-2 text-sm">
          {t.deel}
        </button>
        <button type="button" data-track="aanbreng-kopieren" onClick={() => void kopieer()} className="btn-ghost min-h-[44px] px-3 py-2 text-sm">
          {t.kopieer}
        </button>
      </div>
      <p className="mt-2 text-xs text-neutralx-500">{t.deelHint}</p>
      {melding && (
        <p role={melding.fout ? "alert" : "status"} className={`mt-2 text-xs font-medium ${melding.fout ? "text-crit" : "text-ink"}`}>
          {melding.tekst}
        </p>
      )}
    </section>
  );
}
