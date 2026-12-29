import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { FUNCTIES, MAX_BRON, MAX_NAAM } from "@/lib/sollicitaties/gesprek";
import { lijstKandidaten, maakKandidaat } from "@/lib/sollicitaties/kandidaten";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/kandidaten: de lijst van nu. Het scherm haalt hem op bij het openen, omdat de browser de pagina bij
//   terug/vooruit uit zijn geheugen kan tonen met een oude stand.
// POST /api/admin/kandidaten: een kandidaat toevoegen aan Beheer → Sollicitaties → Gesprekken en medewerkers, met de
// hand (bijvoorbeeld iemand van Indeed) of vanuit een open sollicitatie op de site (sollicitatieId; twee keer klikken
// geeft dezelfde kandidaat terug). Strikt platformbeheer. In de audit komt alleen het nummer, geen naam of adres.
const invoer = z.object({
  naam: z.string().trim().min(2, "Vul een naam in.").max(MAX_NAAM, "De naam is te lang (hoogstens 120 tekens)."),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Dit e-mailadres klopt niet.").max(200)]).optional(),
  telefoon: z.string().trim().max(40, "Het telefoonnummer is te lang (hoogstens 40 tekens).").optional(),
  functie: z.enum(FUNCTIES as [string, ...string[]]),
  bron: z.string().trim().max(MAX_BRON, "Het veld Via is te lang (hoogstens 60 tekens).").optional(),
  afspraak: z.string().trim().max(16).optional(),
  sollicitatieId: z.string().trim().regex(/^[a-f0-9-]{6,20}$/).optional(),
});

export const GET = withAdminAccess(["PLATFORM_ADMIN"], async () => NextResponse.json({ kandidaten: await lijstKandidaten() }));

export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const ruw = await request.json().catch(() => {
    throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
  });
  const p = invoer.safeParse(ruw);
  if (!p.success) throw AppError.validation(p.error.issues[0]?.message ?? "Controleer wat je hebt ingevuld.");
  const d = p.data;
  const functie = FUNCTIES.find((f) => f === d.functie) ?? "anders";
  const kandidaat = await maakKandidaat({
    naam: d.naam,
    functie,
    ...(d.email ? { email: d.email } : {}),
    ...(d.telefoon ? { telefoon: d.telefoon } : {}),
    ...(d.bron ? { bron: d.bron } : {}),
    ...(d.afspraak ? { afspraak: d.afspraak } : {}),
    ...(d.sollicitatieId ? { sollicitatieId: d.sollicitatieId } : {}),
  });
  await recordAudit({ category: "ADMIN", action: "kandidaat.toegevoegd", summary: "Kandidaat toegevoegd in Beheer → Sollicitaties", actorUserId: principal.userId, targetType: "kandidaat", targetId: kandidaat.id, metadata: { functie } });
  return NextResponse.json({ kandidaat });
});
