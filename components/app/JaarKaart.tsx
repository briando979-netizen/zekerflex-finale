import Link from "next/link";
import { vulIn } from "@/lib/i18n/vul-in";
import type { JaarTeksten } from "@/lib/i18n/jaar";

// De aankondiging van "Jouw jaar" (9 dec 2026): een donkere kaart met een mint accent en een knop naar /dashboard/jaar.
// Geen "use client" en alleen pure imports: bruikbaar in een server- én een clientscherm. Vaste eigen kleuren (inline),
// zodat de kaart in het lichte en het donkere thema hetzelfde is. Inbouwen:
//   jaarKaartZichtbaar(nu) en jaarVoorKaart(nu) uit lib/worker/jaar-kern.ts (1 december t/m 31 januari),
//   teksten={JAAR_TEKSTEN[locale].kaart} uit lib/i18n/jaar.ts (op de server; een clientscherm krijgt ze als prop).

const ACHTER = "#0A0F0D";
const MINT = "#4FE0A0";
const TEKST = "#F4F5F2";
const ZACHT = "rgba(244, 245, 242, 0.74)";

export function JaarKaart({ jaar, teksten }: { jaar: number; teksten: JaarTeksten["kaart"] }) {
  const label = vulIn(teksten.label, { jaar });
  return (
    <section className="relative isolate overflow-hidden rounded-3xl p-5 sm:p-6" style={{ backgroundColor: ACHTER, color: TEKST }}>
      <span
        aria-hidden
        className="pointer-events-none absolute -right-2 -top-7 select-none font-display text-[7.5rem] font-black leading-none tracking-tighter"
        style={{ color: MINT, opacity: 0.12 }}
      >
        {jaar}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full blur-3xl"
        style={{ backgroundColor: MINT, opacity: 0.2 }}
      />
      <p className="relative text-xs font-bold uppercase tracking-[0.18em]" style={{ color: MINT }}>
        {label}
      </p>
      <h2 className="relative mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight">{vulIn(teksten.kop, { jaar })}</h2>
      <p className="relative mt-1.5 text-sm leading-relaxed" style={{ color: ZACHT }}>
        {vulIn(teksten.zin, { jaar })}
      </p>
      <Link
        href="/dashboard/jaar"
        className="relative mt-4 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ backgroundColor: MINT, color: ACHTER, outlineColor: MINT }}
      >
        {vulIn(teksten.knop, { jaar })}
        <span aria-hidden>→</span>
      </Link>
    </section>
  );
}
