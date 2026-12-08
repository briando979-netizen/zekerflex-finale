import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { boekjaarGrenzen } from "@/lib/boekhouding/export/kern";
import { leesJournaal, losRekeningen, maakLosseBoeking } from "@/lib/boekhouding/los/boeking";
import { LOS_EIGENAREN, LOS_SOORTEN } from "@/lib/boekhouding/los/kern";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID = /^[a-z0-9]{10,40}$/i;
const PRIVE = { "Cache-Control": "private, no-store" };
const MAX_OP_SCHERM = 200;

const vraag = z.object({
  administratieId: z.string().trim().regex(ID, "Kies een geldige administratie."),
  jaar: z.coerce.number().int().min(2000, "Het jaar is geen geldig jaar.").max(2100, "Het jaar is geen geldig jaar."),
});

// GET ?administratieId=&jaar=: de boekingen van het boekjaar (nieuwste eerst, hooguit 200 op het scherm) en de
// rekeningen waarop een losse boeking kan. Alleen lezen.
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async (request) => {
  const q = new URL(request.url).searchParams;
  const p = vraag.parse({ administratieId: q.get("administratieId"), jaar: q.get("jaar") });
  const administratie = await prisma.boekAdministratie.findUnique({ where: { id: p.administratieId }, select: { valuta: true, soort: true, boekjaarStartMaand: true } });
  if (!administratie) throw AppError.notFound("Deze administratie bestaat niet.");
  const { van, tot } = boekjaarGrenzen(p.jaar, administratie.boekjaarStartMaand);
  const [boekingen, rekeningen] = await Promise.all([leesJournaal(p.administratieId, van, tot, MAX_OP_SCHERM + 1), losRekeningen(p.administratieId)]);
  return NextResponse.json(
    {
      valuta: administratie.valuta,
      soort: administratie.soort,
      periode: { van, tot },
      boekingen: boekingen.slice(0, MAX_OP_SCHERM),
      meer: boekingen.length > MAX_OP_SCHERM,
      rekeningen: rekeningen.map((r) => ({ nummer: r.nummer, naam: r.naam, soort: r.soort })),
    },
    { headers: PRIVE },
  );
});

const invoer = z.object({
  administratieId: z.string().trim().regex(ID, "Kies een geldige administratie."),
  sleutel: z.string().trim().regex(/^[a-z0-9]{12,40}$/i, "Het formulier is verlopen. Laad de pagina opnieuw."),
  soort: z.enum(LOS_SOORTEN, { message: "Kies wat voor boeking het is." }),
  datum: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Kies een datum."),
  bedragCents: z.number().int("Het bedrag klopt niet.").positive("Vul een bedrag in dat groter is dan nul.").max(2_000_000_000, "Het bedrag is te groot."),
  toelichting: z.string().trim().min(3, "Schrijf kort op wat het is.").max(400, "De toelichting is te lang (hooguit 400 tekens)."),
  eigenaar: z.enum(LOS_EIGENAREN).optional(),
  debetNummer: z.string().trim().regex(/^[0-9]{3,10}$/, "Kies een rekening uit de lijst."),
  creditNummer: z.string().trim().regex(/^[0-9]{3,10}$/, "Kies een rekening uit de lijst.").optional(),
  dollarCents: z.number().int("Het bedrag in dollars klopt niet.").positive("Het bedrag in dollars klopt niet.").max(2_000_000_000, "Het bedrag in dollars is te groot.").optional(),
});

// POST: maakt een losse boeking (memoriaal). In het auditspoor alleen het boekstuk en de soort: geen bedrag of toelichting.
export const POST = withAdminAccess(["PLATFORM_ADMIN"], async (request, { principal }) => {
  const body = invoer.parse(
    await request.json().catch(() => {
      throw AppError.validation("Het verzoek kwam niet goed aan. Probeer het opnieuw.");
    }),
  );
  const r = await maakLosseBoeking({ ...body, aangemaaktDoor: principal.userId });
  if (r.nieuw) {
    await recordAudit({
      category: "ADMIN",
      action: "boekhouding.losse_boeking",
      actorUserId: principal.userId,
      actorLabel: "user",
      summary: "Boekhouding: losse boeking gemaakt",
      targetType: "boekBoeking",
      targetId: r.boekingId,
      metadata: { boekstuk: r.boekstuk, soort: body.soort },
    });
  }
  return NextResponse.json({ boekstuk: r.boekstuk, nieuw: r.nieuw }, { status: r.nieuw ? 201 : 200, headers: PRIVE });
});
