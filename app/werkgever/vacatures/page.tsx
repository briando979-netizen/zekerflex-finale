import { redirect } from "next/navigation";
import { hasRole, requirePrincipal } from "@/lib/auth";
import { getDict } from "@/lib/i18n/server";
import { featureEnabled } from "@/lib/flags";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { isTenantVerified } from "@/lib/company/verified";
import { bedrijfOverzicht } from "@/lib/vacatures/overzicht";
import { VACATURES_VLAG } from "@/lib/vacatures/regels";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { VacaturesBeheer } from "@/components/app/VacaturesBeheer";

export const dynamic = "force-dynamic";

// Vacatures van het bedrijf (lib/vacatures): een vaste of parttime kracht zoeken, per serieuze reactie van een werker betaalt het
// bedrijf een vast bedrag. Nederlands of Engels, zoals de rest van /werkgever. Met de vlag uit terug naar het overzicht.
// Er wordt hier nog niets gefactureerd: de pagina toont alleen wat er te factureren is (lib/vacatures/regels.ts).
export default async function WerkgeverVacaturesPage() {
  const principal = await requirePrincipal();
  if (!(await featureEnabled(VACATURES_VLAG, { userId: principal.userId }).catch(() => false))) redirect("/werkgever");
  const scope = await resolveEmployerScope(principal);
  const tenantId = scope.tenantIds[0];
  if (!tenantId) redirect("/werkgever");

  const [d, vacatures, gecontroleerd] = await Promise.all([
    getDict(),
    bedrijfOverzicht(tenantId),
    // faalt de controle zelf, dan laten we het formulier zien: de server weigert het plaatsen alsnog als het niet mag
    isTenantVerified(tenantId).catch(() => true),
  ]);
  const t = d.vacatures;
  const blokkade = !hasRole(principal, "HQ_ADMIN", "PLATFORM_ADMIN") ? "beheerder" : !gecontroleerd ? "gecontroleerd" : null;

  return (
    <>
      <PaginaKop title={t.title} subtitle={t.subtitle} />
      <div className="max-w-3xl">
        <VacaturesBeheer initieel={vacatures} blokkade={blokkade} />
      </div>
    </>
  );
}
