import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { resolveTenantPlan } from "@/lib/api-plans/resolve";
import { API_PLANS } from "@/lib/api-plans/catalog";
import { isCompTenant } from "@/lib/billing/comp";
import { Panel } from "@/components/app/ui";
import { InstellingenKop } from "@/components/werkgever/InstellingenKop";
import { PlanPicker } from "@/components/app/PlanPicker";
import { WerkgeverApiKeysBoard } from "@/components/app/WerkgeverApiKeysBoard";
import { WebhooksBoard } from "@/components/werkgever/WebhooksBoard";
import { IntegrationsHub } from "@/components/werkgever/IntegrationsHub";
import { Kaart } from "@/components/werkgever/Kaart";
import { getDict } from "@/lib/i18n/server";
import { featureEnabled } from "@/lib/flags";
import { ROOSTER_VLAG } from "@/lib/rooster/types";

export const dynamic = "force-dynamic";

export default async function IntegratiesPage() {
  const principal = await requirePrincipal();
  const scope = await resolveEmployerScope(principal);
  const tenantId = scope.tenantIds[0] ?? null;
  const plan = tenantId ? await resolveTenantPlan(tenantId) : API_PLANS.free;
  const free = tenantId ? await isCompTenant(tenantId) : false;
  const rooster = (await getDict()).rooster;
  // de kaart pas tonen als de koppeling aan staat (vlag rooster-koppeling): eerder belooft hij iets wat nog niet kan
  const roosterAan = await featureEnabled(ROOSTER_VLAG).catch(() => false);

  return (
    <>
      <InstellingenKop
        title="Koppelingen & API"
        subtitle="Koppel ZekerFlex aan je agenda, boekhouding, salaris, Slack/Teams of 5.000+ apps via Zapier en Make — of bouw zelf met de API en webhooks."
      />

      <div className="mb-8">
        <h2 className="mb-3 font-display text-lg font-bold text-ink">Koppelingen zonder programmeur</h2>
        <IntegrationsHub />
        {/* roostersoftware (Shiftbase): open diensten met één klik vullen (bouwopdracht roosterkoppeling, 30 nov 2026) */}
        {roosterAan && (
        <Kaart titel={rooster.kaartTitel} uitleg={rooster.kaartTekst} className="mt-4">
          <Link href="/werkgever/rooster" className="btn-primary inline-flex min-h-11 items-center text-sm">
            {rooster.kaartKnop}
          </Link>
        </Kaart>
        )}
      </div>

      <h2 className="mb-3 font-display text-lg font-bold text-ink">Voor ontwikkelaars</h2>
      <div className="mb-8">
        <Panel title="Abonnement">
          <PlanPicker currentPlanKey={plan.key} hasOrganization={Boolean(tenantId)} free={free} />
        </Panel>
      </div>

      <Panel
        title="API-sleutels"
        subtitle="Zelf aanmaken, vernieuwen (met overgangstijd) en intrekken. Scopes zijn beperkt tot wat je huidige abonnement toestaat."
      >
        <WerkgeverApiKeysBoard allowedScopes={plan.scopes} />
      </Panel>

      <div className="mt-6">
        <h2 className="mb-3 font-display text-lg font-bold text-ink">Webhooks</h2>
        <p className="mb-4 text-sm text-neutralx-600">Laat ZekerFlex je eigen systemen (planning, salaris, boekhouding) direct seintje geven bij toewijzingen, check-ins, goedgekeurde uren, disputen en facturen.</p>
        <WebhooksBoard />
      </div>

      <p className="mt-6 text-xs text-neutralx-500">
        Volledige documentatie, voorbeeldverzoeken en de OpenAPI-spec:{" "}
        <Link href="/developers" className="font-medium text-brand-700 hover:underline">
          /developers
        </Link>
        .
      </p>
    </>
  );
}
