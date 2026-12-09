import { requirePrincipal } from "@/lib/auth";
import { BackLink } from "@/components/app/BackLink";
import { PageHeader, EmptyState } from "@/components/app/ui";
import { VorigeOpdrachtgevers } from "@/components/app/VorigeOpdrachtgevers";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { ACCOUNT_EXTRA_TEKSTEN } from "@/lib/i18n/account-extra";
import { vorigeOpdrachtgevers } from "@/lib/worker/vorige-opdrachtgevers";

export const dynamic = "force-dynamic";

// Account → Jouw profiel → Vorige opdrachtgevers (9 dec 2026): de bedrijven waar de werker via ZekerFlex heeft gewerkt, de
// meest recente eerst, met een zoekveld en eerst vijf rijen (components/app/VorigeOpdrachtgevers.tsx). De gegevens en de
// regel "gewerkt bij" staan in lib/worker/vorige-opdrachtgevers.ts (dezelfde als op de profielkaart voor bedrijven).
export default async function VorigeOpdrachtgeversPage() {
  const principal = await requirePrincipal();
  const ft = await getFreelancerDict();
  const ex = ACCOUNT_EXTRA_TEKSTEN[await getLocale()];
  const lijst = await vorigeOpdrachtgevers(principal.userId);

  // de datum van de laatste klus met jaar, in Amsterdamse tijd en de taal van de werker (zoals de beoordelingen)
  const datum = (d: Date) => d.toLocaleDateString(ft.intl, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
  const rijen = lijst.map((v) => ({ naam: v.naam, aantal: v.aantal, laatst: datum(v.laatst) }));

  return (
    <>
      <BackLink fallbackHref="/dashboard/account" label={ft.nav.account} />

      <PageHeader title={ex.vorigeTitel} subtitle={ex.vorigeUitleg} />

      {rijen.length === 0 ? (
        <EmptyState title={ex.vorigeLeegTitel} body={ex.vorigeLeegTekst} cta={{ href: "/dashboard/klussen", label: ex.vorigeLeegKnop }} />
      ) : (
        <VorigeOpdrachtgevers
          lijst={rijen}
          texts={{ zoekLabel: ex.zoekLabel, zoekPlaatshouder: ex.zoekPlaatshouder, geenResultaat: ex.geenResultaat, klussen: ex.klussen, laatst: ex.laatst, toonMeer: ex.toonMeer }}
        />
      )}
    </>
  );
}
