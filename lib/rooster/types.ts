// ---------------------------------------------------------------------------
// Koppeling met roostersoftware (30 nov 2026, bouwopdracht "koppeling roostersoftware → ZekerFlex"): een open dienst in het
// rooster van een werkgever (Shiftbase, later Eitje en Dyflexis) wordt met één klik (of vanzelf) een ZekerFlex-klus; de
// aangenomen werker gaat terug het rooster in en na goedkeuring ook de uren. De rest van ZekerFlex kent alleen deze
// afspraak (RoosterAdapter), nooit het systeem erachter. Puur bestand: geen prisma, kv of netwerk.
// ---------------------------------------------------------------------------

/** de vlag die de hele koppeling aan of uit zet (lib/flags; standaard uit tot een test met een echt Shiftbase-account) */
export const ROOSTER_VLAG = "rooster-koppeling";

export const ROOSTER_PROVIDERS = ["shiftbase", "eitje", "dyflexis"] as const;
export type RoosterProvider = (typeof ROOSTER_PROVIDERS)[number];

/** de naam van elk systeem zoals de werkgever hem kent (het label "Uit Shiftbase") */
export const ROOSTER_NAMEN: Record<RoosterProvider, string> = { shiftbase: "Shiftbase", eitje: "Eitje", dyflexis: "Dyflexis" };

export const isRoosterProvider = (v: unknown): v is RoosterProvider => typeof v === "string" && (ROOSTER_PROVIDERS as readonly string[]).includes(v);

/** Wat de werkgever invult om te koppelen (per systeem anders; nooit in een log of foutmelding). */
export interface RoosterCredentials {
  /** API-sleutel of token */
  token: string;
}

export interface Verbinding {
  provider: RoosterProvider;
  credentials: RoosterCredentials;
  /** het account aan de kant van het roostersysteem, als het systeem dat teruggeeft */
  account: { id: string; naam: string } | null;
}

export interface ExterneVestiging {
  id: string;
  naam: string;
}

export interface ExterneFunctie {
  id: string;
  naam: string;
}

/** Een open (onbezette) dienst in het rooster. */
export interface ExterneDienst {
  /** de sleutel van de dienst in het roostersysteem (extern_dienst_id) */
  id: string;
  vestigingId: string;
  functieId: string | null;
  /** zoals het rooster de functie noemt (hulp in het scherm als de functie nog niet gekoppeld is) */
  functieNaam: string | null;
  /** ISO-tijdstip met zone */
  start: string;
  eind: string;
  pauzeMinuten: number;
  /** vrije omschrijving uit het rooster */
  omschrijving: string | null;
  /** hoeveel mensen de dienst nog nodig heeft (minstens 1) */
  aantal: number;
  /** herkenning van een wijziging: het wijzigtijdstip uit het rooster, of anders een vingerafdruk van de velden */
  versie: string;
  /** eigen sleutels van het roostersysteem die de adapter later weer nodig heeft (afdeling, team, datum, …) */
  bron: Record<string, string>;
}

/** Wie er in het rooster komt te staan. Alleen wat het rooster nodig heeft (geen BSN, geen adres). */
export interface RoosterWerker {
  zekerflexId: string;
  naam: string;
  email: string | null;
  telefoon: string | null;
}

export interface RoosterUren {
  /** ISO-tijdstippen van het gewerkte begin en eind */
  start: string;
  eind: string;
  pauzeMinuten: number;
  /** de goedgekeurde, te betalen minuten */
  minuten: number;
}

export type Resultaat = { ok: true; melding?: string; externId?: string } | { ok: false; melding: string; tijdelijk: boolean };

export type Gebeurtenis = { soort: "dienst.gewijzigd" | "dienst.verwijderd" | "dienst.nieuw"; externDienstId: string | null; accountId: string | null };

/** Een fout van het roostersysteem. `tijdelijk`: opnieuw proberen heeft zin (429, 5xx, netwerk). Nooit met het token erin. */
export class RoosterFout extends Error {
  readonly tijdelijk: boolean;
  readonly status: number | null;
  constructor(melding: string, opts: { tijdelijk: boolean; status?: number | null }) {
    super(melding);
    this.name = "RoosterFout";
    this.tijdelijk = opts.tijdelijk;
    this.status = opts.status ?? null;
  }
}

export interface RoosterAdapter {
  provider: RoosterProvider;
  /** zoals de werkgever het systeem kent, bv. "Shiftbase" */
  naam: string;
  /** controleert de gegevens en geeft de verbinding terug; gooit RoosterFout als de sleutel niet klopt */
  verbind(credentials: RoosterCredentials): Promise<Verbinding>;
  haalVestigingen(v: Verbinding): Promise<ExterneVestiging[]>;
  haalFuncties(v: Verbinding): Promise<ExterneFunctie[]>;
  /** de open diensten tussen `vanaf` en `tot` */
  haalOpenDiensten(v: Verbinding, vanaf: Date, tot: Date): Promise<ExterneDienst[]>;
  /**
   * Een dienst met onze werkers opnieuw bekijken (ook als hij niet meer open is): null = verwijderd. `plekken` zijn de
   * sleutels die wijsWerkerToe teruggaf. Optioneel.
   */
  haalDienst?(v: Verbinding, dienst: ExterneDienst, plekken: string[]): Promise<ExterneDienst | null>;
  /**
   * Zet de ZekerFlex-werker op de oorspronkelijke dienst in het rooster. `plek`: de sleutel van een eerdere toewijzing voor
   * deze werkplek (de werker wisselt, de plek blijft). Geeft in `externId` de sleutel van de plek terug.
   */
  wijsWerkerToe(v: Verbinding, dienst: ExterneDienst, werker: RoosterWerker, plek: string | null): Promise<Resultaat>;
  /** de werker kan niet meer: de plek in het rooster weer vrijgeven of als "zoekt een vervanger" markeren. Optioneel. */
  trekWerkerTerug?(v: Verbinding, dienst: ExterneDienst, plek: string): Promise<Resultaat>;
  /** zet de goedgekeurde uren terug in het rooster, als het systeem dat toestaat */
  schrijfUrenTerug(v: Verbinding, dienst: ExterneDienst, uren: RoosterUren, werker: RoosterWerker, plek: string | null): Promise<Resultaat>;
  /** een webhook van het systeem vertalen naar gebeurtenissen. Optioneel. */
  verwerkWebhook?(payload: unknown): Gebeurtenis[];
}

/** Hoe ver vooruit we kijken (bouwopdracht §4): de komende 14 dagen. */
export const VOORUIT_DAGEN = 14;
