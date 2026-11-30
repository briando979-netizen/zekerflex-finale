import type { Koppeling, RoosterDienst } from "@/lib/rooster/model";
import type { ExterneDienst } from "@/lib/rooster/types";

// ---------------------------------------------------------------------------
// Wat een synchronisatie moet doen (bouwopdracht §3.2 en §3.5), als pure beslissing: de uitvoering (lib/rooster/uitvoeren.ts)
// doet het echte werk. Zo is elk geval los te testen.
//   - nieuwe open dienst                → bewaren; in de automatische modus meteen doorzetten als hij aan de regels voldoet
//   - bekende open dienst gewijzigd     → bijwerken; is hij doorgezet en heeft hij nog geen werker: de klus aanpassen
//   - dienst met een werker gewijzigd   → NIET zelf iets doen: conflict, de werkgever beslist (bestaand annuleringsbeleid)
//   - open dienst verdwenen             → vervallen; was hij doorgezet zonder werker: de klus annuleren (reageerders horen het)
//   - dienst met een werker verwijderd  → conflict, de werkgever beslist
// Puur bestand.
// ---------------------------------------------------------------------------

export type SyncActie =
  | { soort: "nieuw"; dienst: ExterneDienst; doorzetten: boolean }
  | { soort: "bijwerken"; externId: string; dienst: ExterneDienst }
  | { soort: "klusAanpassen"; externId: string; shiftId: string; dienst: ExterneDienst }
  | { soort: "doorzetten"; externId: string }
  | { soort: "vervallen"; externId: string }
  | { soort: "klusAnnuleren"; externId: string; shiftId: string }
  | { soort: "conflict"; externId: string; reden: "gewijzigd" | "verwijderd"; dienst: ExterneDienst | null }
  | { soort: "werkerSchrijven"; externId: string };

export type Regelreden = "geen-vestiging" | "geen-functie" | "te-laat" | "voorbij";

/** Voldoet de dienst aan de regels om (vanzelf) een klus te worden? Geeft de reden als dat niet zo is. */
export function regelReden(k: Pick<Koppeling, "vestigingen" | "functies" | "minUrenVoorAanvang">, d: ExterneDienst, nu: Date, automatisch: boolean): Regelreden | null {
  if (!Object.hasOwn(k.vestigingen, d.vestigingId)) return "geen-vestiging";
  if (!d.functieId || !Object.hasOwn(k.functies, d.functieId)) return "geen-functie";
  const start = Date.parse(d.start);
  if (!Number.isFinite(start) || start <= nu.getTime()) return "voorbij";
  if (automatisch && start - nu.getTime() < k.minUrenVoorAanvang * 3_600_000) return "te-laat";
  return null;
}

export interface PlanInvoer {
  koppeling: Pick<Koppeling, "modus" | "vestigingen" | "functies" | "minUrenVoorAanvang">;
  /** wat we al kennen van deze koppeling */
  bestaande: readonly RoosterDienst[];
  /** de open diensten die het rooster nu laat zien */
  open: readonly ExterneDienst[];
  /** voor een gevulde dienst: hoe hij er nu uitziet (null = verwijderd); ontbreekt hij, dan weten we het niet */
  gevuldNu: ReadonlyMap<string, ExterneDienst | null>;
  nu: Date;
}

const LOPEND = new Set(["gevuld"]);

export function planSync(p: PlanInvoer): SyncActie[] {
  const acties: SyncActie[] = [];
  const auto = p.koppeling.modus === "automatisch";
  const bekend = new Map(p.bestaande.map((d) => [d.externId, d]));
  const nuOpen = new Map(p.open.map((d) => [d.id, d]));

  for (const d of p.open) {
    const oud = bekend.get(d.id);
    if (!oud) {
      acties.push({ soort: "nieuw", dienst: d, doorzetten: auto && regelReden(p.koppeling, d, p.nu, true) === null });
      continue;
    }
    const gewijzigd = oud.dienst.versie !== d.versie;
    // de werkgever annuleerde de klus zelf: deze dienst gaat niet meer via ZekerFlex, ook niet in de automatische modus
    if (oud.handmatigGestopt) continue;
    if (oud.status === "open" || oud.status === "geannuleerd") {
      // een dienst die terugkomt of verandert: bijwerken (en in de automatische modus alsnog doorzetten)
      if (gewijzigd || oud.status === "geannuleerd") acties.push({ soort: "bijwerken", externId: d.id, dienst: d });
      if (auto && regelReden(p.koppeling, d, p.nu, true) === null) acties.push({ soort: "doorzetten", externId: d.id });
      continue;
    }
    if (oud.status === "doorgezet") {
      if (gewijzigd && oud.shiftId && tijdenAnders(d, oud.dienst)) acties.push({ soort: "klusAanpassen", externId: d.id, shiftId: oud.shiftId, dienst: d });
      continue;
    }
    // een dienst met meer plekken blijft open zolang niet alles vol is: alleen andere tijden of een andere plek zijn een conflict
    if (LOPEND.has(oud.status) && gewijzigd && tijdenAnders(d, oud.dienst)) acties.push({ soort: "conflict", externId: d.id, reden: "gewijzigd", dienst: d });
  }

  for (const oud of p.bestaande) {
    if (nuOpen.has(oud.externId)) continue;
    if (oud.status === "open") acties.push({ soort: "vervallen", externId: oud.externId });
    else if (oud.status === "doorgezet" && oud.shiftId) acties.push({ soort: "klusAnnuleren", externId: oud.externId, shiftId: oud.shiftId });
    else if (LOPEND.has(oud.status)) {
      // gevuld: hij hoort niet meer open te staan (wij vulden hem). Alleen als we hem opnieuw konden ophalen weten we meer.
      if (!p.gevuldNu.has(oud.externId)) continue;
      const nu = p.gevuldNu.get(oud.externId) ?? null;
      if (nu === null) acties.push({ soort: "conflict", externId: oud.externId, reden: "verwijderd", dienst: null });
      else if (nu.versie !== oud.dienst.versie && tijdenAnders(nu, oud.dienst)) acties.push({ soort: "conflict", externId: oud.externId, reden: "gewijzigd", dienst: nu });
    }
  }

  // een werker die nog niet in het rooster staat: opnieuw proberen
  for (const oud of p.bestaande) if (LOPEND.has(oud.status) && oud.werkers.some((w) => w.teSchrijven)) acties.push({ soort: "werkerSchrijven", externId: oud.externId });

  return acties;
}

/** Na het toewijzen verandert de versie van een dienst vaak (er staat nu iemand op); alleen andere tijden of een andere plek tellen. */
function tijdenAnders(a: ExterneDienst, b: ExterneDienst): boolean {
  return a.start !== b.start || a.eind !== b.eind || a.vestigingId !== b.vestigingId || a.pauzeMinuten !== b.pauzeMinuten;
}
