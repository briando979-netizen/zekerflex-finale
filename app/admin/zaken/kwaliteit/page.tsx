import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { Empty, KpiStrip, Meter, Notice, PageHead, Panel } from "@/components/admin/kit";
import { ZakenTabel, cijferToon, komma, oordeel } from "@/components/admin/zaken-deel";
import { userDirectory } from "@/lib/messaging/contacts";
import { STEMMINGEN, STEMMING_LABEL, duurTekst, isNegatief, npsScore, zakenCijfers, type Zaak } from "@/lib/zaken/model";
import { alleZaken } from "@/lib/zaken/store";

export const dynamic = "force-dynamic";

const PERIODES = [
  { id: "7", label: "7 dagen", dagen: 7 },
  { id: "30", label: "30 dagen", dagen: 30 },
  { id: "90", label: "90 dagen", dagen: 90 },
] as const;

// Beheer → Klantenservice → Kwaliteit (9 dec 2026, eigenaar): hoe snel, hoe juist en hoe vriendelijk is er geantwoord, en
// welk cijfer geven de klanten. De klok meet ZekerFlex zelf; het oordeel komt van de assistent (lib/zaken/analyse.ts).
export default async function KwaliteitPage(props: { searchParams: Promise<{ periode?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) return <PageHead title="Geen toegang" subtitle="De kwaliteit van de klantenservice is alleen voor platformbeheerders." />;
  const { periode } = await props.searchParams;
  const gekozen = PERIODES.find((p) => p.id === periode) ?? PERIODES[1];
  const alle = await alleZaken().catch(() => null);
  if (!alle) return <Notice tone="warn">De zaken konden nu niet worden geladen. Probeer het straks opnieuw.</Notice>;
  const sinds = Date.now() - gekozen.dagen * 86_400_000;
  const zaken = alle.filter((z) => Date.parse(z.aangemaaktOp) >= sinds);
  const c = zakenCijfers(zaken);

  // per medewerker: alleen zaken die een mens afrondde (niet "automatisch", "assistent" of "werker")
  const perMens = new Map<string, Zaak[]>();
  for (const z of zaken) {
    const door = z.opgelostDoor;
    if (!door || door === "automatisch" || door === "assistent" || door === "werker") continue;
    perMens.set(door, [...(perMens.get(door) ?? []), z]);
  }
  const zwak = zaken
    .filter((z) => z.analyse && ((oordeel(z) ?? 5) < 3.5 || !z.analyse.beantwoord || isNegatief(z.analyse.stemmingEinde)))
    .sort((a, b) => (oordeel(a) ?? 5) - (oordeel(b) ?? 5))
    .slice(0, 15);
  const namen = new Map([...(await userDirectory([...perMens.keys(), ...zwak.map((z) => z.eigenaarId ?? "")]).catch(() => new Map<string, { name: string }>()))].map(([id, u]) => [id, u.name]));
  const verdeling = [
    { label: "Promotors (9-10)", n: zaken.filter((z) => z.nps && z.nps.score >= 9).length, tone: "ok" as const },
    { label: "Neutraal (7-8)", n: zaken.filter((z) => z.nps && z.nps.score >= 7 && z.nps.score <= 8).length, tone: "warn" as const },
    { label: "Criticasters (0-6)", n: zaken.filter((z) => z.nps && z.nps.score <= 6).length, tone: "crit" as const },
  ];

  return (
    <div className="space-y-4">
      <PageHead
        title="Kwaliteit"
        subtitle="Hoe snel, hoe juist en hoe vriendelijk de klantenservice antwoordt, en welk cijfer klanten geven."
        actions={
          <div className="flex gap-2">
            {PERIODES.map((p) => (
              <Link key={p.id} href={`/admin/zaken/kwaliteit?periode=${p.id}`} className={`a-button text-xs${p.id === gekozen.id ? " a-button-primary" : ""}`}>
                {p.label}
              </Link>
            ))}
          </div>
        }
      />
      <KpiStrip
        items={[
          { label: "Zaken", value: c.totaal, hint: `${c.opgelost} opgelost, ${c.open + c.geescaleerd} lopend` },
          { label: "Eerste reactie (mediaan)", value: duurTekst(c.eersteReactieSec), hint: `eerste medewerker: ${duurTekst(c.eersteMensSec)}` },
          { label: "Tot opgelost (mediaan)", value: duurTekst(c.doorlooptijdSec) },
          { label: "Vraag beantwoord", value: c.beantwoordPct === null ? "–" : `${c.beantwoordPct}%`, hint: `${c.beoordeeld} beoordeeld` },
          { label: "NPS", value: c.nps === null ? "–" : c.nps, hint: `${c.npsAantal} cijfers`, tone: c.nps === null ? "neutral" : c.nps >= 30 ? "ok" : c.nps >= 0 ? "warn" : "crit" },
        ]}
      />
      {c.beoordeeld === 0 && <Notice>Er is in deze periode nog geen zaak beoordeeld. Een zaak wordt beoordeeld zodra hij is opgelost.</Notice>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Oordeel van de assistent" subtitle="Gemiddeld over de beoordeelde zaken, van 1 tot 5.">
          <div className="space-y-3">
            <Meter label="Klopt het antwoord" value={c.juist ?? 0} max={5} display={`${komma(c.juist)} / 5`} tone={cijferToon(c.juist)} />
            <Meter label="Empathie" value={c.empathie ?? 0} max={5} display={`${komma(c.empathie)} / 5`} tone={cijferToon(c.empathie)} />
            <Meter label="Duidelijkheid" value={c.duidelijk ?? 0} max={5} display={`${komma(c.duidelijk)} / 5`} tone={cijferToon(c.duidelijk)} />
            <p className="text-xs" style={{ color: "var(--a-mute)" }}>
              {c.alleenAssistentPct === null ? "Nog geen opgeloste chatzaken." : `${c.alleenAssistentPct}% van de opgeloste chatzaken handelde de assistent alleen af.`}
            </p>
          </div>
        </Panel>
        <Panel title="Cijfer van klanten" subtitle="Na elke opgeloste chatzaak vraagt de chat om een cijfer van 0 tot 10. NPS = promotors min criticasters.">
          <div className="space-y-3">
            {verdeling.map((v) => (
              <Meter key={v.label} label={v.label} value={v.n} max={Math.max(1, c.npsAantal)} display={String(v.n)} tone={v.tone} />
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Stemming van de klant" subtitle="Hoe de klant zich uitte in zijn laatste bericht, gelezen door de assistent uit zijn eigen woorden.">
        <div className="space-y-3">
          {STEMMINGEN.map((s) => (
            <Meter key={s} label={STEMMING_LABEL[s]} value={c.stemmingEinde[s]} max={Math.max(1, c.beoordeeld)} display={String(c.stemmingEinde[s])} tone={s === "tevreden" ? "ok" : s === "neutraal" ? "neutral" : s === "ontevreden" ? "warn" : "crit"} />
          ))}
          <p className="text-xs" style={{ color: "var(--a-mute)" }}>
            {c.begonNegatief === 0 ? "Geen klant begon ontevreden of boos." : `${c.begonNegatief} ${c.begonNegatief === 1 ? "klant begon" : "klanten begonnen"} ontevreden of boos; ${c.gekeerd} daarvan eindigde${c.gekeerd === 1 ? "" : "n"} neutraal of tevreden.`}
          </p>
        </div>
      </Panel>

      <Panel title="Per medewerker" subtitle="Zaken die een medewerker zelf afrondde." flush>
        {perMens.size === 0 ? (
          <Empty title="Nog geen zaken door medewerkers afgerond" />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.8125rem]">
              <thead style={{ color: "var(--a-mute)" }}>
                <tr>
                  <th className="px-4 py-2 font-medium">Medewerker</th>
                  <th className="px-4 py-2 text-right font-medium">Zaken</th>
                  <th className="px-4 py-2 text-right font-medium">Eerste reactie medewerker</th>
                  <th className="px-4 py-2 text-right font-medium">Klopt</th>
                  <th className="px-4 py-2 text-right font-medium">Empathie</th>
                  <th className="px-4 py-2 text-right font-medium">Duidelijk</th>
                  <th className="px-4 py-2 text-right font-medium">NPS</th>
                </tr>
              </thead>
              <tbody>
                {[...perMens.entries()].map(([id, lijst]) => {
                  const k = zakenCijfers(lijst);
                  const nps = npsScore(lijst.flatMap((z) => (z.nps ? [z.nps.score] : [])));
                  return (
                    <tr key={id} style={{ borderTop: "1px solid var(--a-border)" }}>
                      <td className="px-4 py-2.5">{namen.get(id) ?? "Medewerker"}</td>
                      <td className="num px-4 py-2.5 text-right">{lijst.length}</td>
                      <td className="num px-4 py-2.5 text-right">{duurTekst(k.eersteMensSec)}</td>
                      <td className="num px-4 py-2.5 text-right">{komma(k.juist)}</td>
                      <td className="num px-4 py-2.5 text-right">{komma(k.empathie)}</td>
                      <td className="num px-4 py-2.5 text-right">{komma(k.duidelijk)}</td>
                      <td className="num px-4 py-2.5 text-right">{nps === null ? "–" : nps}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Hier kan het beter" subtitle="Zaken met een laag oordeel, een vraag die niet is beantwoord of een klant die ontevreden of boos eindigde. Open de zaak voor het advies." flush>
        {zwak.length === 0 ? <Empty title="Geen zaken met een laag oordeel in deze periode" /> : <ZakenTabel zaken={zwak} namen={namen} />}
      </Panel>
    </div>
  );
}
