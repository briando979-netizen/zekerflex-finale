import { randomUUID } from "node:crypto";
import { kvDelete, kvGet, kvGetMany, kvListValues, kvSet, kvSetIfAbsent, kvVervangAlsVeld } from "@/lib/storage/kv";
import { AppError } from "@/lib/errors";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import {
  DAGPLAFOND,
  binnenPlafond,
  doelStatus,
  isUitnodiging,
  isVeiligId,
  leesPlafond,
  leesVerwijzingen,
  magUitnodigen,
  plafondNa,
  voegVerwijzingToe,
  volgendeStatus,
  type GeweigerdReden,
  type Uitnodiging,
  type UitnodigingActie,
} from "@/lib/uitnodigingen/kern";

// ---------------------------------------------------------------------------
// Persoonlijke uitnodigingen voor een klus (9 dec 2026, regels: lib/uitnodigingen/kern.ts), in de KeyValueStore zoals de
// tegenbiedingen (lib/offers/store.ts) en de vervangingen (lib/replacements/store.ts). Drie soorten sleutels:
//   klus-uitnodiging:klus:<shiftId>:<werker>  het record, één per klus en werker (alle uitnodigingen van een klus = dit
//                                             voorvoegsel met de klus); de werker achteraan, dus wisbaar via ERASABLE_KV_ACHTERAAN
//   klus-uitnodiging:werker:<werker>          de lijst per werker ({ id, shiftId }, nieuwste eerst), in ERASABLE_KV_PREFIXES
//   klus-uitnodiging:plafond:<tenantId>       de dagteller van een bedrijf (geen persoonsgegevens)
// Bij inzage en wissen gaan de eerste twee mee met het account van de werker (lib/privacy/user-kv.ts).
// ---------------------------------------------------------------------------

const klusSleutel = (shiftId: string, userId: string) => `klus-uitnodiging:klus:${shiftId}:${userId}`;
const werkerSleutel = (userId: string) => `klus-uitnodiging:werker:${userId}`;
const plafondSleutel = (tenantId: string) => `klus-uitnodiging:plafond:${tenantId}`;

const GEWEIGERD_TEKST: Record<GeweigerdReden, string> = {
  "al-open": "Deze werker is al uitgenodigd voor deze klus.",
  afgewezen: "Deze werker heeft deze uitnodiging al afgeslagen.",
  gereageerd: "Deze werker heeft al op deze klus gereageerd.",
};

/** Een fout met een vaste code in details.fout, zodat het scherm van het bedrijf hem in zijn eigen taal toont. */
function geweigerd(reden: GeweigerdReden): AppError {
  return new AppError("CONFLICT", GEWEIGERD_TEKST[reden], 409, { fout: reden });
}

function eisIds(...ids: string[]): void {
  if (!ids.every(isVeiligId)) throw AppError.validation("Ongeldige klus of werker.");
}

async function leesRecord(shiftId: string, userId: string): Promise<Uitnodiging | null> {
  const raw = await kvGet<unknown>(klusSleutel(shiftId, userId));
  return isUitnodiging(raw) && raw.shiftId === shiftId && raw.werkerUserId === userId ? raw : null;
}

async function leesLijst(userId: string) {
  return leesVerwijzingen(await kvGet<unknown>(werkerSleutel(userId)));
}

/**
 * Een nieuwe uitnodiging, na de controles van het bedrijf (lib/uitnodigingen/bedrijf.ts). Bewaakt hier zelf: het dagplafond
 * van het bedrijf (429) en hooguit één open uitnodiging per klus en werker (409, ook als twee verzoeken tegelijk komen: het
 * record wordt alleen geschreven als het er nog niet is, of als het nog op "ingetrokken" staat).
 */
export async function maakUitnodiging(
  input: { shiftId: string; tenantId: string; werkerUserId: string; doorUserId: string },
  nu = new Date(),
): Promise<Uitnodiging> {
  eisIds(input.shiftId, input.tenantId, input.werkerUserId);
  const dag = amsterdamDayKey(nu);
  const stand = leesPlafond(await kvGet<unknown>(plafondSleutel(input.tenantId)));
  if (!binnenPlafond(stand, dag)) {
    throw AppError.rateLimited(`Je hebt vandaag al ${DAGPLAFOND} werkers uitgenodigd. Morgen kan het weer.`, 3600, DAGPLAFOND);
  }

  const sleutel = klusSleutel(input.shiftId, input.werkerUserId);
  const besluit = magUitnodigen(await leesRecord(input.shiftId, input.werkerUserId));
  if (besluit.soort === "geweigerd") throw geweigerd(besluit.reden);

  const rec: Uitnodiging = {
    id: randomUUID().replace(/-/g, "").slice(0, 16),
    shiftId: input.shiftId,
    tenantId: input.tenantId,
    werkerUserId: input.werkerUserId,
    doorUserId: input.doorUserId,
    op: nu.toISOString(),
    status: "open",
  };
  const geschreven = besluit.soort === "nieuw" ? await kvSetIfAbsent(sleutel, rec) : await kvVervangAlsVeld(sleutel, "status", besluit.vorige, rec);
  // iemand anders was net eerder (dubbel geklikt, twee tabbladen): die uitnodiging staat er al
  if (!geschreven) throw geweigerd("al-open");

  await kvSet(werkerSleutel(input.werkerUserId), voegVerwijzingToe(await leesLijst(input.werkerUserId), { id: rec.id, shiftId: rec.shiftId }));
  await kvSet(plafondSleutel(input.tenantId), plafondNa(stand, dag));
  return rec;
}

/**
 * Zet een open uitnodiging om (reageren, afwijzen, intrekken). Alleen vanuit "open" (atomisch: twee acties tegelijk geven er
 * één). Staat hij al op de status van deze actie, dan is dat goed (dubbel geklikt). Anders null.
 */
async function zetStatus(shiftId: string, userId: string, actie: UitnodigingActie, id?: string): Promise<Uitnodiging | null> {
  const rec = await leesRecord(shiftId, userId);
  if (!rec || (id !== undefined && rec.id !== id)) return null;
  if (rec.status === doelStatus(actie)) return rec;
  const nieuw = volgendeStatus(rec.status, actie);
  if (!nieuw) return null;
  const bijgewerkt: Uitnodiging = { ...rec, status: nieuw };
  return (await kvVervangAlsVeld(klusSleutel(shiftId, userId), "status", "open", bijgewerkt)) ? bijgewerkt : null;
}

/** Alle uitnodigingen bij één klus (elke status), nieuwste eerst: de stand voor het bedrijf. */
export async function uitnodigingenBijKlus(shiftId: string): Promise<Uitnodiging[]> {
  eisIds(shiftId);
  const rijen = await kvListValues<unknown>(`klus-uitnodiging:klus:${shiftId}:`, 500);
  return rijen.filter(isUitnodiging).filter((u) => u.shiftId === shiftId).sort((a, b) => (a.op < b.op ? 1 : -1));
}

/** De uitnodiging van één werker bij elk van deze klussen (alleen wat er is), voor de kiezer van het bedrijf. */
export async function uitnodigingenVanWerkerBij(shiftIds: string[], userId: string): Promise<Map<string, Uitnodiging>> {
  eisIds(userId);
  const ids = shiftIds.filter(isVeiligId);
  const rijen = await kvGetMany<unknown>(ids.map((s) => klusSleutel(s, userId)));
  const uit = new Map<string, Uitnodiging>();
  for (const s of ids) {
    const r = rijen.get(klusSleutel(s, userId));
    if (isUitnodiging(r) && r.shiftId === s && r.werkerUserId === userId) uit.set(s, r);
  }
  return uit;
}

/**
 * Wat er in de lijst van de werker staat: de records (elke status) en de klussen in de lijst waarvan het record ontbreekt
 * (`wees`, om op te ruimen). Bekijkt de klussen zelf niet; dat doet lib/dashboard/my-work.ts.
 */
export async function uitnodigingenVanWerker(userId: string): Promise<{ records: Uitnodiging[]; wees: string[] }> {
  eisIds(userId);
  const lijst = await leesLijst(userId);
  if (!lijst.length) return { records: [], wees: [] };
  const rijen = await kvGetMany<unknown>(lijst.map((v) => klusSleutel(v.shiftId, userId)));
  const records: Uitnodiging[] = [];
  const wees: string[] = [];
  for (const v of lijst) {
    const r = rijen.get(klusSleutel(v.shiftId, userId));
    if (isUitnodiging(r) && r.shiftId === v.shiftId && r.werkerUserId === userId) records.push(r);
    else wees.push(v.shiftId);
  }
  return { records, wees };
}

/** "Nee, bedankt" van de werker: alleen zijn eigen uitnodiging (uit zijn eigen lijst), en alleen als die nog open staat. */
export async function wijsUitnodigingAf(userId: string, id: string): Promise<Uitnodiging | null> {
  if (!isVeiligId(userId) || !isVeiligId(id)) return null;
  const v = (await leesLijst(userId)).find((x) => x.id === id);
  return v ? zetStatus(v.shiftId, userId, "afwijzen", id) : null;
}

/** Het bedrijf trekt de open uitnodiging van deze werker bij deze klus in (de klus is al van het bedrijf, bedrijf.ts). */
export async function trekUitnodigingIn(shiftId: string, werkerUserId: string): Promise<Uitnodiging | null> {
  eisIds(shiftId, werkerUserId);
  return zetStatus(shiftId, werkerUserId, "intrekken");
}

/**
 * De werker reageerde op de klus (app/dashboard/klussen/actions.ts): een open uitnodiging voor die klus staat dan op
 * "gereageerd". Fail-open: een storing in de opslag mag het reageren nooit tegenhouden, dus deze functie gooit nooit.
 */
export async function markeerUitnodigingGereageerd(userId: string, shiftId: string): Promise<void> {
  try {
    if (!isVeiligId(userId) || !isVeiligId(shiftId)) return;
    await zetStatus(shiftId, userId, "reageren");
  } catch {
    // de reactie zelf is al gelukt; de uitnodiging verdwijnt dan bij het lezen (Mijn klussen ziet de reactie)
  }
}

/**
 * Lui opruimen bij het lezen van Mijn klussen: `weg` = klussen die nooit meer terugkomen (record en regel in de lijst weg),
 * `gereageerd` = klussen waarop de werker langs een andere weg al reageerde. Gooit nooit: een volgende keer opnieuw.
 */
export async function ruimUitnodigingenOp(userId: string, opties: { weg: string[]; gereageerd: string[] }): Promise<void> {
  try {
    if (!isVeiligId(userId)) return;
    for (const shiftId of opties.gereageerd.filter(isVeiligId)) await zetStatus(shiftId, userId, "reageren");
    const weg = new Set(opties.weg.filter(isVeiligId));
    if (!weg.size) return;
    await Promise.all([...weg].map((s) => kvDelete(klusSleutel(s, userId))));
    // de lijst vlak voor het schrijven opnieuw gelezen, zodat een uitnodiging van net niet wegvalt
    const lijst = await leesLijst(userId);
    const over = lijst.filter((v) => !weg.has(v.shiftId));
    if (over.length !== lijst.length) await kvSet(werkerSleutel(userId), over);
  } catch {
    // lui opruimen: de volgende keer opnieuw
  }
}
