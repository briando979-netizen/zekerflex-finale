import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { leesPushVoorkeuren, zetPushVoorkeuren } from "@/lib/notifications/push-voorkeur";

// Pushmeldingen per soort aan of uit voor de ingelogde gebruiker (9 dec 2026, lib/notifications/push-soort.ts).
// PUT stuurt alleen de soorten die veranderen; de rest blijft staan.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const wijziging = z
  .object({
    nieuweKlussen: z.boolean(),
    gevolgdeBedrijven: z.boolean(),
    nietUitgekozen: z.boolean(),
    vervanging: z.boolean(),
    uren: z.boolean(),
    herinneringen: z.boolean(),
  })
  .partial()
  .strict();

export async function GET(): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    return NextResponse.json({ voorkeuren: await leesPushVoorkeuren(p.userId) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(request: Request): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    const parsed = wijziging.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw AppError.validation("Controleer de gegevens");
    return NextResponse.json({ voorkeuren: await zetPushVoorkeuren(p.userId, parsed.data) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
