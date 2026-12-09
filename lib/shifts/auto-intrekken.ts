import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvDelete, kvFindDue, kvGet, kvSet, kvVerwijderAlsVeld } from "@/lib/storage/kv";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";
import { trekReactieIn } from "@/lib/offers/intrekken";
import { listCounterOffers } from "@/lib/offers/store";
import {
  INTREK_VOORVOEGSEL,
  intrekMoment,
  intrekSleutel,
  intrekkenAanDeBeurt,
  isIntrekRecord,
  keuzeMogelijk,
  type IntrekKeuze,
  type IntrekRecord,
} from "@/lib/shifts/auto-intrekken-kern";

// ---------------------------------------------------------------------------
// Automatisch reactie intrekken (9 dec 2026, ronde 2), de serverkant. De werker kiest het bij het reageren
// (components/app/ReageerModal.tsx → counterOfferAction); de keuze staat per werker en klus in de KV
// ("reactie-intrekken:<userId>:<shiftId>", in ERASABLE_KV_PREFIXES). Geen migratie nodig.
// De ronde draait mee met de werker-pushronde (lib/notifications/worker-push.ts, elke 5 minuten via
// /api/internal/notifications/tick) en trekt in met precies dezelfde stap als de knop (lib/offers/intrekken.ts).
// Het moment wordt elke ronde opnieuw berekend uit de huidige begintijd: verzet het bedrijf de klus, dan schuift het mee.
// ---------------------------------------------------------------------------

/** Bewaar (of wis) de keuze. "nooit" of een moment dat al voorbij is: niets bewaren. Geeft true als er iets staat. */
export async function zetAutoIntrekken(userId: string, shiftId: string, keuze: IntrekKeuze, startsAt: Date, now = new Date()): Promise<boolean> {
  const sleutel = intrekSleutel(userId, shiftId);
  const moment = intrekMoment(keuze, startsAt);
  if (keuze === "nooit" || !moment || !keuzeMogelijk(keuze, startsAt, now)) {
    await kvDelete(sleutel);
    return false;
  }
  const rec: IntrekRecord = { userId, shiftId, keuze, intrekOm: moment.toISOString(), at: now.toISOString() };
  await kvSet(sleutel, rec);
  return true;
}

/** De keuze van deze werker voor deze klus (voor de klus-pagina); null als er niets staat of bij een storing. */
export async function leesAutoIntrekken(userId: string, shiftId: string): Promise<IntrekRecord | null> {
  try {
    const rec = await kvGet<unknown>(intrekSleutel(userId, shiftId));
    return isIntrekRecord(rec) ? rec : null;
  } catch {
    return null;
  }
}

/** Zoveel keuzes leest één ronde hooguit (in pagina's van 500); de rest volgt de ronde erna. */
const MAX_PER_RONDE = 5000;
const PAGINA = 500;

export interface IntrekUitslag {
  ingetrokken: number;
  opgeruimd: number;
}

/**
 * Trek de reacties in waarvan het gekozen moment bereikt is en die nog open staan. Een keuze waarvan de klus weg is,
 * of waarvan het moment voorbij is terwijl de reactie al niet meer open stond (uitgekozen, afgewezen, zelf
 * ingetrokken, vervallen), wordt opgeruimd.
 */
export async function trekReactiesAutomatischIn(now = new Date()): Promise<IntrekUitslag> {
  const uit: IntrekUitslag = { ingetrokken: 0, opgeruimd: 0 };

  // alle keuzes (ISO-tijden sorteren als tekst, dus "9999" pakt ze allemaal), per pagina op sleutel
  const records: { key: string; rec: IntrekRecord }[] = [];
  let na = "";
  while (records.length < MAX_PER_RONDE) {
    const pagina = await kvFindDue<unknown>(INTREK_VOORVOEGSEL, "intrekOm", "9999-12-31T23:59:59.999Z", na, PAGINA);
    for (const r of pagina) {
      if (isIntrekRecord(r.value)) records.push({ key: r.key, rec: r.value });
      else {
        await kvDelete(r.key);
        uit.opgeruimd += 1;
      }
    }
    if (pagina.length < PAGINA) break;
    na = pagina[pagina.length - 1]?.key ?? na;
  }
  if (!records.length) return uit;

  // het moment opnieuw uit de huidige begintijd: een verzette klus schuift mee
  const shifts = await prisma.shift.findMany({
    where: { id: { in: [...new Set(records.map((r) => r.rec.shiftId))] } },
    select: { id: true, title: true, startsAt: true },
  });
  const klus = new Map(shifts.map((s) => [s.id, s]));
  const aanDeBeurt: { key: string; rec: IntrekRecord; title: string }[] = [];
  for (const { key, rec } of records) {
    const shift = klus.get(rec.shiftId);
    if (!shift) {
      // de klus is weg: de keuze heeft geen zin meer
      if (await kvVerwijderAlsVeld(key, "at", rec.at)) uit.opgeruimd += 1;
    } else if (intrekkenAanDeBeurt(rec.keuze, shift.startsAt, now)) {
      aanDeBeurt.push({ key, rec, title: shift.title });
    }
  }
  if (!aanDeBeurt.length) return uit;

  const open = new Map(
    (await listCounterOffers(5000)).filter((o) => o.status === "pending").map((o) => [`${o.userId}:${o.shiftId}`, o.id]),
  );
  for (const { key, rec, title } of aanDeBeurt) {
    // claimen: alleen wie de keuze nog precies zo aantreft, trekt in (twee rondes tegelijk, of de werker koos net opnieuw)
    if (!(await kvVerwijderAlsVeld(key, "at", rec.at))) continue;
    // staat de reactie niet (meer) open, dan verandert er niets; alleen de keuze is opgeruimd
    const ingetrokken = await trekReactieIn(rec.userId, rec.shiftId, open.get(`${rec.userId}:${rec.shiftId}`));
    if (!ingetrokken) {
      uit.opgeruimd += 1;
      continue;
    }
    uit.ingetrokken += 1;
    await sendLocalizedPush([rec.userId], (t) => ({
      title: t.autoIngetrokkenTitle,
      body: t.autoIngetrokkenBody(title),
      data: { type: "SHIFT", url: `/dashboard/klussen/${rec.shiftId}`, tag: `auto-ingetrokken-${rec.shiftId}` },
      ttlSeconds: 12 * 3600,
    })).catch((err: unknown) => {
      logger.warn("push automatisch ingetrokken mislukt", { error: err instanceof Error ? err.message : String(err) });
      return 0;
    });
  }
  return uit;
}
