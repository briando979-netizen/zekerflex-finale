"use client";

import type { ScanVideoTekst } from "@/lib/i18n/scan-extra";

// ---------------------------------------------------------------------------
// De video-opname van de ID-controle (lib/kyc/video, 17 dec 2026) is nooit heimelijk: de werker leest vooraf wat, waarom, wie
// en hoe lang (VideoUitleg, op de stap waar het document gekozen wordt) en ziet tijdens de opname altijd een rood bolletje
// "Opname" (OpnameBolletje, bovenin het scherm van de scan).
// ---------------------------------------------------------------------------

/** Het rode bolletje met "Opname", zolang er echt wordt opgenomen. Geen opname = niets te zien. */
export function OpnameBolletje({ opnemend, tekst, donker = false }: { opnemend: boolean; tekst: ScanVideoTekst; donker?: boolean }) {
  if (!opnemend) return null;
  return (
    <span
      role="status"
      aria-label={tekst.kop}
      data-opname="aan"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${donker ? "bg-white/15 text-white" : "bg-crit/10 text-crit"}`}
    >
      <span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-crit motion-reduce:animate-none" />
      <span aria-hidden>●</span>
      {tekst.label}
    </span>
  );
}

/** De uitleg vooraf: beeld en geluid, waarom, wie het ziet, hoe lang het bewaard wordt, en dat de microfoon geweigerd mag worden. */
export function VideoUitleg({ tekst }: { tekst: ScanVideoTekst }) {
  return (
    <section aria-label={tekst.kop} data-opname="uitleg" className="mt-5 rounded-xl border border-crit/25 bg-crit/5 px-4 py-3 text-left">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-crit" />
        {tekst.kop}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{tekst.regel}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-soft">
        <li>{tekst.waarom}</li>
        <li>{tekst.wie}</li>
        <li>{tekst.hoeLang}</li>
      </ul>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{tekst.microfoon}</p>
      <p className="mt-2 text-xs">
        <a href="/privacy" target="_blank" rel="noopener" className="text-neutralx-500 underline">
          {tekst.privacy}
        </a>
      </p>
    </section>
  );
}
