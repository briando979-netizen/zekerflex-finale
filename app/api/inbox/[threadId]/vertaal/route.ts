import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { toErrorBody } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { isLocale } from "@/lib/i18n/config";
import { canAccess, disappearCutoff, getMessages, getThread } from "@/lib/messaging/store";
import { isPlatformAdmin } from "@/lib/messaging/contacts";
import { checkChatPin, getChatPrefs, hiddenIn, visibleFrom } from "@/lib/messaging/thread-prefs";
import { vertaalVoorLezer } from "@/lib/chat/vertalen";
import { VERTAAL_MAX_PER_KEER } from "@/lib/chat/vertalen-regels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  ids: z.array(z.string().min(1).max(40)).min(1).max(VERTAAL_MAX_PER_KEER),
  taal: z.string().min(2).max(8),
});

// POST /api/inbox/:id/vertaal — berichten van anderen in dit gesprek, vertaald naar de app-taal van de lezer (25 dec 2026,
// lib/chat/vertalen.ts). Alleen wat de lezer in het gesprek ook ziet; een vergrendelde chat vraagt de pincode (423, zoals GET).
export async function POST(req: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    const admin = await isPlatformAdmin(p.userId);
    const thread = await getThread(params.threadId);
    if (!thread || !canAccess(thread, p.userId, admin)) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Gesprek niet gevonden" } }, { status: 404 });
    }
    const prefs = await getChatPrefs(p.userId);
    if (prefs.locked.includes(thread.id) && !(await checkChatPin(p.userId, req.headers.get("x-chat-pin")))) {
      return NextResponse.json({ error: { code: "LOCKED", message: "Deze chat is vergrendeld." } }, { status: 423 });
    }
    const body = schema.safeParse(await req.json().catch(() => ({})));
    if (!body.success || !isLocale(body.data.taal)) {
      return NextResponse.json({ error: { code: "VALIDATION", message: "Ongeldige vraag" } }, { status: 422 });
    }
    // een vertaling vraagt het taalmodel: per gebruiker begrensd (een 429, nooit een 403)
    await enforceRateLimit({ name: "chat-vertalen", identifier: p.userId, limit: 60, windowSeconds: 600, message: "Even geduld: er wordt al veel vertaald." });

    const cut = disappearCutoff(thread);
    const own = visibleFrom(prefs, thread.id);
    const from = own && cut ? (own > cut ? own : cut) : (own ?? cut);
    const hidden = hiddenIn(prefs, thread.id);
    const gevraagd = new Set(body.data.ids);
    const berichten = (await getMessages(thread.id, 400)).filter((m) => gevraagd.has(m.id) && (!from || m.at > from) && !hidden.has(m.id));

    const uitslag = await vertaalVoorLezer({ lezerId: p.userId, taal: body.data.taal, berichten });
    return NextResponse.json(uitslag);
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
