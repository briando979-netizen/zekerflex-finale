import { NextResponse } from "next/server";
import { z } from "zod";
import { hasRole } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { runAfter } from "@/lib/run-after";
import { employerTenant } from "@/lib/webhooks/employer";
import { eisRoosterAan, koppel, nuSynchroniseren, ontkoppel, overzicht, publiekeKoppeling, ververs, zetDoor, zetInstellingen, zetKoppeltabel } from "@/lib/rooster/beheer";
import { synchroniseerKoppeling } from "@/lib/rooster/uitvoeren";
import { ROOSTER_PROVIDERS } from "@/lib/rooster/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET — de roosterkoppelingen van het bedrijf: status, koppeltabel, open diensten en het logboek (bouwopdracht §7).
export async function GET(): Promise<NextResponse> {
  try {
    const { tenantId } = await employerTenant(false);
    return NextResponse.json(await overzicht(tenantId));
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

const provider = z.enum(ROOSTER_PROVIDERS);
const functie = z.object({ titel: z.string().max(200), uurtariefCents: z.number().int() }).nullable();
const schema = z.union([
  z.object({ action: z.literal("koppel"), provider, token: z.string().trim().min(8).max(500) }),
  z.object({ action: z.literal("ontkoppel"), provider }),
  z.object({ action: z.literal("instellingen"), provider, modus: z.enum(["handmatig", "automatisch"]), minUrenVoorAanvang: z.number().min(0).max(168), actief: z.boolean() }),
  z.object({
    action: z.literal("koppeltabel"),
    provider,
    vestigingen: z.record(z.string().max(100), z.string().max(100).nullable()),
    functies: z.record(z.string().max(100), functie),
  }),
  z.object({ action: z.literal("ververs"), provider }),
  z.object({ action: z.literal("synchroniseer"), provider }),
  z.object({ action: z.literal("doorzetten"), provider, externIds: z.array(z.string().max(200)).min(1).max(50) }),
]);

// POST — koppelen, instellen en open diensten doorzetten (alleen de hoofdbeheerder).
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const { principal, tenantId } = await employerTenant(false);
    // 423 en geen 403: een lid zonder beheerdersrol mag niet, maar een reeks 403's telt CrowdSec als inbraak
    if (!hasRole(principal, "HQ_ADMIN")) throw AppError.alleenBeheerder("Alleen de hoofdbeheerder beheert de koppeling met roostersoftware.");
    await eisRoosterAan();
    const body = schema.parse(await request.json().catch(() => ({})));
    if (body.action === "koppel") {
      await enforceRateLimit({ name: "rooster-koppel", identifier: tenantId, limit: 10, windowSeconds: 3600, message: "Even wachten met opnieuw koppelen." });
      const k = await koppel(tenantId, principal.userId, body.provider, body.token);
      // de eerste ronde meteen (de open diensten staan dan al klaar), los van dit antwoord
      runAfter(() => synchroniseerKoppeling(k));
      return NextResponse.json({ koppeling: publiekeKoppeling(k) });
    }
    if (body.action === "ontkoppel") {
      await ontkoppel(tenantId, principal.userId, body.provider);
      return NextResponse.json({ ok: true });
    }
    if (body.action === "instellingen") {
      const k = await zetInstellingen(tenantId, body.provider, body);
      return NextResponse.json({ koppeling: publiekeKoppeling(k) });
    }
    if (body.action === "koppeltabel") {
      const k = await zetKoppeltabel(tenantId, body.provider, body);
      return NextResponse.json({ koppeling: publiekeKoppeling(k) });
    }
    if (body.action === "ververs") {
      await enforceRateLimit({ name: "rooster-ververs", identifier: tenantId, limit: 20, windowSeconds: 3600, message: "Even wachten met verversen." });
      const k = await ververs(tenantId, body.provider);
      return NextResponse.json({ koppeling: publiekeKoppeling(k) });
    }
    if (body.action === "synchroniseer") {
      await enforceRateLimit({ name: "rooster-sync-nu", identifier: tenantId, limit: 12, windowSeconds: 3600, message: "De koppeling haalt elke 5 minuten zelf op; even wachten." });
      return NextResponse.json({ uitslag: await nuSynchroniseren(tenantId, body.provider) });
    }
    await enforceRateLimit({ name: "rooster-doorzetten", identifier: tenantId, limit: 60, windowSeconds: 3600, message: "Even wachten met doorzetten." });
    return NextResponse.json({ resultaten: await zetDoor(tenantId, principal.userId, body.provider, body.externIds) });
  } catch (err) {
    const { status, body, headers } = toErrorBody(err);
    return NextResponse.json(body, { status, headers });
  }
}
