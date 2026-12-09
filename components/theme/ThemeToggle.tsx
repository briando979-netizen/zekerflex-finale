"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { FEESTTHEMA_COOKIE, FEESTTHEMA_MAX_AGE, FEESTTHEMA_UIT, THEME_COOKIE, THEME_MAX_AGE, type Theme } from "@/lib/theme/config";
import { THEMA_NL, type ThemaTeksten } from "@/lib/account/teksten";
import type { FeestThemaTeksten } from "@/lib/i18n/account-extra";

/**
 * Bewaart een voorkeur van het scherm in een cookie (thema en feestdagenthema). De enige plek in dit bestand die een cookie
 * zet: tests/cookiebeleid-cookies.test.ts telt de plekken, en de lijst in lib/privacy/cookies.ts noemt beide cookies.
 */
function bewaarVoorkeur(naam: string, waarde: string, maxAge: number): void {
  try {
    document.cookie = `${naam}=${waarde}; path=/; max-age=${maxAge}; samesite=lax`;
  } catch {
    /* ignore */
  }
}

/**
 * Zet licht of donker zonder de pagina te herladen (7 dec 2026, eigenaar: "het scherm moet gewoon blijven staan"). Eerst
 * herlaadde de knop de hele pagina en sprong het scherm terug naar boven. Nu: het cookie bewaren, het thema meteen op de
 * schil zetten (data-theme) en de server stil laten bijwerken (router.refresh), zodat je blijft waar je was.
 */
function useSetTheme(): (theme: Theme) => void {
  const router = useRouter();
  return (theme: Theme) => {
    bewaarVoorkeur(THEME_COOKIE, theme, THEME_MAX_AGE);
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

/**
 * Schakelaar "Feestdagenthema" voor de winterperiode (9 dec 2026): de sneeuw in de kopbalk aan of uit, per werker. Het cookie
 * (lib/theme/config.ts) wordt bewaard en de server leest het bij de volgende render (router.refresh, het scherm blijft staan);
 * de dashboard-layout geeft de keuze aan de shell. De pagina toont deze rij alleen zolang de winterperiode loopt.
 */
export function FeestThemaRij({ aan: begin, texts }: { aan: boolean; texts: FeestThemaTeksten }) {
  const router = useRouter();
  const [aan, setAan] = useState(begin);
  const kopId = useId();
  const wissel = () => {
    const nieuw = !aan;
    setAan(nieuw);
    bewaarVoorkeur(FEESTTHEMA_COOKIE, nieuw ? "aan" : FEESTTHEMA_UIT, FEESTTHEMA_MAX_AGE);
    router.refresh();
  };
  return (
    <div className="flex min-h-[56px] items-start justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <p id={kopId} className="text-base font-medium text-ink">
          {texts.feestTitel}
        </p>
        <p className="mt-0.5 text-xs text-neutralx-500">{texts.feestUitleg}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aan}
        aria-labelledby={kopId}
        onClick={wissel}
        className={`min-h-[44px] min-w-[64px] shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${aan ? "bg-ok/10 text-ok" : "bg-paper-soft text-neutralx-600"}`}
      >
        {aan ? texts.feestAan : texts.feestUit}
      </button>
    </div>
  );
}
