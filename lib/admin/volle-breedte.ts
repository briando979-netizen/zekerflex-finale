// ---------------------------------------------------------------------------
// Beheerpagina's die de hele breedte en hoogte van het scherm nodig hebben (29 dec 2026, eigenaar over de
// klantenservice-inbox in het beheer: "die klantenservice wordt te klein"). Op zo'n pagina begint de kolom met
// pagina's dicht, vervalt het kruimelpad en is er geen maximale breedte; de opgeslagen keuze voor de kolom
// (zf-admin-collapsed) verandert daardoor niet (components/admin/AdminShell.tsx). Puur bestand.
// ---------------------------------------------------------------------------

export const VOLLE_BREEDTE: readonly string[] = ["/admin/klantenservice-inbox"];

export function isVolleBreedte(pad: string | null | undefined): boolean {
  if (!pad) return false;
  return VOLLE_BREEDTE.some((p) => pad === p || pad.startsWith(`${p}/`));
}
