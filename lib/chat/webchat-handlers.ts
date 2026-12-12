import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAudit } from "@/lib/audit";
import type { Principal } from "@/lib/auth";
import { appendMessage, getConversation, listConversations, markRead, setStatus } from "@/lib/chat/webchat";

// De websitechat (ChatWidget) voor wie hem beantwoordt, als handlers zonder toegangscontrole. Twee deuren:
// app/api/admin/webchat (het beheer) en app/api/klantenservice/webchat (de klantenservice). De deur bepaalt wie binnen mag;
// de audit noemt de deur.

/** GET …/webchat[?id=…][&status=open|human|closed] — alle gesprekken, of één gesprek (dat dan op gelezen gaat). */
export async function webchatLijst(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (id) {
    const conv = await getConversation(id);
    if (conv) await markRead(id);
    return NextResponse.json({ conversation: conv });
  }
  const status = url.searchParams.get("status");
  const filter = status === "open" || status === "human" || status === "closed" ? status : "all";
  const list = await listConversations(filter, 200);
  return NextResponse.json({
    conversations: list.map((c) => ({
      id: c.id,
      status: c.status,
      startedAt: c.startedAt,
      lastAt: c.lastAt,
      page: c.page ?? null,
      unread: c.unread,
      count: c.messages.length,
      preview: [...c.messages].reverse().find((m) => m.role === "user")?.content.slice(0, 120) ?? "",
    })),
  });
}

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reply"), id: z.string().min(12).max(48), text: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal("takeover"), id: z.string().min(12).max(48) }),
  z.object({ action: z.literal("release"), id: z.string().min(12).max(48) }),
  z.object({ action: z.literal("close"), id: z.string().min(12).max(48) }),
]);

/** POST …/webchat — antwoorden als medewerker (neemt het gesprek over), teruggeven aan de assistent, of sluiten. */
export async function webchatActie(request: Request, principal: Principal, deur: { naam: string }): Promise<Response> {
  const input = schema.parse(await request.json().catch(() => ({})));
  if (input.action === "reply") {
    const first = principal.fullName.split(" ")[0] ?? "ZekerFlex";
    await appendMessage(input.id, { role: "agent", content: input.text, by: `${first} (ZekerFlex)` });
    await setStatus(input.id, "human");
  } else {
    await setStatus(input.id, input.action === "takeover" ? "human" : input.action === "release" ? "open" : "closed");
  }
  await recordAudit({
    category: "ADMIN",
    action: `webchat.${input.action}`,
    actorUserId: principal.userId,
    summary: `Website-chat ${input.id}: ${input.action} (${deur.naam})`,
    targetType: "webchat",
    targetId: input.id,
  });
  return NextResponse.json({ conversation: await getConversation(input.id) });
}
