import { amsterdamParts, amsterdamToUtc } from "@/lib/time/amsterdam";

// "Herinner me hieraan" op een chatbericht, zoals bij WhatsApp (29 dec 2026). Drie vaste keuzes; puur, zodat de chat en de
// server dezelfde tijd uitrekenen (tests/chat-whatsapp-extra.test.ts). De cron draait elke minuut (lib/messaging/herinnering.ts).

export const HERINNER_KEUZES = ["uur", "drie", "morgen"] as const;
export type HerinnerKeuze = (typeof HERINNER_KEUZES)[number];
/** Hooguit zoveel herinneringen tegelijk per persoon. */
export const HERINNER_MAX = 50;

export function isHerinnerKeuze(v: unknown): v is HerinnerKeuze {
  return typeof v === "string" && (HERINNER_KEUZES as readonly string[]).includes(v);
}

/** Wanneer de herinnering komt: over 1 uur, over 3 uur, of morgen om 09:00 Nederlandse tijd. */
export function herinnerOp(keuze: HerinnerKeuze, nu: Date): Date {
  if (keuze === "uur") return new Date(nu.getTime() + 60 * 60_000);
  if (keuze === "drie") return new Date(nu.getTime() + 3 * 60 * 60_000);
  const p = amsterdamParts(nu);
  const morgen = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  return amsterdamToUtc(morgen.getUTCFullYear(), morgen.getUTCMonth() + 1, morgen.getUTCDate(), 9, 0);
}
