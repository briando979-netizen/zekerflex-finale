import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { Notice, PageHead } from "@/components/admin/kit";
import { MedewerkersRechten } from "@/components/admin/MedewerkersRechten";
import { medewerkersOverzicht } from "@/lib/medewerkers/overzicht";

export const dynamic = "force-dynamic";

// Beheer → Mensen & bedrijven → Medewerkers & rechten (29 dec 2026): één plek voor wie welk dashboard mag openen, en om
// een nieuwe medewerker een account met inlog te geven (lib/medewerkers).
export default async function MedewerkersPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Medewerkers en rechten zijn alleen voor platformbeheerders." />;
  }
  const overzicht = await medewerkersOverzicht().catch(() => null);

  return (
    <div className="space-y-4">
      <PageHead
        title="Medewerkers & rechten"
        subtitle="Hier zie je welke medewerker welk dashboard mag openen, en zet je dat aan of uit. Een nieuwe medewerker nodig je uit per mail; hij kiest zelf zijn wachtwoord."
        actions={
          <Link href="/admin/sollicitaties" className="a-button text-xs">
            Sollicitaties
          </Link>
        }
      />
      {overzicht ? <MedewerkersRechten begin={overzicht} /> : <Notice tone="warn">De lijst kon nu niet worden geladen. Probeer het straks opnieuw.</Notice>}
    </div>
  );
}
