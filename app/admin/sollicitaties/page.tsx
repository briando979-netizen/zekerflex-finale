import { getPrincipal, hasRole } from "@/lib/auth";
import { listApplications } from "@/lib/jobs/store";
import { bucketCount, resolvePeriod, timelineKeys } from "@/lib/admin/period";
import { count } from "@/lib/admin/format";
import { BarList, KpiStrip, Notice, PageHead, Panel, PeriodTabs } from "@/components/admin/kit";
import { Chart } from "@/components/admin/kit-client";
import { ApplicationsBoard } from "@/components/admin/ApplicationsBoard";
import { KandidatenBord } from "@/components/admin/KandidatenBord";
import { lijstKandidaten } from "@/lib/sollicitaties/kandidaten";
import { voornaamVan } from "@/lib/sollicitaties/gesprek";
import { MODEL_C } from "@/lib/sales-partners/model";
import { BASE_FEE_PER_HOUR_CENTS } from "@/lib/pricing/tiers";
import { CONTACTS } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** "€ 30" of "€ 3,50": hele euro's zonder centen. */
const euro = (cents: number) => (cents % 100 === 0 ? `€ ${cents / 100}` : `€ ${(cents / 100).toFixed(2).replace(".", ",")}`);

export default async function SollicitatiesPage(props: { searchParams: Promise<{ periode?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Open sollicitaties zijn alleen voor platformbeheerders." />;
  }
  const { periode } = await props.searchParams;
  const period = resolvePeriod(periode, 90);

  // de kandidatenlijst mag de pagina nooit omver trekken: zonder lijst blijft de rest werken
  const [apps, kandidaten] = await Promise.all([listApplications(200), lijstKandidaten().catch(() => null)]);
  const inPeriod = apps.filter((a) => new Date(a.at) >= period.from);
  const withCv = apps.filter((a) => a.files.some((f) => f.kind === "cv")).length;
  const withMotivation = apps.filter((a) => a.motivationText?.trim() || a.files.some((f) => f.kind === "motivatiebrief")).length;

  const interests = new Map<string, number>();
  for (const a of apps) for (const s of a.skills) interests.set(s, (interests.get(s) ?? 0) + 1);
  const topInterests = [...interests.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div className="space-y-4">
      <PageHead
        title="Sollicitaties & medewerkers"
        subtitle="Kandidaten voor ZekerFlex zelf: het script voor het gesprek, je notities per vraag, en met één knop een account. Wie je aanneemt, staat daarna bij Medewerkers. Daaronder de open sollicitaties van de site."
        actions={<PeriodTabs period={period} basePath="/admin/sollicitaties" />}
      />

      {kandidaten ? (
        <KandidatenBord
          // een nieuwe kandidaat vanuit een open sollicitatie (hieronder) laadt de lijst opnieuw
          key={kandidaten.map((k) => k.id).join(",")}
          kandidaten={kandidaten}
          nu={new Date().toISOString()}
          vast={{
            gespreksleider: voornaamVan(principal.fullName),
            bedragPerLead: euro(MODEL_C.bonusCents),
            urenVoorLead: MODEL_C.naGewerkteUren,
            platformkostenPerUur: euro(BASE_FEE_PER_HOUR_CENTS),
            voorbeeldTien: euro(MODEL_C.bonusCents * 10),
            voorbeeldDertig: euro(MODEL_C.bonusCents * 30),
            factuurAdres: CONTACTS.uitzendbureau,
          }}
        />
      ) : (
        <Notice tone="warn">De lijst met kandidaten kon nu niet worden geladen. Probeer het straks opnieuw.</Notice>
      )}

      <KpiStrip
        items={[
          { label: "In deze periode", value: count(inPeriod.length), hint: `laatste ${period.label}`, spark: bucketCount(apps, (a) => new Date(a.at), period) },
          { label: "Totaal", value: count(apps.length), hint: "alle sollicitaties" },
          { label: "Met cv", value: count(withCv), hint: "kun je meteen bekijken" },
          { label: "Met motivatie", value: count(withMotivation), hint: "tekst of brief" },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Binnengekomen" subtitle={`Laatste ${period.label}`}>
          <Chart title="Sollicitaties per periode" kind="bars" unit="count" labels={timelineKeys(period)} series={[{ label: "Sollicitaties", values: bucketCount(apps, (a) => new Date(a.at), period) }]} height={170} emptyText="Nog geen sollicitaties in deze periode." />
        </Panel>
        <Panel title="Waar mensen interesse in hebben">
          <BarList emptyText="Nog geen interesses opgegeven." rows={topInterests.map(([label, value]) => ({ key: label, label, value, display: count(value) }))} />
        </Panel>
      </div>

      <ApplicationsBoard applications={apps} />
    </div>
  );
}
