// ---------------------------------------------------------------------------
// Wie ziet wat op /partner (29 dec 2026). Puur, zodat de test dezelfde regels gebruikt als de pagina.
//   eigen     — een verkoper ziet zijn eigen dashboard, met werkende knoppen (zoals altijd)
//   voorbeeld — een platformbeheerder ziet het met verzonnen gegevens, alleen-lezen
//   verkoper  — een platformbeheerder kijkt mee bij een echte verkoper, alleen-lezen
//   geen      — de uitleg "dit is voor sales partners"
// Een gevraagde verkoper telt alleen voor een platformbeheerder en alleen als die persoon echt op de lijst staat.
// ---------------------------------------------------------------------------

/** de waarde van ?verkoper= voor de voorbeeldgegevens */
export const VOORBEELD = "voorbeeld";

export type KijkKeuze = { soort: "eigen" } | { soort: "voorbeeld" } | { soort: "verkoper"; id: string } | { soort: "geen" };

export function kijkKeuze(o: { ingelogd: string | null; beheerder: boolean; verkoper: boolean; gevraagd: string | undefined; verkopers: readonly string[] }): KijkKeuze {
  if (!o.ingelogd) return { soort: "geen" };
  if (!o.beheerder) return o.verkoper ? { soort: "eigen" } : { soort: "geen" };
  if (o.gevraagd === undefined) return o.verkoper ? { soort: "eigen" } : { soort: "voorbeeld" };
  if (o.verkoper && o.gevraagd === o.ingelogd) return { soort: "eigen" };
  return o.verkopers.includes(o.gevraagd) ? { soort: "verkoper", id: o.gevraagd } : { soort: "voorbeeld" };
}
