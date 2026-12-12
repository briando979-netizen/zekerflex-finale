import { MEDEWERKERS_ANTWOORD, maakUitnodiger } from "@/lib/medewerkers/uitnodiging-server";
import { zetSalesPartner } from "@/lib/sales-partners/store";
import { UITNODIGINGEN_SLEUTEL, VERKOPER_ROL } from "@/lib/sales-partners/verkoper-uitnodiging";

// ---------------------------------------------------------------------------
// Beheer → Sales partners → "Verkoper uitnodigen": de gedeelde motor (lib/medewerkers/uitnodiging-server.ts) met de
// gegevens van de verkoper. De link in de mail gaat naar /uitnodiging/verkoper; met een account naar /partner.
// ---------------------------------------------------------------------------

const uitnodiger = maakUitnodiger({
  id: "verkoper",
  wachtlijstSleutel: UITNODIGINGEN_SLEUTEL,
  uitnodigingPad: "/uitnodiging/verkoper",
  dashboardPad: "/partner",
  antwoordAan: MEDEWERKERS_ANTWOORD,
  tekst: VERKOPER_ROL,
  zet: (userId, aan, door, nu) => zetSalesPartner(userId, aan, door, nu),
});

export type { MedewerkerToken as VerkoperToken, UitnodigUitkomst } from "@/lib/medewerkers/uitnodiging-server";

export const tekenVerkoperToken = uitnodiger.tekenToken;
export const leesVerkoperToken = uitnodiger.leesToken;
export const verkoperUitnodigingUrl = uitnodiger.uitnodigingUrl;
export const leesVerkoperUitnodigingen = uitnodiger.leesWachtlijst;
export const nodigVerkoperUit = uitnodiger.nodigUit;
export const trekVerkoperUitnodigingIn = uitnodiger.trekIn;
export const activeerVerkoperNaAanmelden = uitnodiger.activeerNaAanmelden;
