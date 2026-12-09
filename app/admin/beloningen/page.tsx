import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { Empty, KpiStrip, Notice, PageHead, Panel, Pill } from "@/components/admin/kit";
import { BonToekennen } from "@/components/admin/BonToekennen";
import { cadeaubonRegels, kandidaten, kwartaalGrenzen, kwartaalVan, vorigKwartaal } from "@/lib/rewards/cadeaubon";
import { bewaarRegelsAction } from "./actions";

export const dynamic = "force-dynamic";

const uren = (minuten: number) => (Math.round((minuten / 60) * 10) / 10).toString().replace(".", ",");
const euro = (cents: number) => `€ ${(cents / 100).toFixed(2).replace(".", ",")}`;

// Beheer → Klantenservice → Beloningen (9 dec 2026, eigenaar): cadeaubonnen voor werkers die in een kwartaal veel uren
// maakten en goed beoordeeld zijn (lib/rewards/cadeaubon.ts). Niets gaat vanzelf: de beheerder koopt de bon en vult de
// code in. De levels en punten (lib/rewards/levels.ts) lopen los hiervan door.
export default async function BeloningenPage(props: { searchParams: Promise<{ kwartaal?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) return <PageHead title="Geen toegang" subtitle="Beloningen zijn alleen voor platformbeheerders." />;
  const nu = kwartaalVan(new Date());
  const vorig = vorigKwartaal(nu);
  const { kwartaal: gevraagd } = await props.searchParams;
  const kwartaal = gevraagd && kwartaalGrenzen(gevraagd) ? gevraagd : vorig;
  const regels = await cadeaubonRegels();
  const lijst = await kandidaten(kwartaal, regels).catch(() => null);
  const verdienen = (lijst ?? []).filter((k) => k.verdient);
  const gekregen = (lijst ?? []).filter((k) => k.bon);

  return (
    <div className="space-y-4">
      <PageHead
        title="Beloningen"
        subtitle="Een cadeaubon voor werkers die in een kwartaal veel werkten en goed beoordeeld zijn."
        meta={<Pill tone={regels.aan ? "ok" : "neutral"}>{regels.aan ? "Regeling staat aan" : "Regeling staat uit"}</Pill>}
        actions={
          <div className="flex gap-2">
            {[vorig, nu].map((k) => (
              <Link key={k} href={`/admin/beloningen?kwartaal=${k}`} className={`a-button text-xs${k === kwartaal ? " a-button-primary" : ""}`}>
                {k === nu ? `${k} (loopt nog)` : k}
              </Link>
            ))}
          </div>
        }
      />
      <Notice tone="warn">
        Een cadeaubon is een beloning waar belastingregels voor gelden. Krijgt een zzp&apos;er een bonus van het platform, dan kan dat lijken op een werkgever die personeel beloont. Leg de regeling voor aan je jurist of boekhouder voordat je hem aanzet.
      </Notice>
      <KpiStrip
        items={[
          { label: "Komen in aanmerking", value: verdienen.length, hint: kwartaal },
          { label: "Bon gekregen", value: gekregen.length },
          { label: "Nog toe te kennen", value: verdienen.filter((k) => !k.bon).length, tone: verdienen.some((k) => !k.bon) ? "plan" : "neutral" },
          { label: "Kosten als iedereen een bon krijgt", value: euro(verdienen.length * regels.bedragCents) },
        ]}
      />

      <Panel title="De regels" subtitle="Geldt per kwartaal. Eén bon per werker per kwartaal.">
        <form action={bewaarRegelsAction} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs" style={{ color: "var(--a-dim)" }}>
            Minimaal aantal goedgekeurde uren
            <input name="minUren" type="number" min={1} max={2000} step={1} defaultValue={regels.minUren} className="a-input mt-1 w-full" />
          </label>
          <label className="text-xs" style={{ color: "var(--a-dim)" }}>
            Minimale gemiddelde beoordeling (1 tot 5)
            <input name="minScore" type="number" min={1} max={5} step={0.1} defaultValue={regels.minScore} className="a-input mt-1 w-full" />
          </label>
          <label className="text-xs" style={{ color: "var(--a-dim)" }}>
            Minimaal aantal beoordelingen
            <input name="minBeoordelingen" type="number" min={0} max={100} step={1} defaultValue={regels.minBeoordelingen} className="a-input mt-1 w-full" />
          </label>
          <label className="text-xs" style={{ color: "var(--a-dim)" }}>
            Waarde van de bon in euro
            <input name="bedragEuro" type="number" min={1} max={500} step={1} defaultValue={regels.bedragCents / 100} className="a-input mt-1 w-full" />
          </label>
          <label className="text-xs" style={{ color: "var(--a-dim)" }}>
            Winkel van de bon
            <input name="winkel" maxLength={40} defaultValue={regels.winkel} className="a-input mt-1 w-full" />
          </label>
          <label className="flex items-center gap-2 self-end text-[0.8125rem]" style={{ color: "var(--a-text)" }}>
            <input name="aan" type="checkbox" defaultChecked={regels.aan} />
            Regeling aan (bonnen mogen worden toegekend)
          </label>
          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" className="a-button a-button-primary">
              Regels bewaren
            </button>
          </div>
        </form>
      </Panel>

      <Panel title={`Werkers in ${kwartaal}`} subtitle="De werkers met de meeste goedgekeurde uren, hooguit honderd. Koop de bon, vul de code in en ken toe: de werker krijgt de code in zijn chat." flush>
        {lijst === null ? (
          <div className="p-4">
            <Notice tone="warn">De lijst kon nu niet worden geladen. Probeer het straks opnieuw.</Notice>
          </div>
        ) : lijst.length === 0 ? (
          <Empty title="Nog geen goedgekeurde uren in dit kwartaal" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[0.8125rem]">
              <thead style={{ color: "var(--a-mute)" }}>
                <tr>
                  <th className="px-4 py-2 font-medium">Werker</th>
                  <th className="px-4 py-2 text-right font-medium">Uren</th>
                  <th className="px-4 py-2 text-right font-medium">Beoordeling</th>
                  <th className="px-4 py-2 font-medium">Stand</th>
                  <th className="px-4 py-2 text-right font-medium">Cadeaubon</th>
                </tr>
              </thead>
              <tbody>
                {lijst.map((k) => (
                  <tr key={k.userId} className="align-top" style={{ borderTop: "1px solid var(--a-border)" }}>
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/gebruikers/${k.userId}`} className="font-medium underline" style={{ color: "var(--a-text)" }}>
                        {k.naam}
                      </Link>
                    </td>
                    <td className="num px-4 py-2.5 text-right">{uren(k.minuten)}</td>
                    <td className="num px-4 py-2.5 text-right">{k.beoordelingen ? `${k.score.toString().replace(".", ",")} (${k.beoordelingen})` : "geen"}</td>
                    <td className="px-4 py-2.5">{k.bon ? <Pill tone="ok">Bon gekregen</Pill> : k.verdient ? <Pill tone="plan">Komt in aanmerking</Pill> : <Pill>Nog niet</Pill>}</td>
                    <td className="px-4 py-2.5 text-right">
                      {k.bon ? (
                        <span className="text-xs" style={{ color: "var(--a-mute)" }}>
                          {euro(k.bon.bedragCents)} · {k.bon.winkel} · {k.bon.code}
                        </span>
                      ) : k.verdient && regels.aan ? (
                        <BonToekennen userId={k.userId} kwartaal={kwartaal} naam={k.naam} />
                      ) : k.verdient ? (
                        <span className="text-xs" style={{ color: "var(--a-mute)" }}>Zet de regeling eerst aan</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
