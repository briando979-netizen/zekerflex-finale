import { hasRole, requirePrincipal } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { RoosterKoppeling } from "@/components/werkgever/RoosterKoppeling";

export const dynamic = "force-dynamic";

// Werkgever → Rooster (bouwopdracht roosterkoppeling, 30 nov 2026): roostersoftware koppelen en de open diensten uit het rooster
// met ZekerFlex vullen. Te bereiken via Koppelingen & API en via de klussenlijst (zodra er een koppeling is).
export default async function RoosterPagina() {
  const [dict, principal] = await Promise.all([getDict(), requirePrincipal()]);
  const t = dict.rooster;
  return (
    <>
      <PaginaKop title={t.titel} subtitle={t.uitleg} />
      <RoosterKoppeling beheerder={hasRole(principal, "HQ_ADMIN")} />
    </>
  );
}
