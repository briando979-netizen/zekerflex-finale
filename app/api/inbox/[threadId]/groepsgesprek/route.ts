import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { getThread, type ChatThread } from "@/lib/messaging/store";
import { userDirectory } from "@/lib/messaging/contacts";
import { notifyIncomingGroupCall, notifyMissedCall } from "@/lib/messaging/notify";
import { GROEP_BEL_MAX_LEDEN, GROEP_SIGNALEN } from "@/lib/chat/groepsgesprek";
import {
  doeMeeGroepsgesprek,
  hartslagGroepsgesprek,
  huidigGroepsgesprek,
  leesGroepSignalen,
  startGroepsgesprek,
  stuurGroepSignaal,
  verlaatGroepsgesprek,
  weigerGroepsgesprek,
} from "@/lib/messaging/groepsgesprek";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Groepsgesprekken (29 dec 2026, zoals WhatsApp): signalen tussen de deelnemers, alleen via polling. Opslag en regels in
// lib/messaging/groepsgesprek.ts en lib/chat/groepsgesprek.ts; het scherm is components/chat/GroepsGesprek.tsx. Een eigen
// route: het gewone bellen (../call) weigert groepen en blijft zoals het was.
//   POST { type: "start", mode }          -> { callId }      (of meedoen met het gesprek dat al loopt)
//   POST { type: "join", callId }         -> { callId }      409 VOL bij vier mensen
//   POST { type: "leave" | "nee", callId }
//   POST { type: "offer" | "answer" | "candidate", callId, to, data } / { type: "media", callId, data }
//   GET  ?callId=&since=[&namen=1]        -> wie er nog in zit + de signalen voor jou
//   GET  (zonder callId)                  -> loopt er een gesprek in deze groep? (de balk "Deelnemen")
// ---------------------------------------------------------------------------

const postSchema = z.object({
  type: z.enum(GROEP_SIGNALEN),
  callId: z.string().min(6).max(40).optional(),
  mode: z.enum(["audio", "video"]).optional(),
  to: z.string().min(1).max(64).optional(),
  data: z.unknown().optional(),
});

/** Alleen leden van de groep, ook geen beheerder van buiten: een gesprek is privé. */
async function guard(threadId: string, userId: string): Promise<ChatThread> {
  const thread = await getThread(threadId);
  if (!thread || thread.kind !== "group" || !thread.participants.includes(userId)) {
    throw AppError.notFound("Gesprek niet gevonden");
  }
  return thread;
}

function vol(): NextResponse {
  return NextResponse.json(
    { error: { code: "VOL", message: "Dit groepsgesprek is vol." } },
    { status: 409 },
  );
}

async function namenVan(ids: string[]): Promise<Record<string, { name: string; role: string }>> {
  const dir = await userDirectory(ids);
  return Object.fromEntries([...dir].map(([id, u]) => [id, { name: u.name, role: u.role }]));
}

export async function POST(request: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    const thread = await guard(params.threadId, p.userId);
    // sendBeacon (ophangen bij het sluiten van het tabblad) stuurt tekst; dat lezen we ook als JSON
    const body = postSchema.parse(
      await request.json().catch(() => {
        throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
      }),
    );
    const nu = Date.now();

    if (body.type === "start") {
      const mode = body.mode ?? "audio";
      const uit = await startGroepsgesprek(thread.id, p.userId, mode, nu);
      if (uit === "vol") return vol();
      // alleen in een kleine groep gaat het bij iedereen over; in een grote community staat er alleen "Deelnemen" in de chat
      if (uit.nieuw && thread.participants.length <= GROEP_BEL_MAX_LEDEN) {
        const groep = thread.meta.title || "groep";
        after(() => notifyIncomingGroupCall(thread, p.userId, uit.callId, groep));
      }
      return NextResponse.json({ callId: uit.callId, mode });
    }

    if (!body.callId) throw AppError.validation("Geen gesprek opgegeven.");
    const callId = body.callId;

    if (body.type === "join") {
      const uit = await doeMeeGroepsgesprek(thread.id, callId, p.userId, nu);
      if (uit === "vol") return vol();
      if (uit === "weg") throw AppError.notFound("Dit gesprek is al afgelopen.");
      return NextResponse.json({ callId });
    }
    if (body.type === "leave") {
      const sluiting = await verlaatGroepsgesprek(thread.id, callId, p.userId, nu);
      if (sluiting?.status === "missed") {
        const { starter, mode } = sluiting.meta;
        after(() => notifyMissedCall(thread, starter, callId, mode));
      }
      return NextResponse.json({ ok: true });
    }
    if (body.type === "nee") {
      await weigerGroepsgesprek(thread.id, callId, p.userId);
      return NextResponse.json({ ok: true });
    }

    // offer, answer en candidate gaan naar één deelnemer; media (camera aan/uit) naar iedereen
    if (body.type !== "media" && !body.to) throw AppError.validation("Geen ontvanger opgegeven.");
    await stuurGroepSignaal(thread.id, callId, {
      from: p.userId,
      to: body.type === "media" ? null : (body.to ?? null),
      type: body.type,
      data: body.data ?? null,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

export async function GET(request: Request, props: { params: Promise<{ threadId: string }> }): Promise<NextResponse> {
  const params = await props.params;
  try {
    const p = await requirePrincipal();
    const thread = await guard(params.threadId, p.userId);
    const url = new URL(request.url);
    const callId = url.searchParams.get("callId");
    const nu = Date.now();

    if (!callId) {
      const g = await huidigGroepsgesprek(thread.id, nu);
      return NextResponse.json({
        gesprek: g ? { callId: g.callId, mode: g.meta.mode, aantal: g.leden.length, ikErin: g.leden.includes(p.userId) } : null,
      });
    }

    const since = Math.max(0, Number(url.searchParams.get("since") ?? "0") || 0);
    const hart = await hartslagGroepsgesprek(thread.id, callId, p.userId, nu);
    if (hart.sluiting?.status === "missed") {
      const { starter, mode } = hart.sluiting.meta;
      after(() => notifyMissedCall(thread, starter, callId, mode));
    }
    const { signalen, volgende } = hart.actief
      ? await leesGroepSignalen(thread.id, callId, p.userId, since)
      : { signalen: [], volgende: since };
    const namen = url.searchParams.get("namen") === "1" && hart.leden.length > 0 ? await namenVan(hart.leden) : undefined;

    return NextResponse.json({ actief: hart.actief, leden: hart.leden, signalen, volgende, ...(namen ? { namen } : {}) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
