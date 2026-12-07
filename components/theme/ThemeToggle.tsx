"use client";

import { useRouter } from "next/navigation";
import { THEME_COOKIE, THEME_MAX_AGE, type Theme } from "@/lib/theme/config";
import { THEMA_NL, type ThemaTeksten } from "@/lib/account/teksten";

/**
 * Zet licht of donker zonder de pagina te herladen (7 dec 2026, eigenaar: "het scherm moet gewoon blijven staan"). Eerst
 * herlaadde de knop de hele pagina en sprong het scherm terug naar boven. Nu: het cookie bewaren, het thema meteen op de
 * schil zetten (data-theme) en de server stil laten bijwerken (router.refresh), zodat je blijft waar je was.
 */
function useSetTheme(): (theme: Theme) => void {
  const router = useRouter();
  return (theme: Theme) => {
    try {
      document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${THEME_MAX_AGE}; samesite=lax`;
    } catch {
      /* ignore */
    }
    document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", theme));
    router.refresh();
  };
}

/** Sun/moon icon toggle — mirrors the one already proven in components/admin/AdminShell.tsx. */
export function ThemeToggle({ theme, className = "", texts = THEMA_NL }: { theme: Theme; className?: string; texts?: ThemaTeksten }) {
  const setTheme = useSetTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={theme === "dark" ? texts.zetLichtAan : texts.zetDonkerAan}
      title={theme === "dark" ? texts.licht : texts.donker}
      className={className}
    >
      {theme === "dark" ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
      )}
    </button>
  );
}

/** Row-style variant for a settings list (label + current value + click to toggle). */
export function ThemeToggleRow({ theme, texts = THEMA_NL }: { theme: Theme; texts?: ThemaTeksten }) {
  const setTheme = useSetTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      className="flex w-full items-center justify-between gap-3 border-b border-hair px-4 py-3.5 text-left text-sm font-medium text-ink last:border-b-0 hover:bg-paper-soft"
    >
      <span>{texts.weergave}</span>
      <span className="flex items-center gap-1.5 text-neutralx-400">
        {theme === "dark" ? texts.donker : texts.licht}
        <span aria-hidden>›</span>
      </span>
    </button>
  );
}
