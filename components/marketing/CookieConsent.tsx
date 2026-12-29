"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cookieStringIsApp } from "@/lib/app-mode";
import { LOCALES, type Locale } from "@/lib/i18n/config";
import { COOKIE } from "@/lib/i18n/cookie";
import { useDomein } from "@/components/i18n/useDomein";

const COOKIE_NAME = "zf_cookie_consent";

function readLocale(): Locale {
  if (typeof document === "undefined") return "nl";
  const v = document.cookie.split("; ").find((c) => c.startsWith("zf_locale="))?.split("=")[1];
  if (!v) return "nl";
  // elke taal van de app (29 nov 2026): een machinetaal laadt zijn eigen teksten (lib/i18n/cookie.ts), tot dan Engels
  return (LOCALES as readonly string[]).includes(v) ? (v as Locale) : "nl";
}
const REOPEN_EVENT = "zf:open-cookie-settings";

function readConsentCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((c) => c.startsWith(`${COOKIE_NAME}=`));
}

function writeConsentCookie() {
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${COOKIE_NAME}=1; path=/; max-age=${oneYear}; samesite=lax`;
}

/**
 * The banner the cookiebeleid page already describes ("bij je eerste bezoek
 * tonen we een korte melding... onthoudt... welke keuze je hebt gemaakt") but
 * that never actually existed in the code. Since the platform only ever sets
 * strictly necessary functional cookies (no tracking/marketing — see
 * /cookiebeleid §5.3), "instellingen" has nothing to toggle; it honestly
 * explains that instead of faking a preference matrix for cookies that don't
 * exist. Reopenable from anywhere via the "zf:open-cookie-settings" event
 * (see CookieSettingsButton) — e.g. the shop and main footers.
 */
export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [locale, setLocale] = useState<Locale>("nl");
  const c = useDomein(COOKIE, locale);
  const pad = usePathname();

  useEffect(() => {
    setLocale(readLocale());
    // Niet vanzelf op de welkomstpagina van de app en niet in de app zelf: daar bedekt hij de knoppen
    // "Account aanmaken" en "Inloggen". We plaatsen alleen functionele cookies (zie hieronder), dus er
    // valt niets te kiezen; het cookiebeleid blijft bereikbaar en "instellingen" opent hem nog steeds.
    const inApp = cookieStringIsApp(document.cookie);
    const opWelkom = pad === "/welkom" || (pad ?? "").startsWith("/welkom/");
    // Ook niet op het vaste scherm: de incheckterminal (/terminal). Die tablet staat de hele dag aan; de melding lag over
    // de knoppen (15 nov, toen nog op de horecazuil) en niemand kiest er iets.
    const opScherm = pad === "/terminal" || (pad ?? "").startsWith("/terminal/");
    setVisible(!readConsentCookie() && !inApp && !opWelkom && !opScherm);
  }, [pad]);

  useEffect(() => {
    const reopen = () => {
      setShowDetails(true);
      setVisible(true);
    };
    window.addEventListener(REOPEN_EVENT, reopen);
    return () => window.removeEventListener(REOPEN_EVENT, reopen);
  }, []);

  // Ruimte onderaan zolang de melding open staat, even hoog als de melding: anders ligt de laatste knop van een
  // pagina eronder, ook helemaal naar beneden gescrold (12 nov: "Organisatie aanmelden" op /register op een
  // telefoon van 390×844 was niet aan te tikken zonder eerst de melding weg te klikken).
  // Niet op ZekerFlex OS (/os): dat bureaublad vult het scherm, ruimte eronder gaf daar alleen een schuifbalk.
  const opOs = pad === "/os" || (pad ?? "").startsWith("/os/");
  const laag = useRef<HTMLDivElement>(null);
  const [ruimte, setRuimte] = useState(0);
  useEffect(() => {
    const el = laag.current;
    if (!visible || !el) return;
    const meet = () => setRuimte(Math.ceil(el.getBoundingClientRect().height));
    meet();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(meet);
    ro.observe(el);
    return () => ro.disconnect();
  }, [visible]);

  function dismiss() {
    writeConsentCookie();
    setVisible(false);
    setShowDetails(false);
  }

  if (!visible) return null;

  return (
    <>
    {/* de ruimte onderaan (zie hierboven); verdwijnt met de melding */}
    {!opOs && <div aria-hidden data-cookie-ruimte style={{ height: ruimte }} />}
    {/* De laag is schermbreed, de kaart niet: klikken naast de kaart gaan door naar wat eronder ligt
        (zoals de chatknop rechtsonder); alleen de kaart zelf vangt ze op. */}
    {/* Een smalle balk onderaan met één regel en Accepteren (22 nov 2026 op de telefoon, gebruikersonderzoek punt 13: de
        kaart bedekte een derde van het eerste scherm). Sinds 29 dec 2026 ook op de computer (eigenaar: de grote kaart lag
        midden over de pagina); daar staat Instellingen ernaast. Zodra iemand de instellingen opent, de volledige kaart. */}
    <div ref={laag} data-cookie-laag className={`pointer-events-none fixed inset-x-0 bottom-0 z-[90] ${showDetails ? "px-4 pb-4" : "px-0 pb-0 sm:pb-4"} sm:px-6`}>
      <div role="region" aria-label={c.label}
        className={`pointer-events-auto mx-auto max-w-2xl bg-white shadow-lift ${
          showDetails ? "rounded-2xl border border-hair p-5" : "border-t border-hair px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 sm:rounded-2xl sm:border sm:py-2.5 sm:pl-5 sm:pr-3"
        }`}
      >
        {!showDetails && (
          <div data-cookie-balk className="flex items-center gap-3">
            <p className="min-w-0 flex-1 text-xs leading-snug text-ink sm:text-sm">
              {c.kort}{" "}
              <Link href="/cookiebeleid" className="font-semibold underline">
                {c.beleidKort}
              </Link>
            </p>
            <button type="button" onClick={() => setShowDetails(true)} className="btn-ghost hidden flex-none px-4 py-2 text-xs sm:inline-flex">
              {c.settings}
            </button>
            <button type="button" onClick={dismiss} className="btn-primary flex-none px-4 py-2 text-xs">
              {c.accept}
            </button>
          </div>
        )}
        <div className={showDetails ? "" : "hidden"}>
        <p className="text-sm leading-relaxed text-ink">
          {c.body}{" "}
          <Link href="/cookiebeleid" className="font-semibold underline">
            {c.policy}
          </Link>
          .
        </p>

        {showDetails && (
          <div className="mt-3 rounded-xl bg-paper-soft p-3 text-xs leading-relaxed text-neutralx-600">
            <p>{c.details}</p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={dismiss} className="btn-primary text-sm">
            {c.accept}
          </button>
          {!showDetails ? (
            <button type="button" onClick={() => setShowDetails(true)} className="btn-ghost text-sm">
              {c.settings}
            </button>
          ) : null}
          <button
            type="button"
            onClick={dismiss}
            aria-label={c.close}
            className="ml-auto text-sm text-neutralx-500 hover:text-ink"
          >
            {c.close} ✕
          </button>
        </div>
        </div>
      </div>
    </div>
    </>
  );
}
