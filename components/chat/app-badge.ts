// Het getal op het app-icoon met het aantal ongelezen berichten, zoals bij WhatsApp (29 dec 2026). Werkt waar de Badging API
// bestaat: een geïnstalleerde app op Windows, macOS en ChromeOS, en op de iPhone vanaf iOS 16.4 (beginscherm). Elders gebeurt er
// niets. Zonder open app zet de service worker het bij een melding (public/sw.js, zetBadge).

type MetBadge = { setAppBadge?: (aantal?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };

export function zetAppBadge(aantal: number): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as unknown as MetBadge;
  try {
    const p = aantal > 0 ? nav.setAppBadge?.(aantal) : nav.clearAppBadge?.();
    void p?.catch(() => undefined);
  } catch {
    /* niet ondersteund */
  }
}
