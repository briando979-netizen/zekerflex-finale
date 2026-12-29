"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { APPBALK_COOKIE, APPBALK_DAGEN, balkOpPad, type Apparaat } from "@/lib/marketing/app-balk";

// Het clientdeel van de app-balk (components/marketing/AppBalk.tsx): tonen, de juiste knop en wegklikken.
// Licht, zoals de balk die een telefoon zelf boven een website zet, zodat hij loskomt van de donkere kop eronder.

export interface AppBalkTeksten {
  regio: string;
  titel: string;
  uitleg: string;
  knop: string;
  sluiten: string;
  downloadIn: string;
  metUitnodiging: string;
}

const isExtern = (href: string) => /^https?:/.test(href);

function Naar({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  return isExtern(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** "ZekerFlex-app" (en "ZekerFlex-App", "ZekerFlex-alkalmazást") blijft bij elkaar: anders breekt hij na het streepje af. */
function zonderAfbreken(tekst: string): ReactNode {
  const m = /ZekerFlex-\S+/.exec(tekst);
  if (!m) return tekst;
  return (
    <>
      {tekst.slice(0, m.index)}
      <span className="whitespace-nowrap">{m[0]}</span>
      {tekst.slice(m.index + m[0].length)}
    </>
  );
}

// zwart met een grijze rand, zoals de knoppen van Apple en Google (en de knoppen in de voettekst), alleen kleiner
const WINKEL =
  "inline-flex h-9 flex-shrink-0 items-center gap-2 rounded-md border border-[#a6a6a6] bg-black px-2.5 text-white transition-colors hover:border-ink";

export function AppBalkKlient({ apparaat, iphoneHref, teksten }: { apparaat: Apparaat; iphoneHref: string; teksten: AppBalkTeksten }) {
  const pad = usePathname();
  const [dicht, setDicht] = useState(false);
  if (dicht || !balkOpPad(pad)) return null;
  const sluit = () => {
    document.cookie = `${APPBALK_COOKIE}=1; Max-Age=${60 * 60 * 24 * APPBALK_DAGEN}; Path=/; SameSite=Lax`;
    setDicht(true);
  };
  return (
    // alleen op de telefoon en de tablet (29 dec 2026, eigenaar): op een groot scherm staan de app-knoppen al in de voettekst,
    // en met deze balk erbij stonden er drie balken boven de pagina
    <div role="region" aria-label={teksten.regio} className="border-b border-black/10 bg-white text-ink lg:hidden">
      <div className="shell-4k flex min-h-[52px] items-center gap-2.5 py-2 sm:min-h-[56px] sm:gap-3">
        <Image src="/icons/icon-192.png" alt="" width={36} height={36} className="h-8 w-8 flex-shrink-0 rounded-[8px] shadow-sm sm:h-9 sm:w-9 sm:rounded-[9px]" />
        <p className="min-w-0 flex-1 text-[13px] leading-tight sm:text-sm">
          <span className="block font-semibold">{zonderAfbreken(teksten.titel)}</span>
          <span className={`block text-ink-soft ${apparaat === "computer" ? "max-md:hidden" : "max-[374px]:hidden"}`}>{teksten.uitleg}</span>
        </p>
        {apparaat === "computer" ? (
          // Op een smal scherm dat zich als computer meldt (iPad, "desktopsite" op een telefoon) passen twee winkelknoppen
          // niet naast de titel (28 dec gemeten op 390 px: de titel liep in drie regels achter de knoppen door). Dan één
          // knop naar /app, waar beide winkels staan.
          <Naar
            href="/app"
            className="inline-flex h-8 flex-shrink-0 items-center rounded-full bg-brand-600 px-3 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700 sm:hidden"
          >
            {teksten.knop}
          </Naar>
        ) : null}
        {apparaat === "computer" ? (
          <span className="flex flex-shrink-0 items-center gap-2 max-sm:hidden">
            <Naar href={iphoneHref} className={WINKEL}>
              <svg width="16" height="19" viewBox="0 0 24 24" aria-hidden fill="currentColor">
                <path d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.8ZM14.2 5.9c.6-.8 1.1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.3Z" />
              </svg>
              <span className="text-left">
                <span className="block text-[9px] leading-none max-sm:hidden">{teksten.downloadIn}</span>
                <span className="block text-sm font-semibold leading-tight">App Store</span>
              </span>
            </Naar>
            <Naar href="/app" className={WINKEL}>
              <svg width="16" height="17" viewBox="0 0 24 24" aria-hidden>
                <path d="M3.6 2.2c-.3.2-.5.6-.5 1.1v17.4c0 .5.2.9.5 1.1l9.5-9.8-9.5-9.8Z" fill="#4285F4" />
                <path d="m16.8 8.6-3.2-1.9-2.8 2.9 2.8 2.9 3.3-1.9c.9-.6.9-1.5-.1-2Z" fill="#FBBC04" />
                <path d="M13.1 6.7 4.2 1.6c-.3-.2-.6-.2-.9-.1l9.1 9.4 2.7-2.9-2-1.3Z" fill="#34A853" />
                <path d="m4.2 22.4 8.9-5.1 2-1.3-2.7-2.9-9.1 9.4c.3.1.6.1.9-.1Z" fill="#EA4335" />
              </svg>
              <span className="text-left">
                <span className="block text-[9px] uppercase leading-none max-sm:hidden">{teksten.metUitnodiging}</span>
                <span className="block text-sm font-semibold leading-tight">Google Play</span>
              </span>
            </Naar>
          </span>
        ) : (
          <Naar
            href={apparaat === "iphone" ? iphoneHref : "/app"}
            className="inline-flex h-8 flex-shrink-0 items-center rounded-full bg-brand-600 px-3 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700 sm:h-9 sm:px-4 sm:text-sm"
          >
            {teksten.knop}
          </Naar>
        )}
        <button
          type="button"
          onClick={sluit}
          aria-label={teksten.sluiten}
          className="-mr-1.5 grid h-7 w-7 flex-shrink-0 place-items-center rounded-full text-lg leading-none text-ink-soft hover:bg-black/5 hover:text-ink sm:-mr-2 sm:h-8 sm:w-8"
        >
          ×
        </button>
      </div>
    </div>
  );
}
