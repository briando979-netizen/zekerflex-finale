import type { ExterneDienst, ExterneFunctie, ExterneVestiging, RoosterProvider } from "@/lib/rooster/types";
import type { Regelreden } from "@/lib/rooster/plan";

// ---------------------------------------------------------------------------
// De gegevens van een roosterkoppeling (bouwopdracht §6). Geen nieuwe tabellen maar KV, zoals de andere koppelingen van een
// bedrijf (lib/integrations/employer-links.ts): een migratie gaat hier niet vanzelf live. Dezelfde velden en garanties:
//   rooster_koppelingen → Koppeling        sleutel rooster:koppeling:<tenantId>:<provider>
//   rooster_mappings    → Koppeling.vestigingen / Koppeling.functies
//   rooster_diensten    → RoosterDienst    sleutel rooster:dienst:<tenantId>:<provider>:<externId> (dus uniek per koppeling)
// Puur bestand.
// ---------------------------------------------------------------------------

export type KoppelModus = "handmatig" | "automatisch";

export interface FunctieKoppeling {
  /** de titel van de ZekerFlex-klus */
  titel: string;
  /** standaard uurtarief in centen (nooit onder het ZekerFlex-minimum) */
  uurtariefCents: number;
}

export interface Koppeling {
  tenantId: string;
  provider: RoosterProvider;
  /** het token, verzegeld met sealSecret (lib/security/sealed-secret.ts); nooit los opslaan of loggen */
  credentialsSealed: string;
  account: { id: string; naam: string } | null;
  modus: KoppelModus;
  /** automatisch doorzetten alleen als de dienst minstens zoveel uur in de toekomst begint */
  minUrenVoorAanvang: number;
  actief: boolean;
  /** wie koppelde: namens deze gebruiker worden klussen geplaatst (createShift) */
  verbondenDoorUserId: string;
  verbondenOp: string;
  laatstGesynchroniseerd: string | null;
  /** de laatste fout, in gewone taal (zonder token) */
  laatsteFout: string | null;
  /** externe vestiging → ZekerFlex-vestiging (Branch.id) */
  vestigingen: Record<string, string>;
  /** externe functie → titel en tarief */
  functies: Record<string, FunctieKoppeling>;
  /** de laatst opgehaalde lijsten, voor het koppelscherm */
  externeVestigingen: ExterneVestiging[];
  externeFuncties: ExterneFunctie[];
}

export type DienstStatus = "open" | "doorgezet" | "gevuld" | "gewerkt" | "geannuleerd" | "conflict";

/** Een ZekerFlex-werker op een dienst (een dienst kan meer plekken hebben). */
export interface WerkerOpDienst {
  freelancerId: string;
  naam: string;
  /** de sleutel van zijn plek in het rooster (van wijsWerkerToe); null tot het terugschrijven lukte */
  plek: string | null;
  /** het terugschrijven lukte nog niet: de volgende ronde probeert het opnieuw */
  teSchrijven: boolean;
  urenTeruggeschreven: boolean;
  /** de werker zegde af: de plek staat nog in het rooster en krijgt de volgende werker */
  vrij: boolean;
}

export interface RoosterDienst {
  tenantId: string;
  provider: RoosterProvider;
  externId: string;
  status: DienstStatus;
  /** zoals het rooster de dienst het laatst liet zien */
  dienst: ExterneDienst;
  /** de ZekerFlex-klus; leeg tot de dienst is doorgezet */
  shiftId: string | null;
  eerstGezien: string;
  bijgewerkt: string;
  /** de ZekerFlex-werkers op deze dienst (in het rooster teruggeschreven of nog te schrijven) */
  werkers: WerkerOpDienst[];
  /** waarom de dienst een conflict is (gewone taal) */
  conflict: string | null;
  /** de werkgever stopte deze dienst zelf in ZekerFlex (klus geannuleerd): nooit vanzelf opnieuw doorzetten */
  handmatigGestopt: boolean;
}

export const koppelingSleutel = (tenantId: string, provider: RoosterProvider) => `rooster:koppeling:${tenantId}:${provider}`;
export const dienstVoorvoegsel = (tenantId: string, provider: RoosterProvider) => `rooster:dienst:${tenantId}:${provider}:`;
export const dienstSleutel = (tenantId: string, provider: RoosterProvider, externId: string) => `${dienstVoorvoegsel(tenantId, provider)}${externId}`;
/** de weg terug: van een klus naar zijn dienst (met tenantId in de waarde) */
export const klusSleutel = (shiftId: string) => `rooster:klus:${shiftId}`;

export interface KlusVerwijzing {
  tenantId: string;
  provider: RoosterProvider;
  externId: string;
}

/** Een vingerafdruk van de velden van een dienst, voor een systeem dat geen wijzigtijdstip geeft. */
export function vingerafdruk(d: Omit<ExterneDienst, "versie" | "bron">): string {
  return [d.vestigingId, d.functieId ?? "", d.start, d.eind, d.pauzeMinuten, d.aantal].join("|");
}

/** De uitslag van één synchronisatieronde (ook een regel in het logboek van de koppeling). */
export interface SyncUitslag {
  opgehaald: number;
  nieuw: number;
  doorgezet: number;
  aangepast: number;
  geannuleerd: number;
  conflicten: number;
  teruggeschreven: number;
  fout: string | null;
}

/** De koppeling zoals de browser hem ziet: zonder het verzegelde token. */
export type PubliekeKoppeling = Omit<Koppeling, "credentialsSealed">;

/** Wat GET /api/werkgever/rooster teruggeeft (lib/rooster/beheer.ts overzicht). */
export interface RoosterOverzicht {
  aan: boolean;
  systemen: { provider: RoosterProvider; naam: string; beschikbaar: boolean }[];
  koppelingen: PubliekeKoppeling[];
  vestigingen: { id: string; naam: string }[];
  minUurtariefCents: number;
  diensten: (RoosterDienst & { reden: Regelreden | null })[];
  log: ({ op: string } & SyncUitslag)[];
  /** gewerkte, goedgekeurde uren van klussen uit het rooster (bouwopdracht §10.3: het bewijs voor de volgende partner) */
  urenViaKoppeling: number;
}
