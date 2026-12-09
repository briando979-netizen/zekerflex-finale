// Eigenaar-taak (10 dec 2026): de aanbrengbonus (lib/rewards/aanbrengbonus.ts). Eén taak per verdiende bonus (overmaken en
// markeren als uitbetaald) en één per twijfelgeval (beoordelen). ZekerFlex maakt niets vanzelf over. De stand komt uit het
// record zelf (auto): "markeer als uitbetaald" in Beheer → Aanbrengbonus vinkt de taak af, afvinken in Te doen niet.
// Puur: de regels komen uit alleAanbrengingen() (lib/rewards/aanbrengbonus-server.ts).

import type { OwnerTodo } from "@/lib/admin/owner-todos";
import { AANBRENGBONUS_CENTEN, DREMPEL_MINUTEN, REDEN_NL, UITBETAAL_DAGEN, bedragTekst, uiterlijkUitbetalen, type AanbrengReden, type AanbrengStatus } from "@/lib/rewards/aanbrengbonus";

export interface AanbrengTodoRegel {
  tenantId: string;
  bedrijf: string;
  werkerNaam: string;
  status: AanbrengStatus;
  redenen: readonly AanbrengReden[];
  centen?: number | undefined;
  verdiendOp?: string | undefined;
  uitbetaaldOp?: string | undefined;
  uitbetaaldDoorNaam?: string | undefined;
}

/** Hoe lang een uitbetaalde bonus nog als afgevinkte taak blijft staan. */
export const AFGEVINKT_DAGEN = 30;

const datum = (iso: string) => new Date(iso).toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" });
const PAGINA = "Beheer → Klantenservice → Aanbrengbonus";

export function aanbrengTodos(regels: readonly AanbrengTodoRegel[], nu: Date): OwnerTodo[] {
  const uit: OwnerTodo[] = [];
  const grens = nu.getTime() - AFGEVINKT_DAGEN * 86_400_000;
  for (const r of regels) {
    const bedrag = bedragTekst(r.centen ?? AANBRENGBONUS_CENTEN);
    const betaal = (done: boolean, doneNote?: string): OwnerTodo => ({
      id: `aanbreng:${r.tenantId}`,
      group: "Geld & bank",
      title: `Maak ${bedrag} aanbrengbonus over aan ${r.werkerNaam} (${r.bedrijf})`,
      why: `${r.bedrijf} meldde zich aan via de link van ${r.werkerNaam} en heeft ${DREMPEL_MINUTEN / 60} goedgekeurde uren${r.verdiendOp ? ` (verdiend op ${datum(r.verdiendOp)})` : ""}. De voorwaarden beloven uitbetaling binnen ${UITBETAAL_DAGEN} dagen${r.verdiendOp ? `, dus uiterlijk ${datum(uiterlijkUitbetalen(r.verdiendOp))}` : ""}. ZekerFlex maakt het nooit vanzelf over.`,
      how: [
        `Open de werker in Beheer → Gebruikers en maak ${bedrag} over naar zijn rekeningnummer (omschrijving: aanbrengbonus ${r.bedrijf}).`,
        `Klik daarna in ${PAGINA} op "Markeer als uitbetaald": dan staat de datum en wie het deed vast en vinkt deze taak zichzelf af.`,
        "Leg de betaling vast in de boekhouding; vraag je boekhouder of je hem moet opgeven bij de Belastingdienst.",
      ],
      auto: true,
      done,
      ...(doneNote ? { doneNote } : {}),
    });
    if (r.status === "verdiend") uit.push(betaal(false));
    else if (r.status === "uitbetaald" && r.uitbetaaldOp && new Date(r.uitbetaaldOp).getTime() >= grens) {
      uit.push(betaal(true, `uitbetaald: gemarkeerd door ${r.uitbetaaldDoorNaam ?? "beheer"} op ${datum(r.uitbetaaldOp)}`));
    } else if (r.status === "beoordelen") {
      uit.push({
        id: `aanbreng:${r.tenantId}`,
        group: "Geld & bank",
        title: `Beoordeel de aanbrengbonus van ${r.werkerNaam} (${r.bedrijf})`,
        why: `${r.bedrijf} heeft ${DREMPEL_MINUTEN / 60} goedgekeurde uren, maar ZekerFlex twijfelt: ${r.redenen.map((x) => REDEN_NL[x]).join("; ") || "onbekend"}. De werker ziet "we kijken het na".`,
        how: [`Kijk in ${PAGINA} naar het bedrijf en de werker, en kies "Toekennen" (de werker krijgt een bericht) of "Afwijzen".`],
        auto: true,
        done: false,
      });
    }
  }
  return uit;
}
