import { randomUUID } from "node:crypto";
import { AppError } from "@/lib/errors";
import { kvDelete, kvFindByField, kvGet, kvListValues, kvSet, kvSetIfAbsent, kvVervangAlsVeld } from "@/lib/storage/kv";
import {
  REDEN_TEKST,
  VACATURE_PRIJS_CENTS,
  isDicht,
  magReageren,
  naReactie,
  naSluiten,
  valideerMotivatie,
  type NietReageren,
  type NieuweVacature,
  type ReageerFeiten,
  type Vacature,
  type VacatureReactie,
} from "@/lib/vacatures/regels";

// ---------------------------------------------------------------------------
// Vacatures per sollicitant (lib/vacatures/regels.ts heeft de regels en de uitleg). Opslag in de KeyValueStore, geen migratie
// en geen Prisma-model:
//   vacature:<id>                          de vacature met zijn teller
//   vacature-reactie:<vacatureId>:<userId> de reactie van één werker (een persoonsgegeven, zie hieronder)
//
// AVG: een reactie bevat naam, plaats, motivatie, telefoonnummer en e-mailadres van de werker, met de werker ACHTERAAN de sleutel. Het voorvoegsel
// "vacature-reactie:" staat daarom in ERASABLE_KV_ACHTERAAN (lib/privacy/user-kv.ts): het gaat mee bij inzage en bij wissen van
// het account. Een vacature zelf is van het bedrijf (tekst van het bedrijf, geen gegevens van een werker).
//
// Nog geen factuur: elke reactie legt prijsCents vast, "te factureren" volgt uit de reacties (regels.ts, teFactureren). Wist een
// werker zijn account, dan verdwijnt zijn reactie ook uit dat overzicht; het automatisch factureren (een latere stap) moet de
// factuurregel dus zelf bewaren op het moment dat hij wordt gemaakt.
//
// Gelijktijdig schrijven: de teller en de status van een vacature veranderen door reageren en sluiten. Elke wijziging na het
// plaatsen telt `versie` op en schrijft alleen als `versie` nog is wat we lazen (kvVervangAlsVeld), zodat twee werkers die op
// de laatste plek reageren nooit samen over het maximum gaan, en een sluiting nooit door een reactie wordt teruggezet.
// ---------------------------------------------------------------------------

/** Hoe vaak een wijziging opnieuw wordt geprobeerd als iemand anders er net tussen kwam. */
const POGINGEN = 6;

export interface PlaatsInvoer extends NieuweVacature {
  tenantId: string;
  geplaatstDoor: string;
}

/** Plaatst een vacature. De prijs per reactie wordt hier vastgelegd, samen met het maximum dat het bedrijf koos. */
export async function plaats(invoer: PlaatsInvoer, nu: Date = new Date()): Promise<Vacature> {
  const v: Vacature = {
    id: randomUUID().replace(/-/g, ""),
    tenantId: invoer.tenantId,
    titel: invoer.titel,
    omschrijving: invoer.omschrijving,
    plaats: invoer.plaats,
    soort: invoer.soort,
    ...(invoer.urenPerWeek !== undefined ? { urenPerWeek: invoer.urenPerWeek } : {}),
    ...(invoer.loonTekst !== undefined ? { loonTekst: invoer.loonTekst } : {}),
    status: "open",
    prijsCents: VACATURE_PRIJS_CENTS,
    maxReacties: invoer.maxReacties,
    aantalReacties: 0,
    geplaatstDoor: invoer.geplaatstDoor,
    at: nu.toISOString(),
    versie: 0,
  };
  await kvSet(`vacature:${v.id}`, v);
  return v;
}

export async function vacature(id: string): Promise<Vacature | null> {
  return kvGet<Vacature>(`vacature:${id}`);
}

/** Schrijft `nieuw` alleen als de vacature nog dezelfde versie heeft als `huidig`. Geeft het bewaarde exemplaar, of null als iemand eerder was. */
async function bewaarAlsOngewijzigd(huidig: Vacature, nieuw: Vacature): Promise<Vacature | null> {
  const bewaard: Vacature = { ...nieuw, versie: (huidig.versie ?? 0) + 1 };
  const oud = huidig.versie === undefined ? null : String(huidig.versie);
  return (await kvVervangAlsVeld(`vacature:${huidig.id}`, "versie", oud, bewaard)) ? bewaard : null;
}

/** De vacatures van dit bedrijf, de nieuwste eerst. */
export async function lijstVoorBedrijf(tenantId: string): Promise<Vacature[]> {
  const rijen = await kvFindByField<Vacature>("vacature:", "tenantId", tenantId);
  return rijen.sort((a, b) => b.at.localeCompare(a.at));
}

/** Alle vacatures die nu open staan, de nieuwste eerst (van alle bedrijven: de aanroeper filtert wat een werker mag zien). */
export async function openVacatures(): Promise<Vacature[]> {
  const rijen = await kvFindByField<Vacature>("vacature:", "status", "open");
  return rijen.filter((v) => !isDicht(v)).sort((a, b) => b.at.localeCompare(a.at));
}

/** Sluit een vacature van een van deze bedrijven. Is hij al dicht, dan komt hij ongewijzigd terug. */
export async function sluit(id: string, tenantIds: readonly string[], nu: Date = new Date()): Promise<Vacature> {
  for (let poging = 0; poging < POGINGEN; poging += 1) {
    const v = await vacature(id);
    if (!v || !tenantIds.includes(v.tenantId)) throw AppError.notFound("Deze vacature bestaat niet.");
    if (v.status === "gesloten") return v;
    const bewaard = await bewaarAlsOngewijzigd(v, naSluiten(v, nu));
    if (bewaard) return bewaard;
  }
  throw AppError.conflict("De vacature werd net gewijzigd. Probeer het opnieuw.");
}

/** De reacties op een vacature, de nieuwste eerst. */
export async function reactiesVan(vacatureId: string): Promise<VacatureReactie[]> {
  const rijen = await kvListValues<VacatureReactie>(`vacature-reactie:${vacatureId}:`, 100);
  return rijen.sort((a, b) => b.at.localeCompare(a.at));
}

/** Alle reacties van deze werker, de nieuwste eerst. */
export async function mijnReacties(userId: string): Promise<VacatureReactie[]> {
  const rijen = await kvFindByField<VacatureReactie>("vacature-reactie:", "userId", userId, 200);
  return rijen.sort((a, b) => b.at.localeCompare(a.at));
}

/** Heeft deze werker al gereageerd? */
export async function heeftGereageerd(vacatureId: string, userId: string): Promise<boolean> {
  return (await kvGet<VacatureReactie>(`vacature-reactie:${vacatureId}:${userId}`)) !== null;
}

export interface ReageerInvoer {
  vacatureId: string;
  userId: string;
  naam: string;
  plaats?: string | null | undefined;
  /** telefoonnummer en e-mailadres van de werker, zodat het bedrijf hem kan benaderen */
  telefoon?: string | null | undefined;
  email?: string | null | undefined;
  motivatie: string;
  /** de feiten over deze werker; `alGereageerd` vult reageer() zelf in */
  feiten: Omit<ReageerFeiten, "alGereageerd">;
}

export interface ReageerUitkomst {
  vacature: Vacature;
  reactie: VacatureReactie;
}

/** 412 met de reden in `details` (geen 403: CrowdSec); de werkersapp toont zijn eigen vertaling bij de reden. */
export const geweigerd = (reden: NietReageren): AppError => new AppError("PRECONDITION_FAILED", REDEN_TEKST[reden], 412, { reden });

/**
 * Een werker reageert. Alle regels staan hier op de server: de vacature moet open zijn, de werker mag niet van het eigen bedrijf
 * zijn, een compleet profiel en een goedgekeurd ID hebben en nog niet hebben gereageerd. Eén werker kan nooit twee keer op
 * dezelfde vacature reageren (kvSetIfAbsent op de sleutel van de reactie), en het maximum wordt niet overschreden: de teller gaat
 * alleen omhoog als de vacature nog is wat we lazen; is er in de tussentijd een plek vergeven, dan lezen we opnieuw.
 */
export async function reageer(invoer: ReageerInvoer, nu: Date = new Date()): Promise<ReageerUitkomst> {
  const v = await vacature(invoer.vacatureId);
  if (!v) throw AppError.notFound("Deze vacature bestaat niet meer.");
  const motivatie = valideerMotivatie(invoer.motivatie);
  if (!motivatie.ok) {
    throw AppError.validation(motivatie.reden === "kort" ? "Schrijf een iets langere motivatie." : "Je motivatie is te lang.", { reden: motivatie.reden });
  }
  const beslissing = magReageren(v, { ...invoer.feiten, alGereageerd: await heeftGereageerd(v.id, invoer.userId) });
  if (!beslissing.ok) throw geweigerd(beslissing.reden);

  const reactie: VacatureReactie = {
    vacatureId: v.id,
    userId: invoer.userId,
    naam: invoer.naam,
    ...(invoer.plaats ? { plaats: invoer.plaats } : {}),
    motivatie: motivatie.tekst,
    ...(invoer.telefoon ? { telefoon: invoer.telefoon } : {}),
    ...(invoer.email ? { email: invoer.email } : {}),
    at: nu.toISOString(),
    prijsCents: v.prijsCents,
  };
  // de plek van deze werker vastleggen: lukt dat niet, dan was hij ons voor (twee keer klikken, twee tabbladen)
  if (!(await kvSetIfAbsent(`vacature-reactie:${v.id}:${invoer.userId}`, reactie))) throw geweigerd("al-gereageerd");

  for (let poging = 0; poging < POGINGEN; poging += 1) {
    const huidig = await vacature(v.id);
    if (!huidig || isDicht(huidig)) {
      // het maximum was net bereikt (of het bedrijf sloot): deze reactie telt niet
      await kvDelete(`vacature-reactie:${v.id}:${invoer.userId}`);
      throw geweigerd("dicht");
    }
    const bewaard = await bewaarAlsOngewijzigd(huidig, naReactie(huidig, nu));
    if (bewaard) return { vacature: bewaard, reactie };
  }
  await kvDelete(`vacature-reactie:${v.id}:${invoer.userId}`);
  throw AppError.conflict("Er reageren op dit moment veel mensen tegelijk op deze vacature. Probeer het over een paar seconden opnieuw.");
}
