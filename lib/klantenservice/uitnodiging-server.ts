import { MEDEWERKERS_ANTWOORD, maakUitnodiger } from "@/lib/medewerkers/uitnodiging-server";
import { KLANTENSERVICE_ROL, KLANTENSERVICE_UITNODIGINGEN_SLEUTEL } from "@/lib/klantenservice/model";
import { zetKlantenservice } from "@/lib/klantenservice/store";

// Beheer → Klantenservice → Medewerkers → "Medewerker uitnodigen": de gedeelde motor (lib/medewerkers/uitnodiging-server.ts)
// met de gegevens van de klantenservice. De link in de mail gaat naar /uitnodiging/klantenservice; met een account naar
// /klantenservice.
export const klantenserviceUitnodiger = maakUitnodiger({
  id: "klantenservice",
  wachtlijstSleutel: KLANTENSERVICE_UITNODIGINGEN_SLEUTEL,
  uitnodigingPad: "/uitnodiging/klantenservice",
  dashboardPad: "/klantenservice",
  antwoordAan: MEDEWERKERS_ANTWOORD,
  tekst: KLANTENSERVICE_ROL,
  zet: (userId, aan, door, nu) => zetKlantenservice(userId, aan, door, nu),
});
