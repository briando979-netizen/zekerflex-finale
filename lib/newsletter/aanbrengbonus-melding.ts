import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { featureEnabled } from "@/lib/flags";
import { kvDelete, kvGet, kvGetMany, kvSet, kvSetIfAbsent } from "@/lib/storage/kv";
import { sendMail } from "@/lib/mail";
import { mailCategoryForKind } from "@/lib/mail/categories";
import { mailAllowed } from "@/lib/mail/prefs";
import { mailTaalVoorWerker } from "@/lib/mail/taal";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { aanbrengbonusEmail, aanbrengbonusOnderwerpNl, aanbrengbonusVoorbeeldTekstNl } from "@/lib/mail/werker/aanbrengbonus";
import { aanbrengbonusMailTaal } from "@/lib/newsletter/aanbrengbonus-teksten";
import { accountOptOutToken, afgemeldeAdressen } from "@/lib/newsletter/audience";
import { getCampaign, saveCampaign } from "@/lib/newsletter/store";
import { leesEigenTest } from "@/lib/admin/eigen-test";
import { isEigenTestAccount } from "@/lib/admin/eigen-test-kern";
import { isInternAdres } from "@/lib/admin/eigen-test-regel";
import { AANBRENGBONUS_VLAG } from "@/lib/rewards/aanbrengbonus";
import { aanbrengLink } from "@/lib/rewards/aanbrengbonus-server";

// ---------------------------------------------------------------------------
// Eenmalig (16 dec 2026, eigenaar: "stuur elke gebruiker in zijn taal dat ze € 30 kunnen verdienen door bedrijven te laten
// aanmelden bij ZekerFlex, en dat ze betaald krijgen als dat bedrijf 8 uren heeft gedaan, en zet het als nieuwsbrief uit"):
// de aanbrengbonus (lib/rewards/aanbrengbonus.ts) als nieuwsbrief aan elke werker, in zijn app-taal, met zijn eigen link.
//
// Wie de mail krijgt: elke werker (alleen het lidmaatschap FREELANCER, met een werkersprofiel: zonder profiel telt de link niet
// mee, werkerVoorCode) met een bevestigd adres, wiens regeling aan staat. Nooit naar: een uitgeschakeld account, een test- of
// intern adres, iemand met ook een andere rol (beheer, sales, bedrijf), de privé-accounts van de eigenaar, wie zich afmeldde
// voor de nieuwsbrief (lib/newsletter/audience.ts) of voor niet-essentiële mail (lib/mail/prefs.ts), en niemand als de vlag
// "aanbrengbonus" uit staat. Aan bedrijven gaat niets: de bonus bestaat alleen voor werkers (een regeling voor bedrijven die een
// bedrijf aanbrengen is er niet: lib/rewards/business.ts gaat over partnerniveaus, het oude doorverwijzen over ZekerFlex Bank).
//
// Per werker één keer (KV "nieuwsbrief-aanbrengbonus:<userId>", in ERASABLE_KV_PREFIXES), pas gemarkeerd als de mail echt weg is;
// een mail die niet aankwam krijgt nog hoogstens twee herkansingen. Hoogstens 40 per aanroep (SMTP-limiet bij TransIP), en nooit
// twee aanroepen tegelijk (een slot). De verzending staat als één campagne in de nieuwsbriefgeschiedenis (Beheer → Nieuwsbrief),
// bijgewerkt per aanroep. Droog: alleen aantallen, er gaat niets uit en er wordt niets bewaard. Geen namen of adressen in het
// antwoord of het logboek.
// ---------------------------------------------------------------------------

export const AANBRENG_MAIL_PREFIX = "nieuwsbrief-aanbrengbonus:";
export const AANBRENG_MAIL_SLOT = "nieuwsbrief-aanbrengbonus-slot";
/** De ene campagne in de nieuwsbriefgeschiedenis voor de hele reeks. */
export const AANBRENG_CAMPAGNE_ID = "aanbrengbonus-16dec2026";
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
  | "geen-werkersprofiel"
  | "eigen-test"
  | "afgemeld"
  | "voorkeur"
  | "vlag-uit";

export const SLA_OVER_REDENEN: readonly SlaOverReden[] = [
  "uitgeschakeld",
  "niet-bevestigd",
  "testadres",
  "andere-rol",
  "geen-werkersprofiel",
  "eigen-test",
  "afgemeld",
  "voorkeur",
  "vlag-uit",
];

export interface AanbrengMailTelling {
  /** de vlag "aanbrengbonus" staat uit: er gaat niets uit */
  vlagUit: boolean;
  /** er loopt al een aanroep: deze deed niets */
  bezig: boolean;
  /** accounts met een werkersrol */
  werkers: number;
  overgeslagen: number;
  /** waarom overgeslagen: afgemeld = nieuwsbrief of afmeldlink, voorkeur = niet-essentiële mail uit, testadres = test- of intern adres */
  redenen: Record<SlaOverReden, number>;
  /** kreeg de mail al */
  alGemeld: number;
  /** de mail kwam na het maximum aantal pogingen nog steeds niet aan: laten we met rust */
  opgegeven: number;
  /** nog te mailen (inclusief herkansingen) */
  teMelden: number;
  /** per taal van de mail (een machinetaal telt als Engels): droog alle te melden werkers, anders die van deze aanroep */
  talen: Record<string, number>;
  verstuurd: number;
  /** niet aangekomen of geen link te maken: komt in een volgende aanroep nog een keer aan de beurt */
  nietBereikt: number;
  /** de mailserver onderdrukte hem (adres dat terugkaatste, of net afgemeld) */
  onderdrukt: number;
  overgebleven: number;
  /** de id van de campagne in Beheer → Nieuwsbrief, als deze aanroep hem bijwerkte */
  campagne: string | null;
}

export function legeTelling(): AanbrengMailTelling {
  return {
    vlagUit: false,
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
  heeftWerkersprofiel: boolean;
  rollen: readonly string[];
}): SlaOverReden | null {
  if (u.disabledAt) return "uitgeschakeld";
  if (!u.emailVerifiedAt) return "niet-bevestigd";
  if (isReservedTestAddress(u.email) || isInternAdres(u.email)) return "testadres";
  if (u.rollen.length === 0 || !u.rollen.every((r) => r === "FREELANCER")) return "andere-rol";
  if (!u.heeftWerkersprofiel) return "geen-werkersprofiel";
  return null;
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

const merkSleutel = (userId: string): string => `${AANBRENG_MAIL_PREFIX}${userId}`;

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

/** Afgemeld voor de nieuwsbrief of de afmeldlink, de voorkeur voor niet-essentiële mail uit, of de vlag uit voor deze werker. */
async function afgewezenDoorVoorkeur(u: { id: string; email: string }, afgemeld: ReadonlySet<string>, categorie: string): Promise<SlaOverReden | null> {
  if (afgemeld.has(u.email.trim().toLowerCase())) return "afgemeld";
  if (!(await mailAllowed(u.email, categorie).catch(() => true))) return "voorkeur";
  // de pagina zelf kijkt per werker naar de vlag (app/dashboard/aanbrengbonus/page.tsx): een knop naar een pagina die doorverwijst is geen mail
  if (!(await featureEnabled(AANBRENGBONUS_VLAG, { userId: u.id }))) return "vlag-uit";
  return null;
}

/** Het slot tegen twee aanroepen tegelijk: true als wij hem hebben. */
async function neemSlot(nu: number): Promise<boolean> {
  const merk = { at: new Date(nu).toISOString() };
  if (await kvSetIfAbsent(AANBRENG_MAIL_SLOT, merk)) return true;
  const bestaand = await kvGet<{ at?: string }>(AANBRENG_MAIL_SLOT);
  const sinds = bestaand?.at ? Date.parse(bestaand.at) : Number.NaN;
  if (Number.isFinite(sinds) && nu - sinds < SLOT_MS) return false;
  await kvSet(AANBRENG_MAIL_SLOT, merk);
  return true;
}

/** Zet de stand van de reeks in de nieuwsbriefgeschiedenis: één campagne, bijgewerkt per aanroep. */
async function werkCampagneBij(delta: { verstuurd: number; nieuweFouten: number; hersteld: number }): Promise<string | null> {
  try {
    const bestaand = await getCampaign(AANBRENG_CAMPAGNE_ID);
    const delivered = (bestaand?.delivered ?? 0) + delta.verstuurd;
    const failed = Math.max(0, (bestaand?.failed ?? 0) + delta.nieuweFouten - delta.hersteld);
    const campagne = await saveCampaign(
      {
        subject: aanbrengbonusOnderwerpNl(),
        bodyText: aanbrengbonusVoorbeeldTekstNl(),
        sentById: "systeem",
        sentByEmail: "systeem",
        recipients: delivered + failed,
        delivered,
        failed,
        audience: "Werkers (eenmalige mail over de aanbrengbonus)",
      },
      { id: AANBRENG_CAMPAGNE_ID, ...(bestaand?.at ? { at: bestaand.at } : {}) },
    );
    return campagne.id;
  } catch (err) {
    logger.warn("aanbrengbonus-nieuwsbrief: campagne niet bijgewerkt", { soort: err instanceof Error ? err.name : "onbekend" });
    return null;
  }
}

export async function meldAanbrengbonus(opts: { verstuur: boolean; nu?: number }): Promise<AanbrengMailTelling> {
  const nu = opts.nu ?? Date.now();
  const uit = legeTelling();
  // de regeling staat uit: geen link, geen koppeling, geen bonus; dan ook geen mail erover
  if (!(await featureEnabled(AANBRENGBONUS_VLAG))) {
    uit.vlagUit = true;
    return uit;
  }
  if (opts.verstuur && !(await neemSlot(nu))) {
    uit.bezig = true;
    return uit;
  }
  try {
    await bepaalEnVerstuur(opts.verstuur, nu, uit);
  } finally {
    if (opts.verstuur) await kvDelete(AANBRENG_MAIL_SLOT).catch(() => undefined);
  }
  return uit;
}

async function bepaalEnVerstuur(verstuur: boolean, nu: number, uit: AanbrengMailTelling): Promise<void> {
  const rijen = await prisma.user.findMany({
    where: { memberships: { some: { role: "FREELANCER" } } },
    select: {
      id: true,
      email: true,
      fullName: true,
      emailVerifiedAt: true,
      disabledAt: true,
      freelancerProfile: { select: { id: true } },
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
        heeftWerkersprofiel: Boolean(u.freelancerProfile),
        rollen: u.memberships.map((m) => m.role as string),
      }) ?? (isEigenTestAccount(eigenTest, { userId: u.id, tenantIds: u.memberships.map((m) => m.tenantId) }) ? "eigen-test" : null);
    if (reden) {
      uit.redenen[reden] += 1;
      uit.overgeslagen += 1;
    } else {
      kandidaten.push(u);
    }
  }

  // 2. wie hem al kreeg, wie zich afmeldde, wie zijn voorkeur uit zette
  const merken = await leesMerken(kandidaten.map((u) => u.id));
  const afgemeld = await afgemeldeAdressen();
  const categorie = mailCategoryForKind("nieuwsbrief");
  const teDoen: Doel[] = [];
  for (const u of kandidaten) {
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

  const telTaal = async (id: string): Promise<ReturnType<typeof aanbrengbonusMailTaal>> => {
    const t = aanbrengbonusMailTaal(await mailTaalVoorWerker(id));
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
      const taal = aanbrengbonusMailTaal(await mailTaalVoorWerker(k.id));
      uit.talen[taal] = (uit.talen[taal] ?? 0) + 1;
      const link = await aanbrengLink(k.id);
      if (!link) {
        await markeerMislukt(k);
        continue;
      }
      const res = await sendMail(aanbrengbonusEmail({ email: k.email, fullName: k.fullName, link, afmeldToken: accountOptOutToken(k.email.trim().toLowerCase()), taal }));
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
      logger.warn("aanbrengbonus-nieuwsbrief: mail mislukt", { soort: err instanceof Error ? err.name : "onbekend", afgeleverd });
      if (!afgeleverd) await markeerMislukt(k);
    }
  }
  if (uit.verstuurd + uit.nietBereikt + uit.onderdrukt > 0) {
    uit.campagne = await werkCampagneBij({ verstuurd: uit.verstuurd, nieuweFouten, hersteld });
  }
}
