// ---------------------------------------------------------------------------
// Gebruikersrechten van medewerkers (29 dec 2026, eigenaar: "gebruikersrechten kunnen geven en dashboards-toegang voor
// medewerkers aangeven met een account en inlog"). Eén lijst van dashboards die je per medewerker aan of uit zet, gedeeld
// door Beheer → Medewerkers & rechten, de API en de test. Volledig beheer (PLATFORM_ADMIN) staat hier bewust niet in:
// dat geef je nooit met één klik. Puur bestand (ook de browser leest het).
// ---------------------------------------------------------------------------

export const DASHBOARD_IDS = ["klantenservice", "verkoper"] as const;
export type DashboardId = (typeof DASHBOARD_IDS)[number];

export interface Dashboard {
  id: DashboardId;
  naam: string;
  /** wat je er doet, in gewone taal */
  uitleg: string;
  /** het adres van het dashboard */
  adres: string;
  voorWie: string;
  /** zo heet de persoon in de melding na het uitnodigen */
  rol: string;
}

export const DASHBOARDS: readonly Dashboard[] = [
  {
    id: "klantenservice",
    naam: "Klantenservice",
    uitleg: "Eén inbox met de chat van de website, de mail, de telefoon en de chat in de app.",
    adres: "/klantenservice",
    voorWie: "Voor wie vragen van werkers en bedrijven beantwoordt.",
    rol: "klantenservicemedewerker",
  },
  {
    id: "verkoper",
    naam: "Verkoop",
    uitleg: "Bedrijven aanmelden, uitnodigen en volgen, met de eigen vergoeding.",
    adres: "/partner",
    voorWie: "Voor wie nieuwe bedrijven binnenhaalt.",
    rol: "verkoper",
  },
];

export const dashboardVan = (id: DashboardId): Dashboard => DASHBOARDS.find((d) => d.id === id)!;

export const BEHEERDER_LABEL = "Beheerder (alles)";

export interface MedewerkerRij {
  userId: string;
  naam: string;
  email: string;
  laatsteInlog: string | null;
  beheerder: boolean;
  /** per dashboard dat aan staat: sinds wanneer (ISO, mag leeg zijn) */
  rechten: Partial<Record<DashboardId, string>>;
}

export interface OpenUitnodiging {
  email: string;
  naam: string;
  dashboard: DashboardId;
  op: string;
  gemaildOp: string;
}

export interface MedewerkersOverzicht {
  medewerkers: MedewerkerRij[];
  uitnodigingen: OpenUitnodiging[];
}

/** Wat er per gekozen dashboard van een uitnodiging terechtkwam. */
export interface UitnodigResultaat {
  dashboard: DashboardId;
  status: "partner" | "uitgenodigd" | "mislukt";
  gemaild?: boolean;
  fout?: string;
}
