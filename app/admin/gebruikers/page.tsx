import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { resolvePeriod } from "@/lib/admin/period";
import { usersInsights, type PersonKind } from "@/lib/admin/insights/people";
import { duurNl, verwijderdeAccounts, type VerwijderdDoor } from "@/lib/admin/insights/verwijderd";
import { ERASED_EMAIL_DOMAIN } from "@/lib/privacy/anonymize";
import { count, dateNl, percentOf, timeAgoNl } from "@/lib/admin/format";
import { Funnel, KpiStrip, NameCell, PageHead, Panel, PeriodTabs, Pill, StackBar, type Tone } from "@/components/admin/kit";
import { Chart, DataTable, type TableRow } from "@/components/admin/kit-client";
import { getUserAvatars } from "@/lib/profile/store";
import { avatarUrlFor } from "@/lib/profile/card";
import { FreelancerTableWrapper } from "@/components/admin/FreelancerTableWrapper";
import { IdOpnieuwBeoordelen } from "@/components/admin/IdOpnieuwBeoordelen";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = {
  FREELANCER: "Flexwerker",
  LOCAL_MANAGER: "Vestigingsmanager",
  HQ_ADMIN: "Bedrijfsbeheerder",
  DISPUTE_MANAGER: "Dispuutmanager",
  PLATFORM_ADMIN: "Platformbeheerder",
  SALES: "Sales",
};

const KYC: Record<string, { label: string; tone: Tone }> = {
  VERIFIED: { label: "Geverifieerd", tone: "trust" },
  PENDING: { label: "In beoordeling", tone: "warn" },
  NOT_STARTED: { label: "Niet gestart", tone: "neutral" },
  REJECTED: { label: "Afgewezen", tone: "crit" },
  EXPIRED: { label: "Verlopen", tone: "crit" },
};

const DOOR_LABEL: Record<VerwijderdDoor, string> = { zelf: "Zelf", beheer: "Beheer", systeem: "Automatisch" };
const SOORT_LABEL: Record<PersonKind, string> = { flexwerker: "Flexwerker", opdrachtgever: "Opdrachtgever", beheerder: "Beheerder", overig: "Overig" };

const KIND_LABEL: Record<PersonKind, string> = {
  flexwerker: "Flexwerkers",
  opdrachtgever: "Opdrachtgevers",
  beheerder: "Beheerders",
  overig: "Overig",
};

export default async function GebruikersPage(props: { searchParams: Promise<{ periode?: string; verwijderd?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Het gebruikersoverzicht is alleen voor platformbeheerders." />;
  }
  const { periode, verwijderd: verwijderdParam } = await props.searchParams;
  const period = resolvePeriod(periode);
  // Gewiste accounts staan standaard nergens op deze pagina (29 nov, eigenaar: "te zichtbaar");
  // de knop bovenaan (?verwijderd=1) toont het paneel, het kerncijfer en hun rijen in de lijst.
  const toonWeg = verwijderdParam === "1";
  const [d, weg] = await Promise.all([usersInsights(period, { verwijderdTonen: toonWeg }), toonWeg ? verwijderdeAccounts(period) : null]);
  const isVerwijderd = (email: string) => email.endsWith(`@${ERASED_EMAIL_DOMAIN}`);
  // profielfoto's in de lijst (KV profile-user:<id>); een storing geeft gewoon initialen
  const avatars = await getUserAvatars(d.rows.map((u) => u.id)).catch(() => ({}) as Record<string, string>);

  const rows: TableRow[] = d.rows.map((u) => {
    const role = u.memberships.map((m) => `${ROLE_LABEL[m.role] ?? m.role}${m.tenant.type === "PLATFORM" ? "" : ` · ${m.tenant.name}`}`).join(", ") || "Geen rol";
    const kyc = KYC[u.kycStatus] ?? { label: u.kycStatus, tone: "neutral" as const };
    const verwijderd = isVerwijderd(u.email);
    const status = verwijderd ? "verwijderd" : u.disabledAt ? "geblokkeerd" : u.emailVerifiedAt ? "actief" : "onbevestigd";
    const postalCode = u.freelancerProfile?.homePostalCode ?? "";
    return {
      id: u.id,
      href: `/admin/gebruikers/${u.id}`,
      search: `${u.fullName} ${u.email} ${u.phone ?? ""} ${role} ${postalCode}`,
      filters: { kind: u.kind, kyc: u.kycStatus, status, postalCode },
      cells: {
        name: <NameCell name={u.fullName} sub={u.email} href={`/admin/gebruikers/${u.id}`} fotoUrl={avatarUrlFor(u.id, Boolean(avatars[u.id]))} />,
        role: <span className="block max-w-[16rem] truncate" title={role}>{role}</span>,
        kyc: <Pill tone={kyc.tone}>{kyc.label}</Pill>,
        last: u.lastLoginAt ? timeAgoNl(u.lastLoginAt) : "Nooit",
        since: dateNl(u.createdAt),
        location: postalCode ? <span className="text-xs text-muted">{postalCode}</span> : <span className="text-xs text-muted">—</span>,
        status: verwijderd ? (
          <Pill tone="neutral">Verwijderd</Pill>
        ) : u.disabledAt ? (
          <Pill tone="crit">Geblokkeerd</Pill>
        ) : u.emailVerifiedAt ? (
          <Pill tone="ok">Actief</Pill>
        ) : (
          <Pill tone="warn">E-mail onbevestigd</Pill>
        ),
      },
      sort: { name: u.fullName, role, kyc: kyc.label, last: u.lastLoginAt?.getTime() ?? null, since: u.createdAt.getTime(), status },
      csv: { name: `${u.fullName} <${u.email}>`, role, kyc: kyc.label, location: postalCode, last: u.lastLoginAt?.toISOString() ?? "", since: u.createdAt.toISOString(), status },
    };
  });

  const wegRijen: TableRow[] = (weg?.rijen ?? []).map((w) => {
    const soort = SOORT_LABEL[w.soort];
    const door = DOOR_LABEL[w.door];
    return {
      id: w.id,
      href: `/admin/gebruikers/${w.id}`,
      search: `${soort} ${door} ${w.reden ?? ""}`,
      filters: { door: w.door, soort: w.soort },
      cells: {
        wanneer: w.verwijderdOp ? dateNl(w.verwijderdOp) : "Onbekend",
        wie: <NameCell name={soort} sub={`Account ${w.id.slice(-6)}`} href={`/admin/gebruikers/${w.id}`} />,
        lid: duurNl(w.dagenLid),
        actief: w.laatstIngelogd ? dateNl(w.laatstIngelogd) : "Nooit",
        diensten: w.soort === "flexwerker" ? count(w.diensten) : "—",
        door: <Pill tone="neutral">{door}</Pill>,
        reden: w.reden ?? <span className="text-[var(--a-mute)]">Niet opgegeven</span>,
      },
      sort: { wanneer: w.verwijderdOp?.getTime() ?? null, wie: soort, lid: w.dagenLid, actief: w.laatstIngelogd?.getTime() ?? null, diensten: w.diensten, door, reden: w.reden ?? "" },
      csv: { wanneer: w.verwijderdOp?.toISOString() ?? "", wie: soort, lid: w.dagenLid === null ? "" : String(w.dagenLid), actief: w.laatstIngelogd?.toISOString() ?? "", diensten: String(w.diensten), door, reden: w.reden ?? "" },
    };
  });

  // wachtende eigen ID-controles (lib/onboarding/id-opnieuw-server.ts); een storing laat het blok gewoon weg
  const wachtend = await prisma.identityVerification
    .count({ where: { provider: "AI_LOCAL", decisionStatus: "in_review", status: "PENDING", user: { kycStatus: "PENDING" } } })
    .catch(() => 0);

  // Thuisbasis van de flexwerkers voor het straalfilter (de client rekent zelf).
  const locaties: Record<string, { lat: number; lon: number }> = {};
  for (const u of d.rows) {
    const lat = u.freelancerProfile?.homeLatitude;
    const lon = u.freelancerProfile?.homeLongitude;
    if (u.kind === "flexwerker" && typeof lat === "number" && typeof lon === "number") locaties[u.id] = { lat, lon };
  }

  return (
    <div className="space-y-4">
      <PageHead
        title="Gebruikers"
        subtitle="Iedereen met een account: flexwerkers, opdrachtgevers en beheerders."
        actions={
          <>
            <Link
              href={toonWeg ? `/admin/gebruikers?periode=${period.days}` : `/admin/gebruikers?periode=${period.days}&verwijderd=1`}
              scroll={false}
              aria-pressed={toonWeg}
              className="a-button text-xs"
            >
              {toonWeg ? "Verwijderde accounts verbergen" : "Verwijderde accounts tonen"}
            </Link>
            <PeriodTabs period={period} basePath="/admin/gebruikers" extra={toonWeg ? { verwijderd: "1" } : {}} />
          </>
        }
      />

      <KpiStrip
        items={[
          { label: "Alle gebruikers", value: count(d.total), hint: d.blocked > 0 ? `${d.blocked} geblokkeerd` : "Niemand geblokkeerd" },
          { label: "Flexwerkers", value: count(d.flexCount), hint: `${percentOf(d.kycVerified, d.flexCount)}% geverifieerd` },
          { label: "Opdrachtgevers", value: count(d.employerCount) },
          { label: "Nieuw", value: count(d.newCount), delta: d.newDelta, spark: d.signupSeries, hint: `in ${period.label}` },
          { label: "Actief", value: count(d.active), delta: d.activeDelta, hint: `ingelogd in ${period.label}` },
          ...(weg ? [{ label: "Verwijderd", value: count(weg.inPeriode), hint: `in ${period.label} · ${count(weg.totaal)} in totaal` }] : []),
        ]}
      />

      {wachtend > 0 ? (
        <Panel title="ID-controles die op een mens wachten" subtitle="Haal ze nog eens door de automaat met de regels van nu: eerst een proef, dan pas goedkeuren.">
          <IdOpnieuwBeoordelen wachtend={wachtend} />
        </Panel>
      ) : null}

      {weg ? (
        <Panel
          flush
          title="Verwijderde accounts"
          subtitle={`${count(weg.totaal)} in totaal${weg.afgekapt ? " (de nieuwste 500 hieronder)" : ""}. Naam, e-mail en telefoon zijn gewist zoals de wet (AVG) vereist; wat de wet laat bewaren, zoals uren en facturen, zie je op de detailpagina.`}
        >
          <DataTable
            columns={[
              { key: "wanneer", label: "Verwijderd op" },
              { key: "wie", label: "Wat voor gebruiker" },
              { key: "lid", label: "Lid geweest", hideOnMobile: true },
              { key: "actief", label: "Laatst ingelogd", hideOnMobile: true },
              { key: "diensten", label: "Diensten gewerkt", hideOnMobile: true },
              { key: "door", label: "Verwijderd door" },
              { key: "reden", label: "Reden", hideOnMobile: true },
            ]}
            rows={wegRijen}
            searchPlaceholder="Zoek op soort, door wie of reden"
            csvName="verwijderde-accounts"
            defaultSort={{ key: "wanneer", dir: "desc" }}
            filters={[
              { key: "door", label: "Door", chips: true, options: (["zelf", "beheer", "systeem"] as const).map((value) => ({ value, label: DOOR_LABEL[value] })) },
              { key: "soort", label: "Soort", options: (["flexwerker", "opdrachtgever", "beheerder", "overig"] as const).map((value) => ({ value, label: SOORT_LABEL[value] })) },
            ]}
            emptyText="Nog niemand heeft zijn account verwijderd."
          />
        </Panel>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Aanmeldingen" subtitle={`Nieuwe accounts, laatste ${period.label}`}>
          <Chart
            title="Nieuwe accounts per type"
            kind="bars"
            unit="count"
            labels={d.labels}
            series={[
              { label: "Flexwerkers", values: d.flexSeries, slot: 1 },
              { label: "Opdrachtgevers", values: d.employerSeries, slot: 3 },
            ]}
            height={230}
            emptyText="Geen aanmeldingen in deze periode."
          />
        </Panel>
        <Panel title="Van aanmelding naar werk" subtitle="Flexwerkers, sinds het begin">
          <Funnel stages={d.funnel} />
        </Panel>
      </div>

      <Panel title="Identiteitscontrole" subtitle="Stand van alle flexwerkers">
        <StackBar segments={d.kyc} format={count} emptyText="Nog geen flexwerkers." />
      </Panel>

      <Panel
        flush
        title="Alle gebruikers"
        subtitle={d.capped ? "De nieuwste 2.000 accounts" : `${count(d.total)} accounts`}
      >
        <FreelancerTableWrapper
          columns={[
            { key: "name", label: "Naam" },
            { key: "role", label: "Rol", hideOnMobile: true },
            { key: "kyc", label: "Identiteit" },
            { key: "location", label: "Postcode", hideOnMobile: true },
            { key: "last", label: "Laatst ingelogd", hideOnMobile: true },
            { key: "since", label: "Lid sinds", hideOnMobile: true },
            { key: "status", label: "Status", hideOnMobile: true },
          ]}
          rows={rows}
          searchPlaceholder="Zoek op naam, e-mail, postcode of bedrijf"
          csvName="gebruikers"
          defaultSort={{ key: "since", dir: "desc" }}
          filters={[
            { key: "kind", label: "Type", chips: true, options: (["flexwerker", "opdrachtgever", "beheerder"] as const).map((value) => ({ value, label: KIND_LABEL[value] })) },
            { key: "kyc", label: "Identiteit", options: Object.entries(KYC).map(([value, k]) => ({ value, label: k.label })) },
            { key: "postalCode", label: "Locatie", chips: true, options: Array.from(new Set(d.rows.map(u => u.freelancerProfile?.homePostalCode ?? "").filter(Boolean))).sort().map(pc => ({ value: pc, label: pc })) },
            { key: "status", label: "Status", options: [{ value: "actief", label: "Actief" }, { value: "onbevestigd", label: "E-mail onbevestigd" }, { value: "geblokkeerd", label: "Geblokkeerd" }, ...(toonWeg ? [{ value: "verwijderd", label: "Verwijderd" }] : [])] },
          ]}
          emptyText="Er zijn nog geen gebruikers."
          locaties={locaties}
        />
      </Panel>
    </div>
  );
}
