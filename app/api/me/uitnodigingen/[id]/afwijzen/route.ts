import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { wijsUitnodigingAf } from "@/lib/uitnodigingen/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/me/uitnodigingen/<id>/afwijzen: de werker zegt "Nee, bedankt" op een persoonlijke uitnodiging (lib/uitnodigingen).
// Alleen zijn eigen uitnodiging: hij wordt gezocht in de lijst van de ingelogde werker zelf, nooit op id alleen.
export async function POST(_req: Request, props: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { id } = await props.params;
  try {
    const principal = await requirePrincipal();
    const uit = await wijsUitnodigingAf(principal.userId, id);
    if (!uit) throw AppError.notFound("Deze uitnodiging staat niet (meer) open.");
    revalidatePath("/dashboard/diensten");
    return NextResponse.json({ ok: true, status: uit.status });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
