import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { resolvePeriod } from "@/lib/admin/period";
import { weergavenData } from "@/lib/analytics/weergaven";
import { count, dateNl, timeAgoNl } from "@/lib/admin/format";
import { BarList, KpiStrip, NameCell, Notice, PageHead, Panel, PeriodTabs, Pill } from "@/components/admin/kit";
import { DataTable, type TableRow } from "@/components/admin/kit-client";

export const dynamic = "force-dynamic";

// Admin → Mensen & bedrijven → Weergaven & kliks (12 dec 2026, eigenaar: "hoeveel kan je traceren kwa bedrijven, pagina's,
// links, met de weergaven en kliks ervan ... en anders bouw het in"). Per pagina, per link, per knop, per herkomst en per
// bedrijf, uit de eigen beacon (lib/analytics/weergaven.ts). Alleen voor platformbeheerders.

const dim = { color: "var(--a-mute)" };

export default async function WeergavenPage(props: { searchParams: Promise<{ periode?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Weergaven & kliks is alleen voor platformbeheerders." />;
  }
  const { periode } = await props.searchParams;
  const period = resolvePeriod(periode, 30);
  const d = await weergavenData(period);

  const paginaRijen: TableRow[] = d.paginas.map((p) => ({
    id: p.path,
    search: p.path,
    cells: {
      pagina: <span className="break-all">{p.path}</span>,
      weergaven: count(p.weergaven),
      bezoeken: count(p.bezoeken),
      kliks: count(p.kliks),
      per100: p.klikPer100 === null ? <span style={dim}>—</span> : count(p.klikPer100),
      laatst: p.laatst ? timeAgoNl(p.laatst) : "—",
    },
    sort: { pagina: p.path, weergaven: p.weergaven, bezoeken: p.bezoeken, kliks: p.kliks, per100: p.klikPer100, laatst: p.laatst?.getTime() ?? null },
    csv: { pagina: p.path, weergaven: p.weergaven, bezoeken: p.bezoeken, kliks: p.kliks, per100: p.klikPer100, laatst: p.laatst?.toISOString() ?? "" },
  }));

  const linkRijen: TableRow[] = d.links.map((l) => ({
    id: l.doel,
    search: `${l.doel} ${l.vanaf}`,
    filters: { soort: l.extern ? "buiten" : "binnen" },
    cells: {
      link: <span className="break-all">{l.doel}</span>,
      soort: l.extern ? <Pill tone="plan">Naar buiten</Pill> : <Pill>Binnen ZekerFlex</Pill>,
      kliks: count(l.kliks),
      bezoeken: count(l.bezoeken),
      vanaf: (
        <span className="break-all">
          {l.vanaf}
          {l.paginas > 1 ? <span className="block text-xs" style={dim}>en {count(l.paginas - 1)} andere pagina&apos;s</span> : null}
        </span>
      ),
      laatst: l.laatst ? timeAgoNl(l.laatst) : "—",
    },
    sort: { link: l.doel, soort: l.extern ? 1 : 0, kliks: l.kliks, bezoeken: l.bezoeken, vanaf: l.vanaf, laatst: l.laatst?.getTime() ?? null },
    csv: { link: l.doel, soort: l.extern ? "naar buiten" : "binnen ZekerFlex", kliks: l.kliks, bezoeken: l.bezoeken, vanaf: l.vanaf, laatst: l.laatst?.toISOString() ?? "" },
  }));

  const knopRijen: TableRow[] = d.knoppen.map((k) => ({
    id: `${k.path}|${k.label}`,
    search: `${k.label} ${k.path}`,
    cells: { knop: k.label, pagina: <span className="break-all">{k.path}</span>, kliks: count(k.kliks), bezoeken: count(k.bezoeken) },
    sort: { knop: k.label, pagina: k.path, kliks: k.kliks, bezoeken: k.bezoeken },
    csv: { knop: k.label, pagina: k.path, kliks: k.kliks, bezoeken: k.bezoeken },
  }));

  const bedrijfRijen: TableRow[] = d.bedrijven.map((b) => ({
    id: b.id,
    href: `/admin/bedrijven/${b.id}`,
    search: b.naam,
    filters: { soort: b.test ? "test" : "echt", actief: b.weergaven + b.kliks > 0 ? "actief" : "stil" },
    cells: {
      naam: <NameCell name={b.naam} sub={b.test ? "Testbedrijf" : `sinds ${dateNl(b.sinds)}`} href={`/admin/bedrijven/${b.id}`} />,
      accounts: b.accounts > 0 ? `${count(b.accountsActief)} van ${count(b.accounts)}` : <span style={dim}>geen</span>,
      weergaven: count(b.weergaven),
      kliks: count(b.kliks),
      klussen: count(b.klussen),
      bekeken: count(b.klussenBekeken),
      laatst: b.laatst ? timeAgoNl(b.laatst) : <span style={dim}>niet in deze periode</span>,
    },
    sort: { naam: b.naam, accounts: b.accountsActief, weergaven: b.weergaven, kliks: b.kliks, klussen: b.klussen, bekeken: b.klussenBekeken, laatst: b.laatst?.getTime() ?? null },
    csv: { naam: b.naam, accounts: `${b.accountsActief} van ${b.accounts}`, weergaven: b.weergaven, kliks: b.kliks, klussen: b.klussen, bekeken: b.klussenBekeken, laatst: b.laatst?.toISOString() ?? "" },
  }));

  const campagnes = d.herkomst.filter((h) => h.soort === "campagne");
  const sites = d.herkomst.filter((h) => h.soort === "site");

  return (
    <div className="space-y-4">
      <PageHead
        title="Weergaven & kliks"
        subtitle="Hoe vaak elke pagina is bekeken, op welke links en knoppen wordt geklikt, waar bezoekers vandaan komen en wat elk bedrijf doet. Alles van onze eigen server, zonder cookies en zonder partijen van buiten."
        actions={<PeriodTabs period={period} basePath="/admin/weergaven" />}
      />

      {d.afgekapt && <Notice tone="warn">Er waren meer rijen dan we in één keer lezen; de cijfers hieronder zijn een ondergrens. Kies een kortere periode voor het volledige beeld.</Notice>}

      <KpiStrip
        items={[
          { label: "Weergaven", value: count(d.totaal.weergaven), hint: `pagina's bekeken in ${period.label}` },
          { label: "Bezoeken", value: count(d.totaal.bezoeken), hint: "per tabblad geteld, geen personen" },
          { label: "Kliks", value: count(d.totaal.kliks), hint: "op knoppen en links" },
          { label: "Kliks op links", value: count(d.totaal.linkKliks), hint: "waarvan we weten waar de link heen ging" },
          { label: "Naar buiten", value: count(d.totaal.externeKliks), hint: "naar een andere site, mail of telefoon" },
          { label: "Niet meegeteld", value: count(d.overgeslagen), hint: `eigen accounts, beheer en ${count(d.scripts)} van scripts` },
        ]}
      />

      <Panel flush title="Per pagina" subtitle={`${count(d.paginas.length)} pagina's met bezoek in ${period.label}. Kliks per 100 weergaven laat zien welke pagina mensen in beweging zet.`}>
        <DataTable
          columns={[
            { key: "pagina", label: "Pagina" },
            { key: "weergaven", label: "Weergaven", align: "right" },
            { key: "bezoeken", label: "Bezoeken", align: "right", hideOnMobile: true },
            { key: "kliks", label: "Kliks", align: "right" },
            { key: "per100", label: "Kliks per 100", align: "right", hideOnMobile: true },
            { key: "laatst", label: "Laatst", hideOnMobile: true },
          ]}
          rows={paginaRijen}
          searchPlaceholder="Zoek een pagina, bijvoorbeeld /bedrijven"
          csvName="weergaven-per-pagina"
          defaultSort={{ key: "weergaven", dir: "desc" }}
          emptyText="Nog geen weergaven in deze periode."
        />
      </Panel>

      <Panel flush title="Per link" subtitle="Waar een aangeklikte link heen gaat, binnen ZekerFlex of naar buiten. Deze meting begon op 12 december 2026; oudere kliks staan onder Per knop.">
        <DataTable
          columns={[
            { key: "link", label: "Link gaat naar" },
            { key: "soort", label: "Soort", hideOnMobile: true },
            { key: "kliks", label: "Kliks", align: "right" },
            { key: "bezoeken", label: "Bezoeken", align: "right", hideOnMobile: true },
            { key: "vanaf", label: "Meest geklikt op", hideOnMobile: true },
            { key: "laatst", label: "Laatst", hideOnMobile: true },
          ]}
          rows={linkRijen}
          searchPlaceholder="Zoek een link, bijvoorbeeld play.google.com"
          csvName="kliks-per-link"
          defaultSort={{ key: "kliks", dir: "desc" }}
          filters={[{ key: "soort", label: "Soort", chips: true, options: [{ value: "buiten", label: "Naar buiten" }, { value: "binnen", label: "Binnen ZekerFlex" }] }]}
          emptyText="Nog geen kliks op links gemeten. De eerste verschijnen zodra bezoekers de nieuwe versie van de site laden."
        />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Campagnes" subtitle="Bezoeken via een link met een code erin, zoals zekerflex.com/?utm_source=tiktok&utm_campaign=kerst">
          <BarList rows={campagnes.map((h) => ({ key: h.naam, label: h.naam, value: h.bezoeken, display: `${count(h.bezoeken)} bezoeken` }))} emptyText="Nog geen bezoek via een link met een code. Zet ?utm_source=naam achter een link die je deelt, dan zie je hier hoeveel bezoeken hij oplevert." />
        </Panel>
        <Panel title="Van welke site" subtitle="De site waar een bezoeker vandaan kwam, als de browser dat doorgeeft">
          <BarList rows={sites.slice(0, 15).map((h) => ({ key: h.naam, label: h.naam, value: h.bezoeken, display: `${count(h.bezoeken)} bezoeken` }))} emptyText="Nog geen bezoek van een andere site in deze periode." />
        </Panel>
      </div>

      <Panel flush title="Per bedrijf" subtitle="Wat de accounts van elk bedrijf zelf deden in deze periode, en hoe vaak werkers de klussen van dat bedrijf openden (elke werker één keer per klus, geteld sinds 29 november 2026).">
        <DataTable
          columns={[
            { key: "naam", label: "Bedrijf" },
            { key: "accounts", label: "Accounts actief", align: "right", hideOnMobile: true },
            { key: "weergaven", label: "Weergaven", align: "right" },
            { key: "kliks", label: "Kliks", align: "right" },
            { key: "klussen", label: "Klussen", align: "right", hideOnMobile: true },
            { key: "bekeken", label: "Klussen bekeken", align: "right" },
            { key: "laatst", label: "Laatst gezien", hideOnMobile: true },
          ]}
          rows={bedrijfRijen}
          searchPlaceholder="Zoek een bedrijf"
          csvName="weergaven-per-bedrijf"
          defaultSort={{ key: "laatst", dir: "desc" }}
          filters={[
            { key: "soort", label: "Soort", chips: true, options: [{ value: "echt", label: "Echte bedrijven" }, { value: "test", label: "Testbedrijven" }] },
            { key: "actief", label: "Activiteit", options: [{ value: "actief", label: "Actief in deze periode" }, { value: "stil", label: "Niets in deze periode" }] },
          ]}
          emptyText="Nog geen bedrijven."
        />
      </Panel>

      <Panel flush title="Per knop" subtitle="De tekst van de knop of link waarop geklikt is, per pagina. De 300 meest aangeklikte.">
        <DataTable
          columns={[
            { key: "knop", label: "Knop of linktekst" },
            { key: "pagina", label: "Op pagina", hideOnMobile: true },
            { key: "kliks", label: "Kliks", align: "right" },
            { key: "bezoeken", label: "Bezoeken", align: "right", hideOnMobile: true },
          ]}
          rows={knopRijen}
          searchPlaceholder="Zoek een knop, bijvoorbeeld Aanmelden"
          csvName="kliks-per-knop"
          defaultSort={{ key: "kliks", dir: "desc" }}
          emptyText="Nog geen kliks in deze periode."
        />
      </Panel>

      <p className="text-xs" style={dim}>
        Wat één account precies deed staat in de <Link href="/admin/meetkamer" className="hover:underline" style={{ color: "var(--a-accent-ink)" }}>Meetkamer</Link>; het verkeer van dit moment in <Link href="/admin/analytics" className="hover:underline" style={{ color: "var(--a-accent-ink)" }}>Verkeer</Link>. Cijfers van TikTok, Instagram, de App Store en Google staan alleen bij die platforms zelf.
      </p>
    </div>
  );
}
