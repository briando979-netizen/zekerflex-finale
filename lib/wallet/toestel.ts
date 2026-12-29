import { cookieStringIsApp, cookieStringIsIos } from "@/lib/app-mode";

// ---------------------------------------------------------------------------
// Wie krijgt de knop "Zet in Apple Wallet" (puur, alleen in de browser na het laden gebruiken)?
// "knop": Safari op iPhone, iPad of Mac. "safari": in de iPhone-app (die kan een .pkpass nog niet toevoegen),
// met de uitleg om zekerflex.com in Safari te openen. null: alle anderen, ook de Android-app.
// ---------------------------------------------------------------------------

export type WalletWeg = "knop" | "safari" | null;

export function walletWeg(userAgent: string, cookie: string): WalletWeg {
  if (/ZekerFlexApp-iOS/.test(userAgent) || (cookieStringIsApp(cookie) && cookieStringIsIos(cookie))) return "safari";
  if (cookieStringIsApp(cookie)) return null;
  // een iPad met iPadOS doet zich voor als Macintosh
  const apple = /iPhone|iPad|iPod|Macintosh/.test(userAgent);
  const safari = /Version\/[\d.]+.*Safari\//.test(userAgent) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|OPiOS|Android/.test(userAgent);
  return apple && safari ? "knop" : null;
}
