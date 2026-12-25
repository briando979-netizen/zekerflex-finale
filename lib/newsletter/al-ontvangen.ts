// Nieuwsbrief opnieuw versturen zonder iemand dubbel te mailen (25 dec 2026). Die avond brak een uitrol de verzending af na
// 396 van de 416 mails: het scherm zei "Versturen mislukt.", en nog eens versturen zou 396 mensen een tweede keer mailen.
// Daarom slaat de verzending (app/api/admin/nieuwsbrief/send) wie dezelfde mail kort geleden al kreeg over. Puur: de
// database-kant staat in al-ontvangen-db.ts.

/** Hoe ver terug een afgeleverde nieuwsbrief met hetzelfde onderwerp telt als "al gehad". Een vast onderwerp dat weken later
 *  terugkomt ("Nieuws van ZekerFlex") gaat dus gewoon weer naar iedereen. */
export const AL_ONTVANGEN_DAGEN = 3;

/** Eén afgeleverde mail aan één adres: het adres (klein, zonder spaties) plus het onderwerp zoals die ontvanger het kreeg. */
export const ontvangenSleutel = (email: string, onderwerp: string): string => `${email.trim().toLowerCase()}\n${onderwerp.trim()}`;

/** Een regel uit het mail-log: `to` is een lijst, maar oudere regels kunnen één tekst hebben. */
export function sleutelsVanLog(rij: { naar: unknown; onderwerp: string | null }): string[] {
  if (!rij.onderwerp) return [];
  const adressen = Array.isArray(rij.naar) ? rij.naar : [rij.naar];
  return adressen.filter((a): a is string => typeof a === "string" && a.includes("@")).map((a) => ontvangenSleutel(a, rij.onderwerp ?? ""));
}

/** De ontvangers die de mail nog niet hebben, en hoeveel er overgeslagen zijn. */
export function zonderAlOntvangen<T extends { email: string }>(
  targets: readonly T[],
  onderwerpVoor: (t: T) => string,
  ontvangen: ReadonlySet<string>,
): { nog: T[]; overgeslagen: number } {
  const nog = targets.filter((t) => !ontvangen.has(ontvangenSleutel(t.email, onderwerpVoor(t))));
  return { nog, overgeslagen: targets.length - nog.length };
}
