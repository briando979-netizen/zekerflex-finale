import { getSiteT } from "@/lib/i18n/server";
import { APPSTORE_URL } from "@/lib/marketing/app-links";

/**
 * De App Store-knop in de voettekst (25 dec 2026, eigenaar: "zelfde als Temper", daar staan de app-knoppen onderaan elke pagina).
 * Alleen de iPhone: de Android-app staat nog niet openbaar in Google Play (alleen een besloten groep, zie AppDownload.tsx).
 * Zelfde uiterlijk als de knop op /app en de voorpagina.
 */
export async function AppStoreKnop({ className = "" }: { className?: string }) {
  const tx = await getSiteT();
  return (
    <a
      href={APPSTORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-3 rounded-xl border border-white/20 bg-white/[0.06] px-4 py-2.5 text-white transition hover:bg-white/[0.12] ${className}`}
    >
      <svg width="20" height="22" viewBox="0 0 24 24" aria-hidden fill="currentColor">
        <path d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.8ZM14.2 5.9c.6-.8 1.1-1.8.9-2.9-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.8 1 .1 2.1-.5 2.8-1.3Z" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[10px] uppercase tracking-wide text-brand-mint">{tx("Download in de")}</span>
        <span className="block text-sm font-bold">App Store</span>
      </span>
    </a>
  );
}
