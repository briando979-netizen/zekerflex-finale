"use client";

import { copyText } from "@/lib/clipboard";
import { useFT } from "@/components/i18n/useFT";

import { useEffect, useState, type ReactNode } from "react";
import { walletWeg, type WalletWeg } from "@/lib/wallet/toestel";

export function PassportShare({
  initialEnabled,
  url,
  token,
  qr,
  wallet,
}: {
  initialEnabled: boolean;
  url: string;
  token: string;
  qr: ReactNode;
  /** Apple Wallet is ingesteld en de vlag staat aan (server) */
  wallet: boolean;
}) {
  const t = useFT().paspoort;
  const [enabled, setEnabled] = useState(initialEnabled);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // het toestel pas na het laden bepalen, anders verschilt de server van de browser (hydratiefout)
  const [weg, setWeg] = useState<WalletWeg>(null);
  useEffect(() => {
    if (wallet) setWeg(walletWeg(navigator.userAgent, document.cookie));
  }, [wallet]);

  // een gewone <a>: Safari toont bij het downloaden zelf het scherm om de pas toe te voegen
  const walletBlok =
    weg === "knop" ? (
      <div>
        {/* geen <Link>: dit is een download, geen pagina */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/api/me/paspoort/wallet" className="inline-block rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white">
          {t.wallet}
        </a>
        {enabled ? null : <p className="mt-1 text-xs text-neutralx-500">{t.walletZonderQr}</p>}
      </div>
    ) : weg === "safari" ? (
      <p className="max-w-xs text-xs text-neutralx-500">{t.walletSafari}</p>
    ) : null;

  const toggle = async () => {
    setBusy(true);
    try {
      const r = await fetch("/api/me/paspoort", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled }),
      });
      if (r.ok) setEnabled(!enabled);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await copyText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="rounded-2xl border border-hair bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold">{t.deelTitel}</h2>
          <p className="mt-1 text-sm text-neutralx-600">
            {t.deelTekst}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={enabled}
          aria-label={t.deelTitel}
          className={`relative h-7 w-12 flex-shrink-0 rounded-full transition disabled:opacity-50 ${enabled ? "bg-brand-500" : "bg-neutralx-300"}`}
        >
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${enabled ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>

      {enabled ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              readOnly
              value={url}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-lg border border-hair bg-neutralx-50 px-3 py-2 text-sm text-neutralx-700"
            />
            <button type="button" onClick={copy} className="btn-primary text-sm">
              {copied ? t.gekopieerd : t.kopieer}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <span className="rounded-xl border border-hair bg-white p-2">{qr}</span>
            <div className="flex flex-col gap-2 text-sm">
              <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
                {t.bekijk}
              </a>
              <a href={`/paspoort/${token}/pdf`} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-600 hover:underline">
                {t.pdf}
              </a>
              {walletBlok}
            </div>
          </div>
        </div>
      ) : (
        <>
          <p className="mt-4 rounded-lg bg-neutralx-50 p-3 text-sm text-neutralx-500">
            {t.prive}
          </p>
          {walletBlok ? <div className="mt-4">{walletBlok}</div> : null}
        </>
      )}
    </div>
  );
}
