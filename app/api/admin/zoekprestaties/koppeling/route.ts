import { NextResponse } from "next/server";
import { withAdminAccess } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { bewaarKoppeling, GoogleFout, haalKoppelingWeg } from "@/lib/seo/search-console";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/admin/zoekprestaties/koppeling: het JSON-bestand van het Google service-account verzegeld bewaren.
// DELETE: de koppeling weghalen. Strikt platformbeheer. De inhoud wordt nooit teruggegeven of gelogd.
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request) => {
  if (Number(request.headers.get("content-length") ?? 0) > 100_000) throw AppError.validation("Dit bestand is te groot voor een sleutelbestand.");
  const body = (await request.json().catch(() => null)) as { sleutel?: unknown; eigendom?: unknown } | null;
  const sleutel = typeof body?.sleutel === "string" ? body.sleutel : null;
  const eigendom = typeof body?.eigendom === "string" ? body.eigendom : null;
  try {
    const { email } = await bewaarKoppeling(sleutel, eigendom);
    return NextResponse.json({ ok: true, email });
  } catch (err) {
    if (err instanceof GoogleFout) throw AppError.validation(err.message);
    throw err;
  }
});

export const DELETE = withAdminAccess(["PLATFORM_ADMIN"], async () => {
  await haalKoppelingWeg();
  return NextResponse.json({ ok: true });
});
