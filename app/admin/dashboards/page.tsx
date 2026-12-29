import type { ReactNode } from "react";
import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { Notice, PageHead, Panel } from "@/components/admin/kit";
import { BedrijfKijkKnop, OpenBuitenBeheer, WerkerKijkKnop } from "@/components/admin/DashboardKijken";
import { DASHBOARD_KAARTEN, VERVALLEN_BEDRIJFSDASHBOARDS, type DashboardKaart } from "@/lib/admin/dashboards";
import { getViewAsAccounts } from "@/lib/auth/view-as";
import { prisma } from "@/lib/prisma";
import { VOORBEELD } from "@/lib/sales-partners/kijkstand";
import { leesUitzendPartners } from "@/lib/uitzend/partners";
import { isUitzendPartner } from "@/lib/uitzend/partners-kern";

export const dynamic = "force-dynamic";

const WERKGEVER_ROLLEN = ["HQ_ADMIN", "LOCAL_MANAGER", "DISPUTE_MANAGER"];

/** De bedrijfsaccounts die voorbeeld mogen zijn (dezelfde regels als lib/auth/view-as.ts). */
async function bedrijfsaccounts() {
  const users = await prisma.user.findMany({
    where: {
      disabledAt: null,
      memberships: { some: { role: { in: ["HQ_ADMIN", "LOCAL_MANAGER"] } }, none: { role: { in: ["PLATFORM_ADMIN", "SALES"] } } },
    },
    select: { id: true, fullName: true, memberships: { select: { role: true, tenantId: true, tenant: { select: { name: true } } } } },
    take: 200,
  });
  return users
    .map((u) => {
      // het dashboard opent met het eerste bedrijf van het account (resolveEmployerScope)
      const eerste = u.memberships.find((m) => WERKGEVER_ROLLEN.includes(m.role));
      return { userId: u.id, tenantId: eerste?.tenantId ?? "", label: `${eerste?.tenant.name ?? "Bedrijf"} (${u.fullName})` };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "nl"));
}

// Beheer → Mensen & bedrijven → Dashboards bekijken (29 dec 2026): elk dashboard van ZekerFlex openen zoals de gebruiker
// het ziet (lib/admin/dashboards.ts).
export default async function DashboardsPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Dashboards bekijken is alleen voor platformbeheerders." />;
  }
  const [voorbeelden, bedrijven, partners] = await Promise.all([
    getViewAsAccounts().catch(() => null),
    bedrijfsaccounts().catch(() => null),
    leesUitzendPartners(),
  ]);
  const huidigBedrijf = voorbeelden?.employer?.userId ?? null;
  const uitzendBedrijven = (bedrijven ?? []).filter((b) => isUitzendPartner(partners, b.tenantId));
  const gewoon = (k: DashboardKaart): ReactNode => (
    <Link href={k.adres} className="a-button a-button-primary">
      Bekijk
    </Link>
  );

  const actie = (k: DashboardKaart): ReactNode => {
    switch (k.id) {
      case "werker":
        return (
          <div className="space-y-2">
            <p className="text-xs" style={{ color: "var(--a-mute)" }}>
              {voorbeelden?.freelancer ? `Voorbeeld-werker: ${voorbeelden.freelancer.name}.` : "Er is nog geen voorbeeld-werker ingesteld."}{" "}
              <Link href="/admin/gebruikers" className="underline">
                Andere werker kiezen
              </Link>
            </p>
            <WerkerKijkKnop naar={k.adres} />
          </div>
        );
      case "bedrijf":
        if (!bedrijven) return <Notice tone="warn" role="alert">De bedrijven konden nu niet worden geladen. Probeer het straks opnieuw.</Notice>;
        return bedrijven.length ? (
          <BedrijfKijkKnop id="bedrijf-voorbeeld" bedrijven={bedrijven} huidig={huidigBedrijf} naar={k.adres} />
        ) : (
          <Notice>Er is nog geen bedrijfsaccount om mee te kijken.</Notice>
        );
      case "uitzend":
        return uitzendBedrijven.length ? (
          <BedrijfKijkKnop id="uitzend-voorbeeld" bedrijven={uitzendBedrijven} huidig={huidigBedrijf} naar={k.adres} />
        ) : (
          <Notice>Geen voorbeeldbedrijf met dit dashboard: geen enkel bedrijfsaccount is nu uitzendpartner.</Notice>
        );
      case "verkoper":
        return (
          <OpenBuitenBeheer href={`${k.adres}?verkoper=${VOORBEELD}`} className="a-button a-button-primary">
            Bekijk
          </OpenBuitenBeheer>
        );
      case "klantenservice":
      case "buitendienst":
      case "os":
        return (
          <OpenBuitenBeheer href={k.adres} className="a-button a-button-primary">
            Bekijk
          </OpenBuitenBeheer>
        );
      case "apps":
        return gewoon(k);
    }
  };

  return (
    <div className="space-y-4">
      <PageHead
        title="Dashboards bekijken"
        subtitle="Open elk dashboard van ZekerFlex zoals de gebruiker het ziet. Bij meekijken kun je niets opslaan; bovenaan staat dan een blauwe balk om terug te gaan."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DASHBOARD_KAARTEN.map((k) => (
          <Panel key={k.id} title={k.naam} subtitle={k.voorWie}>
            <div className="space-y-3">
              <p className="text-[0.8125rem]" style={{ color: "var(--a-dim)" }}>
                {k.letOp}
              </p>
              {actie(k)}
            </div>
          </Panel>
        ))}
      </div>
      <Notice>
        De dashboards {VERVALLEN_BEDRIJFSDASHBOARDS.join(", ")} bestaan niet meer: ze zijn op 22 november uit ZekerFlex gehaald. Elk bedrijf heeft nu het dashboard personeel inhuren.
      </Notice>
    </div>
  );
}
