"use client";

import { useEffect, useState } from "react";
import { useFT } from "@/components/i18n/useFT";
import { QrCode } from "@/components/billing/QrCode";
import { APP_PAGINA_URL, PLAY_TEST_URL, TESTGROEP_URL, toestelVan, type Toestel } from "@/lib/app-vereist";
import { APPSTORE_URL } from "@/lib/marketing/app-links";

const KNOP_OMLIJND = "flex min-h-[52px] w-full items-center justify-between rounded-xl border-2 border-white/70 px-5 text-sm font-bold text-white";

/**
 * De weg naar de app, per toestel één (22 nov 2026, gebruikersonderzoek: een iPhone zag ook de Android-stappen, en op de
 * computer stond alleen "open dit op je telefoon"). iPhone: uit de App Store (sinds 26 dec 2026; daarvoor een uitnodiging via
 * TestFlight). Android: de Google-groep en Google Play. Computer: een QR-code naar zekerflex.com/app. Geen webapp op het
 * beginscherm meer (27 dec 2026, eigenaar: werkers installeren de echte apps).
 * Geen woord "test" in kopjes en knoppen (23 nov 2026); de productnamen staan in de uitleg eronder. Het toestel bepalen we
 * pas in de browser (useEffect), zodat de server en de browser hetzelfde tekenen. Vaste donkere kleuren: het scherm
 * "Installeer de app" (AppVereist) en de kaart op Ontdekken (AppVoorstelKaart) zijn in elk thema donker.
 */
export function AppInstallatie() {
  const t = useFT().appVereist;
  const [toestel, setToestel] = useState<Toestel | null>(null);

  useEffect(() => {
    setToestel(toestelVan(navigator));
  }, []);

  if (toestel === null) return null;

  if (toestel === "computer") {
    return (
      <section className="rounded-2xl border border-[#14D9C9]/40 bg-[#14D9C9]/10 p-5">
        <h2 className="font-display text-lg font-extrabold uppercase text-[#14D9C9]">{t.qrKop}</h2>
        <p className="mt-1 text-sm text-white/75">{t.qrTekst}</p>
        <div className="mt-4 inline-block rounded-xl bg-[#ffffff] p-2">
          <QrCode value={APP_PAGINA_URL} size={168} label={t.qrLabel} />
        </div>
        <p className="mt-2 text-sm font-semibold text-white">zekerflex.com/app</p>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      <section>
        <h2 className="font-display text-base font-extrabold uppercase text-white">{toestel === "iphone" ? t.winkelKopIphone : t.winkelKop}</h2>
        {toestel === "iphone" ? (
          <div className="mt-3 space-y-3">
            <a href={APPSTORE_URL} target="_blank" rel="noopener noreferrer" className={KNOP_OMLIJND}>
              <span>{t.iphoneWinkel}</span>
              <span aria-hidden>›</span>
            </a>
            <p className="text-xs leading-snug text-white/60">{t.iphoneWinkelUitleg}</p>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <a href={TESTGROEP_URL} target="_blank" rel="noopener noreferrer" className={KNOP_OMLIJND}>
              <span>{t.groepStap}</span>
              <span aria-hidden>›</span>
            </a>
            <a href={PLAY_TEST_URL} target="_blank" rel="noopener noreferrer" className={KNOP_OMLIJND}>
              <span>{t.android}</span>
              <span aria-hidden>›</span>
            </a>
            <p className="text-xs leading-snug text-white/60">{t.androidUitleg}</p>
          </div>
        )}
      </section>
    </div>
  );
}
