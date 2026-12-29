import { withUsage } from "@/lib/ops/usage";
import { NextResponse } from "next/server";
import { requirePrincipal } from "@/lib/auth";
import { toErrorBody } from "@/lib/errors";
import { redis } from "@/lib/redis";
import { listThreadsForUser } from "@/lib/messaging/store";
import { isPlatformAdmin, userDirectory } from "@/lib/messaging/contacts";
import { groepBeltMij } from "@/lib/messaging/groepsgesprek";
import { GROEP_BEL_MAX_LEDEN } from "@/lib/chat/groepsgesprek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/calls/incoming — is someone ringing me in any 1-on-1 thread? Since 29 dec 2026 also: a group call that just
// started in one of my small groups (lib/messaging/groepsgesprek.ts); that answer carries `groep` with the group's name.
async function handleGET(): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    const admin = await isPlatformAdmin(p.userId);
    const alle = await listThreadsForUser(p.userId, admin);
    const threads = alle.filter((t) => t.kind === "direct");

    for (const t of threads) {
      const callId = await redis.get(`call:${t.id}:active`);
      if (!callId) continue;
      const raw = await redis.get(`call:${t.id}:${callId}:meta`);
      const meta = raw ? (JSON.parse(raw) as { mode: string; caller: string }) : null;
      if (meta && meta.caller !== p.userId) {
        const dir = await userDirectory([meta.caller]);
        return NextResponse.json({
          incoming: {
            threadId: t.id,
            callId,
            mode: meta.mode,
            fromUserId: meta.caller,
            fromName: dir.get(meta.caller)?.name ?? "Onbekend",
            fromRole: dir.get(meta.caller)?.role ?? "employer",
          },
        });
      }
    }
    const groepen = alle.filter((t) => t.kind === "group" && t.participants.includes(p.userId) && t.participants.length <= GROEP_BEL_MAX_LEDEN);
    const groep = await groepBeltMij(groepen.map((t) => t.id), p.userId, Date.now());
    if (groep) {
      const dir = await userDirectory([groep.starter]);
      const titel = groepen.find((t) => t.id === groep.threadId)?.meta.title || "";
      return NextResponse.json({
        incoming: {
          threadId: groep.threadId,
          callId: groep.callId,
          mode: groep.mode,
          fromUserId: groep.starter,
          fromName: dir.get(groep.starter)?.name ?? "Onbekend",
          fromRole: dir.get(groep.starter)?.role ?? "employer",
          groep: { titel },
        },
      });
    }
    return NextResponse.json({ incoming: null });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

export const GET = withUsage("bellen-check (polling)", handleGET);
