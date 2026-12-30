import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { kvDelete, kvGet, kvGetMany, kvSet, kvSetIfAbsent } from "@/lib/storage/kv";
import { sendMail } from "@/lib/mail";
import { newsletterBroadcastEmail } from "@/lib/newsletter/mail";
import { mailCategoryForKind } from "@/lib/mail/categories";
import { mailAllowed } from "@/lib/mail/prefs";
import { mailTaalVoorWerker } from "@/lib/mail/taal";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { basisLocale } from "@/lib/i18n/config";
import { btwTipMailTekst, btwTipOnderwerpNl, btwTipVoorbeeldTekstNl } from "@/lib/newsletter/btw-tip-teksten";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { accountOptOutToken, afgemeldeAdressen } from "@/lib/newsletter/audience";
import { getCampaign, saveCampaign } from "@/lib/newsletter/store";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestAccount } from "@/lib/admin/eigen-test-kern";
import { isInternAdres } from "@/lib/admin/eigen-test-regel";

// ---------------------------------------------------------------------------
// Eenmalig (30 dec 2026, eigenaar: "maak een nieuwsbriefbericht voor alle werknemers die uitzendklussen klikten … dat je ook kan
// werken met een belastingnummer … en dat je meer klussen te zien krijgt"): de tip aan uitzendkrachten dat ze met een
// KVK-inschrijving (en het btw-nummer van de Belastingdienst, of de KOR met alleen het KVK-nummer) op de klussen voor
// zelfstandigen kunnen reageren. Tekst: lib/newsletter/btw-tip-teksten.ts, in de app-taal van de werker.
//
// Wie de mail krijgt: elke werker (alleen het lidmaatschap FREELANCER) met een bevestigd adres die als werkvorm uitzendkracht
// koos (fiscal:<userId>, workerKind) en volgens zijn geboortedatum 18 jaar of ouder is. Onder de 18 of zonder bekende
// geboortedatum: niet (een minderjarige kan zich niet zomaar bij de KVK inschrijven). Verder dezelfde uitzonderingen als de
// tariefmail (lib/newsletter/tarief-melding.ts): uitgeschakeld, test- of intern adres, een andere rol, eigen test, afgemeld,
// voorkeur voor niet-essentiële mail uit.
//
// Per werker één keer (KV "nieuwsbrief-btwtip:<userId>", in ERASABLE_KV_PREFIXES), pas gemarkeerd als de mail echt weg is; een
// mail die niet aankwam krijgt nog hoogstens twee herkansingen. Hoogstens 40 per aanroep (SMTP-limiet bij TransIP), en nooit
// twee aanroepen tegelijk (een slot). Eén campagne in Beheer → Nieuwsbrief, bijgewerkt per aanroep. Droog: alleen aantallen.
// Geen namen of adressen in het antwoord of het logboek.
// ---------------------------------------------------------------------------

export const BTW_TIP_PREFIX = "nieuwsbrief-btwtip:";
export const BTW_TIP_SLOT = "nieuwsbrief-btwtip-slot";
/** De ene campagne in de nieuwsbriefgeschiedenis voor de hele reeks. */
export const BTW_TIP_CAMPAGNE_ID = "btw-tip-30dec2026";
export const MAX_PER_RUN = 40;
/** Een mail die niet aankwam wordt nog hoogstens zo vaak geprobeerd (inclusief de eerste keer). */
export const MAX_POGINGEN = 3;
/** Een slot ouder dan dit (een aanroep die doodging) mag overgenomen worden; een aanroep duurt hooguit 5 minuten. */
const SLOT_MS = 10 * 60 * 1000;

export type SlaOverReden =
  | "uitgeschakeld"
  | "niet-bevestigd"
  | "testadres"
  | "andere-rol"
  | "eigen-test"
  | "geen-uitzendkracht"
  | "onder-18"
  | "leeftijd-onbekend"
  | "afgemeld"
  | "voorkeur";

export const SLA_OVER_REDENEN: readonly SlaOverReden[] = [
  "uitgeschakeld",
  "niet-bevestigd",
  "testadres",
  "andere-rol",
  "eigen-test",
  "geen-uitzendkracht",
  "onder-18",
  "leeftijd-onbekend",
  "afgemeld",
  "voorkeur",
];

export interface BtwTipTelling {
  /** er loopt al een aanroep: deze deed niets */
  bezig: boolean;
  /** accounts met een werkersrol */
  werkers: number;
  overgeslagen: number;
  redenen: Record<SlaOverReden, number>;
  /** kreeg de mail al */
  alGemeld: number;
  /** de mail kwam na het maximum aantal pogingen nog steeds niet aan: laten we met rust */
  opgegeven: number;
  /** nog te mailen (inclusief herkansingen) */
  teMelden: number;
  /** per taal van de mail (een machinetaal telt als Engels) */
  talen: Record<string, number>;
  verstuurd: number;
  /** niet aangekomen: komt in een volgende aanroep nog een keer aan de beurt */
  nietBereikt: number;
  /** de mailserver onderdrukte hem (adres dat terugkaatste, of net afgemeld) */
  onderdrukt: number;
  overgebleven: number;
  /** de id van de campagne in Beheer → Nieuwsbrief, als deze aanroep hem bijwerkte */
  campagne: string | null;
}

export function legeTelling(): BtwTipTelling {
  return {
    bezig: false,
    werkers: 0,
    overgeslagen: 0,
    redenen: Object.fromEntries(SLA_OVER_REDENEN.map((r) => [r, 0])) as Record<SlaOverReden, number>,
    alGemeld: 0,
    opgegeven: 0,
    teMelden: 0,
    talen: {},
    verstuurd: 0,
    nietBereikt: 0,
    onderdrukt: 0,
    overgebleven: 0,
    campagne: null,
  };
}

/** Puur: waarom dit account de mail niet krijgt (de eerste reden), of null als hij in de doelgroep valt. */
export function slaOverReden(u: {
  email: string;
  disabledAt: Date | null;
  emailVerifiedAt: Date | null;
  rollen: readonly string[];
}): SlaOverReden | null {
  if (u.disabledAt) return "uitgeschakeld";
  if (!u.emailVerifiedAt) return "niet-bevestigd";
  if (isReservedTestAddress(u.email) || isInternAdres(u.email)) return "testadres";
  if (u.rollen.length === 0 || !u.rollen.every((r) => r === "FREELANCER")) return "andere-rol";
  return null;
}

/** De werkvorm en geboortedatum uit de fiscale gegevens (fiscal:<userId>); alleen wat de doelgroep nodig heeft. */
export interface DoelgroepFiscaal {
  workerKind?: string | null;
  birthDate?: string | null;
}

/**
 * Puur: valt deze werker buiten de doelgroep van de tip? Alleen een uitzendkracht van 18 of ouder op `vandaag`
 * (een Amsterdamse dag, "YYYY-MM-DD"); een geboortedatum die we niet kunnen lezen telt als onbekend.
 */
export function doelgroepReden(f: DoelgroepFiscaal | null | undefined, vandaag: string): SlaOverReden | null {
  if (f?.workerKind !== "uitzendkracht") return "geen-uitzendkracht";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.birthDate ?? "");
  if (!m) return "leeftijd-onbekend";
  const achttien = `${String(Number(m[1]) + 18).padStart(4, "0")}-${m[2]}-${m[3]}`;
  return achttien <= vandaag ? null : "onder-18";
}

interface Merk {
  at: string;
  status: "verstuurd" | "onderdrukt" | "mislukt";
  pogingen?: number;
}

interface Doel {
  id: string;
  email: string;
  fullName: string;
  /** hoe vaak het al mislukte (0 = nog niet geprobeerd) */
  pogingen: number;
}

const merkSleutel = (userId: string): string => `${BTW_TIP_PREFIX}${userId}`;

/** De merken van deze werkers in een paar zoekopdrachten (niet één per werker). */
async function leesMerken(ids: readonly string[]): Promise<Map<string, Merk>> {
  const uit = new Map<string, Merk>();
  for (let i = 0; i < ids.length; i += 500) {
    const deel = ids.slice(i, i + 500);
    const rijen = await kvGetMany<Merk>(deel.map(merkSleutel));
    for (const id of deel) {
      const m = rijen.get(merkSleutel(id));
      if (m) uit.set(id, m);
    }
  }
  return uit;
}

/** De fiscale gegevens van deze werkers in een paar zoekopdrachten (lib/fiscal/store.ts bewaart ze als fiscal:<userId>). */
async function leesFiscaal(ids: readonly string[]): Promise<Map<string, DoelgroepFiscaal>> {
  const uit = new Map<string, DoelgroepFiscaal>();
  for (let i = 0; i < ids.length; i += 500) {
    const deel = ids.slice(i, i + 500);
    const rijen = await kvGetMany<DoelgroepFiscaal>(deel.map((id) => `fiscal:${id}`));
    for (const id of deel) {
      const f = rijen.get(`fiscal:${id}`);
      if (f) uit.set(id, f);
    }
  }
  return uit;
}

/** Afgemeld voor de nieuwsbrief of de afmeldlink, of de voorkeur voor niet-essentiële mail uit. */
async function afgewezenDoorVoorkeur(u: { email: string }, afgemeld: ReadonlySet<string>, categorie: string): Promise<SlaOverReden | null> {
  if (afgemeld.has(u.email.trim().toLowerCase())) return "afgemeld";
  if (!(await mailAllowed(u.email, categorie).catch(() => true))) return "voorkeur";
  return null;
}

/** Het slot tegen twee aanroepen tegelijk: true als wij hem hebben. */
async function neemSlot(nu: number): Promise<boolean> {
  const merk = { at: new Date(nu).toISOString() };
  if (await kvSetIfAbsent(BTW_TIP_SLOT, merk)) return true;
  const bestaand = await kvGet<{ at?: string }>(BTW_TIP_SLOT);
  const sinds = bestaand?.at ? Date.parse(bestaand.at) : Number.NaN;
  if (Number.isFinite(sinds) && nu - sinds < SLOT_MS) return false;
  await kvSet(BTW_TIP_SLOT, merk);
  return true;
}

/** Zet de stand van de reeks in de nieuwsbriefgeschiedenis: één campagne, bijgewerkt per aanroep. */
async function werkCampagneBij(delta: { verstuurd: number; nieuweFouten: number; hersteld: number }): Promise<string | null> {
  try {
    const bestaand = await getCampaign(BTW_TIP_CAMPAGNE_ID);
    const delivered = (bestaand?.delivered ?? 0) + delta.verstuurd;
    const failed = Math.max(0, (bestaand?.failed ?? 0) + delta.nieuweFouten - delta.hersteld);
    const campagne = await saveCampaign(
      {
        subject: btwTipOnderwerpNl(),
        bodyText: btwTipVoorbeeldTekstNl(),
        sentById: "systeem",
        sentByEmail: "systeem",
        recipients: delivered + failed,
        delivered,
        failed,
        audience: "Uitzendkrachten van 18 jaar en ouder (eenmalige tip: KVK, btw-nummer of KOR)",
      },
      { id: BTW_TIP_CAMPAGNE_ID, ...(bestaand?.at ? { at: bestaand.at } : {}) },
    );
    return campagne.id;
  } catch (err) {
    logger.warn("btw-tip-nieuwsbrief: campagne niet bijgewerkt", { soort: err instanceof Error ? err.name : "onbekend" });
    return null;
  }
}

export async function meldBtwTip(opts: { verstuur: boolean; nu?: number }): Promise<BtwTipTelling> {
  const nu = opts.nu ?? Date.now();
  const uit = legeTelling();
  if (opts.verstuur && !(await neemSlot(nu))) {
    uit.bezig = true;
    return uit;
  }
  try {
    await bepaalEnVerstuur(opts.verstuur, nu, uit);
  } finally {
    if (opts.verstuur) await kvDelete(BTW_TIP_SLOT).catch(() => undefined);
  }
  return uit;
}

/** De mail aan één werker, in zijn taal, met de afmeldlink voor accounthouders. */
function bouwMail(doel: Doel, taal: ReturnType<typeof basisLocale>) {
  const t = btwTipMailTekst(taal);
  const first = doel.fullName.split(" ")[0] || doel.fullName;
  const body = t.body.split("{naam}").join(first);
  const adres = doel.email.trim().toLowerCase();
  return newsletterBroadcastEmail(doel.email, accountOptOutToken(adres), t.subject, body, "account");
}

async function bepaalEnVerstuur(verstuur: boolean, nu: number, uit: BtwTipTelling): Promise<void> {
  const rijen = await prisma.user.findMany({
    where: { memberships: { some: { role: "FREELANCER" } } },
    select: {
      id: true,
      email: true,
      fullName: true,
      emailVerifiedAt: true,
      disabledAt: true,
      memberships: { select: { role: true, tenantId: true } },
    },
    orderBy: { id: "asc" },
  });
  uit.werkers = rijen.length;
  const eigenTest = await leesEigenTest();

  // 1. wie het sowieso niet krijgt (zonder opzoeking)
  const kandidaten: typeof rijen = [];
  for (const u of rijen) {
    const reden =
      slaOverReden({
        email: u.email,
        disabledAt: u.disabledAt,
        emailVerifiedAt: u.emailVerifiedAt,
        rollen: u.memberships.map((m) => m.role as string),
      }) ?? (isEigenTestAccount(eigenTest, { userId: u.id, tenantIds: u.memberships.map((m) => m.tenantId) }) ? "eigen-test" : null);
    if (reden) {
      uit.redenen[reden] += 1;
      uit.overgeslagen += 1;
    } else {
      kandidaten.push(u);
    }
  }

  // 2. alleen uitzendkrachten van 18 of ouder (fiscale gegevens, een paar zoekopdrachten)
  const fiscaal = await leesFiscaal(kandidaten.map((u) => u.id));
  const vandaag = amsterdamDayKey(nu);
  const inDoelgroep: typeof rijen = [];
  for (const u of kandidaten) {
    const reden = doelgroepReden(fiscaal.get(u.id), vandaag);
    if (reden) {
      uit.redenen[reden] += 1;
      uit.overgeslagen += 1;
    } else {
      inDoelgroep.push(u);
    }
  }

  // 3. wie hem al kreeg, wie zich afmeldde, wie zijn voorkeur uit zette
  const merken = await leesMerken(inDoelgroep.map((u) => u.id));
  const afgemeld = await afgemeldeAdressen();
  const categorie = mailCategoryForKind("nieuwsbrief");
  const teDoen: Doel[] = [];
  for (const u of inDoelgroep) {
    const merk = merken.get(u.id);
    if (merk && merk.status !== "mislukt") {
      uit.alGemeld += 1;
      continue;
    }
    if (merk && (merk.pogingen ?? 1) >= MAX_POGINGEN) {
      uit.opgegeven += 1;
      continue;
    }
    const reden = await afgewezenDoorVoorkeur(u, afgemeld, categorie);
    if (reden) {
      uit.redenen[reden] += 1;
      uit.overgeslagen += 1;
      continue;
    }
    teDoen.push({ id: u.id, email: u.email, fullName: u.fullName, pogingen: merk?.pogingen ?? (merk ? 1 : 0) });
  }
  uit.teMelden = teDoen.length;

  const telTaal = async (id: string): Promise<ReturnType<typeof basisLocale>> => {
    const t = basisLocale(await mailTaalVoorWerker(id));
    uit.talen[t] = (uit.talen[t] ?? 0) + 1;
    return t;
  };

  // droog: alleen de aantallen, ook per taal
  if (!verstuur) {
    for (let i = 0; i < teDoen.length; i += 20) await Promise.all(teDoen.slice(i, i + 20).map((k) => telTaal(k.id)));
    return;
  }

  const dezeRun = teDoen.slice(0, MAX_PER_RUN);
  uit.overgebleven = teDoen.length - dezeRun.length;
  let nieuweFouten = 0;
  let hersteld = 0;
  const markeerMislukt = async (k: Doel): Promise<void> => {
    await kvSet(merkSleutel(k.id), { at: new Date(nu).toISOString(), status: "mislukt", pogingen: k.pogingen + 1 } satisfies Merk).catch(() => undefined);
    uit.nietBereikt += 1;
    if (k.pogingen === 0) nieuweFouten += 1;
  };
  for (const k of dezeRun) {
    let afgeleverd = false;
    try {
      const taal = basisLocale(await mailTaalVoorWerker(k.id));
      uit.talen[taal] = (uit.talen[taal] ?? 0) + 1;
      const res = await sendMail(bouwMail(k, taal));
      if (res.delivered) {
        afgeleverd = true;
        uit.verstuurd += 1;
        if (k.pogingen > 0) hersteld += 1;
        await kvSet(merkSleutel(k.id), { at: new Date(nu).toISOString(), status: "verstuurd" } satisfies Merk);
      } else if (res.suppressed) {
        // een adres dat terugkaatste of zich net afmeldde: niet nog eens proberen
        uit.onderdrukt += 1;
        if (k.pogingen === 0) nieuweFouten += 1;
        await kvSet(merkSleutel(k.id), { at: new Date(nu).toISOString(), status: "onderdrukt" } satisfies Merk);
      } else {
        await markeerMislukt(k);
      }
    } catch (err) {
      // geen adres of naam in het logboek: alleen de soort fout
      logger.warn("btw-tip-nieuwsbrief: mail mislukt", { soort: err instanceof Error ? err.name : "onbekend", afgeleverd });
      if (!afgeleverd) await markeerMislukt(k);
    }
  }
  if (uit.verstuurd + uit.nietBereikt + uit.onderdrukt > 0) {
    uit.campagne = await werkCampagneBij({ verstuurd: uit.verstuurd, nieuweFouten, hersteld });
  }
}
