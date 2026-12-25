import Link from "next/link";
import { getSiteT } from "@/lib/i18n/server";
import { APPSTORE_URL } from "@/lib/marketing/app-links";

// De twee app-knoppen onderaan de voettekst (25 dec 2026, eigenaar: "precies zo als Temper ... en die apps"): zwart, met een
// grijze rand, zoals de officiële knoppen van Apple en Google.
// - iPhone: de app staat in de App Store (NL en de EU sinds 7 dec 2026).
// - Android: de app staat nog NIET openbaar in Google Play (de Play-pagina geeft 404; alleen een besloten groep met een
//   uitnodiging). De knop zegt dat dus eerlijk ("Installeren met uitnodiging") en gaat naar /app, waar je die uitnodiging
//   aanvraagt. Zet hem pas op de gewone Play-pagina als de app daar voor iedereen te vinden is.

const KNOP =
  "inline-flex h-12 items-center gap-2.5 rounded-lg border border-[#a6a6a6] bg-black px-3.5 text-white transition-colors hover:border-white";

export async function AppStoreKnop() {
  const tx = await getSiteT();
  return (
    <a href={APPSTORE_URL} target="_blank" rel="noopener noreferrer" className={KNOP}>
      <svg width="22" height="26" viewBox="0 0 24 24" aria-hidden fill="currentColor">
        <path d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.8ZM14.2 5.9c.6-.8 1.1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.3Z" />
      </svg>
      <span className="text-left">
        <span className="block text-[10px] leading-none">{tx("Download in de")}</span>
        <span className="block text-[19px] font-semibold leading-tight tracking-tight">App Store</span>
      </span>
    </a>
  );
}

export async function GooglePlayKnop() {
  const tx = await getSiteT();
  return (
    <Link href="/app" className={KNOP}>
      <svg width="22" height="24" viewBox="0 0 24 24" aria-hidden>
        <path d="M3.6 2.2c-.3.2-.5.6-.5 1.1v17.4c0 .5.2.9.5 1.1l9.5-9.8-9.5-9.8Z" fill="#4285F4" />
        <path d="m16.8 8.6-3.2-1.9-2.8 2.9 2.8 2.9 3.3-1.9c.9-.6.9-1.5-.1-2Z" fill="#FBBC04" />
        <path d="M13.1 6.7 4.2 1.6c-.3-.2-.6-.2-.9-.1l9.1 9.4 2.7-2.9-2-1.3Z" fill="#34A853" />
        <path d="m4.2 22.4 8.9-5.1 2-1.3-2.7-2.9-9.1 9.4c.3.1.6.1.9-.1Z" fill="#EA4335" />
      </svg>
      <span className="text-left">
        <span className="block text-[10px] uppercase leading-none">{tx("Installeren met uitnodiging")}</span>
        <span className="block text-[19px] font-semibold leading-tight tracking-tight">Google Play</span>
      </span>
    </Link>
  );
}
