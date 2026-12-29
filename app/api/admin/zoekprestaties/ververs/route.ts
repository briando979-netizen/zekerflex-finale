import { NextResponse } from "next/server";
import { withAdminAccess } from "@/lib/auth/handlers";
import { verouderCache } from "@/lib/seo/zoek-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/admin/zoekprestaties/ververs: de bewaarde zoekcijfers als oud merken, zodat de pagina ze opnieuw ophaalt.
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async () => {
  await verouderCache();
  return NextResponse.json({ ok: true });
});
