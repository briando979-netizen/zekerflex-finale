import { WERKRUIMTES, WERKRUIMTE_INFO } from "@/lib/werkgever/werkruimte";

// ---------------------------------------------------------------------------
// Beheer → Dashboards bekijken (29 dec 2026, eigenaar: "het sales dashboard wil ik ook zien als beheerder, en alle andere
// dashboards"). De ene lijst van dashboards die ZekerFlex heeft, met hoe een platformbeheerder ze ziet. Puur bestand;
// tests/admin-dashboards.test.ts bewaakt dat elk adres bestaat en dat geen dashboard ontbreekt.
// ---------------------------------------------------------------------------

export type DashboardKaartId = "werker" | "bedrijf" | "uitzend" | "verkoper" | "klantenservice" | "buitendienst" | "os" | "apps";

export interface DashboardKaart {
  id: DashboardKaartId;
  naam: string;
  voorWie: string;
  adres: string;
  /** wat de beheerder moet weten voor hij klikt */
  letOp: string;
}

export const DASHBOARD_KAARTEN: readonly DashboardKaart[] = [
  {
    id: "werker",
    naam: "Werkersapp",
    voorWie: "Voor zzp'ers en uitzendkrachten die klussen zoeken en uren indienen.",
    adres: "/dashboard/klussen",
    letOp: "Je kijkt mee met het account van een echte voorbeeld-werker. Alleen-lezen, hooguit twee uur.",
  },
  {
    id: "bedrijf",
    naam: "Bedrijfsdashboard (personeel inhuren)",
    voorWie: "Voor bedrijven die klussen plaatsen, uren goedkeuren en facturen zien.",
    adres: "/werkgever",
    letOp: "Je kijkt mee met een echt bedrijfsaccount. Alleen-lezen, hooguit twee uur.",
  },
  {
    id: "uitzend",
    naam: "Uitzendbureau",
    voorWie: "Voor uitzendpartners: aanvragen, uitzendkrachten en uren voor de verloning.",
    adres: "/werkgever/uitzend",
    letOp: "Alleen te zien bij een bedrijf dat uitzendpartner is. Alleen-lezen, hooguit twee uur.",
  },
  {
    id: "verkoper",
    naam: "Verkoopdashboard",
    voorWie: "Voor verkopers die nieuwe bedrijven aanbrengen.",
    adres: "/partner",
    letOp: "Eerst met verzonnen voorbeeldgegevens; bovenaan kies je een echte verkoper. Je kunt niets wijzigen.",
  },
  {
    id: "klantenservice",
    naam: "Klantenservice",
    voorWie: "Voor wie vragen van werkers en bedrijven beantwoordt.",
    adres: "/admin/klantenservice-inbox",
    letOp: "Dit is de echte inbox, geen voorbeeld: wat je verstuurt, gaat echt de deur uit.",
  },
  {
    id: "buitendienst",
    naam: "Buitendienst",
    voorWie: "Voor wie bedrijven bezoekt en die bezoeken vastlegt.",
    adres: "/sales",
    letOp: "Met je eigen inlog: je ziet alleen je eigen bezoeken, en de knoppen werken echt.",
  },
  {
    id: "os",
    naam: "ZekerFlex OS",
    voorWie: "Het bureaublad met alle apps bij elkaar.",
    adres: "/os",
    letOp: "Je ziet de versie voor de beheerder, niet die van een werker of bedrijf.",
  },
  {
    id: "apps",
    naam: "Onze apps",
    voorWie: "Boodschappen, Eten, Go en de Shop, elk met een eigen beheer.",
    adres: "/admin/apps",
    letOp: "Dit opent het overzicht met de ingang naar elke app.",
  },
];

export const kaartVan = (id: DashboardKaartId): DashboardKaart => DASHBOARD_KAARTEN.find((k) => k.id === id)!;

/** De bedrijfsdashboards die er niet meer zijn (lib/werkgever/werkruimte.ts): eerlijk noemen, geen knop. */
export const VERVALLEN_BEDRIJFSDASHBOARDS: readonly string[] = WERKRUIMTES.filter((w) => w !== "personeel").map((w) => WERKRUIMTE_INFO[w].naam);
