// De voornaam in een nieuwsbrief uit Beheer (25 dec 2026): de beheerder schrijft {voornaam} in het onderwerp of de tekst,
// en elke ontvanger krijgt daar zijn eigen voornaam. [naam], [voornaam] en {naam} werken ook, want zo staan ze vaak in
// een voorbeeldtekst. Kennen we geen bruikbare voornaam (een abonnee zonder account, een naam met cijfers of een
// e-mailadres), dan valt de plaatshouder netjes weg: "Hoi {voornaam}," wordt "Hoi,". Een voornaam bevat alleen letters,
// een apostrof of een streepje, dus er komt nooit HTML of een link in de mail. Puur: ook voor het scherm in Beheer.

export const VOORNAAM_PLAATSHOUDER = "{voornaam}";

const PLAATSHOUDER_BRON = String.raw`(?:\{\s*(?:voor)?naam\s*\}|\[\s*(?:voor)?naam\s*\])`;

/** Staat er een plaatshouder voor de voornaam in de tekst? */
export function heeftVoornaamPlaatshouder(tekst: string): boolean {
  return new RegExp(PLAATSHOUDER_BRON, "iu").test(tekst);
}

/** "jan de vries" → "Jan", "ANNE-MARIE" → "Anne-Marie", "Briando" → "Briando"; null als het geen bruikbare voornaam is. */
export function nieuwsbriefVoornaam(fullName: string | null | undefined): string | null {
  const v = (fullName ?? "").trim().split(/\s+/u)[0] ?? "";
  if (!/^\p{L}[\p{L}'’-]{1,39}$/u.test(v)) return null;
  // alles klein of alles hoofdletters: zet het netjes; een gemengde naam (McKenzie, DeShawn) blijft zoals hij is
  if (v !== v.toLowerCase() && v !== v.toUpperCase()) return v;
  return v
    .toLowerCase()
    .split("-")
    .map((deel) => deel.charAt(0).toUpperCase() + deel.slice(1))
    .join("-");
}

/** Vult de voornaam in op elke plaatshouder; zonder voornaam valt de plaatshouder weg, met de spatie ervoor. */
export function vulVoornaamIn(tekst: string, voornaam: string | null): string {
  if (voornaam) return tekst.replace(new RegExp(PLAATSHOUDER_BRON, "giu"), voornaam);
  return (
    tekst
      // vooraan een regel: "{voornaam}, fijne dagen" → "fijne dagen"
      .replace(new RegExp(String.raw`(^|\n)[ \t]*${PLAATSHOUDER_BRON}[ \t]*[,:!]?[ \t]*`, "giu"), "$1")
      // na een komma: "Fijne dagen, {voornaam}!" → "Fijne dagen!"
      .replace(new RegExp(String.raw`[ \t]*,[ \t]*${PLAATSHOUDER_BRON}`, "giu"), "")
      // na een woord: "Hoi {voornaam}," → "Hoi,"
      .replace(new RegExp(String.raw`[ \t]+${PLAATSHOUDER_BRON}`, "giu"), "")
      .replace(new RegExp(PLAATSHOUDER_BRON, "giu"), "")
  );
}
