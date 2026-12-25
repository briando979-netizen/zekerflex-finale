import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { smtpConfigured } from "@/lib/mail";
import { listCampaigns, listSubscribers, subscriberStats } from "@/lib/newsletter/store";
import { audienceTellingen } from "@/lib/newsletter/audience";
import { withAdminAccess } from "@/lib/auth/handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/nieuwsbrief — subscribers, stats, campaign history. Read-only.
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async () => {
  const [stats, subscribers, campaigns, tellingen] = await Promise.all([
    subscriberStats(),
    listSubscribers(),
    listCampaigns(30),
    audienceTellingen(),
  ]);

  return NextResponse.json({
    stats,
    audiences: tellingen.aantal,
    // hoeveel ontvangers per doelgroep een bekende voornaam hebben ({voornaam} in de mail)
    audiencesMetVoornaam: tellingen.metVoornaam,
    smtp: smtpConfigured(),
    from: env.MAIL_NIEUWSBRIEF_FROM,
    subscribers: subscribers.slice(0, 500).map((s) => ({
      email: s.email,
      status: s.status,
      source: s.source,
      createdAt: s.createdAt,
      confirmedAt: s.confirmedAt ?? null,
      confirmResentAt: s.confirmResentAt ?? null,
    })),
    campaigns,
  });
});
