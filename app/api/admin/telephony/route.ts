import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdminAccess } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { env } from "@/lib/env";
import { placeOutboundCall, callerConfigured } from "@/lib/telephony/provider";
import { opnameVanDitAccount, twilioSaldo } from "@/lib/telephony/twilio";
import { stemProef, stemStand, zetStem } from "@/lib/telephony/stem";
import { listCalls } from "@/lib/telephony/store";
import { recordConsent, recordOptOut } from "@/lib/telephony/consent";
import { CALL_SCRIPTS } from "@/lib/telephony/scripts";
import { recordAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/telephony — config + recente oproepen (voor de admin-UI).
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async () => {
  const [alle, saldo, stem] = await Promise.all([listCalls(250), twilioSaldo(), stemStand()]);
  // Een opname van een eerder Twilio-account is niet meer op te halen: dan geen speler, wel de melding (opnameOud).
  const calls = alle.map(({ recordingUrl, ...c }) => ({
    ...c,
    ...(recordingUrl ? (opnameVanDitAccount(recordingUrl) ? { recordingUrl } : { opnameOud: true }) : {}),
  }));
  return NextResponse.json({
    configured: callerConfigured(),
    nummer: env.TWILIO_FROM_NUMBER ?? null,
    saldo,
    stem,
    bijgewerkt: new Date().toISOString(),
    allowB2bCold: env.TELEPHONY_ALLOW_B2B_COLD,
    scripts: Object.entries(CALL_SCRIPTS).map(([id, s]) => ({ id, label: s.label })),
    calls,
  });
});

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("call"),
    to: z.string().trim().min(6).max(40),
    script: z.string().trim().max(40).default("intro-werkgever"),
    leadId: z.string().trim().max(60).optional(),
    b2b: z.boolean().optional(),
  }),
  z.object({ action: z.literal("consent"), number: z.string().trim().min(6).max(40) }),
  z.object({ action: z.literal("stem"), aan: z.boolean() }),
  z.object({ action: z.literal("stemproef") }),
  z.object({ action: z.literal("optout"), number: z.string().trim().min(6).max(40), reason: z.string().trim().max(200).optional() }),
]);

// POST /api/admin/telephony — { action: "call" | "consent" | "optout" }.
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) throw AppError.validation("Ongeldig verzoek", parsed.error.flatten());
  const body = parsed.data;

  if (body.action === "stem") {
    // Aanzetten mag alleen als Google nu ook echt een zin maakt; anders zou de beller elk gesprek eerst op de limiet stuklopen.
    if (body.aan) {
      const proef = await stemProef();
      if (!proef.ok) return NextResponse.json({ ok: false, message: proef.tekst, stem: await stemStand() });
    }
    await zetStem(body.aan);
    await recordAudit({ category: "ADMIN", action: "telephony.stem", actorUserId: principal.userId, severity: "info", summary: `Stem van de AI-beller: nieuwe stem ${body.aan ? "aan" : "uit"}` });
    return NextResponse.json({ ok: true, message: body.aan ? "De nieuwe stem staat aan." : "De nieuwe stem staat uit; de beller spreekt met de standaardstem.", stem: await stemStand() });
  }
  if (body.action === "stemproef") {
    const proef = await stemProef();
    return NextResponse.json({ ok: proef.ok, message: proef.tekst, stem: await stemStand() });
  }
  if (body.action === "consent") {
    await recordConsent(body.number, `admin:${principal.email}`);
    return NextResponse.json({ ok: true, message: "Toestemming vastgelegd." });
  }
  if (body.action === "optout") {
    await recordOptOut(body.number, body.reason ?? "verzoek niet te bellen");
    return NextResponse.json({ ok: true, message: "Op de niet-bellen-lijst gezet." });
  }

  // action === "call"
  const result = await placeOutboundCall({
    to: body.to,
    script: body.script,
    humanInitiated: true, // een beheerder klikte zelf op "bel nu"
    ...(body.leadId ? { leadId: body.leadId } : {}),
    ...(body.b2b !== undefined ? { b2b: body.b2b } : {}),
  });
  await recordAudit({
    category: "ADMIN",
    action: "telephony.call.placed",
    actorUserId: principal.userId,
    severity: result.ok ? "info" : "warning",
    summary: `AI-beller → ${body.to}: ${result.ok ? (result.mock ? "mock" : "geplaatst") : `geweigerd (${result.reason})`}`,
    ...(result.callId ? { targetType: "call", targetId: result.callId } : {}),
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 422 });
});
