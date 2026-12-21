import { sendUserPush } from "@/lib/notifications/push";
import type { Vacature, VacatureReactie } from "@/lib/vacatures/regels";

// De contactpersoon van het bedrijf (wie de vacature plaatste) hoort meteen dat er een reactie is, in plaats van het pas in de app te
// zien. Een push aan een opdrachtgever blijft Nederlands. De tag begint met "vacature" (PUSH_TAG_SOORT, soort "altijd") en eindigt
// op het aantal reacties, zodat elke reactie een eigen melding is en niet de vorige vervangt.

/** `v` is de vacature NA de reactie (met de nieuwe teller). */
export async function meldNieuweReactie(v: Vacature, r: VacatureReactie): Promise<number> {
  const dicht = v.status === "gesloten";
  return sendUserPush([v.geplaatstDoor], {
    title: "Nieuwe reactie op je vacature",
    body: `${r.naam} reageerde op "${v.titel}" (reactie ${v.aantalReacties} van ${v.maxReacties}).${dicht ? " Het maximum is bereikt, de vacature is nu gesloten." : ""}`,
    data: { type: "VACATURE", url: "/werkgever/vacatures", tag: `vacature-${v.id}-${v.aantalReacties}` },
    ttlSeconds: 86_400,
  });
}
