"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DONKER_SYSTEEM,
  FEESTTHEMA_COOKIE,
  FEESTTHEMA_MAX_AGE,
  FEESTTHEMA_UIT,
  TEKST_COOKIE,
  TEKST_GROOTTES,
  TEKST_MAX_AGE,
  THEME_COOKIE,
  THEME_MAX_AGE,
  type TekstGrootte,
  type Theme,
  type ThemaKeuze,
} from "@/lib/theme/config";
import { TEKSTGROOTTE_NL, THEMA_NL, type TekstGrootteTeksten, type ThemaTeksten } from "@/lib/account/teksten";
import type { FeestThemaTeksten } from "@/lib/i18n/account-extra";

/**
 * Bewaart een voorkeur van het scherm in een cookie (thema, feestdagenthema en tekstgrootte). De enige plek in dit bestand die een cookie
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
function useSetTheme(): (keuze: ThemaKeuze) => void {
  const router = useRouter();
  return (keuze: ThemaKeuze) => {
    bewaarVoorkeur(THEME_COOKIE, keuze, THEME_MAX_AGE);
    zetOpSchil(keuze === "auto" ? systeemThema() : keuze);
    router.refresh();
  };
}

/** Het thema van het systeem (telefoon of computer); in een browser die het niet kent: licht. */
function systeemThema(): Theme {
  try {
    return window.matchMedia(DONKER_SYSTEEM).matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Seintje binnen de pagina dat het thema op de schil veranderde (de knop in de kopbalk past zijn icoon aan). */
const THEMA_EVENT = "zf-thema";

/** Zet het thema meteen op elke schil met data-theme, zonder de pagina te herladen. */
function zetOpSchil(theme: Theme): void {
  document.querySelectorAll("[data-theme]").forEach((el) => el.setAttribute("data-theme", theme));
  window.dispatchEvent(new Event(THEMA_EVENT));
}

/**
 * Het thema dat nu echt op de schil staat. Bij "automatisch" rendert de server de standaard en zet de pagina het
 * systeemthema; dan kan dat afwijken van de prop.
 */
function useSchilThema(theme: Theme): Theme {
  const [eff, setEff] = useState<Theme>(theme);
  useEffect(() => {
    const lees = () => {
      const v = (document.querySelector(".app-scope[data-theme]") ?? document.querySelector("[data-theme]"))?.getAttribute("data-theme");
      setEff(v === "dark" || v === "light" ? v : theme);
    };
    lees();
    window.addEventListener(THEMA_EVENT, lees);
    return () => window.removeEventListener(THEMA_EVENT, lees);
  }, [theme]);
  return eff;
}

/**
 * Bij de keuze "automatisch" (de layout zet dit alleen dan neer): het systeemthema op de schil zetten en volgen als het
 * tijdens het gebruik wisselt (bijvoorbeeld 's avonds naar donker).
 */
export function AutoThema() {
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia(DONKER_SYSTEEM);
    } catch {
      return;
    }
    const zet = () => zetOpSchil(mq.matches ? "dark" : "light");
    zet();
    mq.addEventListener("change", zet);
    return () => mq.removeEventListener("change", zet);
  }, []);
  return null;
}

/** Sun/moon icon toggle — mirrors the one already proven in components/admin/AdminShell.tsx. */
export function ThemeToggle({ theme: serverThema, className = "", texts = THEMA_NL }: { theme: Theme; className?: string; texts?: ThemaTeksten }) {
  const setTheme = useSetTheme();
  // wat er echt op het scherm staat (bij "automatisch" kan dat iets anders zijn dan de server dacht)
  const theme = useSchilThema(serverThema);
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

/**
 * Row-style variant for a settings list (label + current value + click to toggle). Met `autoTexts` (de werker-app, 9 dec
 * 2026) drie keuzes naast elkaar: licht, donker of automatisch (volgt het systeem); zonder blijft het de oude wisselrij.
 */
export function ThemeToggleRow({
  theme: serverThema,
  keuze,
  texts = THEMA_NL,
  autoTexts,
}: {
  theme: Theme;
  /** wat de werker koos (cookie zf_theme): licht, donker of automatisch */
  keuze?: ThemaKeuze;
  texts?: ThemaTeksten;
  autoTexts?: { automatisch: string; uitleg: string };
}) {
  const setTheme = useSetTheme();
  const theme = useSchilThema(serverThema);
  const [gekozen, setGekozen] = useState<ThemaKeuze>(keuze ?? serverThema);
  // na router.refresh (bijv. de knop in de kopbalk) de nieuwe keuze van de server overnemen
  useEffect(() => {
    if (keuze) setGekozen(keuze);
  }, [keuze]);
  const kopId = useId();
  if (autoTexts) {
    const opties: [ThemaKeuze, string][] = [
      ["light", texts.licht],
      ["dark", texts.donker],
      ["auto", autoTexts.automatisch],
    ];
    return (
      <div className="px-4 py-3.5">
        <p id={kopId} className="text-sm font-medium text-ink">
          {texts.weergave}
        </p>
        <p className="mt-0.5 text-xs text-neutralx-500">{autoTexts.uitleg}</p>
        <div role="radiogroup" aria-labelledby={kopId} className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-paper-soft p-1">
          {opties.map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={gekozen === k}
              onClick={() => {
                setGekozen(k);
                setTheme(k);
              }}
              className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold ${gekozen === k ? "bg-white text-ink shadow-card" : "text-neutralx-600"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    );
  }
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

/**
 * Keuze "Tekstgrootte" (24 dec 2026): normaal, groot of extra groot, voor de hele app op dit toestel. Het cookie wordt bewaard, de
 * grootte staat meteen op de schil (data-tekst, zie app/globals.css) en de server neemt hem bij de volgende render over
 * (router.refresh, het scherm blijft staan). Werker en werkgever delen dit onderdeel: de teksten komen als prop, met NL als standaard.
 */
export function TekstGrootteRij({ grootte: begin, texts = TEKSTGROOTTE_NL, compact = false }: { grootte: TekstGrootte; texts?: TekstGrootteTeksten; compact?: boolean }) {
  const router = useRouter();
  const [grootte, setGrootte] = useState<TekstGrootte>(begin);
  const kopId = useId();
  const kies = (k: TekstGrootte) => {
    setGrootte(k);
    bewaarVoorkeur(TEKST_COOKIE, k, TEKST_MAX_AGE);
    document.querySelectorAll(".app-scope").forEach((el) => el.setAttribute("data-tekst", k));
    router.refresh();
  };
  return (
    <div className={compact ? "px-3 py-2.5" : "px-5 py-4"}>
      <p id={kopId} className={compact ? "text-sm font-medium text-ink" : "text-base font-medium text-ink"}>
        {texts.titel}
      </p>
      <p className="mt-0.5 text-xs text-neutralx-500">{texts.uitleg}</p>
      <div role="radiogroup" aria-labelledby={kopId} className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-paper-soft p-1">
        {TEKST_GROOTTES.map((k) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={grootte === k}
            onClick={() => kies(k)}
            className={`min-h-[44px] rounded-lg px-2 text-xs font-semibold ${grootte === k ? "bg-white text-ink shadow-card" : "text-neutralx-600"}`}
          >
            {texts[k]}
          </button>
        ))}
      </div>
    </div>
  );
}
