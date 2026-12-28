// ---------------------------------------------------------------------------
// Het formulier van één video-upload van de ID-controle (17 dec 2026): gedeeld door de route van de ingelogde werker
// (app/api/onboarding/video) en die van de telefoon met de QR-code (app/api/id-overdracht/video). Wie mag uploaden is
// al bepaald door de route (een ingelogde werker, of het eigen toestel met de eenmalige code); hier alleen de inhoud:
// velden, grootte, echte video (de eerste bytes), grenzen. De browser meldt de vlaggen "geen video", "geen geluid",
// "afgekapt" en "upload mislukt" ook zonder bestand: dat geeft alleen een vlag in het dossier.
// ---------------------------------------------------------------------------

import { z } from "zod";
import { AppError } from "@/lib/errors";
import { slaSegmentOp, zetVlaggen } from "@/lib/kyc/video/opslag";
import { VIDEO, isVideoSessie, leesVlaggen, type VideoKant } from "@/lib/kyc/video/regels";

const velden = z.object({
  sessie: z.string().refine(isVideoSessie, "Ongeldige sessie"),
  n: z.coerce.number().int().min(1).max(VIDEO.maxSegmenten).optional(),
  kant: z.enum(["achter", "voor"]).optional(),
  ms: z.coerce.number().min(0).max(60 * 60_000).optional(),
  geluid: z.enum(["0", "1"]).optional(),
  afgekapt: z.enum(["0", "1"]).optional(),
  vlaggen: z.string().max(120).optional(),
});

export type VerwerkUitkomst = { ok: true; afgekapt: boolean; bewaard: boolean };

/**
 * Verwerkt één upload. Gooit AppError.validation bij een onbruikbaar verzoek (422: de browser probeert het dan niet opnieuw)
 * en een gewone fout bij een storing (de browser probeert het opnieuw).
 */
export async function verwerkVideoFormulier(form: FormData, userId: string): Promise<VerwerkUitkomst> {
  const v = velden.safeParse({
    sessie: form.get("sessie"),
    n: form.get("n") ?? undefined,
    kant: form.get("kant") ?? undefined,
    ms: form.get("ms") ?? undefined,
    geluid: form.get("geluid") ?? undefined,
    afgekapt: form.get("afgekapt") ?? undefined,
    vlaggen: form.get("vlaggen") ?? undefined,
  });
  if (!v.success) throw AppError.validation("Controleer de gegevens van de opname.");
  const d = v.data;
  const vlaggen = leesVlaggen(d.vlaggen);
  const bestand = form.get("bestand");

  if (!(bestand instanceof File) || bestand.size === 0) {
    // alleen vlaggen
    if (vlaggen.length === 0) throw AppError.validation("De opname ontbreekt.");
    await zetVlaggen(userId, d.sessie, vlaggen);
    return { ok: true, afgekapt: vlaggen.includes("afgekapt"), bewaard: false };
  }
  if (bestand.size > VIDEO.maxBytesSegment) throw AppError.validation("Deze opname is te groot.");
  if (d.n === undefined || d.kant === undefined) throw AppError.validation("Controleer de gegevens van de opname.");

  const uit = await slaSegmentOp({
    userId,
    sessie: d.sessie,
    n: d.n,
    kant: d.kant as VideoKant,
    ms: d.ms ?? 0,
    geluid: d.geluid !== "0",
    afgekapt: d.afgekapt === "1",
    bytes: Buffer.from(await bestand.arrayBuffer()),
  });
  if (!uit.ok) {
    // een storing van de opslag moet opnieuw geprobeerd kunnen worden; de rest is een verzoek dat nooit zal lukken
    if (uit.reden === "opslag") throw AppError.upstream("Opslaan van de opname is mislukt. Probeer het later opnieuw.");
    throw AppError.validation(
      uit.reden === "geen-video" ? "Dit bestand is geen video." : uit.reden === "te-groot" ? "Deze opname is te groot." : "Deze opname wordt niet meer aangenomen.",
    );
  }
  if (vlaggen.length > 0) await zetVlaggen(userId, d.sessie, vlaggen);
  return { ok: true, afgekapt: uit.afgekapt, bewaard: true };
}
