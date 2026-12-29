import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { recordAudit } from "@/lib/audit";
import { withAdminAccess } from "@/lib/auth/handlers";
import { FUNCTIES, MAX_ANTWOORD, MAX_BRON, MAX_NAAM, MAX_NOTITIE, STATUSSEN } from "@/lib/sollicitaties/gesprek";
import { verwijderKandidaat, wijzigKandidaat, type KandidaatWijziging } from "@/lib/sollicitaties/kandidaten";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// PATCH /api/admin/kandidaten/<id>: gegevens, status, afspraak, antwoorden bij het script, rode vlaggen en losse
//   notities van één kandidaat. Alleen wat is meegestuurd verandert (lib/sollicitaties/kandidaten.ts); het antwoord is de
//   kandidaat zoals de server hem nu heeft, en het scherm neemt die over.
// DELETE: de kandidaat met alle notities weg (bewaartermijn, of op verzoek van de kandidaat).
// Strikt platformbeheer. In de audit staan alleen het nummer en welke velden zijn gewijzigd, nooit de tekst zelf.
const wijziging = z
  .object({
    naam: z.string().trim().max(MAX_NAAM, "De naam is te lang (hoogstens 120 tekens)."),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email("Dit e-mailadres klopt niet.").max(200)]),
    telefoon: z.string().trim().max(40, "Het telefoonnummer is te lang (hoogstens 40 tekens)."),
    functie: z.enum(FUNCTIES as [string, ...string[]]),
    bron: z.string().trim().max(MAX_BRON, "Het veld Via is te lang (hoogstens 60 tekens)."),
    status: z.enum(STATUSSEN as [string, ...string[]]),
    afspraak: z.string().trim().max(16),
    antwoorden: z.record(z.string().max(40), z.string().max(MAX_ANTWOORD)),
    vlaggen: z.array(z.string().max(40)).max(20),
    notitie: z.string().max(MAX_NOTITIE),
    notitieWeg: z.string().max(20),
    uitgenodigd: z.literal(true),
  })
  .partial();

export const PATCH = withAdminAccess<{ id: string }>(["PLATFORM_ADMIN"], async (request, { principal, params }) => {
  const { id } = params;
  const ruw = await request.json().catch(() => {
    throw AppError.validation("Het verzoek kwam niet goed aan. Vernieuw de pagina en probeer het opnieuw.");
  });
  const p = wijziging.safeParse(ruw);
  if (!p.success) throw AppError.validation(p.error.issues[0]?.message ?? "Controleer wat je hebt ingevuld.");
  const d = p.data;
  const functie = d.functie === undefined ? undefined : FUNCTIES.find((f) => f === d.functie);
  const status = d.status === undefined ? undefined : STATUSSEN.find((s) => s === d.status);
  const w: KandidaatWijziging = {
    ...(d.naam !== undefined ? { naam: d.naam } : {}),
    ...(d.email !== undefined ? { email: d.email } : {}),
    ...(d.telefoon !== undefined ? { telefoon: d.telefoon } : {}),
    ...(functie ? { functie } : {}),
    ...(d.bron !== undefined ? { bron: d.bron } : {}),
    ...(status ? { status } : {}),
    ...(d.afspraak !== undefined ? { afspraak: d.afspraak } : {}),
    ...(d.antwoorden ? { antwoorden: d.antwoorden } : {}),
    ...(d.vlaggen ? { vlaggen: d.vlaggen } : {}),
    ...(d.notitie !== undefined ? { notitie: d.notitie } : {}),
    ...(d.notitieWeg !== undefined ? { notitieWeg: d.notitieWeg } : {}),
    ...(d.uitgenodigd ? { uitgenodigd: true } : {}),
  };
  const velden = Object.keys(w);
  if (velden.length === 0) throw AppError.validation("Er is niets om op te slaan.");
  const kandidaat = await wijzigKandidaat(id, w);
  // antwoorden en notities bewaart het scherm bij elke pauze in het typen: daar geen auditregel per keer
  if (velden.some((v) => v !== "antwoorden" && v !== "vlaggen")) {
    await recordAudit({ category: "ADMIN", action: "kandidaat.gewijzigd", summary: "Kandidaat gewijzigd in Beheer → Sollicitaties", actorUserId: principal.userId, targetType: "kandidaat", targetId: id, metadata: { velden } });
  }
  return NextResponse.json({ kandidaat });
});

export const DELETE = withAdminAccess<{ id: string }>(["PLATFORM_ADMIN"], async (_request, { principal, params }) => {
  const { id } = params;
  const weg = await verwijderKandidaat(id);
  if (!weg) throw AppError.notFound("Deze kandidaat bestaat niet meer. Vernieuw de pagina.");
  await recordAudit({ category: "ADMIN", action: "kandidaat.verwijderd", summary: "Kandidaat met notities verwijderd", actorUserId: principal.userId, targetType: "kandidaat", targetId: id });
  return NextResponse.json({ ok: true });
});
