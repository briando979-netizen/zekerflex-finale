import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { klussenOmUitTeNodigen, nodigWerkerUit, standBijKlus, trekUitnodigingVanBedrijfIn } from "@/lib/uitnodigingen/bedrijf";

// Persoonlijke uitnodigingen voor een klus (9 dec 2026, lib/uitnodigingen). Het bedrijf nodigt een werker die het al kent
// (favoriet of lid van een groep) uit voor een eigen, open klus; de werker ziet hem bij Mijn klussen onder Uitnodigingen.
//   GET    ?shiftId=…        de stand bij één eigen klus (per werker de status)
//   GET    ?werkerUserId=…   de open klussen om deze werker voor uit te nodigen (de kiezer bij Mijn werkers)
//   POST   { shiftId, werkerUserId }               uitnodigen (en een push aan de werker)
//   DELETE ?shiftId=…&werkerUserId=…               een open uitnodiging intrekken
// Wie mag wat: lib/uitnodigingen/bedrijf.ts (de klus binnen de eigen tenants en vestigingen, de werker bekend bij het bedrijf).
// De werker heet overal userId, net als in de lijst van Mijn werkers (components/werkgever/WerkerLijstMetZoeken.tsx).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const id = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/);
const schema = z.object({ shiftId: id, werkerUserId: id });

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    const sp = new URL(request.url).searchParams;
    const shiftId = sp.get("shiftId");
    if (shiftId) return NextResponse.json({ uitnodigingen: await standBijKlus(principal, id.parse(shiftId)) });
    const werkerUserId = sp.get("werkerUserId");
    if (werkerUserId) return NextResponse.json({ klussen: await klussenOmUitTeNodigen(principal, id.parse(werkerUserId)) });
    throw AppError.validation("Geef een klus of een werker mee.");
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    const input = schema.parse(await request.json().catch(() => ({})));
    const rec = await nodigWerkerUit(principal, input.shiftId, input.werkerUserId);
    return NextResponse.json({ ok: true, status: rec.status, op: rec.op });
  } catch (err) {
    const { status, body, headers } = toErrorBody(err);
    return NextResponse.json(body, { status, headers });
  }
}

export async function DELETE(request: Request): Promise<NextResponse> {
  try {
    const principal = await requirePrincipal();
    const sp = new URL(request.url).searchParams;
    const input = schema.parse({ shiftId: sp.get("shiftId") ?? "", werkerUserId: sp.get("werkerUserId") ?? "" });
    const uit = await trekUitnodigingVanBedrijfIn(principal, input.shiftId, input.werkerUserId);
    if (!uit) throw AppError.notFound("Er staat geen open uitnodiging voor deze werker bij deze klus.");
    return NextResponse.json({ ok: true, status: uit.status });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
