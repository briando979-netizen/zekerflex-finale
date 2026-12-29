import { logger } from "@/lib/logger";
import { kvDelete, kvFindDue, kvListKeys, kvSet } from "@/lib/storage/kv";
import { canAccess, getMessageById, getThread, previewText } from "@/lib/messaging/store";
import { isPlatformAdmin, userDirectory } from "@/lib/messaging/contacts";
import { chatPrivacy } from "@/lib/messaging/settings";
import { chatUrl } from "@/lib/messaging/notify";
import { sendMixedPush } from "@/lib/notifications/localized-push";
import { HERINNER_MAX, herinnerOp, type HerinnerKeuze } from "@/lib/chat/herinner-tijd";

// ---------------------------------------------------------------------------
// "Herinner me hieraan" op een chatbericht, zoals bij WhatsApp (29 dec 2026). Per persoon en bericht één sleutel
// chat-herinnering:<userId>:<berichtId> (wissen bij AVG: lib/privacy/user-kv.ts). De cron van "later versturen" (elke minuut,
// app/api/internal/chat/gepland) stuurt wat aan de beurt is als push, in de taal van de ontvanger. Wie het gesprek niet meer
// mag zien of een verwijderd bericht krijgt niets.
// ---------------------------------------------------------------------------

export const HERINNER_VOORVOEGSEL = "chat-herinnering:";

export interface ChatHerinnering {
  userId: string;
  threadId: string;
  messageId: string;
  /** wanneer (ISO, UTC) */
  op: string;
  gemaakt: string;
}

const sleutel = (userId: string, messageId: string) => `${HERINNER_VOORVOEGSEL}${userId}:${messageId}`;

/** Zet (of verzet) de herinnering voor dit bericht; "te-veel" bij meer dan HERINNER_MAX tegelijk. */
export async function zetHerinnering(
  userId: string,
  threadId: string,
  messageId: string,
  keuze: HerinnerKeuze,
  nu = new Date(),
): Promise<ChatHerinnering | "te-veel"> {
  const k = sleutel(userId, messageId);
  const bestaand = await kvListKeys(`${HERINNER_VOORVOEGSEL}${userId}:`, HERINNER_MAX + 1);
  if (!bestaand.includes(k) && bestaand.length >= HERINNER_MAX) return "te-veel";
  const h: ChatHerinnering = { userId, threadId, messageId, op: herinnerOp(keuze, nu).toISOString(), gemaakt: nu.toISOString() };
  await kvSet(k, h);
  return h;
}

/** Elke minuut: de herinneringen die aan de beurt zijn als push versturen. Eerst weg uit de opslag, dus nooit twee keer. */
export async function verstuurHerinneringen(nu = new Date()): Promise<{ verstuurd: number; vervallen: number }> {
  const rijen = await kvFindDue<ChatHerinnering>(HERINNER_VOORVOEGSEL, "op", nu.toISOString(), "", 200);
  let verstuurd = 0;
  let vervallen = 0;
  for (const { key, value: h } of rijen) {
    await kvDelete(key);
    try {
      const thread = await getThread(h.threadId);
      if (!thread || !canAccess(thread, h.userId, await isPlatformAdmin(h.userId))) {
        vervallen++;
        continue;
      }
      const msg = await getMessageById(h.threadId, h.messageId);
      if (!msg || msg.deleted) {
        vervallen++;
        continue;
      }
      const { noPreview } = await chatPrivacy([h.userId]);
      const naam = msg.from === h.userId ? null : ((await userDirectory([msg.from])).get(msg.from)?.name ?? null);
      const tekst = noPreview.has(h.userId) ? "" : previewText(msg).slice(0, 140);
      await sendMixedPush([h.userId], (t) => ({
        title: naam ? t.herinneringVan(naam) : t.herinneringTitel,
        body: tekst || t.herinneringBody,
        data: {
          type: "CHAT",
          url: chatUrl(h.threadId),
          tag: `herinnering-${h.messageId}`,
          threadId: h.threadId,
          actieAntwoord: t.actieBeantwoorden,
          actieGelezen: t.actieGelezen,
        },
        ttlSeconds: 24 * 60 * 60,
      }));
      verstuurd++;
    } catch (err) {
      logger.warn("chat-herinnering mislukt", { error: (err as Error).message });
    }
  }
  return { verstuurd, vervallen };
}
