import { featureEnabled } from "@/lib/flags";
import { getDict } from "@/lib/i18n/server";
import { OpbouwfaseMelding } from "@/components/app/OpbouwfaseMelding";

// Bij werkers bestaat de balk niet meer (10 nov, eigenaar); hun teksten in lib/i18n/freelancer.ts zijn op 22 nov 2026 weggehaald.
// De teksten voor werkgevers staan in het woordenboek (startMeldingen).

/**
 * Balk bovenaan het startscherm van /werkgever (sinds 22 nov 2026 niet meer op elke
 * werkgeverspagina; bij werkers staat hij sinds 10 nov niet) zolang ZekerFlex nog niet officieel
 * live is: gegevens veilig, ideeën welkom (/opbouwfase, sinds 22 nov 2026 een omleiding naar de voorpagina). Uit te
 * zetten zonder uitrol met de flag "opbouwfase-melding" (Admin → Systeem).
 */
export async function OpbouwfaseBalk() {
  if (!(await featureEnabled("opbouwfase-melding"))) return null;
  const t = (await getDict()).startMeldingen;
  return <OpbouwfaseMelding titel={t.opbouwTitel} tekst={t.opbouwTekst} meer={t.opbouwMeer} sluit={t.opbouwSluit} />;
}
