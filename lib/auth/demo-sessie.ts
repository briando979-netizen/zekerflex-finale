import { cookies } from "next/headers";
import { decodeSession, SESSION_COOKIE } from "@/lib/auth/session";
import { VIEW_AS_COOKIE } from "@/lib/auth/inspect";

/**
 * Het adres van de "Verlaat voorbeeld"-knop. Bewust een GET, zodat het nooit op de
 * alleen-lezen 423 van een demo vastloopt zoals uitloggen (een POST) wel deed; de route
 * wist de demo-sessie (app/voorbeeld/sluiten/route.ts).
 */
export const VOORBEELD_UITGANG = "/voorbeeld/sluiten";

/** Korte uitleg onder de chat in een demo: typen/versturen/reageren slaat niets op. */
export const DEMO_CHAT_NOTITIE = "Dit is een voorbeeld, berichten worden hier niet verstuurd.";

/**
 * True wanneer de huidige bezoeker in een ZekerFlex-voorbeeld (read-only demo via
 * lib/auth/inspect.ts) het echte dashboard bekijkt — en niet de admin-"Bekijk als"
 * (die heeft zijn eigen balk, ViewAsBanner). Server-only: leest de sessiecookie.
 */
export async function inDemoSessie(): Promise<boolean> {
  const cs = await cookies();
  if (cs.get(VIEW_AS_COOKIE)?.value) return false;
  const raw = cs.get(SESSION_COOKIE)?.value;
  if (!raw) return false;
  const claims = await decodeSession(raw);
  return claims?.inspect === true;
}

/**
 * Kijkt iemand alleen mee: een voorbeeld (inspect) of de admin-"Bekijk als"? Dan telt een bezoek niet als echt bezoek
 * (bijv. "N werkers bekeken", lib/shifts/bekeken.ts). Server-only.
 */
export async function inKijkSessie(): Promise<boolean> {
  const cs = await cookies();
  if (cs.get(VIEW_AS_COOKIE)?.value) return true;
  const raw = cs.get(SESSION_COOKIE)?.value;
  if (!raw) return false;
  const claims = await decodeSession(raw);
  return claims?.inspect === true;
}
