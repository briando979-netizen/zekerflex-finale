import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { toErrorBody } from "@/lib/errors";
import { canAccess, getMessageById, getThread } from "@/lib/messaging/store";
import { isPlatformAdmin } from "@/lib/messaging/contacts";
import { HERINNER_KEUZES } from "@/lib/chat/herinner-tijd";
import { zetHerinnering } from "@/lib/messaging/herinnering";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({ messageId: z.string().min(1).max(40), keuze: z.enum(HERINNER_KEUZES) });

// POST /api/inbox/:id/herinner — "Herinner me hieraan" op een bericht (lib/messaging/herinnering.ts). Geeft de tijd terug.
export async function POST(req: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    const thread = await getThread(params.threadId);
    if (!thread || !canAccess(thread, p.userId, await isPlatformAdmin(p.userId))) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Gesprek niet gevonden" } }, { status: 404 });
    }
    const body = schema.safeParse(await req.json().catch(() => ({})));
    if (!body.success) return NextResponse.json({ error: { code: "VALIDATION", message: "Ongeldig verzoek" } }, { status: 400 });
    const msg = await getMessageById(thread.id, body.data.messageId);
    if (!msg || msg.deleted) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Bericht niet gevonden" } }, { status: 404 });
    const h = await zetHerinnering(p.userId, thread.id, msg.id, body.data.keuze);
    if (h === "te-veel") return NextResponse.json({ error: { code: "TE_VEEL", message: "Te veel herinneringen tegelijk" } }, { status: 429 });
    return NextResponse.json({ ok: true, op: h.op });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
