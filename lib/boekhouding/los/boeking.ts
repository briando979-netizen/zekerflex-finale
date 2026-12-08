// ---------------------------------------------------------------------------
// Beheer → Boekhouding → Boekingen: de datalaag. Leest het journaal (alle boekingen met hun regels) en maakt een losse
// boeking via boek(), de enige schrijfroute. Een fout herstel je met keerOm(): er wordt nooit iets gewijzigd of gewist.
// ---------------------------------------------------------------------------

import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { boek } from "../boek";
import { boekDatum } from "../boekstuk";
import { dagVanDatumKolom } from "../lezen-kern";
import { omschrijvingVoor } from "../omschrijving";
import type { BoekResultaat } from "../types";
import { bouwLosseBoeking, type JournaalBoeking, type LosInvoer, type LosRekening } from "./kern";

/** De rekeningen waarop geboekt kan worden, op nummer. */
export async function losRekeningen(administratieId: string): Promise<LosRekening[]> {
  const rijen = await prisma.boekRekening.findMany({
    where: { administratieId, boekbaar: true, actief: true },
    orderBy: { nummer: "asc" },
    select: { id: true, nummer: true, naam: true, soort: true },
  });
  return rijen.map((r) => ({ id: r.id, nummer: r.nummer, naam: r.naam, soort: r.soort as LosRekening["soort"] }));
}

/** De boekingen van een periode met hun regels, nieuwste eerst; hooguit `limiet` (maximaal 5000). */
export async function leesJournaal(administratieId: string, van: string, tot: string, limiet = 200, volgorde: "asc" | "desc" = "desc"): Promise<JournaalBoeking[]> {
  const take = Math.min(Math.max(Math.trunc(limiet), 1), 5000);
  const rijen = await prisma.boekBoeking.findMany({
    where: { administratieId, datum: { gte: boekDatum(van), lte: boekDatum(tot) } },
    orderBy: [{ datum: volgorde }, { boekstuk: volgorde }],
    take,
    select: {
      id: true,
      boekstuk: true,
      datum: true,
      dagboek: true,
      bron: true,
      omschrijving: true,
      reden: true,
      keertBoekingId: true,
      regels: {
        orderBy: { volgorde: "asc" },
        select: { debetCents: true, creditCents: true, origineleValuta: true, origineelCents: true, koersMicro: true, rekening: { select: { nummer: true, naam: true } } },
      },
    },
  });
  const gekeerd = rijen.length
    ? await prisma.boekBoeking.findMany({ where: { keertBoekingId: { in: rijen.map((r) => r.id) } }, select: { keertBoekingId: true } })
    : [];
  const teruggedraaid = new Set(gekeerd.map((g) => g.keertBoekingId));
  return rijen.map((b) => ({
    id: b.id,
    boekstuk: b.boekstuk,
    datum: dagVanDatumKolom(b.datum),
    dagboek: b.dagboek,
    bron: b.bron,
    omschrijving: b.omschrijving,
    reden: b.reden,
    teruggedraaid: teruggedraaid.has(b.id),
    isTegenboeking: b.keertBoekingId !== null,
    regels: b.regels.map((r) => ({
      rekeningNummer: r.rekening.nummer,
      rekeningNaam: r.rekening.naam,
      debetCents: r.debetCents,
      creditCents: r.creditCents,
      ...(r.origineleValuta && r.origineelCents !== null ? { origineleValuta: r.origineleValuta, origineelCents: r.origineelCents } : {}),
      ...(r.koersMicro !== null ? { koersMicro: r.koersMicro } : {}),
    })),
  }));
}

export interface LosseBoekingInvoer extends LosInvoer {
  administratieId: string;
  /** een sleutel die het scherm één keer per formulier maakt: twee keer klikken geeft nooit twee boekingen */
  sleutel: string;
  aangemaaktDoor: string;
}

/** Maakt een losse boeking (dagboek memoriaal). Idempotent op de sleutel van het formulier. */
export async function maakLosseBoeking(invoer: LosseBoekingInvoer): Promise<BoekResultaat> {
  const administratie = await prisma.boekAdministratie.findUnique({ where: { id: invoer.administratieId }, select: { valuta: true } });
  if (!administratie) throw AppError.notFound("Deze administratie bestaat niet.");
  const gebouwd = bouwLosseBoeking(invoer, await losRekeningen(invoer.administratieId));
  if ("fout" in gebouwd) throw AppError.validation(gebouwd.fout);
  const u = gebouwd.uitkomst;
  const vreemd = u.vreemd ? { origineleValuta: u.vreemd.valuta, origineelCents: u.vreemd.cents, koersMicro: u.vreemd.koersMicro } : {};
  return boek({
    administratieId: invoer.administratieId,
    dagboek: "MEMORIAAL",
    datum: invoer.datum,
    bron: "MEMORIAAL",
    bronId: `los:${invoer.sleutel}`,
    omschrijving: omschrijvingVoor("MEMORIAAL", invoer.sleutel.slice(0, 8)),
    valuta: administratie.valuta,
    reden: u.reden,
    aangemaaktDoor: invoer.aangemaaktDoor,
    regels: [
      { rekeningId: u.debetRekeningId, debetCents: u.bedragCents, ...vreemd },
      { rekeningId: u.creditRekeningId, creditCents: u.bedragCents, ...vreemd },
    ],
  });
}
