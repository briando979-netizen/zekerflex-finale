// Alleen veilige links (28 dec 2026 uit lib/ontwerp/paginas.ts gehaald). Het menu (lib/ontwerp/hoofdmenu.ts) en de
// aankondigingsbalk (lib/ontwerp/balk.ts) draaien ook in de browser; met de import uit paginas.ts kwam de hele site-ontwerper
// mee in elke openbare pagina (tests/site-bundel-licht.test.ts).

const tekst = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").slice(0, max) : "");

/** Alleen veilige links: intern, https, mail of telefoon. Al het andere wordt leeg. */
export function veiligeLink(v: unknown): string {
  const s = tekst(v, 500).trim();
  if (!s) return "";
  if (/^\/(?!\/)[^\s]*$/.test(s)) return s;
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(s)) return s;
  if (/^tel:\+?[\d\s-]{6,20}$/i.test(s)) return s;
  return "";
}
